import Link from "next/link";
import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { StudentSetPasswordForm } from "@/app/student-portal/_components/StudentAuthForms";
import { requireStudent, STUDENT_HOME_PATH } from "@/lib/student/session";

export const metadata = { title: "Set Password | Gyanjog Student Portal" };

export default async function Page() {
  const student = await requireStudent({ allowMustChange: true });
  return (
    <AuthCard
      title={student.mustChange ? "Choose Your Password" : "Change Password"}
      intro={
        student.mustChange
          ? `Welcome, ${student.name || "student"}. Your temporary password works only once: choose your own password of at least 8 characters to continue.`
          : "Use at least 8 characters."
      }
    >
      <StudentSetPasswordForm askCurrent={!student.mustChange} />
      {!student.mustChange && <Link href={STUDENT_HOME_PATH} className="bp-link">Back to dashboard</Link>}
    </AuthCard>
  );
}
