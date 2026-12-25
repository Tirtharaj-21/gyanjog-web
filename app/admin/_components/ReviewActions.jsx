"use client";

import { useActionState, useState } from "react";
import { Check, RotateCcw, Undo2, X } from "lucide-react";
import {
  approveAction, moveToPendingAction, rejectAction, sendBackAction, setLoginAction, updateEmailAction,
} from "@/app/admin/approvals/actions";

function Problem({ state }) {
  return state?.error ? <p className="bp-alert bp-alert-error" role="alert">{state.error}</p> : null;
}

// Approve / Send Back / Reject for a pending admission. version: when the review page was
// opened (the form's last change); the server refuses the approval if the branch changed it since.
export function PendingActions({ id, version, name, course }) {
  const [approveState, approve, approving] = useActionState(approveAction, {});
  const [backState, sendBack, sendingBack] = useActionState(sendBackAction, {});
  const [rejectState, reject, rejecting] = useActionState(rejectAction, {});
  const [open, setOpen] = useState(""); // "back" | "reject"
  const busy = approving || sendingBack || rejecting;

  return (
    <div className="adm-review-actions">
      <Problem state={approveState} />
      <Problem state={backState} />
      <Problem state={rejectState} />
      <div className="bp-actions">
        <form
          action={approve}
          onSubmit={(event) => {
            if (!window.confirm(`Approve ${name} for ${course}?`)) event.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={version} />
          <button className="btn adm-btn-approve" disabled={busy}>
            <Check size={18} aria-hidden="true" /> {approving ? "Approving…" : "Approve"}
          </button>
        </form>
        <button type="button" className="btn adm-btn-back" disabled={busy} aria-expanded={open === "back"}
          onClick={() => setOpen(open === "back" ? "" : "back")}>
          <Undo2 size={18} aria-hidden="true" /> Send Back
        </button>
        <button type="button" className="btn adm-btn-danger" disabled={busy} aria-expanded={open === "reject"}
          onClick={() => setOpen(open === "reject" ? "" : "reject")}>
          <X size={18} aria-hidden="true" /> Reject
        </button>
      </div>

      {open === "back" && (
        <form action={sendBack} className="bp-form adm-reason-form">
          <input type="hidden" name="id" value={id} />
          <label>
            What should the branch correct? (shown to the branch)
            <textarea name="reason" rows={3} required minLength={3} maxLength={500} />
          </label>
          <button className="btn adm-btn-back" disabled={busy}>{sendingBack ? "Sending back…" : "Send back to the branch"}</button>
        </form>
      )}
      {open === "reject" && <RejectForm id={id} name={name} action={reject} busy={busy} rejecting={rejecting} />}
    </div>
  );
}

function RejectForm({ id, name, action, busy, rejecting }) {
  return (
    <form
      action={action}
      className="bp-form adm-reason-form"
      onSubmit={(event) => {
        if (!window.confirm(`Reject the admission of ${name}? The record is kept and can be moved back to Pending.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <label>
        Reason for rejection (shown to the branch)
        <textarea name="reason" rows={3} required minLength={3} maxLength={500} />
      </label>
      <button className="btn adm-btn-danger" disabled={busy}>{rejecting ? "Rejecting…" : "Reject admission"}</button>
    </form>
  );
}

// A form sent back to the branch can still be rejected (approval waits for the branch to resubmit).
export function SentBackActions({ id, name }) {
  const [state, reject, rejecting] = useActionState(rejectAction, {});
  const [open, setOpen] = useState(false);
  return (
    <div className="adm-review-actions">
      <Problem state={state} />
      <p className="bp-muted">Waiting for the branch to correct and submit the form again.</p>
      <button type="button" className="btn adm-btn-danger" onClick={() => setOpen(!open)} aria-expanded={open}>
        <X size={18} aria-hidden="true" /> Reject
      </button>
      {open && <RejectForm id={id} name={name} action={reject} busy={rejecting} rejecting={rejecting} />}
    </div>
  );
}

export function MoveToPendingButton({ id, name }) {
  const [state, action, pending] = useActionState(moveToPendingAction, {});
  return (
    <form
      action={action}
      className="adm-review-actions"
      onSubmit={(event) => {
        if (!window.confirm(`Move the admission of ${name} back to Pending?`)) event.preventDefault();
      }}
    >
      <Problem state={state} />
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-line" disabled={pending}>
        <RotateCcw size={18} aria-hidden="true" /> {pending ? "Moving…" : "Move back to Pending"}
      </button>
    </form>
  );
}

// Close or open the login of an approved student.
export function LoginSwitch({ id, name, closed }) {
  const [state, action, pending] = useActionState(setLoginAction, {});
  return (
    <form
      action={action}
      className="adm-step-form"
      onSubmit={(event) => {
        const text = closed ? `Open the login of ${name}?` : `Close the login of ${name}? The student is logged out at once.`;
        if (!window.confirm(text)) event.preventDefault();
      }}
    >
      <Problem state={state} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="login" value={closed ? "yes" : "no"} />
      <button className={`btn ${closed ? "btn-line" : "adm-btn-danger"}`} disabled={pending}>
        {pending ? "Saving…" : closed ? "Open login" : "Close login"}
      </button>
    </form>
  );
}

export function EmailForm({ id, email }) {
  const [state, action, pending] = useActionState(updateEmailAction, {});
  return (
    <form action={action} className="bp-inline-form">
      <Problem state={state} />
      <input type="hidden" name="id" value={id} />
      <label>
        Student&rsquo;s email (login ID)
        <input name="email" type="email" maxLength={70} required defaultValue={email} />
      </label>
      <button className="btn btn-pink" disabled={pending}>{pending ? "Saving…" : "Save email"}</button>
    </form>
  );
}
