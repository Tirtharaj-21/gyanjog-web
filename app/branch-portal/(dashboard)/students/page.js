import Link from "next/link";
import { Download, FileDown, Search } from "lucide-react";
import { requireUser } from "@/lib/portal/session";
import { listBranches, listStudents } from "@/lib/portal/students";
import { dmy, inr } from "@/lib/portal/format";
import { APPROVAL_STATUSES } from "@/lib/portal/approval-status";
import SendLoginButton from "@/app/admin/_components/SendLoginButton";

export const metadata = { title: "Student List | Gyanjog Branch Portal" };

const ORDINALS = ["1st", "2nd", "3rd"];
const text = (value) => (typeof value === "string" ? value : "");

// The admission status, with Head Office's reason for a form sent back or rejected.
function StatusCell({ student }) {
  const { label, pill } = APPROVAL_STATUSES[student.approvalStatus] ?? APPROVAL_STATUSES.pending;
  return (
    <td>
      <span className={`bp-pill ${pill}`}>{label}</span>
      {student.loginClosed && student.approvalStatus === "approved" && <small className="bp-muted">Login closed</small>}
      {student.approvalReason && ["sent_back", "rejected"].includes(student.approvalStatus) && (
        <small className="adm-reason-short">{student.approvalReason}</small>
      )}
    </td>
  );
}

// What can be done with the student now. A branch can edit until Head Office approves; payments
// only after approval. Head Office also reviews any admission and sends login details.
function Actions({ student, isAdmin }) {
  const form = `/branch-portal/admission/${student.id}`;
  const status = student.approvalStatus;
  return (
    <td>
      <div className="adm-row-actions">
        {status === "approved" && (
          <Link href={`/branch-portal/payments?student=${student.id}`} className="bp-link bp-nowrap">Update payment</Link>
        )}
        {status === "draft" && <Link href={form} className="bp-link bp-nowrap">Continue</Link>}
        {status === "pending" && <Link href={form} className="bp-link bp-nowrap">View</Link>}
        {["pending", "sent_back"].includes(status) && <Link href={`${form}/edit`} className="bp-link bp-nowrap">Edit</Link>}
        {status === "rejected" && <Link href={form} className="bp-link bp-nowrap">View</Link>}
        {isAdmin && status !== "draft" && (
          <Link href={`/admin/approvals/${student.id}`} className="bp-link bp-nowrap">Review</Link>
        )}
        {isAdmin && status === "approved" && (
          student.email
            ? <SendLoginButton studentId={student.id} name={student.name} compact />
            : <Link href={`/admin/approvals/${student.id}`} className="bp-link bp-nowrap">Add email</Link>
        )}
      </div>
    </td>
  );
}

// One payment column: amount and date, and a button that downloads its money receipt
// ("Not paid" and disabled when there is no payment).
function ReceiptCell({ student, slot, label, payment, recordedAmount = 0 }) {
  if (!payment) {
    // recordedAmount: an admission amount saved on an old student without a payment record.
    return (
      <td className="bp-num">
        {recordedAmount > 0 && inr(recordedAmount)}
        <button type="button" className="bp-receipt bp-receipt-sm" disabled>
          {recordedAmount > 0 ? "No payment record" : "Not paid"}
        </button>
      </td>
    );
  }
  return (
    <td className="bp-num">
      {inr(payment.amount)}
      {payment.date && <small>{dmy(payment.date)}</small>}
      {payment.count > 1 && <small>{payment.count} payments; receipt for the 3rd</small>}
      <a href={`/branch-portal/students/${student.id}/receipt?slot=${slot}`} className="bp-receipt bp-receipt-sm" download
        aria-label={`Download ${label} receipt for ${student.name}`}>
        <Download size={15} aria-hidden="true" />
        {label}
      </a>
    </td>
  );
}

export default async function Page({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const search = text(params.q).trim();
  const branch = user.isAdmin ? text(params.branch) : "";
  const { students, total, page, pages } = await listStudents(user, { search, branch, page: text(params.page) });
  const branches = user.isAdmin ? await listBranches() : [];

  const query = (extra) => {
    const values = new URLSearchParams({ ...(search && { q: search }), ...(branch && { branch }), ...extra });
    const string = values.toString();
    return string ? `?${string}` : "";
  };

  return (
    <>
      {text(params.deleted) === "1" && <p className="bp-alert bp-alert-ok" role="status">The draft admission has been deleted.</p>}
      <div className="bp-title-row">
        <h1 className="bp-title">Student List</h1>
        <a href={`/branch-portal/students/export${query({})}`} className="btn btn-line bp-export" download>
          <FileDown size={18} aria-hidden="true" />
          Export to Excel
        </a>
      </div>

      <form className="bp-search" role="search">
        <label className="bp-search-field">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            name="q"
            defaultValue={search}
            maxLength={100}
            placeholder="Student ID, name or contact number"
            aria-label="Search students"
          />
        </label>
        {user.isAdmin && (
          <select name="branch" defaultValue={branch} aria-label="Branch">
            <option value="">All branches</option>
            <option value="Head Office">Head Office</option>
            {branches.map((b) => (
              <option key={b.id} value={b.branch_name}>{b.branch_name}</option>
            ))}
          </select>
        )}
        <button className="btn btn-pink">Search</button>
        {(search || branch) && <Link href="/branch-portal/students" className="bp-link">Clear</Link>}
        <p className="bp-muted bp-count" aria-live="polite">
          {total === 0 ? "No students found." : `${total} student${total === 1 ? "" : "s"}${search ? ` matching “${search}”` : ""}`}
        </p>
      </form>

      {students.length === 0 ? (
        <div className="bp-empty">
          {search || branch
            ? "No students match this search. Check the spelling or try the student ID or phone number."
            : "No students have been admitted through this branch yet."}
        </div>
      ) : (
        <div className="bp-table-wrap">
          <table className="bp-table">
            <thead>
              <tr>
                {/* The name stays fixed on the left while the table scrolls sideways. */}
                <th className="bp-sticky">Student Name</th>
                <th>Student ID</th>
                <th>Status</th>
                <th>Contact Number</th>
                <th>Course Name</th>
                {user.isAdmin && <th>Branch</th>}
                <th className="bp-num">Course Fees</th>
                <th>Payment Type</th>
                <th className="bp-num">Admission</th>
                {ORDINALS.map((label) => <th key={label} className="bp-num">{label} Installment</th>)}
                <th className="bp-num">Due Payment</th>
                <th className="bp-num">Discount</th>
                <th><span className="bp-sr">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <th scope="row" className="bp-sticky">{student.name}</th>
                  <td className="bp-nowrap">{student.studentId || <small className="bp-muted">Generated after submission</small>}</td>
                  <StatusCell student={student} />
                  <td className="bp-nowrap">{student.phone}</td>
                  <td className="bp-course">{student.course}</td>
                  {user.isAdmin && <td>{student.branch || "—"}</td>}
                  {/* The fee saved with the student; "—" when none is recorded (never guessed). */}
                  <td className="bp-num">{student.hasFee ? inr(student.courseFee) : "—"}</td>
                  <td className="bp-nowrap">{student.paymentType}</td>
                  <ReceiptCell student={student} slot="admission" label="Admission"
                    recordedAmount={student.admission.amount}
                    payment={student.admission.payId && { amount: student.admission.paid, date: student.admission.paidDate }} />
                  {ORDINALS.map((label, n) => (
                    <ReceiptCell key={label} student={student} slot={String(n + 1)} label={`${label} Installment`}
                      payment={student.installmentSlots[n]} />
                  ))}
                  {/* Due = course fees less every payment received (admission and installments) and any
                      discount. Without a recorded course fee there is no due to show. */}
                  <td className={`bp-num ${!student.hasFee ? "" : student.due > 0 ? "bp-due" : "bp-paid"}`}>
                    {student.hasFee ? inr(student.due) : "—"}
                    {/* No badge while the course fee is not set: nothing can be "paid" yet. */}
                    {student.hasFee && !student.feeNotSet && (
                      <span className={`bp-pill ${student.due > 0 ? "bp-pill-unpaid" : "bp-pill-paid"}`}>
                        {student.due > 0 ? "Unpaid" : "Paid"}
                      </span>
                    )}
                  </td>
                  <td className="bp-num">{inr(student.discount)}</td>
                  <Actions student={student} isAdmin={user.isAdmin} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="bp-pages" aria-label="Pages">
          {page > 1 ? <Link href={`/branch-portal/students${query({ page: page - 1 })}`}>‹ Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link href={`/branch-portal/students${query({ page: page + 1 })}`}>Next ›</Link> : <span />}
        </nav>
      )}
    </>
  );
}
