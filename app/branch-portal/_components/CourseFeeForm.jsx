"use client";

import { useActionState } from "react";
import { updateCourseAction } from "@/app/branch-portal/(dashboard)/portal-actions";

const FIELDS = [
  ["courseFee", "Course fee (₹)"],
  ["offerFee", "Offer fee (₹)"],
  ["oneTimeFee", "One-time fee (₹)"],
  ["installment1", "1st installment (₹)"],
  ["installment2", "2nd installment (₹)"],
  ["installment3", "3rd installment (₹)"],
  ["admissionFee", "Registration & admission fee (₹)"],
  ["assessmentFee", "NSDC / SSC assessment fee (₹)"],
];

// One course in Courses & Fees. Empty boxes mean "not set".
export default function CourseFeeForm({ course }) {
  const [state, action, pending] = useActionState(updateCourseAction, {});
  const id = `course-${course.id}`;
  return (
    <form action={action} className="bp-panel cc-course" aria-labelledby={id}>
      <h2 id={id}>{course.name}</h2>
      <p className="bp-muted">{course.type === "nsdc" ? "NSDC course (admission and enrollment forms)" : "Online course"}</p>
      {state.error && <p className="bp-alert bp-alert-error" role="alert">{state.error}</p>}
      {state.saved && <p className="bp-alert bp-alert-ok" role="status">{state.saved}</p>}
      <input type="hidden" name="id" value={course.id} />
      <div className="cc-grid bp-grid-form">
        <label>
          Duration
          <input name="duration" maxLength={30} defaultValue={course.duration} placeholder="e.g. 3 MONTHS" />
        </label>
        {FIELDS.map(([name, label]) => (
          <label key={name}>
            {label}
            <input name={name} inputMode="numeric" pattern="[0-9,]{0,9}" defaultValue={course[name] ?? ""} placeholder="Not set" />
          </label>
        ))}
      </div>
      <div className="cc-foot">
        <label className="bp-choice">
          <input type="checkbox" name="active" defaultChecked={course.active} /> Active (shown on the forms)
        </label>
        <button className="btn btn-pink" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}
