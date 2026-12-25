"use client";

import { useActionState, useState, useTransition } from "react";
import { recordPaymentAction, updateDiscountAction, updateSidhAction } from "@/app/branch-portal/(dashboard)/portal-actions";
import { prepareFormData } from "@/app/branch-portal/_components/upload";
import { PAYMENT_METHODS } from "@/lib/portal/form-options";

// suggested: this installment's amount from the plan saved with the student (if any).
export function PaymentForm({ studentId, today, due, suggested }) {
  const [state, action, pending] = useActionState(recordPaymentAction, {});
  const [clientError, setClientError] = useState("");
  const [preparing, startPreparing] = useTransition();
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const busy = pending || preparing;

  const onSubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setClientError("");
    startPreparing(async () => {
      const { data, error } = await prepareFormData(form);
      if (error) return setClientError(error);
      startPreparing(() => action(data));
    });
  };

  return (
    <form onSubmit={onSubmit} className="bp-grid-form">
      {(state.error || clientError) && <p className="bp-alert bp-alert-error bp-wide" role="alert">{state.error || clientError}</p>}
      <input type="hidden" name="student" value={studentId} />
      <label>
        Amount received (₹)
        <input name="amount" inputMode="numeric" pattern="[0-9]{1,7}" required defaultValue={v.amount ?? (suggested || "")} placeholder={due > 0 ? `Up to ${due}` : ""} />
        {suggested > 0 && <span className="bp-muted">Amount from the student&rsquo;s installment plan; change it if a different amount was paid.</span>}
        {errors.amount && <span className="bp-field-error">{errors.amount}</span>}
      </label>
      <label>
        Payment date
        <input name="date" type="date" required max={today} defaultValue={v.date ?? today} />
        {errors.date && <span className="bp-field-error">{errors.date}</span>}
      </label>
      <label>
        Payment method
        <select name="payment_method" required defaultValue={v.payment_method ?? ""}>
          <option value="" disabled>Choose method</option>
          {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
        </select>
        {errors.payment_method && <span className="bp-field-error">{errors.payment_method}</span>}
      </label>
      <label>
        Transaction ID / UTR (optional)
        <input name="txn_ref" maxLength={100} defaultValue={v.txn_ref} />
        {errors.txn_ref && <span className="bp-field-error">{errors.txn_ref}</span>}
      </label>
      <label>
        Payment proof (bill or screenshot)
        <input name="proof" type="file" accept="image/*,application/pdf" required data-label="Payment proof" />
        {errors.proof && <span className="bp-field-error">{errors.proof}</span>}
      </label>
      <div className="bp-wide bp-actions">
        <button className="btn btn-pink bp-submit" disabled={busy}>{busy ? "Saving…" : "Record installment"}</button>
      </div>
    </form>
  );
}

export function DiscountForm({ studentId, discount, max }) {
  const [state, action, pending] = useActionState(updateDiscountAction, {});
  return (
    <form action={action} className="bp-inline-form">
      {state.error && <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>}
      <input type="hidden" name="student" value={studentId} />
      <label>
        Discount (₹, up to {max.toLocaleString("en-IN")})
        <input name="discount" inputMode="numeric" pattern="[0-9]{1,7}" required defaultValue={discount} />
      </label>
      <button className="btn btn-pink" disabled={pending}>{pending ? "Saving…" : "Save discount"}</button>
    </form>
  );
}

// Head Office only: the SIDH Candidate ID printed on the admission form.
// back: "review" to return to the approval review page after saving.
export function SidhForm({ studentId, value, back = "" }) {
  const [state, action, pending] = useActionState(updateSidhAction, {});
  return (
    <form action={action} className="bp-inline-form">
      {state.error && <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>}
      <input type="hidden" name="student" value={studentId} />
      {back && <input type="hidden" name="back" value={back} />}
      <label>
        SIDH Candidate ID (leave empty to remove)
        <input name="sidh_candidate_id" maxLength={40} defaultValue={value} autoComplete="off" />
      </label>
      <button className="btn btn-pink" disabled={pending}>{pending ? "Saving…" : "Save SIDH ID"}</button>
    </form>
  );
}
