"use server";

import { notFound, redirect } from "next/navigation";
import { query, transaction } from "@/lib/db";
import { requireUser } from "@/lib/portal/session";
import { lessonCategories } from "@/src/data/lessonVideos";

// Head Office chooses which recorded-lesson series each course may watch (lesson_access table,
// read by every lesson page of the student portal).

async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return user;
}

// One course: "*" (every series) or the ticked series. Replaces that course's rows.
export async function saveCourseLessonsAction(formData) {
  await requireAdmin();
  const course = String(formData.get("course") ?? "");
  const [known] = await query("SELECT name FROM course WHERE name = ?", [course]);
  if (!known) redirect("/admin/lessons?error=course");
  const valid = new Set(lessonCategories.map((c) => c.slug));
  const chosen = formData.get("all") === "on" ? ["*"] : formData.getAll("category").map(String).filter((slug) => valid.has(slug));
  await transaction(async (run) => {
    await run("DELETE FROM lesson_access WHERE course = ?", [course]);
    for (const slug of chosen) await run("INSERT INTO lesson_access (course, category_slug) VALUES (?, ?)", [course, slug]);
  });
  redirect(`/admin/lessons?saved=${encodeURIComponent(course)}`);
}

// The rule for every course at once: every approved student may watch every series.
export async function setEveryCourseAction(formData) {
  await requireAdmin();
  if (formData.get("every") === "on") {
    await query("INSERT IGNORE INTO lesson_access (course, category_slug) VALUES ('*', '*')");
  } else {
    await query("DELETE FROM lesson_access WHERE course = '*'");
  }
  redirect("/admin/lessons?saved=every");
}
