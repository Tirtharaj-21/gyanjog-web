import { notFound } from "next/navigation";
import CourseFeeForm from "@/app/branch-portal/_components/CourseFeeForm";
import { listCourses } from "@/lib/portal/course-fees";
import { requireUser } from "@/lib/portal/session";

export const metadata = { title: "Courses & Fees | Gyanjog Branch Portal" };

// Head Office only. The course table is the only source of fees and durations for the forms,
// the admission form PDF, the receipts and the public course pages. A change applies to new
// registrations; students already registered keep the fee saved with them.
export default async function Page() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const courses = await listCourses();
  return (
    <>
      <h1 className="bp-title">Courses &amp; Fees</h1>
      <p className="bp-muted bp-note">
        Leave a box empty when a fee is not set: the forms then show “Please contact the institute for the fee”.
        Fill all three installments, or none. Changes apply to new registrations only.
      </p>
      <div className="cc-list">
        {courses.map((course) => <CourseFeeForm key={course.id} course={course} />)}
      </div>
    </>
  );
}
