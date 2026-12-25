import { redirect } from "next/navigation";
import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { LoginForm } from "@/app/branch-portal/_components/AuthForms";
import { getCurrentUser, HOME_PATH } from "@/lib/portal/session";

export const metadata = { title: "Branch Login | Gyanjog Group" };

export default async function Page({ searchParams }) {
  if (await getCurrentUser()) redirect(HOME_PATH);
  const { reset } = await searchParams;
  return (
    <AuthCard title="Branch Login" intro="Sign in to your Gyanjog branch dashboard.">
      <LoginForm notice={reset ? "Your password has been changed. Please sign in." : ""} />
    </AuthCard>
  );
}
