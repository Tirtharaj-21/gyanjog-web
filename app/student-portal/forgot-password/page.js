import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { StudentForgotPasswordForm } from "@/app/student-portal/_components/StudentAuthForms";
import { getStudentCourse } from "@/src/data/studentCourses";

export const metadata = { title: "Forgot Password | Gyanjog Student Portal" };

export default async function Page({ searchParams }) {
  const { course } = await searchParams;
  const slug = getStudentCourse(typeof course === "string" ? course : "")?.slug;
  return (
    <AuthCard
      title="Forgot Password"
      intro="Enter the email ID registered at admission. We will email you a link to choose a new password."
    >
      <StudentForgotPasswordForm loginHref={`/student-portal/login${slug ? `?course=${slug}` : ""}`} />
    </AuthCard>
  );
}
