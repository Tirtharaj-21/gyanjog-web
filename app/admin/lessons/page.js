import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/portal/session";
import { lessonCategories } from "@/src/data/lessonVideos";
import LessonAccess from "@/app/admin/lessons/LessonAccess";
import "@/styles/lesson-access.css";

export const metadata = { title: "Lesson Access | Gyanjog Head Office" };

// Which recorded lessons belong to which course. A student sees only the series of the courses
// they are approved for; every lesson page checks this on the server.
export default async function Page() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const [courses, rows] = await Promise.all([
    query("SELECT name, type, active FROM course ORDER BY type DESC, id"),
    query("SELECT course, category_slug FROM lesson_access"),
  ]);
  const every = rows.some((row) => row.course === "*" && row.category_slug === "*");
  const of = (course) => rows.filter((row) => row.course === course).map((row) => row.category_slug);

  return (
    <>
      <h1 className="bp-title">Lesson Access</h1>
      <p className="bp-muted la-intro">Choose which video series each course can watch.</p>
      <LessonAccess
        every={every}
        categories={lessonCategories.map(({ slug, title, lessonCount }) => ({ slug, title, lessonCount }))}
        courses={courses.map((course) => {
          const chosen = of(course.name);
          return {
            name: course.name,
            mode: course.type === "nsdc" ? "Offline" : "Online",
            active: Boolean(course.active),
            all: chosen.includes("*"),
            chosen: chosen.filter((slug) => slug !== "*"),
          };
        })}
      />
    </>
  );
}
