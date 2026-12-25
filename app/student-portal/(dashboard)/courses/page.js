import Link from "next/link";
import { BookOpen, ChevronRight, Clock, Hash, MessageSquareText } from "lucide-react";
import { getCourseLessonAccess, getEnrolments } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";
import { lessonCategories } from "@/src/data/lessonVideos";
import { getStudentCourse } from "@/src/data/studentCourses";

export const metadata = { title: "My Courses | Gyanjog Student Portal" };

// The courses the student is approved for, with their duration and recorded lessons. Lessons are
// chosen per course by Head Office (Lesson Access); every lesson page checks this again.
export default async function Page({ searchParams }) {
  const student = await requireStudent();
  const enrolments = await getEnrolments(student);
  const access = await getCourseLessonAccess(student);
  const { course: slug } = await searchParams;
  // ?course=<slug>: a course chosen on the website. If the student is not enrolled in it, say so.
  const asked = typeof slug === "string" ? getStudentCourse(slug) : null;
  const notEnrolled = asked && !enrolments.some((e) => asked.dbNames.includes(e.courseName));

  return (
    <>
      <h1 className="bp-title">My Courses</h1>
      {notEnrolled && (
        <div className="bp-alert bp-alert-error sp-not-enrolled" role="alert">
          <p><strong>You are not enrolled in this course</strong> ({asked.title}).</p>
          <Link href={`/contact?course=${encodeURIComponent(asked.slug)}#contact`} className="btn btn-pink">
            <MessageSquareText size={18} aria-hidden="true" /> Enquire Now
          </Link>
        </div>
      )}

      <ul className="sp-cards">
        {enrolments.map((enrolment) => {
          const allowed = access[enrolment.courseName];
          const categories = lessonCategories.filter(({ slug: s }) => allowed === "*" || allowed?.has(s));
          return (
            <li key={enrolment.id} className="sp-card">
              <div className="sp-card-head">
                <h2>{enrolment.course}</h2>
                <BookOpen className="sp-card-icon" size={24} aria-hidden="true" />
              </div>
              <p className="sp-meta"><Hash size={16} aria-hidden="true" /> {enrolment.studentId || "Registration number not assigned"}</p>
              <p className="sp-meta"><Clock size={16} aria-hidden="true" /> {enrolment.duration || "Duration: ask your branch"}</p>
              {enrolment.branch && <p className="bp-muted">Study centre: {enrolment.branch}</p>}
              <h3>Recorded lessons</h3>
              {categories.length ? (
                <ul className="sp-list">
                  {categories.map((category) => (
                    <li key={category.slug}>
                      <Link href={`/student-portal/videos/${category.slug}`} className="bp-link">
                        {category.title} ({category.lessonCount} lessons) <ChevronRight size={16} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="bp-muted">No recorded lessons have been added for this course yet.</p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
