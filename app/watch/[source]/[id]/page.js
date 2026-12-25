import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock } from "lucide-react";
import { createMetadata } from "@/lib/seo";
import { getVideo } from "@/lib/videos";
import "@/styles/watch.css";

// Render each video on first request and cache it for 5 minutes. Besides saving
// database connections, this makes missing videos return a real 404 status:
// uncached pages stream behind app/loading.js and would always start with 200.
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { source, id } = await params;
  const video = await getVideo(source, id);
  if (!video) return { title: "Video Not Found | Gyanjog Group" };
  return {
    ...createMetadata({
      title: `${video.title} | Gyanjog Group`,
      description: [video.title, video.category]
        .filter((text, index, all) => text && all.indexOf(text) === index)
        .join(" – "),
      path: `/watch/${source}/${id}`,
      image: video.image,
    }),
    // Shared by direct link only; keep class recordings out of search results.
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }) {
  const { source, id } = await params;
  const video = await getVideo(source, id);
  if (!video) notFound();
  const { title, category, date, time, player } = video;

  return (
    <main className="section dark watch">
      <div className="wrap">
        <Link href="/videos" className="back-link back-link-light">
          <ArrowLeft size={17} />
          All videos
        </Link>

        <div className="watch-player">
          {player ? (
            <iframe
              src={player.embedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <div className="watch-unavailable">
              <h2>This video is unavailable</h2>
              <p>It cannot be played here right now. Please contact us for help.</p>
              <Link href="/contact" className="btn btn-gold">Contact us</Link>
            </div>
          )}
        </div>

        {category && category !== title && <p className="watch-category">{category}</p>}
        <h1>{title}</h1>

        {(date || time) && (
          <p className="watch-meta">
            {date && <span><CalendarDays size={17} />{date}</span>}
            {time && <span><Clock size={17} />{time}</span>}
          </p>
        )}

        {player && (
          <p className="watch-help">
            Video not playing?{" "}
            <a href={player.watchUrl} target="_blank" rel="noreferrer">
              Watch on YouTube <ArrowUpRight size={15} />
            </a>
          </p>
        )}
      </div>
    </main>
  );
}
