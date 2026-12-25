"use client";

import { useState } from "react";

// The admission photograph, served by /student-portal/files after the session check.
// Falls back to the student's initials when there is no photo or it cannot be loaded.
export default function StudentPhoto({ src, name, initials }) {
  const [failed, setFailed] = useState(!src);
  if (failed) return <span aria-hidden="true">{initials}</span>;
  return (
    // A plain <img>: the file is private, so it must not go through the public image optimiser.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={`${name}, admission photograph`} onError={() => setFailed(true)} />
  );
}
