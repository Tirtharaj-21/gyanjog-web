"use client";

import { MessageCircle } from "lucide-react";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import IntroAnimation from "@/src/components/IntroAnimation";
import ScrollToTop from "@/src/components/ScrollToTop";
import { Progress, useGlow } from "@/src/components/motion/Motion";

// footerCourses: the visible courses for the footer (app/layout.js).
export default function SiteShell({ children, footerCourses }) {
  useGlow();
  return (
    <>
      <ScrollToTop />
      <IntroAnimation />
      <Progress />
      <Header />
      {children}
      <Footer courses={footerCourses} />
      <a className="wa" href="https://wa.me/916289062507" target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
        <MessageCircle />
      </a>
    </>
  );
}
