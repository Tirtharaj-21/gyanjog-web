import { studentLogoutAction } from "@/app/student-portal/auth-actions";
import StudentNav from "@/app/student-portal/_components/StudentNav";
import { getLiveClasses } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";
import { courseTitle } from "@/src/data/studentCourses";

export default async function StudentDashboardLayout({ children }) {
  const student = await requireStudent();
  const live = (await getLiveClasses(student)).length > 0;
  return (
    <main className="section bp-dashboard">
      <div className="wrap bp-shell">
        <aside className="bp-sidebar">
          <div className="bp-sidebar-head">
            <small>Student</small>
            <strong>{student.name || "Student"}</strong>
            <span>{courseTitle(student.course)}</span>
          </div>
          <StudentNav logout={studentLogoutAction} live={live} />
        </aside>
        <div className="bp-content">{children}</div>
      </div>
    </main>
  );
}
