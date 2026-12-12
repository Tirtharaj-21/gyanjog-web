"use client";
export default function Error({ reset }) {
  return <main className="section"><div className="wrap"><h1>Something went wrong</h1><p>Please try again.</p><button type="button" onClick={() => reset()}>Try again</button></div></main>;
}
