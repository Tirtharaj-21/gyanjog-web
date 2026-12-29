import Image from "next/image";
function Recognition() {
  return (
    <section className="section recognition" id="recognition">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">OUR CREDENTIALS</span>
          <h2>Recognition and Approvals</h2>
          <p>Our institute's certificate and official recognition.</p>
        </div>

        <div className="recognition-card">
          <div className="recognition-image">
            <Image width={2400} height={1757} sizes="(max-width: 760px) calc(100vw - 80px), 664px" priority
              src="/images/gyanjog-certificate.webp"
              alt="Gyanjog Institute Certificate"
            />
          </div>

          <h3>Institute Certificate</h3>
          <p>Official institute certificate.</p>
        </div>
      </div>
    </section>
  );
}

export default Recognition;
