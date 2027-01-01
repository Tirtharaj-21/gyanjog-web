"use server";

import { headers } from "next/headers";
import { query } from "@/lib/db";
import { mailConfigured, mailErrorReason, sendMail } from "@/lib/portal/mail";
import { tokenHash } from "@/lib/portal/passwords";
import { visibleCourseLinks } from "@/lib/portal/course-visibility";

// Contact Us form. Runs only on the server (a Server Action: a POST request to this site), so the
// SMTP login never reaches the browser. Every field is checked again here; the browser's checks
// are only a convenience. The enquiry is emailed to ADMIN_EMAIL (admin@gyanjog.org) through the
// domain's own mail server and also saved in the `lead` table, which Head Office reads in the old
// admin (lead_entry.php). The visitor sees "sent" only after the mail server accepted the email.

const DEFAULT_ADMIN_EMAIL = "admin@gyanjog.org";
const FAILED = "Your enquiry could not be sent right now. Please call or WhatsApp us on +91-6289062507, or try again later.";
const BUSY = "You have sent several enquiries in the last hour. Please wait a while, or call or WhatsApp us on +91-6289062507.";

// Strict address check: no spaces, quotes, commas, angle brackets or line breaks, so the value can
// never add a header or a second address to the email.
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

// One line of text: line breaks, tabs and other control characters become spaces.
const line = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
// Several lines of text (the message): keeps line breaks, removes other control characters.
const paragraph = (value, max) => String(value ?? "")
  .replace(/\r\n?/g, "\n")
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/g, "")
  .replace(/\n{3,}/g, "\n\n")
  .trim()
  .slice(0, max);

// At most `limit` enquiries an hour for each key (the visitor's IP address, email and phone).
// The counters are stored as SHA-256 hashes in contact_rate_limit (migration
// 2026-12-29_contact_rate_limit.sql). If that table does not exist yet, the form still works.
const LIMITS = [["ip", 5], ["email", 3], ["phone", 3]];
async function overLimit(values) {
  try {
    await query("DELETE FROM contact_rate_limit WHERE window_start < DATE_SUB(NOW(), INTERVAL 1 DAY)");
    for (const [kind, limit] of LIMITS) {
      if (!values[kind]) continue;
      const key = tokenHash(`contact-${kind}:${values[kind]}`);
      await query(
        `INSERT INTO contact_rate_limit (key_hash, window_start, hits) VALUES (?, DATE_FORMAT(NOW(), '%Y-%m-%d %H:00:00'), 1)
         ON DUPLICATE KEY UPDATE hits = hits + 1`,
        [key],
      );
      const [row] = await query(
        "SELECT hits FROM contact_rate_limit WHERE key_hash = ? AND window_start = DATE_FORMAT(NOW(), '%Y-%m-%d %H:00:00')",
        [key],
      );
      if (Number(row?.hits) > limit) return true;
    }
  } catch (error) {
    console.error("Contact rate limit not checked", error.code ?? error.message);
  }
  return false;
}

// The visitor's IP address as Vercel reports it (x-real-ip / the first x-forwarded-for entry).
async function visitorIp() {
  const list = await headers();
  return line(list.get("x-real-ip") || (list.get("x-forwarded-for") ?? "").split(",")[0], 64);
}

function adminEmail() {
  const value = line(process.env.ADMIN_EMAIL, 190) || DEFAULT_ADMIN_EMAIL;
  return EMAIL_PATTERN.test(value) ? value : DEFAULT_ADMIN_EMAIL;
}

const sentAt = () => new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
}).format(new Date());

// Every value the visitor typed is escaped, so it is shown as text and can never add HTML or links.
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// The same enquiry as a simple HTML email (inline styles: email programs ignore style sheets).
function enquiryHtml(details, message, email, phone) {
  const rows = details.map(([label, value]) => `<tr>
      <td style="padding:6px 14px 6px 0;color:#5b6b82;font-weight:600;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>
      <td style="padding:6px 0;color:#14213d;word-break:break-word">${
        label === "Email" ? `<a href="mailto:${escapeHtml(email)}" style="color:#12458f">${escapeHtml(value)}</a>`
          : label === "Phone" ? `<a href="tel:+91${escapeHtml(phone)}" style="color:#12458f">${escapeHtml(value)}</a>`
            : escapeHtml(value)
      }</td></tr>`).join("");
  const body = message ? escapeHtml(message).replace(/\n/g, "<br>") : "<em>(no message written)</em>";
  return `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dde5f0;border-radius:10px;overflow:hidden">
    <div style="background:#12458f;color:#ffffff;padding:16px 22px;font-size:17px;font-weight:700">New enquiry from gyanjog.org</div>
    <div style="padding:20px 22px">
      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table>
      <div style="margin-top:18px;color:#5b6b82;font-weight:600">Message</div>
      <div style="margin-top:6px;padding:12px 14px;background:#f7f9fc;border-left:3px solid #12458f;color:#14213d;word-break:break-word">${body}</div>
      <p style="margin:18px 0 0;color:#5b6b82;font-size:13px">Press Reply to answer the visitor directly (the reply goes to ${escapeHtml(email)}).</p>
    </div>
  </div>
</body></html>`;
}

// Returns { ok, course } or { error }.
export async function submitEnquiry(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "Please fill in the form and try again." };
  // Hidden field that people never fill in; bots usually do. Pretend it worked, send nothing.
  if (line(input.website, 100)) return { ok: true };

  const name = line(input.name, 100);
  const email = line(input.email, 190).toLowerCase();
  const phone = line(input.phone, 20).replace(/\D/g, "");
  const course = line(input.course, 200);
  const topic = line(input.subject, 150);
  const message = paragraph(input.message, 3000);

  if (name.length < 2 || !/\p{L}/u.test(name)) return { error: "Please enter your full name." };
  if (!EMAIL_PATTERN.test(email) || email.includes("..")) return { error: "Please enter a valid email address." };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: "Please enter a valid 10-digit mobile number." };
  // Only a course shown on the website (hidden courses are not offered).
  if (course && !(await visibleCourseLinks()).some((item) => item.title === course)) {
    return { error: "Please choose a course from the list." };
  }

  if (await overLimit({ ip: await visitorIp(), email, phone })) return { error: BUSY };
  if (!mailConfigured()) {
    console.error("Contact form: SMTP_HOST, SMTP_USER or SMTP_PASSWORD is not set, so the enquiry cannot be emailed");
    return { error: FAILED };
  }

  // Saved for the old admin as before. A database problem does not stop the email.
  try {
    // The same person sending the same enquiry again within 10 minutes is saved once.
    const [recent] = await query(
      "SELECT id FROM `lead` WHERE phone = ? AND course = ? AND date > DATE_SUB(NOW(), INTERVAL 10 MINUTE) LIMIT 1",
      [phone, course],
    );
    if (!recent) {
      await query(
        "INSERT INTO `lead` (name, phone, mail, address, course, branch, feedback) VALUES (?, ?, ?, '', ?, ?, ?)",
        [name, phone, email, course, "Website enquiry", message.slice(0, 1000)],
      );
    }
  } catch (error) {
    console.error("Saving the enquiry in `lead` failed", error.code ?? error.message);
  }

  const subject = line(`Website enquiry: ${topic || course || "General enquiry"} – ${name}`, 200);
  const details = [
    ["Name", name],
    ["Email", email],
    ["Phone", `+91 ${phone}`],
    ["Course", course || "Not chosen"],
    ["Subject", topic || "Not given"],
    ["Sent", `${sentAt()} (IST)`],
  ];
  const text = [
    "New enquiry from the Contact Us form on gyanjog.org",
    "",
    ...details.map(([label, value]) => `${`${label}:`.padEnd(9)}${value}`),
    "",
    "Message:",
    message || "(no message written)",
    "",
    "--",
    "Press Reply to answer the visitor directly (the reply goes to the email address above).",
  ].join("\n");
  const html = enquiryHtml(details, message, email, phone);

  try {
    // From: the site's own mailbox (allowed by the domain's SPF). Reply-To: the visitor.
    await sendMail({ to: adminEmail(), subject, text, html, replyTo: { name, address: email } });
  } catch (error) {
    // Logged without any of the visitor's details.
    console.error(`Contact form email failed: ${mailErrorReason(error)}`);
    return { error: FAILED };
  }
  return { ok: true, course };
}
