"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  studentForgotPasswordAction,
  studentLoginAction,
  studentResetPasswordAction,
  studentSetPasswordAction,
} from "@/app/student-portal/auth-actions";

function Message({ state }) {
  if (!state?.error) return null;
  return <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>;
}

export function StudentLoginForm({ course, notice }) {
  const [state, action, pending] = useActionState(studentLoginAction, {});
  const forgotHref = `/student-portal/forgot-password${course ? `?course=${course.slug}` : ""}`;

  return (
    <form action={action} className="bp-form">
      {notice && !state.error && <p className="bp-alert bp-alert-ok" role="status">{notice}</p>}
      <Message state={state} />
      <input type="hidden" name="course" value={course?.slug ?? ""} />
      <label>
        Email ID (login ID)
        <input name="email" type="email" autoComplete="username" required defaultValue={state.email} maxLength={190} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </label>
      <p className="bp-muted sp-hint">
        Your login ID and a temporary password are sent by email and SMS when Head Office approves your admission.
        You choose your own password at the first login.
      </p>

      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Signing in…" : "Login"}</button>
      <Link href={forgotHref} className="bp-link">Forgot password?</Link>
    </form>
  );
}

export function StudentForgotPasswordForm({ loginHref }) {
  const [state, action, pending] = useActionState(studentForgotPasswordAction, {});
  if (state.sent) {
    return (
      <>
        <p className="bp-alert bp-alert-ok" role="status">
          If that email ID belongs to an active student, a reset link is on its way. It works for 30 minutes.
          Check the spam folder too.
        </p>
        <Link href={loginHref} className="bp-link">Back to login</Link>
      </>
    );
  }
  return (
    <form action={action} className="bp-form">
      <Message state={state} />
      <label>
        Registered email ID
        <input name="email" type="email" autoComplete="email" required maxLength={190} />
      </label>
      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
      <Link href={loginHref} className="bp-link">Back to login</Link>
    </form>
  );
}

function NewPasswordFields() {
  return (
    <>
      <label>
        New password
        <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      <label>
        Confirm new password
        <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
    </>
  );
}

export function StudentResetPasswordForm({ token }) {
  const [state, action, pending] = useActionState(studentResetPasswordAction, {});
  // The link was used (e.g. in another tab) or ran out while the form was open.
  if (state.expired) {
    return (
      <div className="bp-form">
        <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>
        <Link href="/student-portal/forgot-password" className="btn btn-pink bp-submit">Request a new link</Link>
      </div>
    );
  }
  return (
    <form action={action} className="bp-form">
      <Message state={state} />
      <input type="hidden" name="token" value={token} />
      <NewPasswordFields />
      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}

export function StudentSetPasswordForm({ askCurrent }) {
  const [state, action, pending] = useActionState(studentSetPasswordAction, {});
  return (
    <form action={action} className="bp-form">
      <Message state={state} />
      {askCurrent && (
        <label>
          Current password
          <input name="current" type="password" autoComplete="current-password" required maxLength={200} />
        </label>
      )}
      <NewPasswordFields />
      <button className="btn btn-pink bp-submit" disabled={pending}>{pending ? "Saving…" : "Save password"}</button>
    </form>
  );
}
