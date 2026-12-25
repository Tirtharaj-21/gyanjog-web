import { Award, Download, Eye } from "lucide-react";
import { getEnrolments } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";

export const metadata = { title: "Certificate | Gyanjog Student Portal" };

export default async function Page() {
  const student = await requireStudent();
  const enrolments = await getEnrolments(student);

  return (
    <>
      <h1 className="bp-title">Certificate</h1>
      <ul className="sp-cards">
        {enrolments.map((enrolment) => {
          const file = `/student-portal/files?enrolment=${enrolment.id}&doc=certificate`;
          return (
            <li key={enrolment.id} className="sp-card">
              <div className="sp-card-head">
                <h2>{enrolment.course}</h2>
                <Award size={22} aria-hidden="true" className="sp-card-icon" />
              </div>
              <p className="bp-muted">Student ID {enrolment.studentId || "not assigned"}</p>
              {enrolment.hasCertificate ? (
                <div className="sp-actions">
                  <a href={file} target="_blank" rel="noreferrer" className="btn btn-pink">
                    <Eye size={16} aria-hidden="true" />
                    View certificate
                  </a>
                  <a href={`${file}&download=1`} className="btn sp-btn-outline">
                    <Download size={16} aria-hidden="true" />
                    Download
                  </a>
                </div>
              ) : (
                <p className="sp-empty">
                  Your certificate is not available yet. It appears here once Head Office uploads it.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
