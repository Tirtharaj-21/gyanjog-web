import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import CourseFees from "@/app/branch-portal/_components/CourseFees";
import { listCourses } from "@/lib/portal/course-fees";
import { requireUser } from "@/lib/portal/session";
import "@/styles/course-fees.css";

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
      <p className="cm-note">
        <Info size={18} aria-hidden="true" />
        <span>
          Leave a fee empty if it is not set. Forms will show “Please contact the institute for the fee”. Fill all
          three installments or none. Changes apply to new registrations only.
        </span>
      </p>
      <CourseFees courses={courses} />
    </>
  );
}
