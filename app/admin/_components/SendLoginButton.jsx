"use client";

import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { sendLoginAction } from "@/app/admin/approvals/actions";

const STATUS = { sent: "Sent", failed: "Failed", not_configured: "SMS not configured" };

// Head Office: "Send login details" (Student List, for students approved on the old website) or
// "Resend login details" (review page). A new temporary password is made and the old one stops
// working, so it asks first. compact: the small Student List version, which stays on the list.
export default function SendLoginButton({ studentId, name, resend = false, compact = false }) {
  const [state, action, pending] = useActionState(sendLoginAction, {});
  const label = resend ? "Resend login details" : "Send login details";
  return (
    <form
      action={action}
      className="adm-step-form"
      onSubmit={(event) => {
        const text = `${label} to ${name}? A new temporary password is made; the student's current password stops working.`;
        if (!window.confirm(text)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={studentId} />
      {compact && <input type="hidden" name="back" value="list" />}
      <button className={compact ? "bp-link adm-link-button bp-nowrap" : "btn btn-line"} disabled={pending}>
        {!compact && <KeyRound size={18} aria-hidden="true" />}
        {pending ? "Sending…" : label}
      </button>
      {state.sent && (
        <small className="bp-muted" role="status">
          Email: {STATUS[state.sent.email]} · Phone: {STATUS[state.sent.phone]}
        </small>
      )}
      {state.error && <small className="bp-field-error" role="alert">{state.error}</small>}
    </form>
  );
}
