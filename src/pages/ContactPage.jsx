import React from "react";
import Contact from "../components/Contact";
import SEO from "../components/SEO";

export default function ContactPage() {
  return (
    <main>
      <SEO
        title="Contact Us | Gyanjog Group"
        description="Contact Gyanjog Group for course information, admissions and educational enquiries."
        path="/contact"
      />

      <Contact />
    </main>
  );
}
