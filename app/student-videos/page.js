import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { lessonCategories } from "@/src/data/lessonVideos";
import "@/styles/lessons.css";

export const metadata = {
  title: "Student Video Lessons | Gyanjog Group",
  description: "Recorded video lessons for Gyanjog students.",
  // Shared by direct link only; keep out of search results.
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main className="section lessons">
      <div className="wrap">
        <h1>Student Video Lessons</h1>
        <p className="lessons-intro">Choose a topic to start watching.</p>

        <ol className="lessons-grid">
          {lessonCategories.map(({ slug, title, lessonCount }, index) => (
            <li key={slug}>
              <Link href={`/student-videos/${slug}`} className="lessons-card">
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
      </div>
    </main>
  );
}
