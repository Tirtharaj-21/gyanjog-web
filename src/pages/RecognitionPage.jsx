import React from "react";
import Recognition from "../components/Recognition";
import SEO from "../components/SEO";

export default function RecognitionPage() {
  return (
    <main>
      <SEO
        title="Recognition and Approvals | Gyanjog Group"
        description="Explore Gyanjog Institute's certificates and official recognition."
        path="/recognition"
      />

      <Recognition />
    </main>
  );
}
