import { ClipboardCheck } from "lucide-react";
import { getEnrolments } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";

export const metadata = { title: "Result | Gyanjog Student Portal" };

const marks = (value) => (Number.isInteger(value) ? value : value.toFixed(2));

export default async function Page() {
  const student = await requireStudent();
  const enrolments = await getEnrolments(student);

  return (
    <>
      <h1 className="bp-title">Result</h1>
      <ul className="sp-cards">
        {enrolments.map(({ id, course, studentId, result }) => (
          <li key={id} className="sp-card">
            <div className="sp-card-head">
              <h2>{course}</h2>
              <ClipboardCheck size={22} aria-hidden="true" className="sp-card-icon" />
            </div>
            <p className="bp-muted">Student ID {studentId || "not assigned"}</p>
            {result ? (
              <dl className="sp-result">
                <div><dt>Exam</dt><dd>{result.examName}</dd></div>
                <div><dt>Full marks</dt><dd>{result.fullMarks}</dd></div>
                {result.practical === null ? (
                  <div><dt>Marks obtained</dt><dd>{marks(result.theory)}</dd></div>
                ) : (
                  <>
                    <div><dt>Theory marks</dt><dd>{marks(result.theory)}</dd></div>
                    <div><dt>Practical marks</dt><dd>{marks(result.practical)}</dd></div>
                    <div><dt>Total marks</dt><dd>{marks(result.total)}</dd></div>
                  </>
                )}
                <div className="sp-result-score"><dt>Percentage</dt><dd>{marks(result.percentage)}%</dd></div>
                {result.examDate && <div><dt>Exam date</dt><dd>{result.examDate}</dd></div>}
                {result.examTime && <div><dt>Exam time</dt><dd>{result.examTime}</dd></div>}
              </dl>
            ) : (
              <p className="sp-empty">Your result has not been published yet.</p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
