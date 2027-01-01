"use client";

import Courses from "../components/Courses";
import Contact from "../components/Contact";

export default function ProfessionalCoursesPage({ courses, enquiryCourses }) {
  return (
    <main className="courses-subpage">
      <h1 className="seo-visually-hidden">Professional Courses</h1>
<Courses courses={courses} />
      <Contact courses={enquiryCourses} />
    </main>
  );
}
