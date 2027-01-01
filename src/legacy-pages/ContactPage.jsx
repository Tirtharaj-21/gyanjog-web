"use client";

import Contact from "../components/Contact";

export default function ContactPage({ courses }) {
  return (
    <main>
      <h1 className="seo-visually-hidden">Contact Gyanjog Group</h1>
<Contact courses={courses} />
    </main>
  );
}
