"use client";

import { useActionState } from "react";
import { Send, Trash2 } from "lucide-react";
import { deleteDraftAction, submitAdmissionAction } from "@/app/branch-portal/(dashboard)/admission/actions";

// Step 3 of an admission: Submit sends the form to Head Office (PENDING). The button is disabled
// while the request is on its way, and the server accepts a second press without creating anything.
export function SubmitAdmissionButton({ id, again = false }) {
  const [state, action, pending] = useActionState(submitAdmissionAction, {});
  return (
    <form action={action} className="adm-step-form">
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-pink" disabled={pending}>
        <Send size={18} aria-hidden="true" />
        {pending ? "Submitting…" : again ? "Submit again" : "Submit"}
      </button>
      {state.error && <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>}
    </form>
  );
}

export function DeleteDraftButton({ id, name }) {
  const [state, action, pending] = useActionState(deleteDraftAction, {});
  return (
    <form
      action={action}
      className="adm-step-form"
      onSubmit={(event) => {
        if (!window.confirm(`Delete the draft admission of ${name}? This cannot be undone.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn adm-btn-danger" disabled={pending}>
        <Trash2 size={18} aria-hidden="true" />
        {pending ? "Deleting…" : "Delete draft"}
      </button>
      {state.error && <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>}
    </form>
  );
}
