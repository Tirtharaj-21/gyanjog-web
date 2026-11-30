import React from "react";
import { Stats, Highlights } from "../components/motion/Motion";

import Banner from "../components/Banner";
import Trust from "../components/Trust";
import Reviews from "../components/Reviews";
import SEO from "../components/SEO";

export default function Home() {
  return (
    <main>
      <SEO
        title="Gyanjog Group | Psychology, Counselling & Professional Training"
        description="Discover psychology, counselling, mind-science and professional training programmes at Gyanjog Group. Explore our courses, faculty and educational initiatives."
        path="/"
        image="/assets/classroom.jpg"
      />

      <Banner />
      <Highlights />
      <Trust />
      <Stats />
      <Reviews />
    </main>
  );
}
