import Link from "next/link";
import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { ResetPasswordForm } from "@/app/branch-portal/_components/AuthForms";
import { isResetTokenValid } from "@/lib/portal/auth";

// The token is in the URL, so do not leak it to other sites through the Referer header.
export const metadata = { title: "Reset Password | Gyanjog Branch Portal", referrer: "no-referrer" };

export default async function Page({ searchParams }) {
  const { token = "" } = await searchParams;
  const valid = typeof token === "string" && (await isResetTokenValid(token));
  return (
    <AuthCard title="Choose a New Password" intro={valid ? "Use at least 8 characters." : null}>
      {valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <>
          <p className="bp-alert bp-alert-error">This reset link is invalid or has expired.</p>
          <Link href="/branch-portal/forgot-password" className="btn btn-pink bp-submit">Request a new link</Link>
        </>
      )}
    </AuthCard>
  );
}
