import { ArrowUpRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Reveal } from "./motion/Motion";
import Heading from "./Heading";
import CourseActions from "./CourseActions";

// courses: the visible professional course cards (lib/portal/course-visibility.js); hidden
// courses are left out on the server.
function Courses({ courses = [] }) {
  return (
    <section className="section tint" id="professional-courses">
      <div className="wrap">
        <Heading
          title="Our Courses"
          desc="Explore professional training programmes in psychology, counselling, NLP and personal development."
        />

        <div className="govt-grid">
          {courses.map((c, i) => (
            <Reveal as="article" key={c.title} delay={(i % 2) * 100} data-glow>
              <span className="pill">{c.tag}</span>

              <h3>{c.title}</h3>

              <p className="sub">{c.institute}</p>

              <p>{c.desc}</p>

              <ul>
                {c.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>

              <div className="foot">
                <small>{c.mode}</small>

                <Link
                  to={`/courses/professional/${c.slug}`}
                >
                  View Details
                  <ArrowUpRight size={15} />
                </Link>
              </div>

              <CourseActions slug={c.slug} title={c.title} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Courses;
