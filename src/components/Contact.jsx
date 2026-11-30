import { useState } from "react";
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

function Contact() {
  const [sent, setSent] = useState(false);

  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    course: "",
    message: "",
  });

  const up = (e) => {
    setF({ ...f, [e.target.name]: e.target.value });
  };

  const submit = (e) => {
    e.preventDefault();

    const name = f.name.trim();
    const email = f.email.trim();
    const phone = f.phone.trim();
    const course = f.course.trim();
    const message = f.message.trim();

    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nCourse: ${course}\nMessage: ${message}`,
    );

    const subject = encodeURIComponent("Gyanjog Admission Enquiry");

    const mailtoLink = `mailto:admin@gyanjog.org?subject=${subject}&body=${body}`;

    setSent(true);
    window.location.href = mailtoLink;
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
                  Your email application should open. Please press Send to
                  complete your enquiry. If it doesn't open, email
                  admin@gyanjog.org directly.
                </p>
              )}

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

                  <select name="course" value={f.course} onChange={up}>
                    <option value="">Choose a course</option>

                    {[...courses, ...govtCourses].map((c) => (
                      <option key={c.title} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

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

              <button className="contact-submit" type="submit">
                Send Admission Enquiry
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
