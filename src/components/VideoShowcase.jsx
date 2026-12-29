function VideoShowcase() {
  return (
    <section className="video-showcase section">
      <div className="wrap">
        <div className="video-showcase-content">
          <span className="video-showcase-label">LIFE AT GYANJOG</span>

          <h2>Gyanjog in Action</h2>

          <p>
            Discover our seminars, professional training programmes, expert
            sessions and the people who make Gyanjog meaningful.
          </p>
        </div>

        <div className="video-showcase-player">
          {/* preload="none": nothing but the poster is downloaded until the
              visitor presses play. */}
          <video
            controls
            loop
            playsInline
            preload="none"
            poster="/videos/gyanjog-video-poster.webp"
            width={1024}
            height={576}
            aria-label="Gyanjog events and activities"
          >
            <source src="/videos/gyanjog_video.mp4" type="video/mp4" />
            Your browser does not support HTML video.
          </video>
        </div>
      </div>
    </section>
  );
}

export default VideoShowcase;
