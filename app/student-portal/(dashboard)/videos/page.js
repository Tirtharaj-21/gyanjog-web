import Link from "next/link";
import { ChevronRight, MessageSquareText } from "lucide-react";
import { getLessonAccess } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";
import { lessonCategories } from "@/src/data/lessonVideos";
import "@/styles/lessons.css";

export const metadata = { title: "Recorded Videos | Gyanjog Student Portal" };

export default async function Page({ searchParams }) {
  const student = await requireStudent();
  const canWatch = await getLessonAccess(student);
  const categories = lessonCategories.filter(({ slug }) => canWatch(slug));
  const { denied } = await searchParams;

  return (
    <div className="lessons sp-lessons">
      <h1 className="bp-title">Recorded Videos</h1>
      {denied && (
        <div className="bp-alert bp-alert-error sp-not-enrolled" role="alert">
          <p><strong>You are not enrolled in this course.</strong> That video series is not part of your course.</p>
          <Link href="/contact#contact" className="btn btn-pink">
            <MessageSquareText size={18} aria-hidden="true" /> Enquire Now
          </Link>
        </div>
      )}

      {categories.length ? (
        <>
          <p className="lessons-intro">Choose a topic to start watching.</p>
          <ol className="lessons-grid">
            {categories.map(({ slug, title, lessonCount }, index) => (
              <li key={slug}>
                <Link href={`/student-portal/videos/${slug}`} className="lessons-card">
                  <span className="lessons-number">{index + 1}</span>
                  <span className="lessons-card-text">
                    <strong>{title}</strong>
                    <small>{lessonCount} lessons</small>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="sp-empty">No recorded videos are available for your course yet.</p>
      )}
    </div>
  );
}
