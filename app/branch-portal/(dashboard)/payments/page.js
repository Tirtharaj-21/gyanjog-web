import Link from "next/link";
import { Download, Search } from "lucide-react";
import { query } from "@/lib/db";
import { DiscountForm, PaymentForm, SidhForm } from "@/app/branch-portal/_components/PaymentForms";
import { requireUser } from "@/lib/portal/session";
import { getStudent, listStudents, MAX_INSTALLMENTS } from "@/lib/portal/students";
import { dmy, inr } from "@/lib/portal/format";
import { planLabel } from "@/lib/portal/fee-plan";
import { APPROVAL_STATUSES } from "@/lib/portal/approval-status";

export const metadata = { title: "Payment Update | Gyanjog Branch Portal" };

const text = (value) => (typeof value === "string" ? value : "");
const SAVED = {
  payment: "The installment has been recorded.",
  discount: "The discount has been saved.",
  sidh: "The SIDH Candidate ID has been saved. New downloads of the admission form show it.",
};
const fileLink = (student, query) => `/branch-portal/files?student=${student.id}&${query}`;
const receiptLink = (student, slot) => `/branch-portal/students/${student.id}/receipt?slot=${slot}`;
const ORDINALS = ["1st", "2nd", "3rd"];

function ReceiptLink({ href }) {
  return (
    <a href={href} className="bp-link" download>
      <Download size={15} aria-hidden="true" /> Receipt
    </a>
  );
}

export default async function Page({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const student = text(params.student) ? await getStudent(user, text(params.student)) : null;

  if (!student) {
    const search = text(params.q).trim();
    const { students } = search ? await listStudents(user, { search }) : { students: [] };
    return (
      <>
        <h1 className="bp-title">Payment Update</h1>
        {text(params.student) && <p className="bp-alert bp-alert-error">Student not found.</p>}
        <form className="bp-search" role="search">
          <label className="bp-search-field">
            <Search size={18} aria-hidden="true" />
            <input type="search" name="q" defaultValue={search} maxLength={100} required
              placeholder="Find a student by ID, name or contact number" aria-label="Find a student" />
          </label>
          <button className="btn btn-pink">Find</button>
        </form>
        {search && (students.length === 0 ? (
          <div className="bp-empty">No students match “{search}”.</div>
        ) : (
          <ul className="bp-pick">
            {students.map((s) => (
              <li key={s.id}>
                <Link href={`/branch-portal/payments?student=${s.id}`}>
                  <strong>{s.name}</strong>
                  <span>{s.studentId} · {s.phone} · Due {inr(s.due)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </>
    );
  }

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  // As on the old site: further payments only after Head Office approves the admission.
  const approved = student.approvalStatus === "approved";
  const canAdd = approved && student.installments.length < MAX_INSTALLMENTS && student.due > 0;
  const status = APPROVAL_STATUSES[student.approvalStatus] ?? APPROVAL_STATUSES.pending;
  // Suggested amount for the next installment: from the plan saved with the student, never above the due.
  const planned = student.installmentPlan?.[student.installments.length] ?? 0;
  const suggested = planned > 0 ? Math.min(planned, student.due) : 0;
  const [detail] = user.isAdmin && student.hasForm
    ? await query("SELECT sidh_candidate_id FROM member_admission_detail WHERE member_id = ?", [student.id])
    : [];

  return (
    <>
      <Link href="/branch-portal/payments" className="bp-link">‹ Find another student</Link>
      <h1 className="bp-title">Payment Update</h1>
      {SAVED[text(params.saved)] && <p className="bp-alert bp-alert-ok" role="status">{SAVED[text(params.saved)]}</p>}

      <section className="bp-panel">
        <div className="bp-student-head">
          <div>
            <h2>{student.name}</h2>
            <p className="bp-muted">
              {student.studentId || "No registration number yet"} · {student.phone} · {student.course}{user.isAdmin && ` · ${student.branch}`}
              {" "}<span className={`bp-pill ${status.pill}`}>{status.label}</span>
            </p>
          </div>
          {student.hasForm && (
            <a href={`/branch-portal/students/${student.id}/admission-form`} className="bp-receipt" download>
              <Download size={16} aria-hidden="true" /> Admission form
            </a>
          )}
          {student.admission.payId && (
            <a href={receiptLink(student, "admission")} className="bp-receipt" download>
              <Download size={16} aria-hidden="true" /> Admission receipt
            </a>
          )}
        </div>
        <dl className="bp-figures">
          <div><dt>Course fee</dt><dd>{student.feeNotSet ? "Not set" : inr(student.courseFee)}</dd></div>
          {student.installmentPlan && <div><dt>Installment plan</dt><dd>₹{planLabel(student.installmentPlan)}</dd></div>}
          <div><dt>Discount</dt><dd>{inr(student.discount)}</dd></div>
          <div><dt>Total paid</dt><dd>{inr(student.totalPaid)}</dd></div>
          <div className={student.due > 0 ? "bp-due" : "bp-paid"}><dt>Due payment</dt><dd>{inr(student.due)}</dd></div>
        </dl>

        <h3>Payments</h3>
        <div className="bp-table-wrap">
          <table className="bp-table">
            <thead><tr><th>Payment</th><th>Date</th><th>Amount</th><th>Method</th><th>Transaction ID</th><th>Proof</th><th>Receipt</th></tr></thead>
            <tbody>
              <tr>
                <td>Admission ({student.paymentType})</td>
                <td>{dmy(student.admission.date) || "—"}</td>
                <td className="bp-num">{inr(student.admission.amount)}</td>
                <td>{student.admission.method || "—"}</td>
                <td>{student.admission.reference || "—"}</td>
                <td><a href={fileLink(student, "doc=admissionProof")} target="_blank" rel="noreferrer" className="bp-link">View</a></td>
                <td>{student.admission.payId ? <ReceiptLink href={receiptLink(student, "admission")} /> : "—"}</td>
              </tr>
              {student.installments.map((p, n) => (
                <tr key={p.id}>
                  <td>{n < MAX_INSTALLMENTS ? `${ORDINALS[n]} installment` : "Extra payment (old site)"}</td>
                  <td>{dmy(p.date) || "—"}</td>
                  <td className="bp-num">{inr(p.amount)}</td>
                  <td>{p.method || "—"}</td>
                  <td>{p.reference || "—"}</td>
                  <td>{p.hasProof ? <a href={fileLink(student, `payment=${p.id}`)} target="_blank" rel="noreferrer" className="bp-link">View</a> : "—"}</td>
                  <td>{n < MAX_INSTALLMENTS ? <ReceiptLink href={receiptLink(student, String(n + 1))} /> : "—"}</td>
                </tr>
              ))}
              {Array.from({ length: Math.max(0, MAX_INSTALLMENTS - student.installments.length) }, (_, i) => (
                <tr key={`open-${i}`}>
                  <td>{ORDINALS[student.installments.length + i]} installment</td>
                  <td colSpan={6}>{student.due > 0 ? <span className="bp-pill bp-pill-unpaid">Unpaid</span> : <span className="bp-muted">Not needed</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* The student's documents (private storage; the files route checks the branch again). */}
        <h3>Documents</h3>
        <ul className="bp-docs">
          {[
            ["photo", "Photo"],
            ["qualification", "Highest Qualification (marksheet or certificate)"],
            ["signature", "Signature"],
            ["idProof", "ID Proof"],
          ].map(([doc, label]) => (
            <li key={doc}>
              {student.files[doc]
                ? <a href={fileLink(student, `doc=${doc}`)} target="_blank" rel="noreferrer" className="bp-link">{label}</a>
                : <span className="bp-muted">{label}: not uploaded</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="bp-panel">
        <h2>Record an installment</h2>
        {!approved ? (
          <p className="bp-muted">
            Payments can be recorded after Head Office approves this admission (status: {status.label}).{" "}
            <Link href={`/branch-portal/admission/${student.id}`} className="bp-link">Open the admission form</Link>
          </p>
        ) : canAdd ? (
          <PaymentForm studentId={student.id} today={today} due={student.due} suggested={suggested} />
        ) : (
          <p className="bp-muted">
            {student.due <= 0 ? "Nothing is due for this student." : `All ${MAX_INSTALLMENTS} installments are recorded. Contact Head Office for any further payment.`}
          </p>
        )}
      </section>

      {user.isAdmin && student.hasForm && (
        <section className="bp-panel">
          <h2>SIDH Candidate ID</h2>
          <SidhForm studentId={student.id} value={detail?.sidh_candidate_id ?? ""} />
        </section>
      )}

      {user.isAdmin && (
        <section className="bp-panel">
          <h2>Discount</h2>
          <DiscountForm studentId={student.id} discount={student.discount} max={Math.max(0, student.courseFee - student.totalPaid)} />
        </section>
      )}
    </>
  );
}
