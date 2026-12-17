import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  getLessonCategory,
  getLessons,
  getLessonVideoUrl,
  lessonCategories,
  parseLessonNumber,
} from "@/src/data/lessonVideos";
import "@/styles/lessons.css";

// Only the lessons listed below exist; anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return lessonCategories.flatMap((category) =>
    getLessons(category).map((lesson) => ({ category: category.slug, lesson: String(lesson) })),
  );
}

async function getLesson(params) {
  const { category: slug, lesson: value } = await params;
  const category = getLessonCategory(slug);
  const lesson = category && parseLessonNumber(category, value);
  if (!lesson) notFound();
  return { category, lesson };
}

export async function generateMetadata({ params }) {
  const { category, lesson } = await getLesson(params);
  return {
    title: `Lesson ${lesson} – ${category.title} | Student Video Lessons`,
    description: `${category.title}, lesson ${lesson} of ${category.lessonCount}.`,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }) {
  const { category, lesson } = await getLesson(params);
  const src = getLessonVideoUrl(category, lesson);
  const categoryPath = `/student-videos/${category.slug}`;

  return (
    <main className="section lessons">
      <div className="wrap lessons-watch">
        <Link href={categoryPath} className="lessons-back">
          <ArrowLeft size={17} />
          {category.title}
        </Link>
        <h1>Lesson {lesson}</h1>

        <div className="lessons-player">
          {src ? (
            // key resets the player when moving between lessons.
            <video
              key={src}
              src={src}
              controls
              playsInline
              preload="metadata"
              controlsList="nodownload"
              aria-label={`${category.title}, lesson ${lesson}`}
            />
          ) : (
            <div className="lessons-unavailable">
              <h2>This video is not available yet</h2>
              <p>Please try again later.</p>
            </div>
          )}
        </div>

        {src && (
          <p className="lessons-help">
            Video not playing?{" "}
            <a href={src} target="_blank" rel="noreferrer">Open it directly</a>
          </p>
        )}

        <nav aria-label="Lessons">
          <div className="lessons-steps">
            {lesson > 1 && (
              <Link href={`${categoryPath}/${lesson - 1}`} className="btn lessons-previous">
                <ArrowLeft size={18} />
                Previous
              </Link>
            )}
            {lesson < category.lessonCount && (
              <Link href={`${categoryPath}/${lesson + 1}`} className="btn btn-pink lessons-next">
                Next
                <ArrowRight size={18} />
              </Link>
            )}
          </div>

          <ol className="lessons-jump">
            {getLessons(category).map((number) => (
              <li key={number}>
                <Link
                  href={`${categoryPath}/${number}`}
                  aria-label={`Lesson ${number}`}
                  aria-current={number === lesson ? "page" : undefined}
                >
                  {number}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </main>
  );
}
