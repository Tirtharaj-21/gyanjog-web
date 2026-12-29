"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { saveCourseFeesAction } from "@/app/branch-portal/(dashboard)/portal-actions";
import { inrAmount, paymentOptionsOf } from "@/lib/portal/fee-plan";

// One course in Courses & Fees. Fee boxes hold digit strings: "" means "not set", "0" means free.
// The server checks everything again (lib/portal/course-fees.js parseCourseForm).

const AMOUNTS = ["courseFee", "offerFee", "oneTimeFee", "installment1", "installment2", "installment3", "admissionFee", "assessmentFee"];
const INSTALLMENTS = ["installment1", "installment2", "installment3"];
const LABELS = {
  courseFee: "Course fee",
  offerFee: "Offer fee",
  oneTimeFee: "One-time fee",
  installment1: "1st installment",
  installment2: "2nd installment",
  installment3: "3rd installment",
  admissionFee: "Registration & admission fee",
  assessmentFee: "NSDC / SSC assessment fee",
};
const NETWORK_ERROR = "Not saved: the server could not be reached. Check the connection and try again.";

const toValues = (course) => ({
  duration: course.duration ?? "",
  active: Boolean(course.active),
  ...Object.fromEntries(AMOUNTS.map((f) => [f, course[f] === null || course[f] === undefined ? "" : String(course[f])])),
});
const toNumbers = (values) => Object.fromEntries(AMOUNTS.map((f) => [f, values[f] === "" ? null : Number(values[f])]));
const sameValues = (a, b) => a.duration === b.duration && a.active === b.active && AMOUNTS.every((f) => a[f] === b[f]);

// Field errors (block saving) and warnings (allowed), using the same rules as the server.
function check(values) {
  const errors = {};
  const warnings = {};
  if (values.duration.length > 30 || !/^[\x20-\x7e]*$/.test(values.duration)) {
    errors.duration = "Up to 30 English characters, e.g. 3 MONTHS.";
  }
  const filled = INSTALLMENTS.filter((f) => values[f] !== "");
  if (filled.length > 0 && filled.length < 3) {
    for (const f of INSTALLMENTS) if (values[f] === "") errors[f] = "Fill this too, or clear all three installments.";
  }
  if (values.oneTimeFee === "0") errors.oneTimeFee = "Cannot be ₹0. Leave it empty if there is no one-time option.";
  for (const f of INSTALLMENTS) if (values[f] === "0") errors[f] = "Cannot be ₹0.";
  const n = toNumbers(values);
  const fixed = (n.admissionFee ?? 0) + (n.assessmentFee ?? 0);
  const total = filled.length === 3 ? INSTALLMENTS.reduce((s, f) => s + n[f], 0) : null;
  const smallest = [n.oneTimeFee || null, total || null].filter(Boolean);
  if (fixed > 0 && smallest.some((t) => fixed > t)) {
    const message = `Registration + assessment (${inrAmount(fixed)}) cannot be more than the one-time fee or the installment total.`;
    if (n.admissionFee) errors.admissionFee = message;
    else errors.assessmentFee = message;
  }
  if (n.offerFee !== null && n.courseFee !== null && n.offerFee > n.courseFee) {
    warnings.offerFee = `Higher than the course fee (${inrAmount(n.courseFee)}). You can still save.`;
  }
  return { errors, warnings, total };
}

// "3 months · One-time ₹4,999", or null when the forms would show "Please contact the institute".
function feeSummary(values) {
  const options = paymentOptionsOf(toNumbers(values));
  const parts = [];
  if (options.one_time) parts.push(`One-time ${inrAmount(options.one_time)}`);
  if (options.installment) parts.push(`3 installments ${inrAmount(options.installment.total)}`);
  return parts.length ? parts.join(" · ") : null;
}

export default function CourseFeeForm({ course, defaultOpen, hidden, onSaved }) {
  const id = useId();
  const [saved, setSaved] = useState(() => toValues(course));
  const [values, setValues] = useState(saved);
  const [open, setOpen] = useState(defaultOpen);
  const [status, setStatus] = useState(null); // { state: "saving" | "saved" | "error", message }
  const [showErrors, setShowErrors] = useState(false);
  const [confirmInactive, setConfirmInactive] = useState(false);

  const dirty = !sameValues(values, saved);
  const saving = status?.state === "saving";
  const { errors, warnings, total } = check(values);
  const hasErrors = Object.keys(errors).length > 0;
  // Installment gaps are shown at once (they are the common slip); other errors once a box is left or Save is pressed.
  const visibleErrors = showErrors ? errors : Object.fromEntries(Object.entries(errors).filter(([f]) => INSTALLMENTS.includes(f)));

  const summary = feeSummary(saved);
  const duration = saved.duration.toLowerCase();

  function set(field, value) {
    setValues((v) => ({ ...v, [field]: value }));
    if (status?.state !== "saving") setStatus(null);
  }

  async function save(confirmed = false) {
    setShowErrors(true);
    if (hasErrors) {
      setStatus({ state: "error", message: "Not saved: fix the boxes marked in red." });
      return;
    }
    if (saved.active && !values.active && !confirmed) {
      setConfirmInactive(true);
      return;
    }
    const sent = values;
    setStatus({ state: "saving" });
    try {
      const result = await saveCourseFeesAction({ id: course.id, ...sent });
      if (!result?.ok) {
        setStatus({ state: "error", message: result?.error || "Not saved. Please try again." });
        return;
      }
      const next = toValues(result.course);
      setSaved(next);
      // Keep anything typed while saving; otherwise show the saved (normalised) values.
      setValues((v) => (sameValues(v, sent) ? next : v));
      setStatus({ state: "saved" });
      setShowErrors(false);
      onSaved?.(result.course);
    } catch {
      setStatus({ state: "error", message: NETWORK_ERROR });
    }
  }

  const field = (name) => {
    const fid = `${id}-${name}`;
    const error = visibleErrors[name];
    const warning = !error && warnings[name];
    return (
      <div className="cm-field" key={name}>
        <label className="cm-label" htmlFor={fid}>{LABELS[name]}</label>
        <div className={`cm-money${error ? " is-invalid" : ""}`}>
          <span className="cm-rupee" aria-hidden="true">₹</span>
          <input
            id={fid}
            className="cm-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            placeholder="Not set"
            value={values[name]}
            onChange={(e) => set(name, e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 7))}
            onBlur={() => errors[name] && setShowErrors(true)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || warning ? `${fid}-msg` : undefined}
          />
        </div>
        {error && <p className="cm-msg cm-msg-error" id={`${fid}-msg`}>{error}</p>}
        {warning && <p className="cm-msg cm-msg-warn" id={`${fid}-msg`}>{warning}</p>}
      </div>
    );
  };

  return (
    <section className="cm-card cm-course" aria-labelledby={`${id}-name`} hidden={hidden}>
      <h2 className="cm-course-title">
        <button type="button" className="cm-course-head" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((o) => !o)}>
          <span className="cm-course-name" id={`${id}-name`}>{course.name}</span>
          <span className="cm-course-meta">
            <span className={`cm-badge${course.type === "nsdc" ? " cm-badge-offline" : ""}`}>{course.type === "nsdc" ? "Offline" : "Online"}</span>
            <span className={`cm-badge${saved.active ? " cm-badge-active" : " cm-badge-muted"}`}>{saved.active ? "Active" : "Inactive"}</span>
            <span className="cm-summary">
              {duration && <>{duration} · </>}
              {summary ?? <span className="cm-fee-missing">Fee not set</span>}
            </span>
            {dirty && <span className="cm-dirty-tag">Unsaved</span>}
          </span>
          <ChevronDown className="cm-chevron" size={20} aria-hidden="true" />
        </button>
      </h2>

      <div className="cm-course-body" id={`${id}-body`} hidden={!open}>
        <fieldset className="cm-group" disabled={saving}>
          <legend className="cm-group-title">Course details</legend>
          <div className="cm-grid-wrap"><div className="cm-grid">
            <div className="cm-field">
              <label className="cm-label" htmlFor={`${id}-duration`}>Duration</label>
              <input
                id={`${id}-duration`}
                className="cm-input cm-input-plain"
                type="text"
                maxLength={30}
                placeholder="e.g. 3 MONTHS"
                value={values.duration}
                onChange={(e) => set("duration", e.target.value)}
                aria-invalid={visibleErrors.duration ? true : undefined}
                aria-describedby={visibleErrors.duration ? `${id}-duration-msg` : undefined}
              />
              {visibleErrors.duration && <p className="cm-msg cm-msg-error" id={`${id}-duration-msg`}>{visibleErrors.duration}</p>}
            </div>
            <div className="cm-field">
              <span className="cm-label" id={`${id}-active-label`}>Active</span>
              <label className="cm-switch-row">
                <input
                  type="checkbox"
                  role="switch"
                  className="cm-switch"
                  checked={values.active}
                  onChange={(e) => set("active", e.target.checked)}
                  aria-labelledby={`${id}-active-label ${id}-active-text`}
                />
                <span id={`${id}-active-text`}>Show this course on the forms</span>
              </label>
            </div>
          </div></div>
        </fieldset>

        <fieldset className="cm-group" disabled={saving}>
          <legend className="cm-group-title">Course fees</legend>
          <p className="cm-group-help">Empty means not set. 0 means free.</p>
          <div className="cm-grid-wrap"><div className="cm-grid">
            {["courseFee", "offerFee", "oneTimeFee"].map(field)}
          </div></div>
        </fieldset>

        <fieldset className="cm-group" disabled={saving}>
          <legend className="cm-group-title">Installments</legend>
          <p className="cm-group-help">Fill all three, or leave all three empty.</p>
          <div className="cm-grid-wrap"><div className="cm-grid cm-grid-3">
            {INSTALLMENTS.map(field)}
          </div></div>
          <p className="cm-total" aria-live="polite">
            {total !== null ? <>Total <strong>{inrAmount(total)}</strong></> : "The total appears when all three are filled."}
          </p>
        </fieldset>

        <fieldset className="cm-group" disabled={saving}>
          <legend className="cm-group-title">Other fees</legend>
          <div className="cm-grid-wrap"><div className="cm-grid">
            {["admissionFee", "assessmentFee"].map(field)}
          </div></div>
        </fieldset>

        <div className="cm-course-foot">
          <SaveStatus status={status} dirty={dirty} />
          <button type="button" className="btn btn-pink cm-btn" onClick={() => save()} disabled={!dirty || saving} aria-busy={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmInactive}
        title={`Make ${course.name} inactive?`}
        confirmLabel="Make inactive"
        onCancel={() => setConfirmInactive(false)}
        onConfirm={() => {
          setConfirmInactive(false);
          save(true);
        }}
      >
        <p>
          It will disappear from the admission and enrolment forms, so no new student can choose it. Students already
          registered keep their course and fee.
        </p>
      </ConfirmDialog>
    </section>
  );
}

// "Saving..." / "Saved" / the error / "Unsaved changes", read out by screen readers.
function SaveStatus({ status, dirty }) {
  let content = null;
  if (status?.state === "error") content = <span className="cm-status cm-status-error" role="alert">{status.message}</span>;
  else if (status?.state === "saving") content = <span className="cm-status">Saving...</span>;
  else if (dirty) content = <span className="cm-status cm-status-dirty">Unsaved changes</span>;
  else if (status?.state === "saved") content = <span className="cm-status cm-status-ok"><Check size={16} aria-hidden="true" /> Saved</span>;
  return <span className="cm-status-slot" aria-live="polite">{content}</span>;
}

// Native modal dialog: traps focus, closes on Escape, and returns focus to the Save button.
function ConfirmDialog({ open, title, confirmLabel, onConfirm, onCancel, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="cm-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <div className="cm-dialog-body">{children}</div>
      <div className="cm-dialog-actions">
        <button type="button" className="btn btn-line cm-btn" onClick={onCancel} autoFocus>Cancel</button>
        <button type="button" className="btn btn-pink cm-btn" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}
