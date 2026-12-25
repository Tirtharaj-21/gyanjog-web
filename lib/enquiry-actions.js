"use server";

import { query } from "@/lib/db";
import { courses, govtCourses } from "@/src/data/siteData";

const COURSE_TITLES = new Set([...courses, ...govtCourses].map((course) => course.title));
const clean = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// Saves a website course enquiry in the existing `lead` table, which Head Office already
// reads in the old admin (lead_entry.php). Returns { ok } or { error }.
export async function submitEnquiry(input) {
  // Hidden field that people never fill in; bots usually do. Pretend it worked.
  if (clean(input?.website, 100)) return { ok: true };

  const name = clean(input?.name, 150);
  const email = clean(input?.email, 190).toLowerCase();
  const phone = clean(input?.phone, 20).replace(/\D/g, "");
  const course = clean(input?.course, 500);
  const message = String(input?.message ?? "").trim().slice(0, 1000);

  if (name.length < 2) return { error: "Please enter your full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address." };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: "Please enter a valid 10-digit mobile number." };
  if (course && !COURSE_TITLES.has(course)) return { error: "Please choose a course from the list." };

  try {
    // The same person sending the same enquiry again within 10 minutes is saved once.
    const [recent] = await query(
      "SELECT id FROM `lead` WHERE phone = ? AND course = ? AND date > DATE_SUB(NOW(), INTERVAL 10 MINUTE) LIMIT 1",
      [phone, course],
    );
    if (!recent) {
      await query(
        "INSERT INTO `lead` (name, phone, mail, address, course, branch, feedback) VALUES (?, ?, ?, '', ?, ?, ?)",
        [name, phone, email, course, "Website enquiry", message],
      );
    }
  } catch (error) {
    console.error("Saving course enquiry failed", error);
    return { error: "Your enquiry could not be sent right now. Please call or WhatsApp us, or try again later." };
  }
  return { ok: true, course };
}
