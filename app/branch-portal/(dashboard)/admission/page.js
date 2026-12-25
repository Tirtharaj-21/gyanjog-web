import AdmissionForm from "@/app/branch-portal/_components/AdmissionForm";
import { admissionCourseList } from "@/lib/portal/course-fees";
import { todayIst } from "@/lib/portal/enrolment";
import { requireUser } from "@/lib/portal/session";
import { listBranches } from "@/lib/portal/students";

export const metadata = { title: "Admission Form | Gyanjog Branch Portal" };

export default async function Page() {
  const user = await requireUser();
  const branches = user.isAdmin ? (await listBranches()).map((b) => b.branch_name) : null;
  return (
    <>
      <h1 className="bp-title">Admission Form</h1>
      <ol className="adm-steps" aria-label="Steps">
        <li aria-current="step">Fill the form</li>
        <li>Preview</li>
        <li>Submit to Head Office</li>
      </ol>
      <p className="bp-muted bp-note">
        Save &amp; Preview keeps the form as a <strong>draft</strong>. You can check the filled 4-page form, edit it, and
        then submit it to Head Office for approval. The student receives login details by email and phone after approval.
      </p>
      <AdmissionForm courses={await admissionCourseList()} branches={branches} today={todayIst()} />
    </>
  );
}
