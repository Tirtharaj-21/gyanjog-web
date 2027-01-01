"use client";

import { useEffect, useState } from "react";
import { cleanSignature } from "@/app/branch-portal/_components/upload";

const MB = 1024 * 1024;

// Parts of the branch admission form, laid out as on the original paper form.

// "SIDH Candidate ID (For Office Use)": the label cell on the left; the answer cell is
// divided into two equal rows. Top: APAAR ID (optional). Bottom: SIDH Candidate ID, empty and
// locked for everyone here (Head Office adds it later in the branch portal; the server
// ignores any value sent with the form). saved: the ID already added by Head Office, if any.
export function SidhBox({ apaar, error, saved = "" }) {
  return (
    <div className="bp-wide adm-sidh" role="group" aria-labelledby="adm-sidh-label">
      <div className="adm-sidh-label" id="adm-sidh-label">
        SIDH Candidate ID <small>(For Office Use)</small>
      </div>
      <div className="adm-sidh-answer">
        <label className="adm-sidh-row">
          <span>APAAR ID <small>(optional)</small></span>
          <input name="apaar_id" inputMode="numeric" maxLength={14} defaultValue={apaar} autoComplete="off"
            aria-invalid={error ? true : undefined} />
          {error && <span className="bp-field-error">{error}</span>}
        </label>
        <label className="adm-sidh-row">
          <span>SIDH Candidate ID</span>
          {/* No name: never sent with the form. */}
          <input className="adm-locked" value={saved} disabled readOnly aria-describedby="adm-sidh-note" />
          <small id="adm-sidh-note" className="bp-muted">For office use</small>
        </label>
      </div>
    </div>
  );
}

// "QP Code & NSQF Level": shown where the paper form has it, but nobody fills it in here
// (no name, so nothing is sent; the server ignores it too) and it stays blank on the PDF.
export function QpField() {
  return (
    <label>
      QP Code &amp; NSQF Level
      <input className="adm-locked" value="" disabled readOnly aria-describedby="adm-qp-note" />
      <small id="adm-qp-note" className="bp-muted">Not filled in on this form.</small>
    </label>
  );
}

// A file input with a small preview of the chosen picture (a PDF shows its name).
// kind: upload kind (see lib/portal/documents.js); signature: shows the cleaned signature,
// as it will be printed. saved: the file already saved when editing ({ url, image }); it is shown
// until a new file is chosen, and kept if none is.
// important: a red * after the label. missing: the browser's message when no file is chosen.
export function DocumentField({ name, label, hint, accept, required, maxMb = 1, error, signature = false, saved, wide, important = false, missing }) {
  const [preview, setPreview] = useState(null);

  useEffect(() => () => preview?.url && URL.revokeObjectURL(preview.url), [preview]);

  const onChange = async (event) => {
    event.target.setCustomValidity("");
    const file = event.target.files?.[0];
    if (!file) return setPreview(null);
    if (!file.type.startsWith("image/")) return setPreview({ name: file.name });
    const shown = signature ? await cleanSignature(file) : file;
    setPreview({ url: URL.createObjectURL(shown), name: file.name });
  };

  return (
    <label className={wide ? "bp-wide" : undefined}>
      {important
        ? <span>{label} <span className="bp-field-error" aria-hidden="true">*</span></span>
        : label}
      <input name={name} type="file" accept={accept} required={required} onChange={onChange}
        onInvalid={missing ? (event) => event.target.setCustomValidity(missing) : undefined}
        data-kind={name} data-label={label} data-max-bytes={maxMb * MB} aria-invalid={error ? true : undefined} />
      {hint && <small className="bp-muted">{hint}</small>}
      {saved && !preview && (
        <span className="adm-saved">
          {saved.image && (
            <span className={`adm-preview${signature ? " adm-preview-signature" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a private file served by the branch portal */}
              <img src={saved.url} alt={`Saved ${label.toLowerCase()}`} />
            </span>
          )}
          <small className="bp-muted">
            Saved (<a href={saved.url} target="_blank" rel="noreferrer" className="bp-link">view</a>). Choose a file only to replace it.
          </small>
        </span>
      )}
      {preview && (
        <span className={`adm-preview${signature ? " adm-preview-signature" : ""}`}>
          {preview.url
            // eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file
            ? <img src={preview.url} alt={`Chosen ${label.toLowerCase()}`} />
            : <span>{preview.name}</span>}
        </span>
      )}
      {error && <span className="bp-field-error">{error}</span>}
    </label>
  );
}
