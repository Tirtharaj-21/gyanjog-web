import Link from "next/link";
import { notFound } from "next/navigation";
import AdmissionForm from "@/app/branch-portal/_components/AdmissionForm";
import { getAdmission, savedFiles } from "@/lib/portal/admissions";
import { BRANCH_EDITABLE } from "@/lib/portal/approval-status";
import { admissionCourseList } from "@/lib/portal/course-fees";
import { todayIst } from "@/lib/portal/enrolment";
import { requireUser } from "@/lib/portal/session";
import { listBranches } from "@/lib/portal/students";

export const metadata = { title: "Edit Admission | Gyanjog Branch Portal" };

// Edit: the same form with every saved value and file. Allowed for a draft, a pending form and a
// form sent back by Head Office; the registration number stays the same. Not after approval.
export default async function Page({ params }) {
  const user = await requireUser();
  const { id } = await params;
  const admission = await getAdmission(user, id);
  if (!admission) notFound();

  if (!BRANCH_EDITABLE.includes(admission.approval_status)) {
    return (
      <div className="bp-panel">
        <h1 className="bp-title">Edit admission</h1>
        <p>
          {admission.approval_status === "approved"
            ? "This admission has been approved, so it can no longer be changed. Please contact Head Office for any correction."
            : "This admission was rejected, so it can no longer be changed."}
        </p>
        <Link href={`/branch-portal/admission/${admission.id}`} className="bp-link">Back to the form</Link>
      </div>
    );
  }

  const branches = user.isAdmin ? (await listBranches()).map((b) => b.branch_name) : null;
  const values = {
    name: admission.name, guardian_name: admission.guardian_name ?? "", dob: admission.dob ?? "", gender: admission.gender,
    id_proof_type: admission.id_proof_type ?? "", address: admission.address, city_district: admission.city_district ?? "",
    pin_code: admission.pin_code ?? "", phone: admission.phone, email: admission.email, email_confirm: admission.email,
    qualification: admission.qualification, apaar_id: admission.apaar_id ?? "", course: admission.course, type: admission.type,
    payment_mode: admission.payment_mode ?? "", doa: admission.doa ?? "", admission_month: admission.admission_month || undefined,
    admission_year: admission.admission_year || undefined, a_fees: admission.a_fees ? String(admission.a_fees) : "",
    admission_type: admission.admission_type || "new", txn_ref: admission.admission_txn_ref ?? "", branch: admission.branch,
  };

  return (
    <>
      <h1 className="bp-title">Edit admission</h1>
      <p className="bp-muted bp-note">
        {admission.member_id
          ? <>Registration No. <strong>{admission.member_id}</strong> stays the same.</>
          : "The registration number is generated when you submit the form."}
      </p>
      <AdmissionForm
        courses={await admissionCourseList()}
        branches={branches}
        today={todayIst()}
        admission={{
          id: admission.id,
          values,
          idLast4: admission.id_proof_last4 || "",
          sidh: admission.sidh_candidate_id ?? "",
          files: savedFiles(admission),
        }}
      />
    </>
  );
}
