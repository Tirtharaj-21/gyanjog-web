import Link from "next/link";
import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { StudentResetPasswordForm } from "@/app/student-portal/_components/StudentAuthForms";
import { isStudentResetTokenValid } from "@/lib/student/auth";

// The token is in the address, so do not send it to other sites as a referrer.
export const metadata = { title: "Reset Password | Gyanjog Student Portal", referrer: "no-referrer" };

export default async function Page({ searchParams }) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && (await isStudentResetTokenValid(token));
  return (
    <AuthCard title="Choose a New Password" intro={valid ? "Use at least 8 characters." : null}>
      {valid ? (
        <StudentResetPasswordForm token={token} />
      ) : (
        <>
          <p className="bp-alert bp-alert-error" role="alert">This reset link is invalid or has expired.</p>
          <Link href="/student-portal/forgot-password" className="bp-link">Request a new link</Link>
        </>
      )}
    </AuthCard>
  );
}
