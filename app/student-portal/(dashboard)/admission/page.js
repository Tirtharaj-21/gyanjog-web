import { Download, Eye } from "lucide-react";
import { getEnrolments } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";

export const metadata = { title: "Admission Form | Gyanjog Student Portal" };

// The filled 4-page admission form of each of the student's own courses: view or download.
export default async function Page() {
  const student = await requireStudent();
  const enrolments = (await getEnrolments(student)).filter((enrolment) => enrolment.hasForm);

  return (
    <>
      <h1 className="bp-title">Admission Form</h1>
      {enrolments.length === 0 ? (
        <p className="sp-empty">
          Your admission was made on the old website, so there is no filled admission form here. Please contact your
          branch if you need a copy.
        </p>
      ) : (
        <ul className="sp-list">
          {enrolments.map((enrolment) => {
            const href = `/student-portal/admission-form?enrolment=${enrolment.id}`;
            return (
              <li key={enrolment.id} className="sp-form-row">
                <span>
                  <strong>{enrolment.course}</strong>
                  <small>Registration No. {enrolment.studentId}</small>
                </span>
                <span className="sp-actions">
                  <a className="btn sp-btn-outline" href={`${href}&view=1`} target="_blank" rel="noreferrer">
                    <Eye size={16} aria-hidden="true" /> View
                  </a>
                  <a className="btn btn-pink" href={href} download>
                    <Download size={16} aria-hidden="true" /> Download PDF
                  </a>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
