import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import AuthCard from "@/app/branch-portal/_components/AuthCard";
import { StudentLoginForm } from "@/app/student-portal/_components/StudentAuthForms";
import { getCurrentStudent, SET_PASSWORD_PATH, STUDENT_HOME_PATH } from "@/lib/student/session";
import { getStudentCourse } from "@/src/data/studentCourses";
import { governmentCourseDetails } from "@/src/data/governmentCourseDetails";
import { professionalCourseDetails } from "@/src/data/professionalCourseDetails";

export const metadata = { title: "Student Login | Gyanjog Group" };

// "‹ Back": the course page the student came from, found in the same lists as the course detail
// routes (never built from the address bar), or the Courses page when there is no such course.
function backHref(course) {
  if (course && professionalCourseDetails.some((item) => item.slug === course.slug)) {
    return `/courses/professional/${course.slug}`;
  }
  if (course && governmentCourseDetails.some((item) => item.slug === course.slug)) {
    return `/courses/government/${course.slug}`;
  }
  return "/courses";
}

export default async function Page({ searchParams }) {
  const student = await getCurrentStudent();
  if (student) redirect(student.mustChange ? SET_PASSWORD_PATH : STUDENT_HOME_PATH);
  const { course: slug, reset } = await searchParams;
  const course = getStudentCourse(typeof slug === "string" ? slug : "");

  return (
    <AuthCard
      title="Student Login"
      intro="Sign in with your registered email ID to open your student dashboard."
      back={{ href: backHref(course), label: "Back" }}
    >
      {course && (
        <p className="sp-course-chip">
          <GraduationCap size={18} aria-hidden="true" />
          <span>
            <small>Selected course</small>
            <strong>{course.title}</strong>
          </span>
        </p>
      )}
      <StudentLoginForm
        // Remount when the course changes, so a stale "choose your enrolment" step is cleared.
        key={course?.slug ?? "any"}
        course={course && { slug: course.slug, title: course.title }}
        notice={reset ? "Your password has been changed. Please sign in." : ""}
      />
    </AuthCard>
  );
}
