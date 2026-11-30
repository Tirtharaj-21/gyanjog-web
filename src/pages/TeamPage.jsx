import React from "react";
import Team from "../components/Team";
import SEO from "../components/SEO";

export default function TeamPage() {
  return (
    <main>
      <SEO
        title="Our Team | Gyanjog Group"
        description="Meet the trainers, faculty and team members of Gyanjog Group."
        path="/team"
      />

      <Team />
    </main>
  );
}
