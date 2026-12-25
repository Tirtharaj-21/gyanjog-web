import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { ForgotPasswordForm } from "@/app/branch-portal/_components/AuthForms";

export const metadata = { title: "Forgot Password | Gyanjog Branch Portal" };

export default function Page() {
  return (
    <AuthCard
      title="Forgot Password"
      intro="Enter the email ID registered for your branch. If your branch has no email ID yet, contact Head Office."
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
