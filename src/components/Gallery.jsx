import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { gallery } from "../data/siteData";
import { galleryPlaceholders } from "../data/galleryPlaceholders";
import Heading from "./Heading";

// Real card widths (styles/global.css: .gallery-marquee-card), so each card downloads a
// thumbnail of its own size instead of a full-width photo.
const CARD_SIZES = "(max-width: 600px) 220px, (max-width: 1024px) 270px, 340px";

function Gallery() {
  const [a, setA] = useState(null);
  // The photos start loading when the gallery is close to the screen. Until then (and while each
  // photo loads) every card shows a tiny blurred preview, so the moving rows never show empty cards.
  const [near, setNear] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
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
              {items.map((item) => (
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
                  style={{
                    backgroundImage: `url(${galleryPlaceholders[item.image]})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  {near && (
                    // The second copy of each row uses the same file, so it is downloaded once.
                    <Image
                      width={1200}
                      height={800}
                      sizes={CARD_SIZES}
                      src={`/images/seminar/${item.image}`}
                      alt={group === 1 ? "" : item.title}
                      loading="eager"
                      decoding="async"
                      draggable="false"
                      placeholder="blur"
                      blurDataURL={galleryPlaceholders[item.image]}
                    />
                  )}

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
    <section className="section gallery-section" id="gallery" ref={sectionRef}>
      <div className="wrap">
        <Heading
          title="Life at Gyanjog"
          desc="School assemblies, keynotes, workshops and state honours."
        />
      </div>

      <div className="gallery-marquee">
        {renderRow(firstRow)}
        {renderRow(secondRow, true)}
      </div>

      {/* Lightbox: the large version is downloaded only when a photo is opened. */}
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

          <Image
            width={1200}
            height={800}
            sizes="(max-width: 1200px) 100vw, 1200px"
            src={`/images/seminar/${gallery[a].image}`}
            alt={gallery[a].title}
            loading="eager"
            placeholder="blur"
            blurDataURL={galleryPlaceholders[gallery[a].image]}
            onClick={(e) => e.stopPropagation()}
          />

          <p>{gallery[a].note}</p>
        </div>
      )}
    </section>
  );
}

export default Gallery;
