import Image from "next/image";
import { useState } from "react";
import { Play } from "lucide-react";
import { Reveal } from "./motion/Motion";
import { videos } from "../data/siteData";
import Heading from "./Heading";

function Videos() {
  const [activeVideo, setActiveVideo] = useState(null);
  const [loadedVideo, setLoadedVideo] = useState(null);

  return (
    <section className="section dark" id="videos">
      <div className="wrap">
        <Heading
          light
          title="Watch a class before you enrol"
          desc="Lectures, course reviews and seminar sessions from Chandan Chakraborty and the Gyanjog faculty."
        />

        <div className="video-grid">
          {videos.map(([id, tag, t, d], i) => {
            const isPreviewing = activeVideo === id;

            return (
              <Reveal
                as="a"
                key={id}
                delay={(i % 3) * 100}
                className={`video${isPreviewing ? " is-previewing" : ""}`}
                href={`https://www.youtube.com/watch?v=${id}`}
                target="_blank"
                rel="noreferrer"
                onMouseEnter={() => {
                  setActiveVideo(id);
                  setLoadedVideo(null);
                }}
                onMouseLeave={() => {
                  setActiveVideo(null);
                  setLoadedVideo(null);
                }}
                aria-label={`Watch ${t} on YouTube`}
              >
                <div className="thumb">
                  {/* Original thumbnail */}
                  <Image width={480} height={360} sizes="(max-width: 600px) calc(100vw - 40px), 380px"
                    loading="lazy"
                    src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`}
                    alt=""
                  />

                  {/* Muted video preview */}
                  {isPreviewing && (
                    <iframe
                      key={id}
                      className={`video-preview ${
                        loadedVideo === id ? "is-visible" : ""
                      }`}
                      src={`https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1`}
                      title={`${t} preview`}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      loading="eager"
                      onLoad={() => setLoadedVideo(id)}
                    />
                  )}

                  <span>
                    <Play fill="currentColor" size={22} />
                  </span>
                </div>

                <small>{tag}</small>
                <h3>{t}</h3>
                <p>{d}</p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Videos;
