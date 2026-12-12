"use client";

import { Stats, Highlights } from "../components/motion/Motion";

import Banner from "../components/Banner";
import Trust from "../components/Trust";
import Reviews from "../components/Reviews";
import Team from "../components/Team";
import VideoShowcase from "../components/VideoShowcase";

export default function Home() {
  return (
    <main>
      <h1 className="seo-visually-hidden">Gyanjog Group | Psychology, Counselling and Professional Training</h1>
<Banner />
      <Highlights />
      <Trust />
      <Stats />
      <VideoShowcase />
      <Team />
      <Reviews />
    </main>
  );
}
