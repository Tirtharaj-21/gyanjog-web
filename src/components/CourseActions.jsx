import { LogIn, MessageSquareText } from "lucide-react";
import { Link } from "@/lib/router-compat";
import "@/styles/course-cta.css";

// Student Login and Enquire Now buttons shown on every course card. Students do not register
// themselves: admissions are made by a branch. Student Login keeps the chosen course; Enquire Now
// opens the contact page's enquiry form with the course filled in.
export default function CourseActions({ slug, title }) {
  return (
    <div className="course-cta">
      <Link
        to={`/student-portal/login?course=${encodeURIComponent(slug)}`}
        className="course-cta-login"
        aria-label={`Student login for ${title}`}
      >
        <LogIn size={16} aria-hidden="true" />
        Student Login
      </Link>
      <Link
        to={`/contact?course=${encodeURIComponent(slug)}#contact`}
        className="course-cta-enquiry"
        aria-label={`Enquire now about ${title}`}
      >
        <MessageSquareText size={16} aria-hidden="true" />
        Enquire Now
      </Link>
    </div>
  );
}
