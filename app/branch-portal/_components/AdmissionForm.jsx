"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { saveAdmissionAction } from "@/app/branch-portal/(dashboard)/admission/actions";
import { prepareFormData } from "@/app/branch-portal/_components/upload";
import CourseFeeBox from "@/app/branch-portal/_components/CourseFeeBox";
import { DocumentField, QpField, SidhBox } from "@/app/branch-portal/_components/AdmissionFields";
import { GENDERS, ID_PROOF_TYPES } from "@/lib/portal/form-options";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function Field({ name, label, hint, children, wide, errors }) {
  return (
    <label className={wide ? "bp-wide" : undefined}>
      {label}
      {children}
      {hint && <small className="bp-muted">{hint}</small>}
      {errors[name] && <span className="bp-field-error">{errors[name]}</span>}
    </label>
  );
}

// The one admission form (the public registration form was retired; everything it asked for is
// here). Step 1 of an admission: "Save & Preview" saves a DRAFT (or the changes to a form that is
// not yet approved) and opens the filled 4-page form.
// admission: null for a new form; when editing, { id, values, idLast4, sidh, files } where files
// says which documents are already saved ({ url, image } or null). A saved file is kept unless a
// new one is chosen; the full ID proof number never comes back to the browser.
export default function AdmissionForm({ courses, branches, today, admission = null }) {
  const [state, action, pending] = useActionState(saveAdmissionAction, {});
  const [clientError, setClientError] = useState(null); // { message, field } from a file check in the browser
  const [preparing, startPreparing] = useTransition();
  const errors = clientError?.field ? { ...state.errors, [clientError.field]: clientError.message } : state.errors ?? {};
  const v = state.values ?? admission?.values ?? {};
  const files = admission?.files ?? {};
  const busy = pending || preparing;
  const editing = Boolean(admission);

  const onSubmit = (event) => {
    event.preventDefault();
    if (busy) return; // pressed twice: the first request is already on its way
    const form = event.currentTarget;
    setClientError(null);
    startPreparing(async () => {
      // Each file is uploaded on its own first (the form has up to five files).
      const { data, error, field } = await prepareFormData(form, { context: "branch" });
      if (error) return setClientError({ message: error, field });
      startPreparing(() => action(data));
    });
  };

  // When editing, a saved file is shown and a new one is optional.
  const savedProps = (kind) => (editing ? { saved: files[kind], required: !files[kind] } : { required: true });

  return (
    <form onSubmit={onSubmit} className="bp-panel bp-grid-form">
      {(errors.form || clientError || Object.keys(errors).length > 0) && (
        <p className="bp-alert bp-alert-error bp-wide" role="alert">
          {errors.form || clientError?.message || "Please correct the highlighted fields."}
        </p>
      )}
      {editing && <input type="hidden" name="id" value={admission.id} />}

      <h2 className="bp-wide">Student details</h2>
      <Field errors={errors} name="name" label="Full name of student (as per Aadhaar / ID proof)" wide>
        <input name="name" required maxLength={100} defaultValue={v.name} autoComplete="off" />
      </Field>
      <Field errors={errors} name="guardian_name" label="Father's / Mother's / Guardian's name" wide>
        <input name="guardian_name" required maxLength={100} defaultValue={v.guardian_name} autoComplete="off" />
      </Field>
      <fieldset>
        <legend>Gender</legend>
        {GENDERS.map((g, i) => (
          <label key={g} className="bp-choice">
            <input type="radio" name="gender" value={g} required={i === 0} defaultChecked={v.gender === g} /> {g}
          </label>
        ))}
        {errors.gender && <span className="bp-field-error">{errors.gender}</span>}
      </fieldset>
      <Field errors={errors} name="dob" label="Date of birth">
        <input name="dob" type="date" required max={today} defaultValue={v.dob} />
      </Field>

      <fieldset className="bp-wide adm-group adm-group-3">
        <legend>ID Proof</legend>
        <Field errors={errors} name="id_proof_type" label="ID proof type">
          <select name="id_proof_type" required defaultValue={v.id_proof_type ?? ""}>
            <option value="" disabled>Choose ID proof</option>
            {ID_PROOF_TYPES.map((t) => <option key={t.value}>{t.value}</option>)}
          </select>
        </Field>
        <Field errors={errors} name="id_proof_number" label="ID proof number"
          hint={admission?.idLast4 ? `Saved number ends in ${admission.idLast4}. Leave empty to keep it.` : "Stored encrypted; screens show only the last 4 characters."}>
          <input name="id_proof_number" required={!admission?.idLast4} maxLength={20} autoComplete="off" spellCheck={false} />
        </Field>
        <DocumentField name="id_proof" label="ID Proof" accept="image/jpeg,image/png,application/pdf" maxMb={2}
          hint="JPG, PNG or PDF, up to 2 MB." error={errors.id_proof} {...savedProps("id_proof")} />
      </fieldset>

      <Field errors={errors} name="address" label="Permanent / residential address" wide>
        <textarea name="address" rows={2} maxLength={800} required defaultValue={v.address} />
      </Field>
      <Field errors={errors} name="city_district" label="City / District">
        <input name="city_district" required maxLength={100} defaultValue={v.city_district} />
      </Field>
      <Field errors={errors} name="pin_code" label="PIN code">
        <input name="pin_code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required defaultValue={v.pin_code} />
      </Field>
      <Field errors={errors} name="phone" label="Mobile number (WhatsApp)" hint="The student's login details are sent to this number.">
        <input name="phone" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} required defaultValue={v.phone} />
      </Field>
      <Field errors={errors} name="email" label="Email ID" hint="This is the student's login ID; the login details are emailed here.">
        <input name="email" type="email" maxLength={70} required defaultValue={v.email} autoComplete="off" />
      </Field>
      <Field errors={errors} name="email_confirm" label="Confirm email ID">
        <input name="email_confirm" type="email" maxLength={70} required defaultValue={v.email_confirm} autoComplete="off" />
      </Field>

      {/* One heading for the qualification: what it is, then its marksheet or certificate. */}
      <fieldset className="bp-wide adm-group">
        <legend>Highest Qualification</legend>
        <Field errors={errors} name="qualification" label="Qualification">
          <input name="qualification" maxLength={300} required defaultValue={v.qualification} placeholder="e.g. Graduate" />
        </Field>
        <DocumentField name="qualification_doc" label="Marksheet or certificate" accept="image/*,application/pdf"
          hint="JPG, PNG or PDF, up to 1 MB." error={errors.qualification_doc} {...savedProps("qualification_doc")} />
      </fieldset>

      <SidhBox apaar={v.apaar_id} error={errors.apaar_id} saved={admission?.sidh ?? ""} />

      <h2 className="bp-wide">Course and fees</h2>
      {branches && (
        <Field errors={errors} name="branch" label="Branch">
          <select name="branch" required defaultValue={v.branch ?? ""}>
            <option value="" disabled>Choose branch</option>
            <option>Head Office</option>
            {branches.map((b) => <option key={b}>{b}</option>)}
          </select>
        </Field>
      )}
      <CourseFeeBox courses={courses} defaults={v} errors={errors} />
      <QpField />
      <Field errors={errors} name="doa" label="Date of admission">
        <input name="doa" type="date" required max={today} defaultValue={v.doa ?? today} />
      </Field>
      <div className="bp-pair">
        <Field errors={errors} name="admission_month" label="Admission month">
          <select name="admission_month" required defaultValue={v.admission_month ?? MONTHS[Number(today.slice(5, 7)) - 1]}>
            {MONTHS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field errors={errors} name="admission_year" label="Admission year">
          <input name="admission_year" inputMode="numeric" pattern="20[0-9]{2}" maxLength={4} required defaultValue={v.admission_year ?? today.slice(0, 4)} />
        </Field>
      </div>
      <Field errors={errors} name="a_fees" label="Admission amount paid (₹)">
        <input name="a_fees" inputMode="numeric" pattern="[0-9]{1,7}" required defaultValue={v.a_fees} />
      </Field>
      <fieldset>
        <legend>Admission type</legend>
        <label className="bp-choice"><input type="radio" name="admission_type" value="new" required defaultChecked={(v.admission_type ?? "new") === "new"} /> New admission</label>
        <label className="bp-choice"><input type="radio" name="admission_type" value="old" defaultChecked={v.admission_type === "old"} /> Re-admission</label>
        {errors.admission_type && <span className="bp-field-error">{errors.admission_type}</span>}
      </fieldset>
      <Field errors={errors} name="txn_ref" label="Transaction ID / UTR (optional)">
        <input name="txn_ref" maxLength={100} defaultValue={v.txn_ref} />
      </Field>

      <h2 className="bp-wide">Documents <small>(photos are resized automatically)</small></h2>
      <DocumentField name="photo" label="Student photo" accept="image/jpeg,image/png,image/webp,image/heic"
        hint="JPG or PNG." error={errors.photo} {...savedProps("photo")} />
      <DocumentField name="signature" label="Signature" accept="image/jpeg,image/png" maxMb={2} signature
        hint="Sign on white paper and upload a clear photo. JPG or PNG, up to 2 MB." error={errors.signature}
        {...savedProps("signature")} />
      {/* Required for every payment mode: for Cash, the signed cash bill is the proof. */}
      <DocumentField name="payment_proof" label="Admission payment proof" accept="image/*,application/pdf" important
        hint="Payment screenshot or bill; for Cash, a photo of the signed cash bill. JPG, PNG or PDF, up to 1 MB."
        missing="Please upload the admission payment proof (payment screenshot or bill; for Cash, the signed cash bill)."
        error={errors.payment_proof} {...savedProps("payment_proof")} />

      <div className="bp-wide bp-actions">
        <button className="btn btn-pink bp-submit" disabled={busy}>{busy ? "Saving…" : "Save & Preview"}</button>
        {editing && <Link href={`/branch-portal/admission/${admission.id}`} className="bp-link">Cancel</Link>}
        <span className="bp-muted">Nothing is sent to Head Office until you press Submit on the next page.</span>
      </div>
    </form>
  );
}
