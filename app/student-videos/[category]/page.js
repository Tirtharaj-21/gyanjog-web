import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { getLessonCategory, getLessons, lessonCategories } from "@/src/data/lessonVideos";
import "@/styles/lessons.css";

// Only the categories listed below exist; anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return lessonCategories.map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({ params }) {
  const category = getLessonCategory((await params).category);
  if (!category) notFound();
  return {
    title: `${category.title} | Student Video Lessons`,
    description: `${category.title}: ${category.lessonCount} recorded video lessons for Gyanjog students.`,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }) {
  const category = getLessonCategory((await params).category);
  if (!category) notFound();

  return (
    <main className="section lessons">
      <div className="wrap">
        <Link href="/student-videos" className="lessons-back">
          <ArrowLeft size={17} />
          All topics
        </Link>
        <h1>{category.title}</h1>
        <p className="lessons-intro">{category.lessonCount} lessons</p>

        <ol className="lessons-grid">
          {getLessons(category).map((lesson) => (
            <li key={lesson}>
              <Link href={`/student-videos/${category.slug}/${lesson}`} className="lessons-card">
                <span className="lessons-number"><Play size={18} aria-hidden="true" /></span>
                <span className="lessons-card-text">
                  <strong>Lesson {lesson}</strong>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
