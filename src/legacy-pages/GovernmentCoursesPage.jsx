"use client";

import Govt from "../components/Govt";

export default function GovernmentCoursesPage({ courses }) {
  return (
    <main className="courses-subpage">
      <h1 className="seo-visually-hidden">Government Courses</h1>
<Govt courses={courses} />
    </main>
  );
}
