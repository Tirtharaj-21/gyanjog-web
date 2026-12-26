import { useState, useSyncExternalStore } from "react";
import {
  ArrowUpRight,
  Phone,
  MapPin,
  Mail,
  MessageCircle,
  ShieldCheck,
  Check,
  Clock,
  ExternalLink,
} from "lucide-react";

import { courses, govtCourses } from "../data/siteData";
import { courseSlug } from "../data/studentCourses";
import { submitEnquiry } from "@/lib/enquiry-actions";
import "@/styles/course-cta.css";

const ALL_COURSES = [...courses, ...govtCourses];
const noSubscription = () => () => {};

// Course title for a ?course=<slug> address, as used by the Course Enquiry buttons.
const courseFromSlug = (slug) =>
  ALL_COURSES.find((c) => (c.slug || courseSlug(c.title)) === slug)?.title ?? "";

function Contact() {
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    course: null,
    subject: "",
    message: "",
  });

  // The course chosen with a Course Enquiry button (?course=<slug>). Empty while rendering on
  // the server; the visitor's own choice in the list always wins.
  const linkedCourse = useSyncExternalStore(
    noSubscription,
    () => courseFromSlug(new URLSearchParams(window.location.search).get("course")),
    () => "",
  );
  const course = f.course ?? linkedCourse;

  const up = (e) => {
    setF({ ...f, [e.target.name]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    setSent("");

    const website = e.currentTarget.elements.website?.value ?? "";
    const result = await submitEnquiry({ ...f, course, website }).catch(() => ({
      error: "Your enquiry could not be sent right now. Please call or WhatsApp us, or try again later.",
    }));
    setSending(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    setSent(result.course || "our courses");
    setF({ name: "", email: "", phone: "", course: "", subject: "", message: "" });
  };

  return (
    <section className="section contact" id="contact">
      <div className="wrap">
        {/* PAGE HEADING */}
        <div className="contact-heading">
          <h2>
            Contact <span>Gyanjog</span>
          </h2>

          <p>
            Have questions about our courses, admissions or institutional
            collaborations? Our academic team is here to help.
          </p>
        </div>

        {/* 01. QUICK CONTACT DETAILS */}
        <div className="contact-quick-section">
          <div className="contact-section-heading">
            <span>GET IN TOUCH</span>
            <h3>Connect With Our Team</h3>
            <p>Choose your preferred way to contact us.</p>
          </div>

          <div className="contact-quick-grid">
            <a href="tel:+916289062507" className="contact-quick-card">
              <span className="quick-icon">
                <Phone size={23} />
              </span>

              <div>
                <small>CALL US</small>
                <h4>+91-6289062507</h4>
                <p>Speak with our academic team</p>
              </div>

              <ArrowUpRight className="quick-arrow" size={19} />
            </a>

            <a href="mailto:admin@gyanjog.org" className="contact-quick-card">
              <span className="quick-icon">
                <Mail size={23} />
              </span>

              <div>
                <small>EMAIL US</small>
                <h4>admin@gyanjog.org</h4>
                <p>Send your academic enquiries</p>
              </div>

              <ArrowUpRight className="quick-arrow" size={19} />
            </a>

            <a
              href="https://wa.me/916289062507"
              target="_blank"
              rel="noreferrer"
              className="contact-quick-card"
            >
              <span className="quick-icon whatsapp-icon">
                <MessageCircle size={23} />
              </span>

              <div>
                <small>WHATSAPP</small>
                <h4>Chat With Us</h4>
                <p>Get assistance directly</p>
              </div>

              <ArrowUpRight className="quick-arrow" size={19} />
            </a>
          </div>
        </div>

        {/* 02. DIRECT ACADEMIC ENQUIRY */}
        <div className="contact-grid">
          <div className="contact-form-card">
            <div className="contact-kicker">FAST-TRACK ADMISSION DESK</div>

            <h3>Direct Academic Enquiry</h3>

            <p className="contact-description">
              Fill out this form to receive the official syllabus, batch
              schedule and fee details.
            </p>

            <div className="response-badge">
              <span></span>
              Academic Enquiry Desk
            </div>

            <div className="contact-divider"></div>

            <form onSubmit={submit}>
              {sent && (
                <p className="ok" role="status">
                  <Check size={16} />
                  Thank you! Your enquiry about {sent} has been received. Our
                  team will contact you soon.
                </p>
              )}

              {error && (
                <p className="enquiry-error" role="alert">
                  {error}
                </p>
              )}

              {/* Left empty by people; catches simple spam bots. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="enquiry-trap"
              />

              <div className="row">
                <label>
                  <span className="field-label">
                    Full Name <span className="required">*</span>
                  </span>

                  <input
                    required
                    name="name"
                    value={f.name}
                    onChange={up}
                    placeholder="Enter your full name"
                    autoComplete="name"
                  />
                </label>

                <label>
                  <span className="field-label">
                    Email Address <span className="required">*</span>
                  </span>

                  <input
                    required
                    type="email"
                    name="email"
                    value={f.email}
                    onChange={up}
                    placeholder="Enter your email"
                    autoComplete="email"
                  />
                </label>
              </div>

              <div className="row">
                <label>
                  <span className="field-label">
                    Mobile / WhatsApp Number
                    <span className="required">*</span>
                  </span>

                  <input
                    required
                    type="tel"
                    name="phone"
                    value={f.phone}
                    onChange={(e) => {
                      const value = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10);

                      setF((prev) => ({
                        ...prev,
                        phone: value,
                      }));
                    }}
                    placeholder="Enter 10-digit mobile number"
                    maxLength={10}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    pattern="[6-9][0-9]{9}"
                    title="Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9"
                  />
                </label>

                <label>
                  <span className="field-label">Course of Interest</span>

                  <select name="course" value={course} onChange={up}>
                    <option value="">Choose a course</option>

                    {ALL_COURSES.map((c) => (
                      <option key={c.title} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                <span className="field-label">
                  Subject
                  <span className="optional"> (Optional)</span>
                </span>

                <input
                  name="subject"
                  value={f.subject}
                  onChange={up}
                  maxLength={150}
                  placeholder="What is your enquiry about?"
                />
              </label>

              <label>
                <span className="field-label">
                  Your Message / Questions
                  <span className="optional"> (Optional)</span>
                </span>

                <textarea
                  name="message"
                  rows="4"
                  value={f.message}
                  onChange={up}
                  placeholder="Write your questions or requirements here..."
                />
              </label>

              <button className="contact-submit" type="submit" disabled={sending}>
                {sending ? "Sending…" : "Send Admission Enquiry"}
                <ArrowUpRight size={20} />
              </button>

              <small className="confidential">
                <ShieldCheck size={16} />
                Your information is handled confidentially.
              </small>
            </form>
          </div>
        </div>

        {/* 03. INDIA HEADQUARTERS */}
        <div className="contact-information">
          <div className="contact-section-heading">
            <span>OUR LOCATION</span>
            <h3>Headquarters & Registered Office</h3>
            <p>Visit our registered campus in West Bengal, India.</p>
          </div>

          <div className="office-card">
            <div className="office-top">
              <span className="office-badge india-badge">
                IN &nbsp; HEADQUARTERS • INDIA
              </span>

              <span className="campus-label">Registered Campus</span>
            </div>

            <h3>Corporate & Registered Office</h3>

            <p className="office-description">
              Genius Mind Brain Development Academy • Gyanjog Group
            </p>

            <div className="office-detail">
              <span className="detail-icon blue-icon">
                <MapPin size={21} />
              </span>

              <div>
                <small>CAMPUS ADDRESS</small>

                <p>Bagnan, Library More, Howrah – 711303, West Bengal, India</p>

                <a
                  href="https://www.google.com/maps/search/?api=1&query=Bagnan+Library+More+Howrah+711303"
                  target="_blank"
                  rel="noreferrer"
                  className="map-link"
                >
                  View on Google Maps
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>

            <div className="office-contact-row">
              <a href="tel:+916289062507" className="office-contact-item">
                <span className="detail-icon blue-icon">
                  <Phone size={19} />
                </span>

                <span>
                  <small>OFFICIAL PHONE</small>
                  <strong>+91-6289062507</strong>
                </span>
              </a>

              <a
                href="mailto:admin@gyanjog.org"
                className="office-contact-item"
              >
                <span className="detail-icon yellow-icon">
                  <Mail size={19} />
                </span>

                <span>
                  <small>EMAIL ENQUIRIES</small>
                  <strong>admin@gyanjog.org</strong>
                </span>
              </a>
            </div>
          </div>

          {/* 04. BANGLADESH INTERNATIONAL CHAPTER */}
          <div className="contact-section-heading international-heading">
            <span>INTERNATIONAL PRESENCE</span>
            <h3>International Chapter</h3>
            <p>Bangladesh liaison and international enquiries.</p>
          </div>

          <div className="office-card">
            <div className="office-top">
              <span className="office-badge bd-badge">
                BD &nbsp; INTERNATIONAL CHAPTER
              </span>

              <span className="campus-label">Dhaka Liaison</span>
            </div>

            <h3>International Chapter (Bangladesh)</h3>

            <p className="office-description">
              Dhaka Liaison Centre • Cross-border admissions and counseling
            </p>

            <div className="office-detail">
              <span className="detail-icon blue-icon">
                <MapPin size={21} />
              </span>

              <div>
                <small>LIAISON OFFICE</small>
                <p>Dhaka Liaison Centre, Dhaka, Bangladesh</p>
              </div>
            </div>

            <div className="officer-divider"></div>

            <small className="officer-heading">
              AUTHORIZED CHAPTER OFFICERS
            </small>

            <div className="officer-grid">
              <div className="officer">
                <span>AK</span>

                <div>
                  <strong>A K Azad Babu</strong>
                  <small>Chapter Head</small>
                </div>
              </div>

              <div className="officer">
                <span>SA</span>

                <div>
                  <strong>Sumina Akhter Jahan</strong>
                  <small>Relationship Manager</small>
                </div>
              </div>
            </div>
          </div>

          {/* 05. COUNSELING AND ADMISSION HOURS */}
          <div className="admission-hours">
            <div className="hours-heading">
              <span className="hours-icon">
                <Clock size={23} />
              </span>

              <div>
                <small>OFFICE AVAILABILITY</small>
                <h3>Counseling & Admission Hours</h3>
              </div>
            </div>

            <div className="hours-content">
              <div>
                <small>Monday – Saturday</small>
                <strong>10:00 AM – 7:00 PM (IST)</strong>
              </div>

              <div>
                <small>Sunday</small>
                <strong className="appointment">Prior Appointment Only</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Contact;
