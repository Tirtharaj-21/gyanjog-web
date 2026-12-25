import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Printer } from "lucide-react";
import PdfPreview from "@/app/branch-portal/_components/PdfPreview";
import { DeleteDraftButton, SubmitAdmissionButton } from "@/app/branch-portal/_components/AdmissionButtons";
import { getAdmission } from "@/lib/portal/admissions";
import { APPROVAL_STATUSES, BRANCH_EDITABLE } from "@/lib/portal/approval-status";
import { requireUser } from "@/lib/portal/session";
import "@/styles/enrolment.css";

export const metadata = { title: "Admission Preview | Gyanjog Branch Portal" };

// Step 2 of an admission: the ORIGINAL 4-page form filled with the saved details, with Edit and
// Submit. Only the branch that made the admission (or Head Office) can open it; anyone else gets
// "not found". The id in the address is the record number only, never personal data.
export default async function Page({ params, searchParams }) {
  const user = await requireUser();
  const { id } = await params;
  const { saved, submitted } = await searchParams;
  const admission = await getAdmission(user, id);
  if (!admission) notFound();

  const status = admission.approval_status;
  const { label, pill } = APPROVAL_STATUSES[status] ?? APPROVAL_STATUSES.pending;
  const editable = BRANCH_EDITABLE.includes(status);
  const pdf = `/branch-portal/students/${admission.id}/admission-form`;

  return (
    <>
      <h1 className="bp-title">{status === "draft" ? "Admission Preview" : "Admission Form"}</h1>
      {status === "draft" && (
        <ol className="adm-steps" aria-label="Steps">
          <li>Fill the form</li>
          <li aria-current="step">Preview</li>
          <li>Submit to Head Office</li>
        </ol>
      )}

      {submitted === "1" && status === "pending" && (
        <p className="bp-alert bp-alert-ok" role="status">
          The admission of <strong>{admission.name}</strong> has been submitted to Head Office. Registration No.{" "}
          <strong>{admission.member_id}</strong>. The student receives login details after approval.
        </p>
      )}
      {saved === "1" && !submitted && (
        <p className="bp-alert bp-alert-ok" role="status">
          {status === "draft"
            ? "Saved as a draft. Check every page below, then press Submit (or Edit to change something)."
            : status === "sent_back"
              ? "Your changes have been saved. Press Submit again to send the form back to Head Office."
              : "Your changes have been saved."}
        </p>
      )}

      <div className="bp-panel enrol-summary">
        <div>
          <p><strong>{admission.name}</strong> · {admission.course}</p>
          <p className="bp-muted">
            Registration No.{" "}
            {admission.member_id ? <strong>{admission.member_id}</strong> : <em>Generated after submission</em>}
            {" · "}<span className={`bp-pill ${pill}`}>{label}</span>
          </p>
          {admission.approval_reason && ["sent_back", "rejected"].includes(status) && (
            <p className={`adm-reason adm-reason-${status}`}>
              <strong>{status === "sent_back" ? "Head Office asks you to correct:" : "Reason for rejection:"}</strong>{" "}
              {admission.approval_reason}
            </p>
          )}
          {status === "pending" && <p className="bp-muted">Waiting for Head Office. You can still correct the form until it is approved.</p>}
          {status === "approved" && <p className="bp-muted">Approved. The form can no longer be changed.</p>}
        </div>
        <div className="enrol-buttons">
          {editable && (
            <Link href={`/branch-portal/admission/${admission.id}/edit`} className="btn enrol-edit">
              <Pencil size={18} aria-hidden="true" /> Edit
            </Link>
          )}
          {["draft", "sent_back"].includes(status) && admission.hasDetail && (
            <SubmitAdmissionButton id={admission.id} again={status === "sent_back"} />
          )}
          {admission.member_id && admission.hasDetail && (
            <a href={pdf} className="btn btn-pink" download>
              <Printer size={18} aria-hidden="true" /> Print Out
            </a>
          )}
          {status === "draft" && <DeleteDraftButton id={admission.id} name={admission.name} />}
        </div>
      </div>

      {admission.hasDetail ? (
        <PdfPreview src={`${pdf}?view=1`} downloadHref={pdf} label={`the admission form of ${admission.name}`} />
      ) : (
        <p className="bp-empty">
          This admission was made on the old website, so it has no filled admission form yet.
          {editable && " Press Edit to complete the form."}
        </p>
      )}
      <p><Link href="/branch-portal/students" className="bp-link">‹ Student List</Link></p>
    </>
  );
}
