"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, transaction } from "@/lib/db";
import { getCourseByName } from "@/lib/portal/course-fees";
import { requireUser } from "@/lib/portal/session";
import { lessonCategories } from "@/src/data/lessonVideos";
import { sameCourseNames } from "@/src/data/studentCourses";

// Head Office chooses which recorded-lesson series each course may watch (lesson_access table,
// read by every lesson page of the student portal). Both actions answer with { ok, error } so the
// page can show "Saving...", "Saved" or the error without leaving the page.

async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return user;
}

// One course: "*" (every series) or the ticked series. Replaces that course's rows.
export async function saveCourseLessons(input) {
  await requireAdmin();
  const course = typeof input?.course === "string" ? input.course : "";
  const valid = new Set(lessonCategories.map((c) => c.slug));
  const picked = Array.isArray(input?.categories)
    ? [...new Set(input.categories.map(String).filter((slug) => valid.has(slug)))]
    : [];
  const chosen = input?.all === true ? ["*"] : picked;
  try {
    // Only an active course can be changed here (the page lists only those).
    const known = await getCourseByName(course, { activeOnly: true });
    if (!known) return { ok: false, error: "That course was not found. Refresh the page and try again." };
    // A renamed course: rows saved under its old name are replaced too (students who kept the old
    // name match the current name's rows, lib/student/data.js).
    const names = sameCourseNames(course);
    await transaction(async (run) => {
      await run(`DELETE FROM lesson_access WHERE course IN (${names.map(() => "?").join(",")})`, names);
      for (const slug of chosen) await run("INSERT INTO lesson_access (course, category_slug) VALUES (?, ?)", [course, slug]);
    });
  } catch (error) {
    console.error(`Lesson access for "${course}" not saved:`, error?.code ?? error?.message);
    return { ok: false, error: "Not saved: the database could not be reached. Please try again." };
  }
  revalidatePath("/admin/lessons");
  return { ok: true };
}

// The rule for every course at once: every approved student may watch every series.
export async function setEveryCourse(input) {
  await requireAdmin();
  try {
    if (input?.every === true) {
      await query("INSERT IGNORE INTO lesson_access (course, category_slug) VALUES ('*', '*')");
    } else {
      await query("DELETE FROM lesson_access WHERE course = '*'");
    }
  } catch (error) {
    console.error("Lesson access for every course not saved:", error?.code ?? error?.message);
    return { ok: false, error: "Not saved: the database could not be reached. Please try again." };
  }
  revalidatePath("/admin/lessons");
  return { ok: true };
}
