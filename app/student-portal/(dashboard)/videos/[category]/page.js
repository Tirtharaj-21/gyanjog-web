import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { getLessonAccess } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";
import { getLessonCategory, getLessons } from "@/src/data/lessonVideos";
import "@/styles/lessons.css";

export async function generateMetadata({ params }) {
  const category = getLessonCategory((await params).category);
  return { title: `${category?.title ?? "Videos"} | Gyanjog Student Portal` };
}

export default async function Page({ params }) {
  const student = await requireStudent();
  const category = getLessonCategory((await params).category);
  if (!category) notFound();
  if (!(await getLessonAccess(student))(category.slug)) redirect("/student-portal/videos?denied=1");

  return (
    <div className="lessons sp-lessons">
      <Link href="/student-portal/videos" className="back-link lessons-back">
        <ArrowLeft size={17} />
        All topics
      </Link>
      <h1>{category.title}</h1>
      <p className="lessons-intro">{category.lessonCount} lessons</p>

      <ol className="lessons-grid">
        {getLessons(category).map((lesson) => (
          <li key={lesson}>
            <Link href={`/student-portal/videos/${category.slug}/${lesson}`} className="lessons-card">
              <span className="lessons-number"><Play size={18} aria-hidden="true" /></span>
              <span className="lessons-card-text">
                <strong>Lesson {lesson}</strong>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
