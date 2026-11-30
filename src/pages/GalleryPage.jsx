import React from "react";
import Gallery from "../components/Gallery";
import SEO from "../components/SEO";

export default function GalleryPage() {
  return (
    <main>
      <SEO
        title="Gallery | Gyanjog Group"
        description="Explore photographs and memorable moments from Gyanjog programmes and activities."
        path="/gallery"
      />

      <Gallery />
    </main>
  );
}
