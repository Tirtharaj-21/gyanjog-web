import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

function Banner() {
  return (
    <>
      <section id="home" className="mission-banner">
        <div className="mission-overlay">
          <div className="wrap mission-content">
            <span className="mission-label">OUR MISSION</span>

            <h2>
              Building a Better Future Through
              <span> Child Psychology</span>
            </h2>

            <p>
              To equip parents, psychologists, therapists, and teachers with
              essential child psychology knowledge and practical skills to
              support children's healthy growth, behaviour, and emotional
              well-being.
            </p>

            <div className="actions">
              <Link className="btn btn-gold" to="/courses">
                Explore courses <ArrowUpRight size={17} />
              </Link>

              <Link className="btn btn-ghost" to="/contact">
                Talk to an admissions counsellor
              </Link>
            </div>

            <div className="mission-line"></div>
          </div>
        </div>
      </section>
    </>
  );
}

export default Banner;
