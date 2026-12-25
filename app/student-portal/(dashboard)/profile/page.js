import Image from "next/image";
import { BookOpen, Building2, Hash, Mail, Phone } from "lucide-react";
import StudentPhoto from "@/app/student-portal/_components/StudentPhoto";
import { getEnrolments } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";

export const metadata = { title: "My Profile | Gyanjog Student Portal" };

const initials = (name) =>
  String(name || "S").split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

// The student's own details, read only (corrections go through the branch).
export default async function Page({ searchParams }) {
  const student = await requireStudent();
  const [current] = await getEnrolments(student);
  const { password } = await searchParams;

  return (
    <>
      <h1 className="bp-title">My Profile</h1>
      {password === "changed" && <p className="bp-alert bp-alert-ok" role="status">Your new password has been saved.</p>}

      <article className="bp-idcard" aria-label="Student ID card">
        <header className="bp-idcard-top">
          <Image src="/assets/logo.webp" alt="" width={52} height={52} />
          <div>
            <strong>Gyanjog Institute of Psychology and Spiritual Development</strong>
            <span>Student Identity Card</span>
          </div>
        </header>

        <div className="bp-idcard-body">
          <div className="bp-idcard-photo">
            <StudentPhoto
              src={current?.hasPhoto ? `/student-portal/files?enrolment=${current.id}&doc=photo` : ""}
              name={student.name || "Student"}
              initials={initials(student.name)}
            />
          </div>

          <div className="bp-idcard-info">
            <small>Student Name</small>
            <h2>{student.name || "Not recorded"}</h2>
            <p className="bp-idcard-branch"><BookOpen size={17} aria-hidden="true" />{current?.course || student.course}</p>

            <div className="bp-idcard-code">
              <Hash size={18} aria-hidden="true" />
              <div>
                <small>Registration No.</small>
                <strong>{student.memberId || "Not assigned yet"}</strong>
              </div>
            </div>

            <dl>
              <div>
                <dt><Building2 size={16} aria-hidden="true" />Branch</dt>
                <dd>{student.branch || "Head Office"}</dd>
              </div>
              <div>
                <dt><Phone size={16} aria-hidden="true" />Phone</dt>
                <dd>{student.phone || "Not recorded"}</dd>
              </div>
              <div>
                <dt><Mail size={16} aria-hidden="true" />Email (login ID)</dt>
                <dd>{student.email}</dd>
              </div>
            </dl>
          </div>
        </div>
      </article>
      <p className="bp-muted bp-note">To correct these details, contact your branch or Head Office.</p>
    </>
  );
}
