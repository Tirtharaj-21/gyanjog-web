import { Link } from "@/lib/router-compat";
import { ArrowUpRight, GraduationCap } from "lucide-react";
import { Reveal } from "./motion/Motion";
import Heading from "./Heading";
import CourseActions from "./CourseActions";

// courses: the visible government course cards (lib/portal/course-visibility.js); hidden courses
// are left out on the server.
function Govt({ courses = [] }) {
  return (
    <section className="section" id="govt-courses">
      <div className="wrap">
        <Heading
          title="Government recognised courses"
          // desc="Programmes certified by Genius Mind Brain Development Academy, with field exposure at our associate schools."
        />
        <div className="govt-grid">
          {courses.map((c, i) => (
            <Reveal as="article" key={c.title} delay={(i % 2) * 100} data-glow>
              <Link
                to={`/courses/government/${c.slug}`}
                className="govt-card-link"
              >
                <span className="pill">{c.tag}</span>
                <h3>{c.title}</h3>
                <p className="sub">{c.sub}</p>
                <p>{c.desc}</p>
                <ul>
                  {c.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="foot">
                  <small>{c.meta}</small>
                  <div className="course-actions">
                    {/* <Link
                    to={`/courses/government/${c.slug}`}
                    className="course-details-link"
                  >
                    View Details <ArrowUpRight size={14} />
                  </Link> */}
                    <span className="course-details-link">
                      View Details <ArrowUpRight size={14} />
                    </span>

                    {/* <a href="#contact">
                    Enquire <ArrowUpRight size={14} />
                  </a> */}
                  </div>
                </div>
              </Link>
              {/* Outside the card link, so the buttons are not links inside a link. */}
              <CourseActions slug={c.slug} title={c.title} />
            </Reveal>
          ))}
        </div>
        <p className="partners">
          <GraduationCap size={18} /> Associate schools: Vivekananda
          Institution, Saharah Ramala Pal Vidyapith, Assembly of God Church
          School, Zilla Public School, Royal International School, St. Merry
          School, and three Vikramshila Academy branches.
        </p>
      </div>
    </section>
  );
}

export default Govt;
