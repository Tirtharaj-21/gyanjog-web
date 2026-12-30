import Link from "next/link";
import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { StudentResetPasswordForm } from "@/app/student-portal/_components/StudentAuthForms";
import { isStudentResetTokenValid } from "@/lib/student/auth";

// The token is in the address, so do not send it to other sites as a referrer.
export const metadata = { title: "Reset Password | Gyanjog Student Portal", referrer: "no-referrer" };

// Opening the link only CHECKS the token (email scanners open links too); it is used up only when
// the form is saved, so refreshing the page keeps the link working.
// "valid" | "invalid" (missing, wrong, expired or already used) | "error" (the check itself failed).
async function linkState(token) {
  if (typeof token !== "string" || !token) return "invalid";
  try {
    return (await isStudentResetTokenValid(token)) ? "valid" : "invalid";
  } catch (error) {
    // Logged without the token. In production this is usually ER_NO_SUCH_TABLE (the
    // student_password_reset table was never created) or a database connection error.
    console.error("Student reset link could not be checked:", error?.code ?? error?.name, error?.sqlMessage ?? "");
    return "error";
  }
}

export default async function Page({ searchParams }) {
  const { token } = await searchParams;
  const state = await linkState(token);
  return (
    <AuthCard title="Choose a New Password" intro={state === "valid" ? "Use at least 8 characters." : null}>
      {state === "valid" && <StudentResetPasswordForm token={token} />}
      {state === "invalid" && (
        <div className="bp-form">
          <p className="bp-alert bp-alert-error" role="alert">This reset link is invalid or has expired.</p>
          <Link href="/student-portal/forgot-password" className="btn btn-pink bp-submit">Request a new link</Link>
        </div>
      )}
      {state === "error" && (
        <div className="bp-form">
          <p className="bp-alert bp-alert-error" role="alert">
            We could not check your reset link right now. Please try again in a few minutes, or contact your branch.
          </p>
          <Link href="/student-portal/forgot-password" className="btn btn-pink bp-submit">Request a new link</Link>
        </div>
      )}
    </AuthCard>
  );
}
