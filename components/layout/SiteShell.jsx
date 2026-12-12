"use client";

import { MessageCircle } from "lucide-react";
import Header from "@/src/components/Header";
import Footer from "@/src/components/Footer";
import IntroAnimation from "@/src/components/IntroAnimation";
import ScrollToTop from "@/src/components/ScrollToTop";
import { Progress, useGlow } from "@/src/components/motion/Motion";

export default function SiteShell({ children }) {
  useGlow();
  return (
    <>
      <ScrollToTop />
      <IntroAnimation />
      <Progress />
      <Header />
      {children}
      <Footer />
      <a className="wa" href="https://wa.me/916289062507" target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
        <MessageCircle />
      </a>
    </>
  );
}
