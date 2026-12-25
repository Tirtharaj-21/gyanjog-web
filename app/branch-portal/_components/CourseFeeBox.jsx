"use client";

import { useState } from "react";
import { CONTACT_FOR_FEE, inrAmount, PAYMENT_MODES, PAYMENT_OPTIONS, paymentOptionsOf } from "@/lib/portal/fee-plan";

const ORDINALS = ["1st", "2nd", "3rd"];

// Course choice with its duration and fees (read-only; they come from the course table through
// the page) and the payment option and mode. Used by the branch admission form and the online
// enrolment form. Only the course name, option and mode are sent; the server reads the fees again.
export default function CourseFeeBox({ courses, defaults = {}, errors = {}, label = "Course / job role" }) {
  const [courseName, setCourseName] = useState(defaults.course ?? "");
  const [option, setOption] = useState(defaults.type ?? "");
  const course = courses.find((c) => c.name === courseName) ?? null;
  const options = course ? paymentOptionsOf(course) : {};
  const available = Object.keys(options);
  // Keep the chosen option if the course offers it, otherwise the first one it offers.
  const chosen = available.includes(option) ? option : available[0] ?? "";

  return (
    <>
      <label className="bp-wide">
        {label}
        <select name="course" required value={courseName} onChange={(e) => setCourseName(e.target.value)}>
          <option value="" disabled>Choose course</option>
          {courses.map((c) => <option key={c.name}>{c.name}</option>)}
        </select>
        {errors.course && <span className="bp-field-error">{errors.course}</span>}
      </label>

      {course && (
        <div className="bp-wide cf-box" aria-live="polite">
          <dl className="cf-facts">
            <div><dt>Course duration</dt><dd>{course.duration || "Please contact the institute"}</dd></div>
            <div>
              <dt>Course fee</dt>
              <dd>
                {course.courseFee ? inrAmount(course.courseFee) : "—"}
                {course.offerFee ? <span className="cf-offer">Offer fee {inrAmount(course.offerFee)}</span> : null}
              </dd>
            </div>
          </dl>

          {available.length === 0 ? (
            <>
              <p className="cf-contact">{CONTACT_FOR_FEE}</p>
              <input type="hidden" name="type" value="" />
            </>
          ) : (
            <fieldset className="cf-options">
              <legend>Payment option</legend>
              {available.map((key) => (
                <label key={key} className="bp-choice">
                  <input type="radio" name="type" value={key} checked={chosen === key} onChange={() => setOption(key)} />
                  {PAYMENT_OPTIONS[key]}
                </label>
              ))}
              {errors.type && <span className="bp-field-error">{errors.type}</span>}
            </fieldset>
          )}

          {chosen === "one_time" && (
            <p className="cf-amounts"><span>One-time amount</span><strong>{inrAmount(options.one_time)}</strong></p>
          )}
          {chosen === "installment" && (
            <ul className="cf-installments">
              {options.installment.parts.map((amount, i) => (
                <li key={ORDINALS[i]}><span>{ORDINALS[i]} installment</span><strong>{inrAmount(amount)}</strong></li>
              ))}
              <li className="cf-total"><span>Total</span><strong>{inrAmount(options.installment.total)}</strong></li>
            </ul>
          )}

          <label>
            Payment mode
            <select name="payment_mode" required defaultValue={defaults.payment_mode ?? ""}>
              <option value="" disabled>Choose mode</option>
              {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
            {errors.payment_mode && <span className="bp-field-error">{errors.payment_mode}</span>}
          </label>
        </div>
      )}
    </>
  );
}
