import React from "react";
import Branches from "../components/Branches";
import SEO from "../components/SEO";

export default function BranchesPage() {
  return (
    <main>
      <SEO
        title="Our Branches | Gyanjog Group"
        description="Find Gyanjog study centres and branches across West Bengal."
        path="/branches"
      />

      <Branches />
    </main>
  );
}
