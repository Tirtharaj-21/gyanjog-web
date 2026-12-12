import Image from "next/image";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { gallery } from "../data/siteData";
import Heading from "./Heading";

function Gallery() {
  const [a, setA] = useState(null);
  const [imagesReady, setImagesReady] = useState(false);

  // Preload all gallery images
  useEffect(() => {
    let cancelled = false;

    const preloadImage = (src) => {
      return new Promise((resolve) => {
        const image = new window.Image();
        let finished = false;

        const finish = (success) => {
          if (finished) return;
          finished = true;
          clearTimeout(timeout);
          resolve(success);
        };

        const timeout = setTimeout(() => {
          console.warn("Image loading timeout:", src);
          finish(image.naturalWidth > 0);
        }, 8000);

        image.onload = async () => {
          try {
            await image.decode();
          } catch {
            // Continue if the browser cannot decode separately
          }

          finish(image.naturalWidth > 0);
        };

        image.onerror = () => {
          console.error("Failed to load image:", src);
          finish(false);
        };

        image.src = src;

        if (image.complete) {
          finish(image.naturalWidth > 0);
        }
      });
    };

    const loadImages = async () => {
      await Promise.all(
        gallery.map((item) => preloadImage(`/images/seminar/${item.image}`)),
      );

      if (!cancelled) {
        setImagesReady(true);
      }
    };

    loadImages();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setA(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Divide images into two rows
  const firstRow = gallery.filter((_, i) => i % 2 === 0);
  const secondRow = gallery.filter((_, i) => i % 2 !== 0);

  // Render an infinite marquee row
  const renderRow = (items, reverse = false) => {
    return (
      <div className={`gallery-marquee-row ${reverse ? "reverse" : ""}`}>
        <div className="gallery-marquee-track">
          {[0, 1].map((group) => (
            <div
              className="gallery-marquee-group"
              key={group}
              aria-hidden={group === 1}
            >
              {items.map((item, i) => (
                <button
                  type="button"
                  className="gallery-marquee-card"
                  key={`${group}-${item.image}`}
                  onClick={() => {
                    if (group === 0) {
                      setA(
                        gallery.findIndex(
                          (galleryItem) => galleryItem.image === item.image,
                        ),
                      );
                    }
                  }}
                  tabIndex={group === 1 ? -1 : 0}
                  aria-label={`Open photo: ${item.title}`}
                >
                  <Image width={1200} height={800} sizes="(max-width: 768px) 100vw, 1200px"
                    src={`/images/seminar/${item.image}`}
                    alt={group === 1 ? "" : item.title}
                    loading="eager"
                    decoding="async"
                    draggable="false"
                  />

                  <div className="gallery-marquee-caption">
                    <span>{item.title}</span>
                    <p>{item.note}</p>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section className="section gallery-section" id="gallery">
      <div className="wrap">
        <Heading
          title="Life at Gyanjog"
          desc="School assemblies, keynotes, workshops and state honours."
        />
      </div>

      <div className="gallery-marquee">
        {imagesReady ? (
          <>
            {renderRow(firstRow)}
            {renderRow(secondRow, true)}
          </>
        ) : (
          <div className="gallery-loading">Loading gallery...</div>
        )}
      </div>

      {/* Lightbox */}
      {a !== null && gallery[a] && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setA(null)}
        >
          <button
            type="button"
            aria-label="Close photo"
            onClick={() => setA(null)}
          >
            <X />
          </button>

          <Image width={1200} height={800} sizes="(max-width: 768px) 100vw, 1200px"
            src={`/images/seminar/${gallery[a].image}`}
            alt={gallery[a].title}
            onClick={(e) => e.stopPropagation()}
          />

          <p>{gallery[a].note}</p>
        </div>
      )}
    </section>
  );
}

export default Gallery;
