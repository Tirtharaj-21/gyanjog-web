import "server-only";
import { createHash } from "node:crypto";
import { query } from "@/lib/db";
import { deleteStoredFile, readUpload, saveUpload } from "@/lib/portal/files";
import { newToken, tokenHash } from "@/lib/portal/passwords";

// The documents of the admission forms. Every file goes to the same private storage as the
// other documents (lib/portal/files.js), never to public/. The real type is checked from the
// file's first bytes on the server.
//
// Files are uploaded one by one while the form is filled in (uploadDocumentAction), so no single
// request goes over Vercel's 4.5 MB limit. Each upload gets a token tied to who uploaded it
// (the "owner": a branch, an enrolment session or a new form's one-time token); the form then
// sends only the tokens, and the server accepts a token only for the same owner and kind.
const MB = 1024 * 1024;
export const DOCUMENTS = {
  photo: { label: "Photo", folder: "student-photos", allowPdf: false, maxBytes: MB },
  qualification_doc: { label: "Highest Qualification marksheet or certificate", folder: "qualification-documents", allowPdf: true, maxBytes: MB },
  payment_proof: { label: "Admission payment proof", folder: "payment-proofs", allowPdf: true, maxBytes: MB },
  signature: { label: "Signature", folder: "student-signatures", allowPdf: false, maxBytes: 2 * MB },
  id_proof: { label: "ID Proof", folder: "id-proofs", allowPdf: true, maxBytes: 2 * MB },
};

const PENDING_PER_OWNER = 20; // per day; a form needs at most five
// The public enrolment form has no sign-in, so its uploads are also limited per visitor
// (by a hash of the IP address) and in total, per hour.
const PUBLIC_PER_IP_HOUR = 30;
const PUBLIC_TOTAL_HOUR = 600;
export const ownerKey = (scope, id) => createHash("sha256").update(`${scope}:${id}`).digest("hex");

// Deletes uploads that no form used within a day (files and rows). Best effort.
async function removeStaleUploads() {
  const rows = await query(
    "SELECT token_hash, stored_path FROM pending_upload WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 DAY) LIMIT 20",
  );
  for (const row of rows) {
    await deleteStoredFile(row.stored_path).catch((error) => console.error("Could not delete an unused upload", error));
    await query("DELETE FROM pending_upload WHERE token_hash = ?", [row.token_hash]);
  }
}

// Checks and stores one uploaded file for a form that is being filled in. Returns { token } or { error }.
// ipHash: given for the public enrolment form (see uploadDocumentAction).
export async function storePendingUpload(owner, kind, value, label, { ipHash = null } = {}) {
  const rules = DOCUMENTS[kind];
  if (!rules) return { error: "This file cannot be uploaded here." };
  const name = label || rules.label;
  const upload = await readUpload(value, name, rules);
  if (upload.error) return { error: upload.error };
  const [{ count }] = await query(
    "SELECT COUNT(*) AS count FROM pending_upload WHERE owner = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 DAY)",
    [owner],
  );
  if (Number(count) >= PENDING_PER_OWNER) return { error: "Too many files were uploaded. Please reload the page and try again." };
  if (ipHash) {
    const [{ fromIp, total }] = await query(
      `SELECT SUM(ip_hash = ?) AS fromIp, COUNT(*) AS total FROM pending_upload
       WHERE ip_hash IS NOT NULL AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)`,
      [ipHash],
    );
    if (Number(fromIp) >= PUBLIC_PER_IP_HOUR || Number(total) >= PUBLIC_TOTAL_HOUR) {
      return { error: "Too many files are being uploaded right now. Please try again in an hour." };
    }
  }
  let stored;
  try {
    stored = await saveUpload(upload.file, rules.folder);
  } catch (error) {
    console.error("Upload failed", error);
    return { error: `${name} could not be uploaded. Please try again.` };
  }
  const token = newToken();
  await query(
    "INSERT INTO pending_upload (token_hash, owner, kind, stored_path, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
    [tokenHash(token), owner, kind, stored, ipHash],
  );
  removeStaleUploads().catch((error) => console.error("Cleaning unused uploads failed", error));
  return { token };
}

// Reads one document of a submitted form: the token of a file uploaded before (name_upload), or
// the file itself (name) when it is small enough to come with the form.
// Returns {} (none), { error } or { document } (pass it to saveDocument once the form is valid).
export async function readDocument(formData, kind, owner, { required = true, label } = {}) {
  const rules = DOCUMENTS[kind];
  const name = label || rules.label;
  const token = String(formData.get(`${kind}_upload`) ?? "");
  if (token) {
    const [row] = /^[A-Za-z0-9_-]{43}$/.test(token)
      ? await query("SELECT token_hash, stored_path FROM pending_upload WHERE token_hash = ? AND owner = ? AND kind = ?", [
        tokenHash(token), owner, kind,
      ])
      : [];
    if (!row) return { error: `${name}: please choose the file again.` };
    return { document: { stored: row.stored_path, tokenHash: row.token_hash } };
  }
  const upload = await readUpload(formData.get(kind), name, { ...rules, required });
  if (upload.error) return { error: upload.error };
  return upload.file ? { document: { file: upload.file, folder: rules.folder } } : {};
}

// The stored value for a document from readDocument (saves it now if it came with the form).
export const saveDocument = async (document) =>
  !document ? null : document.stored ?? saveUpload(document.file, document.folder);

// Once the form is saved: its uploads are in use, so they are no longer "pending".
export async function releaseDocuments(documents) {
  const hashes = documents.map((d) => d?.tokenHash).filter(Boolean);
  if (hashes.length) await query(`DELETE FROM pending_upload WHERE token_hash IN (${hashes.map(() => "?").join(",")})`, hashes);
}

// Reads several documents at once: returns { documents: { kind: document }, errors: { kind: message } }.
export async function readDocuments(formData, owner, specs) {
  const documents = {};
  const errors = {};
  for (const [kind, options] of Object.entries(specs)) {
    const result = await readDocument(formData, kind, owner, options);
    if (result.error) errors[kind] = result.error;
    else documents[kind] = result.document ?? null;
  }
  return { documents, errors };
}
