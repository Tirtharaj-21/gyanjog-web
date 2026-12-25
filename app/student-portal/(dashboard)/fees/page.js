import { Download } from "lucide-react";
import { dmy, inr } from "@/lib/portal/format";
import { getFeeSummaries } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";

export const metadata = { title: "Fees & Payments | Gyanjog Student Portal" };

const ORDINALS = ["1st", "2nd", "3rd"];

function Receipt({ enrolmentId, slot, label }) {
  return (
    <a className="bp-receipt" href={`/student-portal/receipt?enrolment=${enrolmentId}&slot=${slot}`} download>
      <Download size={15} aria-hidden="true" /> {label} receipt
    </a>
  );
}

// Course fee, paid, due and the money receipts of the student's own courses (read only).
export default async function Page() {
  const student = await requireStudent();
  const courses = await getFeeSummaries(student);

  return (
    <>
      <h1 className="bp-title">Fees &amp; Payments</h1>
      {courses.map(({ enrolment, fees }) => fees && (
        <section key={enrolment.id} className="bp-panel" aria-labelledby={`fees-${enrolment.id}`}>
          <h2 id={`fees-${enrolment.id}`}>{enrolment.course}</h2>
          <dl className="bp-figures">
            <div><dt>Course fee</dt><dd>{fees.hasFee ? inr(fees.courseFee) : "Not recorded"}</dd></div>
            {fees.discount > 0 && <div><dt>Discount</dt><dd>{inr(fees.discount)}</dd></div>}
            <div><dt>Paid</dt><dd>{inr(fees.totalPaid)}</dd></div>
            <div className={fees.hasFee && fees.due > 0 ? "bp-due" : "bp-paid"}>
              <dt>Due</dt><dd>{fees.hasFee ? inr(Math.max(fees.due, 0)) : "—"}</dd>
            </div>
          </dl>

          <h3>Payments</h3>
          <ul className="sp-list sp-payments">
            <li>
              <span>
                <strong>Admission</strong>
                <small>{inr(fees.admission.amount)}{fees.admission.date && ` · ${dmy(fees.admission.date)}`}</small>
              </span>
              {fees.admission.payId ? <Receipt enrolmentId={enrolment.id} slot="admission" label="Admission" /> : <small className="bp-muted">No receipt</small>}
            </li>
            {fees.installmentSlots.map((slot, n) => (
              <li key={slot.payId}>
                <span>
                  <strong>{ORDINALS[n]} installment</strong>
                  <small>{inr(slot.amount)}{slot.date && ` · ${dmy(slot.date)}`}</small>
                </span>
                <Receipt enrolmentId={enrolment.id} slot={String(n + 1)} label={`${ORDINALS[n]} installment`} />
              </li>
            ))}
          </ul>
          <p className="bp-muted">For a payment that is missing here, please contact your branch.</p>
        </section>
      ))}
    </>
  );
}
