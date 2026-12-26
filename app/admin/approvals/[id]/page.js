import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, TriangleAlert } from "lucide-react";
import SendLoginButton from "@/app/admin/_components/SendLoginButton";
import {
  EmailForm, LoginSwitch, MoveToPendingButton, PendingActions, SentBackActions,
} from "@/app/admin/_components/ReviewActions";
import { SidhForm } from "@/app/branch-portal/_components/PaymentForms";
import { query } from "@/lib/db";
import { getAdmission, getApprovalHistory } from "@/lib/portal/admissions";
import { APPROVAL_STATUSES, LOG_ACTIONS } from "@/lib/portal/approval-status";
import { paymentTypes } from "@/lib/portal/courses";
import { planLabel, parsePlan } from "@/lib/portal/fee-plan";
import { dmy, inr } from "@/lib/portal/format";
import { requireUser } from "@/lib/portal/session";
import { getStudent } from "@/lib/portal/students";
import { accountForMember, messageStatus, TEMP_PASSWORD_HOURS } from "@/lib/student/accounts";

export const metadata = { title: "Review Admission | Gyanjog Head Office" };

const SAVED = {
  approved: "Approved. The login details have been sent (see Login below).",
  approved_not_sent: "Approved, but the login details could not be sent. See the reason under Login below, fix it, then press Resend.",
  sent_back: "Sent back to the branch with your reason.",
  rejected: "Rejected. The record is kept and can be moved back to Pending.",
  pending: "Moved back to Pending.",
  login_closed: "The student's login is closed.",
  login_opened: "The student's login is open again.",
  login_sent: "New login details have been sent.",
  login_failed: "The new login details could not be sent (see the reason under Login below). Nothing was changed: the student's current password still works.",
  email: "The email has been saved.",
  sidh: "The SIDH Candidate ID has been saved.",
};
const NOT_SENT = new Set(["approved_not_sent", "login_failed"]);
const MESSAGE = { sent: "Sent", failed: "Failed", not_configured: "SMS not configured" };

function Item({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children || <span className="bp-muted">—</span>}</dd>
    </div>
  );
}

function FileLink({ id, doc, stored, label }) {
  if (!stored) return <span className="adm-missing">Not uploaded</span>;
  return (
    <a href={`/branch-portal/files?student=${id}&doc=${doc}`} target="_blank" rel="noreferrer" className="bp-link">
      <FileText size={16} aria-hidden="true" /> View {label}
    </a>
  );
}

// Things Head Office should look at before approving (they do not block the approval).
async function findWarnings(admission, totalPaid) {
  const warnings = [];
  const samePhone = await query(
    "SELECT name, course FROM member WHERE phone = ? AND id <> ? AND approval_status <> 'draft' LIMIT 5",
    [admission.phone, admission.id],
  );
  if (samePhone.length) {
    warnings.push(`The same phone number is on ${samePhone.length === 5 ? "5 or more" : samePhone.length} other record(s): `
      + samePhone.map((r) => `${r.name} (${r.course})`).join("; "));
  }
  if (admission.dob) {
    const sameName = await query(
      `SELECT course, phone FROM member WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) AND dob = ? AND id <> ?
         AND approval_status <> 'draft' LIMIT 5`,
      [admission.name, admission.dob, admission.id],
    );
    if (sameName.length) {
      warnings.push(`The same name and date of birth are on another record: ${sameName.map((r) => `${r.course}, phone ${r.phone}`).join("; ")}`);
    }
  }
  const missing = [
    [admission.path, "photo"], [admission.signature_path, "signature"], [admission.id_proof_path, "ID proof file"],
    [admission.path2, "qualification document"], [admission.path3, "payment proof (bill)"],
  ].filter(([stored]) => !stored).map(([, label]) => label);
  if (missing.length) warnings.push(`Missing: ${missing.join(", ")}.`);
  const fee = Number(admission.c_fees) || 0;
  if (fee > 0 && totalPaid > fee) warnings.push(`The amount paid (${inr(totalPaid)}) is more than the course fee (${inr(fee)}).`);
  return warnings;
}

export default async function Page({ params, searchParams }) {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const { id } = await params;
  const { saved } = await searchParams;
  const admission = await getAdmission(user, id);
  if (!admission || admission.approval_status === "draft") notFound();

  const student = await getStudent(user, admission.id);
  const [history, account, messages] = await Promise.all([
    getApprovalHistory(admission.id), accountForMember(admission.id), messageStatus(admission.id),
  ]);
  const warnings = await findWarnings(admission, student.totalPaid);
  const status = admission.approval_status;
  const { label, pill } = APPROVAL_STATUSES[status] ?? APPROVAL_STATUSES.pending;
  const plan = parsePlan(admission.installment_plan);
  const formPdf = `/branch-portal/students/${admission.id}/admission-form`;

  return (
    <>
      <Link href="/admin/approvals" className="bp-link">‹ Approvals</Link>
      <h1 className="bp-title">Review admission</h1>
      {SAVED[saved] && (
        <p className={`bp-alert ${NOT_SENT.has(saved) ? "bp-alert-error" : "bp-alert-ok"}`} role={NOT_SENT.has(saved) ? "alert" : "status"}>
          {SAVED[saved]}
        </p>
      )}

      <section className="bp-panel">
        <div className="bp-student-head">
          <div>
            <h2>{admission.name}</h2>
            <p className="bp-muted">
              {admission.member_id || "No registration number"} · {admission.course} · {admission.branch || "Online form"}{" "}
              <span className={`bp-pill ${pill}`}>{label}</span>
              {status === "approved" && admission.login === "no" && <> <span className="bp-pill bp-pill-rejected">Login closed</span></>}
            </p>
            {admission.approval_reason && ["sent_back", "rejected"].includes(status) && (
              <p className={`adm-reason adm-reason-${status}`}><strong>Reason:</strong> {admission.approval_reason}</p>
            )}
          </div>
          {admission.hasDetail && (
            <a href={`${formPdf}?view=1`} target="_blank" rel="noreferrer" className="bp-receipt">
              <FileText size={16} aria-hidden="true" /> View 4-page form
            </a>
          )}
        </div>

        {warnings.length > 0 && (
          <div className="adm-warnings" role="note">
            <strong><TriangleAlert size={18} aria-hidden="true" /> Please check</strong>
            <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        )}

        {status === "pending" && (
          <PendingActions id={admission.id} version={admission.version} name={admission.name} course={admission.course} />
        )}
        {status === "sent_back" && <SentBackActions id={admission.id} name={admission.name} />}
        {status === "rejected" && <MoveToPendingButton id={admission.id} name={admission.name} />}
      </section>

      <section className="bp-panel">
        <h2>Student</h2>
        <div className="adm-review-grid">
          <div className="adm-review-photo">
            {admission.path
              // eslint-disable-next-line @next/next/no-img-element -- private file, served after the same access check
              ? <img src={`/branch-portal/files?student=${admission.id}&doc=photo`} alt={`Photo of ${admission.name}`} />
              : <span className="adm-missing">No photo</span>}
          </div>
          <dl className="adm-dl">
            <Item label="Name">{admission.name}</Item>
            <Item label="Father's / Mother's / Guardian's name">{admission.guardian_name}</Item>
            <Item label="Date of birth">{dmy(admission.dob)}</Item>
            <Item label="Gender">{admission.gender}</Item>
            <Item label="Phone">{admission.phone}</Item>
            <Item label="Email (login ID)">{admission.email}</Item>
            <Item label="Address">
              {[admission.address, admission.city_district, admission.pin_code].filter(Boolean).join(", ")}
            </Item>
            <Item label="APAAR ID">{admission.apaar_id}</Item>
          </dl>
        </div>
      </section>

      <section className="bp-panel">
        <h2>Documents</h2>
        <dl className="adm-dl">
          <Item label="ID proof">
            {admission.id_proof_type
              ? <>{admission.id_proof_type} ending in <strong>{admission.id_proof_last4}</strong></>
              : null}
          </Item>
          <Item label="ID proof file"><FileLink id={admission.id} doc="idProof" stored={admission.id_proof_path} label="ID proof" /></Item>
          <Item label="Highest qualification">{admission.qualification}</Item>
          <Item label="Marksheet / certificate"><FileLink id={admission.id} doc="qualification" stored={admission.path2} label="document" /></Item>
          <Item label="Signature">
            {admission.signature_path ? (
              <span className="adm-preview adm-preview-signature">
                {/* eslint-disable-next-line @next/next/no-img-element -- private file, served after the same access check */}
                <img src={`/branch-portal/files?student=${admission.id}&doc=signature`} alt={`Signature of ${admission.name}`} />
              </span>
            ) : <span className="adm-missing">Not uploaded</span>}
          </Item>
        </dl>
      </section>

      <section className="bp-panel">
        <h2>Course and payment</h2>
        <dl className="adm-dl">
          <Item label="Course">{admission.course} ({admission.student_type === "NSDC" ? "NSDC" : "Online"})</Item>
          <Item label="Duration">{admission.course_duration}</Item>
          <Item label="Course fee">{student.hasFee ? inr(student.courseFee) : "Not set"}</Item>
          <Item label="Payment option">
            {paymentTypes[admission.type] ?? "Not recorded"}{plan && ` (₹${planLabel(plan)})`}
          </Item>
          <Item label="Amount paid">{inr(student.totalPaid)}</Item>
          <Item label="Payment mode">{admission.payment_mode}</Item>
          <Item label="Admission payment">
            {inr(admission.a_fees)} on {dmy(admission.doa) || "—"}{admission.admission_txn_ref && ` · Txn ${admission.admission_txn_ref}`}
          </Item>
          <Item label="Bill / payment proof"><FileLink id={admission.id} doc="admissionProof" stored={admission.path3} label="bill" /></Item>
          <Item label="Branch">{admission.branch || "Online form (no branch)"}</Item>
          <Item label="Submitted">{admission.submitted_at}</Item>
          {admission.approved_at && <Item label="Approved">{admission.approved_at}</Item>}
        </dl>
      </section>

      {admission.hasDetail && (
        <section className="bp-panel">
          <h2>SIDH Candidate ID <small className="bp-muted">(Head Office only, optional)</small></h2>
          <SidhForm studentId={admission.id} value={admission.sidh_candidate_id ?? ""} back="review" />
        </section>
      )}

      <section className="bp-panel">
        <h2>Login</h2>
        {status !== "approved" ? (
          <p className="bp-muted">The student gets a login after approval. Login ID: {admission.email || "no email yet"}.</p>
        ) : (
          <>
            <dl className="adm-dl">
              <Item label="Login ID">{account?.email ?? admission.email}</Item>
              <Item label="Account">
                {!account ? "Not created yet (approved on the old website)"
                  : messages.loginEmail?.status === "failed" && messages.loginPhone?.status !== "sent"
                    ? `Temporary password created, but email failed – ${messages.loginEmail.detail || "unknown reason"}`
                    : Number(account.must_change_password) === 1
                      ? messages.loginEmail?.status === "sent" || messages.loginPhone?.status === "sent"
                        ? `Temporary password sent; it works until ${account.temp_expires ?? "—"} (${TEMP_PASSWORD_HOURS} hours)`
                        : "Temporary password created, not sent yet"
                      : "The student has chosen a password"}
              </Item>
              <Item label="Email">
                {messages.email ? `${MESSAGE[messages.email.status]} (${messages.email.created_at})${messages.email.detail ? ` – ${messages.email.detail}` : ""}` : "Nothing sent yet"}
              </Item>
              <Item label="Phone">
                {messages.phone ? `${MESSAGE[messages.phone.status]} (${messages.phone.created_at})${messages.phone.detail && messages.phone.status === "failed" ? ` – ${messages.phone.detail}` : ""}` : "Nothing sent yet"}
              </Item>
            </dl>
            <div className="bp-actions">
              {admission.login !== "no" && admission.email && (
                <SendLoginButton studentId={admission.id} name={admission.name} resend={Boolean(account)} />
              )}
              <LoginSwitch id={admission.id} name={admission.name} closed={admission.login === "no"} />
            </div>
          </>
        )}
        {!account && (
          <div className="adm-email-form">
            <EmailForm id={admission.id} email={admission.email} />
          </div>
        )}
      </section>

      <section className="bp-panel">
        <h2>Approval history</h2>
        {history.length === 0 ? (
          <p className="bp-muted">No actions recorded yet (admissions made on the old website have no history).</p>
        ) : (
          <ol className="adm-history">
            {history.map((h) => (
              <li key={h.id}>
                <strong>{LOG_ACTIONS[h.action] ?? h.action}</strong>
                <span className="bp-muted"> · {h.done_at}{h.done_by_name && ` · ${h.done_by_name}`}</span>
                {h.reason && h.action !== "sidh_changed" && <p>{h.reason}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
