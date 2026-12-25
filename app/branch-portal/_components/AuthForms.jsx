"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, loginAction, resetPasswordAction } from "@/app/branch-portal/auth-actions";

function Message({ state }) {
  if (!state?.error) return null;
  return <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>;
}

export function LoginForm({ notice }) {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="bp-form">
      {notice && !state.error && <p className="bp-alert bp-alert-ok" role="status">{notice}</p>}
      <Message state={state} />
      <label>
        Email ID or Branch Code
        <input name="login" type="text" autoComplete="username" required defaultValue={state.login} maxLength={190} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </label>
      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Signing in…" : "Login"}</button>
      <Link href="/branch-portal/forgot-password" className="bp-link">Forgot password?</Link>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, {});
  if (state.sent) {
    return (
      <p className="bp-alert bp-alert-ok" role="status">
        If that email belongs to an active branch account, a reset link is on its way. It works for 30 minutes.
        Check the spam folder too.
      </p>
    );
  }
  return (
    <form action={action} className="bp-form">
      <Message state={state} />
      <label>
        Branch email ID
        <input name="email" type="email" autoComplete="email" required maxLength={190} />
      </label>
      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
      <Link href="/branch-portal/login" className="bp-link">Back to login</Link>
    </form>
  );
}

export function ResetPasswordForm({ token }) {
  const [state, action, pending] = useActionState(resetPasswordAction, {});
  return (
    <form action={action} className="bp-form">
      <Message state={state} />
      <input type="hidden" name="token" value={token} />
      <label>
        New password
        <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <label>
        Confirm new password
        <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
