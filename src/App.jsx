import React from "react";
import { Routes, Route } from "react-router-dom";
import { MessageCircle } from "lucide-react";

import { Progress, useGlow } from "./components/motion/Motion";

import IntroAnimation from "./components/IntroAnimation";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";

// Existing pages
import Home from "./pages/Home";
import ChairmanPage from "./pages/ChairmanPage";
import GyanjogPage from "./pages/GyanjogPage";
import CoursesPage from "./pages/CoursesPage";
import GovernmentCoursesPage from "./pages/GovernmentCoursesPage";
import ProfessionalCoursesPage from "./pages/ProfessionalCoursesPage";
import GovernmentCourseDetailsPage from "./pages/GovernmentCourseDetailsPage";
import ProfessionalCourseDetailsPage from "./pages/ProfessionalCourseDetailsPage";
import BranchDetailsPage from "./pages/BranchDetailsPage";

// New pages
import RecognitionPage from "./pages/RecognitionPage";
import VideosPage from "./pages/VideosPage";
import BranchesPage from "./pages/BranchesPage";
import TeamPage from "./pages/TeamPage";
import GalleryPage from "./pages/GalleryPage";
import ContactPage from "./pages/ContactPage";

export default function App() {
  useGlow();

  return (
    <>
      <ScrollToTop />
      <IntroAnimation />
      <Progress />

      <Header />

      <Routes>
        {/* Main pages */}
        <Route path="/" element={<Home />} />
        <Route path="/chairman" element={<ChairmanPage />} />
        <Route path="/about-gyanjog" element={<GyanjogPage />} />
        <Route path="/recognition" element={<RecognitionPage />} />

        {/* Courses */}
        <Route path="/courses" element={<CoursesPage />} />

        <Route path="/courses/government" element={<GovernmentCoursesPage />} />

        <Route
          path="/courses/government/:courseSlug"
          element={<GovernmentCourseDetailsPage />}
        />

        <Route
          path="/courses/professional"
          element={<ProfessionalCoursesPage />}
        />

        <Route
          path="/courses/professional/:slug"
          element={<ProfessionalCourseDetailsPage />}
        />

        {/* Other pages */}
        <Route path="/videos" element={<VideosPage />} />
        <Route path="/branches" element={<BranchesPage />} />
        <Route path="/branches/:slug" element={<BranchDetailsPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Routes>

      <Footer />

      <a
        className="wa"
        href="https://wa.me/916289062507"
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle />
      </a>
    </>
  );
}
