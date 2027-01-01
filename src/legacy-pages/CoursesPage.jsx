"use client";

import { Link } from "@/lib/router-compat";
import { LogIn } from "lucide-react";
import Heading from "../components/Heading";
import Govt from "../components/Govt";
import Courses from "../components/Courses";
import "@/styles/course-cta.css";

// government, professional: the visible course cards (app/courses/page.js reads them on the
// server; hidden courses are never sent to the browser). A category with no visible course is
// not shown.
export default function CoursesPage({ government = [], professional = [] }) {
  const none = government.length === 0 && professional.length === 0;
  return (
    <main className="courses-subpage">
      <h1 className="seo-visually-hidden">Our Courses</h1>
      <section className="section courses-intro">
        <div className="wrap">
          <Heading
            title="Explore Our Courses"
            desc={
              none
                ? "Course details are not available right now. Please call or WhatsApp us on +91-6289062507."
                : "Choose the right learning path to develop your knowledge, skills and professional career."
            }
          />
          {/* Students of every course, including courses no longer listed here, sign in here. */}
          {/* <div className="course-cta courses-login">
            <Link to="/student-portal/login" className="course-cta-login">
              <LogIn size={16} aria-hidden="true" />
              Existing Student Login
            </Link>
          </div> */}
        </div>
      </section>
      {government.length > 0 && <Govt courses={government} />}
      {professional.length > 0 && <Courses courses={professional} />}
    </main>
  );
}
