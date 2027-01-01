import "server-only";
import { activeCourses } from "@/lib/portal/course-fees";
import { courses, govtCourses } from "@/src/data/siteData";
import { getStudentCourse } from "@/src/data/studentCourses";

// Which courses the public website shows. The only switch is course.active in the database
// (Head Office → Courses & Fees): a course is shown while it is active and hidden (never deleted)
// while it is not. The website's own course texts (siteData.js and the course detail files) are
// linked to the course table through studentCourses.js (slug → courseId).
//
// Hidden courses are filtered out here, on the server, so they never reach the browser. Existing
// students of a hidden course are not affected: the student portal, payments, certificates and
// Head Office reports do not use this file.

const CACHE_MS = 30_000;
let cached = null; // { ids: Set, at }

// The ids of the active courses. Kept for 30 seconds per server instance (the proxy asks on every
// course page). If the database cannot be read, the last known list is used, and with none every
// course is treated as hidden (a hidden course is never shown by mistake).
export async function visibleCourseIds() {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.ids;
  try {
    cached = { ids: new Set((await activeCourses()).map((course) => course.id)), at: Date.now() };
  } catch (error) {
    console.error("Course visibility: the course table could not be read", error?.code ?? error?.message);
    // Try again after the same 30 seconds, not on every request.
    cached = { ids: cached?.ids ?? new Set(), at: Date.now() };
  }
  return cached.ids;
}

// Forget the cached list on this server instance (after Courses & Fees saves a course).
export function forgetVisibleCourses() {
  cached = null;
}

// Whether the website course with this slug is shown. Unknown slugs are not courses.
export async function isCourseVisible(slug) {
  const entry = getStudentCourse(slug);
  return Boolean(entry && (await visibleCourseIds()).has(entry.courseId));
}

const shown = (ids) => (course) => ids.has(getStudentCourse(course.slug)?.courseId);

// The visible course cards: { government, professional }, each in the website's own order.
export async function visibleCourseCards() {
  const ids = await visibleCourseIds();
  return { government: govtCourses.filter(shown(ids)), professional: courses.filter(shown(ids)) };
}

// The visible courses as { slug, title, href } (footer links and the enquiry form's course list).
export async function visibleCourseLinks() {
  const { government, professional } = await visibleCourseCards();
  return [
    ...government.map(({ slug, title }) => ({ slug, title, href: `/courses/government/${slug}` })),
    ...professional.map(({ slug, title }) => ({ slug, title, href: `/courses/professional/${slug}` })),
  ];
}
