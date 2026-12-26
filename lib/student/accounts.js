import "server-only";
import { randomInt } from "node:crypto";
import { query } from "@/lib/db";
import { mailConfigured, mailErrorReason, missingMailSettings, sendMail, siteUrl } from "@/lib/portal/mail";
import { hashPassword } from "@/lib/portal/passwords";
import { sendSms } from "@/lib/portal/sms";
import { courseTitle } from "@/src/data/studentCourses";

// Student accounts (db/migrations/2026-12-28_admission_approval.sql): login ID = email, one
// account for all of a student's approved courses. Head Office creates them by approving an
// admission or with "Send login details". The password is only ever stored as a hash; the
// temporary password exists in memory just long enough to be sent to the student.

export const TEMP_PASSWORD_HOURS = 72;
const LOGIN_PATH = "/student-portal/login";
// No 0/O, 1/l/I: easy to type from an SMS.
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";

// A random temporary password of 12 characters with capitals, small letters and digits.
export function temporaryPassword(length = 12) {
  const all = UPPER + LOWER + DIGITS;
  const chars = [UPPER, LOWER, DIGITS].map((set) => set[randomInt(set.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

// Inside a transaction: links the enrolment to the account for this email, creating the account
// (with the given temporary password hash) when there is none. An existing account keeps its
// password. Returns { accountId, created }.
export async function attachAccount(run, { memberId, email, tempHash }) {
  const [account] = await run("SELECT id FROM student_account WHERE email = ? FOR UPDATE", [email]);
  let accountId = account?.id;
  if (!accountId) {
    const result = await run(
      `INSERT INTO student_account (email, password_hash, must_change_password, temp_password_expires_at, created_at, updated_at)
       VALUES (?, ?, 1, DATE_ADD(NOW(), INTERVAL ${TEMP_PASSWORD_HOURS} HOUR), NOW(), NOW())`,
      [email, tempHash],
    );
    accountId = result.insertId;
  }
  await run(
    `INSERT INTO student_account_member (member_id, account_id, created_at) VALUES (?, ?, NOW())
     ON DUPLICATE KEY UPDATE account_id = account_id`,
    [memberId, accountId],
  );
  return { accountId: Number(accountId), created: !account };
}

// Inside a transaction: a new temporary password for the account. The old password (temporary or
// chosen) stops working at once and every signed-in session of the account is ended. Call it only
// after the new password reached the student (see sendLoginAction), so a failed email never
// locks a student out.
export async function replacePassword(run, accountId, tempHash) {
  await run(
    `UPDATE student_account SET password_hash = ?, must_change_password = 1,
       temp_password_expires_at = DATE_ADD(NOW(), INTERVAL ${TEMP_PASSWORD_HOURS} HOUR), updated_at = NOW()
     WHERE id = ?`,
    [tempHash, accountId],
  );
  await run("DELETE FROM student_session WHERE account_id = ?", [accountId]);
}

// Inside a transaction: links the student's other approved enrolments made before accounts
// existed (same email and same phone) to the account, so all their courses appear together.
export async function linkEarlierEnrolments(run, { accountId, email, phone }) {
  await run(
    `INSERT IGNORE INTO student_account_member (member_id, account_id, created_at)
     SELECT m.id, ?, NOW() FROM member m
     WHERE LOWER(TRIM(m.email)) = ? AND m.phone = ? AND m.approval_status = 'approved'`,
    [accountId, email, phone],
  );
}

export async function accountForMember(memberId) {
  const [row] = await query(
    `SELECT a.id, a.email, a.must_change_password, a.password_hash IS NOT NULL AS has_password,
       DATE_FORMAT(a.temp_password_expires_at, '%Y-%m-%d %H:%i') AS temp_expires
     FROM student_account_member l JOIN student_account a ON a.id = l.account_id WHERE l.member_id = ?`,
    [memberId],
  );
  return row ?? null;
}

// Latest email and phone status of the login details for an enrolment.
export async function messageStatus(memberId) {
  const rows = await query(
    `SELECT channel, status, detail, kind, DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
     FROM student_message WHERE member_id = ? ORDER BY id DESC LIMIT 20`,
    [memberId],
  );
  return {
    email: rows.find((row) => row.channel === "email") ?? null,
    phone: rows.find((row) => row.channel === "phone") ?? null,
    // The last attempt to send a temporary password (email and phone of that attempt).
    loginEmail: rows.find((row) => row.channel === "email" && row.kind === "login_details") ?? null,
    loginPhone: rows.find((row) => row.channel === "phone" && row.kind === "login_details") ?? null,
  };
}

async function record({ memberId, accountId, kind, channel, status, detail }) {
  await query(
    `INSERT INTO student_message (member_id, account_id, kind, channel, status, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [memberId, accountId, kind, channel, status, String(detail ?? "").slice(0, 200)],
  ).catch((error) => console.error("Could not save the message status", error.code ?? error.name));
}

// Sends the login details by email AND phone, after the approval has been saved. A failure never
// undoes the approval: it is recorded (Sent / Failed) so Head Office can press Resend.
// password: the new temporary password, or null when the student already had an account (then
// only "your new course is approved" is sent).
// Returns { email: status, phone: status }.
export async function sendLoginDetails({ memberId, accountId, email, phone, name, course, studentId, password }) {
  const kind = password ? "login_details" : "course_added";
  const title = courseTitle(course);
  const link = siteUrl(LOGIN_PATH);
  const greeting = `Hello ${name || "student"},`;
  const lines = password
    ? [
      greeting, "",
      `Your admission to ${title} at Gyanjog has been approved.`,
      `Registration No.: ${studentId}`, "",
      `Login ID: ${email}`,
      `Temporary password: ${password}`,
      `The temporary password works for ${TEMP_PASSWORD_HOURS} hours. You will choose your own password when you first log in.`, "",
      `Log in here: ${link}`, "",
      "Do not share this password with anyone. Gyanjog staff will never ask for it.",
    ]
    : [
      greeting, "",
      `Your new course is approved: ${title}.`,
      `Registration No.: ${studentId}`, "",
      `Log in with your existing Gyanjog student login (${email}) to open it: ${link}`,
      "If you have forgotten your password, use Forgot password on the login page.",
    ];

  // "sent" is recorded only after the mail server accepted the email (sendMail throws otherwise).
  // Never print the message anywhere: it contains the temporary password.
  let emailResult;
  if (!mailConfigured()) {
    emailResult = { status: "failed", detail: `Email is not set up on the server (${missingMailSettings().join(", ")} empty)` };
  } else {
    try {
      await sendMail({
        to: email,
        subject: password ? "Your Gyanjog student login" : "Your new Gyanjog course is approved",
        text: lines.join("\n"),
      });
      emailResult = { status: "sent", detail: "" };
    } catch (error) {
      const reason = mailErrorReason(error);
      console.error(`Login details email for enrolment ${memberId} failed: ${reason}`);
      emailResult = { status: "failed", detail: reason.charAt(0).toUpperCase() + reason.slice(1) };
    }
  }

  const sms = password
    ? `Gyanjog: admission approved for ${title}. Reg No ${studentId}. Login ID ${email} Temporary password ${password} (valid ${TEMP_PASSWORD_HOURS} hours). Log in: ${link}`
    : `Gyanjog: your new course ${title} is approved (Reg No ${studentId}). Log in with your existing student login: ${link}`;
  const phoneResult = await sendSms(phone, sms);

  await record({ memberId, accountId, kind, channel: "email", ...emailResult });
  await record({ memberId, accountId, kind, channel: "phone", ...phoneResult });
  return {
    email: emailResult.status,
    phone: phoneResult.status,
    // The student received the details on at least one channel.
    delivered: emailResult.status === "sent" || phoneResult.status === "sent",
  };
}

// The hash of a new temporary password, made before a transaction starts (hashing is slow).
export async function newTemporaryPassword() {
  const password = temporaryPassword();
  return { password, hash: await hashPassword(password) };
}
