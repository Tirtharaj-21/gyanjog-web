import Link from "next/link";

export default function VideoNotFound() {
  return (
    <main className="section">
      <div className="wrap">
        <h1>Video Not Found</h1>
        <p>This video does not exist or has been removed. Please check the link you were given.</p>
        <br />
        <Link href="/videos" className="btn btn-pink">Browse videos</Link>
      </div>
    </main>
  );
}
