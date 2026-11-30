import React from "react";
import Videos from "../components/Videos";
import SEO from "../components/SEO";

export default function VideosPage() {
  return (
    <main>
      <SEO
        title="Videos and Lectures | Gyanjog Group"
        description="Watch educational videos, lectures, seminars and learning sessions from Gyanjog."
        path="/videos"
      />

      <Videos />
    </main>
  );
}
