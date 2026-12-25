import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { requireUser } from "@/lib/portal/session";
import { lessonCategories } from "@/src/data/lessonVideos";
import { saveCourseLessonsAction, setEveryCourseAction } from "@/app/admin/lessons/actions";

export const metadata = { title: "Lesson Access | Gyanjog Head Office" };

// Which recorded lessons belong to which course. A student sees only the series of the courses
// they are approved for; every lesson page checks this on the server.
export default async function Page({ searchParams }) {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const { saved, error } = await searchParams;
  const [courses, rows] = await Promise.all([
    query("SELECT name, type, active FROM course ORDER BY type DESC, id"),
    query("SELECT course, category_slug FROM lesson_access"),
  ]);
  const every = rows.some((row) => row.course === "*" && row.category_slug === "*");
  const of = (course) => new Set(rows.filter((row) => row.course === course).map((row) => row.category_slug));

  return (
    <>
      <h1 className="bp-title">Lesson Access</h1>
      {saved && <p className="bp-alert bp-alert-ok" role="status">Saved. Students see the change on their next page.</p>}
      {error && <p className="bp-alert bp-alert-error" role="alert">That course was not found.</p>}

      <section className="bp-panel">
        <h2>Every course</h2>
        <form action={setEveryCourseAction} className="bp-inline-form">
          <label className="bp-choice">
            <input type="checkbox" name="every" defaultChecked={every} />
            Every approved student can watch every video series
          </label>
          <button className="btn btn-pink">Save</button>
        </form>
        <p className="bp-muted">
          {every
            ? "This is on, so the choices per course below are not used yet. Turn it off to limit each course to its own series."
            : "Off: each course sees only the series ticked below."}
        </p>
      </section>

      {courses.map((course) => {
        const chosen = of(course.name);
        return (
          <section key={course.name} className="bp-panel">
            <h2>{course.name} <small className="bp-muted">({course.type === "nsdc" ? "NSDC" : "Online"}{course.active ? "" : ", inactive"})</small></h2>
            <form action={saveCourseLessonsAction} className="adm-lessons-form">
              <input type="hidden" name="course" value={course.name} />
              <label className="bp-choice">
                <input type="checkbox" name="all" defaultChecked={chosen.has("*")} /> <strong>All series</strong>
              </label>
              {lessonCategories.map((category) => (
                <label key={category.slug} className="bp-choice">
                  <input type="checkbox" name="category" value={category.slug} defaultChecked={chosen.has(category.slug)} />
                  {category.title} ({category.lessonCount} lessons)
                </label>
              ))}
              <button className="btn btn-pink">Save {course.name}</button>
            </form>
          </section>
        );
      })}
    </>
  );
}
