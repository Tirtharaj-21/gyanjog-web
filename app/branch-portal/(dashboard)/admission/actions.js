"use server";

import { redirect } from "next/navigation";
import { query, transaction } from "@/lib/db";
import {
  ADMISSION_LOCK, emailBelongsToSomeoneElse, field, findDuplicate, insertDraft, isoDate, latin1, MONTHS, newStudentId,
  readCourseChoice, readStudentFields, todayIst, updateAdmission,
} from "@/lib/portal/enrolment";
import { getAdmission, logApproval } from "@/lib/portal/admissions";
import { BRANCH_EDITABLE } from "@/lib/portal/approval-status";
import { ownerKey, readDocuments, releaseDocuments, saveDocument } from "@/lib/portal/documents";
import { deleteStoredFile } from "@/lib/portal/files";
import { idProofKeyConfigured } from "@/lib/portal/id-proof";
import { requireUser } from "@/lib/portal/session";
import { listBranches } from "@/lib/portal/students";

// The branch Admission Form: Save & Preview (a DRAFT, or changes to a form that is not yet
// approved), Submit (registration number + PENDING) and Delete draft. Every action checks on the
// server that the admission belongs to the signed-in branch (Head Office: any branch) and is in a
// state that allows the change. Approving, sending back and rejecting are Head Office actions
// (app/admin/approvals/actions.js); nothing here can change them.

const MAX_FEE = 1000000;
const DUPLICATE = "A student with this phone number is already admitted to this course.";
const EMAIL_TAKEN = "This email already belongs to another student. Please use a different email address.";
const FILES = {
  photo: { label: "Student photo" },
  signature: {},
  id_proof: {},
  qualification_doc: {},
  payment_proof: {},
};

function wholeRupees(value, { min = 0, max = MAX_FEE } = {}) {
  if (!/^\d{1,7}$/.test(value)) return null;
  const amount = Number(value);
  return amount >= min && amount <= max ? amount : null;
}

const notEditable = (status) => status === "approved"
  ? "This admission has been approved, so it can no longer be changed."
  : "This admission was rejected, so it can no longer be changed.";

export async function saveAdmissionAction(_state, formData) {
  const user = await requireUser();
  const idText = field(formData, "id");
  const existing = idText ? await getAdmission(user, idText) : null;
  if (idText && !existing) return { errors: { form: "Admission not found." } };
  if (existing && !BRANCH_EDITABLE.includes(existing.approval_status)) {
    return { errors: { form: notEditable(existing.approval_status) } };
  }

  const { values: student, idNumber, idType, dob, errors } = readStudentFields(formData, {
    keepIdNumber: Boolean(existing?.hasDetail && existing.id_proof_last4),
  });
  const values = {
    ...student,
    ...Object.fromEntries(["doa", "admission_month", "admission_year", "a_fees", "admission_type", "txn_ref", "branch"]
      .map((n) => [n, field(formData, n)])),
  };
  const today = todayIst();

  // Course, duration and fee come from the course table, never from the browser.
  const choice = await readCourseChoice(values, errors);
  const doa = isoDate(values.doa);
  if (!doa || doa > today || doa < "2020-01-01") errors.doa = "Enter the admission date (not in the future).";
  if (!MONTHS.includes(values.admission_month)) errors.admission_month = "Choose the admission month.";
  if (!/^20\d{2}$/.test(values.admission_year)) errors.admission_year = "Enter the year, e.g. 2026.";
  const admissionFee = wholeRupees(values.a_fees, { min: 1 });
  if (admissionFee === null) errors.a_fees = "Enter the admission amount paid, in whole rupees.";
  else if (choice && !choice.fee.feeNotSet && admissionFee > choice.fee.payable) {
    errors.a_fees = `The admission amount cannot be more than the course fee (₹${choice.fee.payable.toLocaleString("en-IN")}).`;
  }
  if (!["new", "old"].includes(values.admission_type)) errors.admission_type = "Choose new admission or re-admission.";
  if (values.txn_ref.length > 100 || !latin1(values.txn_ref)) errors.txn_ref = "Enter the transaction ID (up to 100 characters).";

  let branch = existing ? existing.branch : user.branchName;
  if (user.isAdmin) {
    const branches = await listBranches();
    branch = branches.find((b) => b.branch_name === values.branch)?.branch_name ?? (values.branch === "Head Office" ? "Head Office" : "");
    if (!branch) errors.branch = "Choose the branch.";
  }

  // Each file was uploaded on its own before the form was sent (lib/portal/documents.js); the form
  // carries only its token, accepted only from this branch. When editing, a file already saved is
  // kept unless a new one is chosen. The SIDH Candidate ID and the QP Code are never read here.
  const saved = existing
    ? { photo: existing.path, qualification_doc: existing.path2, payment_proof: existing.path3,
      signature: existing.signature_path, id_proof: existing.id_proof_path }
    : {};
  const specs = Object.fromEntries(Object.entries(FILES).map(([kind, options]) => [kind, { ...options, required: !saved[kind] }]));
  const { documents, errors: fileErrors } = await readDocuments(formData, ownerKey("branch", user.id), specs);
  Object.assign(errors, fileErrors);

  if (Object.keys(errors).length) return { errors, values };
  if (!idProofKeyConfigured()) {
    console.error("ID_PROOF_ENCRYPTION_KEY is not set; admissions cannot be saved.");
    return { errors: { form: "The server is not set up to store ID proof numbers yet. Please contact Head Office." }, values };
  }
  if (await findDuplicate(query, { phone: values.phone, course: choice.course.name, excludeId: existing?.id ?? 0 })) {
    return { errors: { phone: DUPLICATE }, values };
  }
  if (await emailBelongsToSomeoneElse(values.email, { phone: values.phone, name: values.name, dob, excludeId: existing?.id ?? 0 })) {
    return { errors: { email: EMAIL_TAKEN }, values };
  }

  let files;
  try {
    files = {
      photo: await saveDocument(documents.photo),
      qualificationDoc: await saveDocument(documents.qualification_doc),
      paymentProof: await saveDocument(documents.payment_proof),
      signature: await saveDocument(documents.signature),
      idProof: await saveDocument(documents.id_proof),
    };
  } catch (error) {
    console.error("Upload failed", error);
    return { errors: { form: "The files could not be uploaded. Please try again." }, values };
  }

  const details = {
    values, dob, idType, idNumber, choice, doa, branch, files, admissionFee,
    admissionType: values.admission_type, txnRef: values.txn_ref,
  };
  const result = await transaction(async (run) => {
    if (await findDuplicate(run, { phone: values.phone, course: choice.course.name, excludeId: existing?.id ?? 0 })) {
      return { error: { phone: DUPLICATE } };
    }
    if (!existing) return { id: await insertDraft(run, details) };
    const [before] = await run(
      `SELECT m.path, m.path2, m.path3, d.signature_path, d.id_proof_path
       FROM member m LEFT JOIN member_admission_detail d ON d.member_id = m.id WHERE m.id = ? FOR UPDATE`,
      [existing.id],
    );
    if (!(await updateAdmission(run, existing.id, details))) {
      return { error: { form: "This admission was approved or rejected meanwhile, so it was not changed. Please reload." } };
    }
    if (existing.approval_status !== "draft") await logApproval(run, { memberId: existing.id, action: "edited", user });
    // Documents the branch replaced: their old files are removed after the save (below).
    const replaced = Object.entries(FILE_COLUMNS)
      .map(([kind, column]) => (files[kind] && before?.[column] && before[column] !== files[kind] ? before[column] : null))
      .filter(Boolean);
    return { id: existing.id, replaced };
  }, ADMISSION_LOCK);

  if (result.error) return { errors: result.error, values };
  await releaseDocuments(Object.values(documents)).catch((error) => console.error("Could not release uploads", error));
  for (const stored of result.replaced ?? []) {
    if (await fileUnused(stored)) await deleteStoredFile(stored).catch((error) => console.error("Could not delete a replaced file", error));
  }
  redirect(`/branch-portal/admission/${result.id}?saved=1`);
}

// Where each uploaded document of an admission is stored.
const FILE_COLUMNS = {
  photo: "path", qualificationDoc: "path2", paymentProof: "path3", signature: "signature_path", idProof: "id_proof_path",
};

// A replaced file is deleted only when no record points to it any more (a payment row keeps a copy
// of the payment proof path, for example).
async function fileUnused(stored) {
  const [row] = await query(
    `SELECT (SELECT COUNT(*) FROM member WHERE path = ? OR path2 = ? OR path3 = ?)
       + (SELECT COUNT(*) FROM member_admission_detail WHERE signature_path = ? OR id_proof_path = ?)
       + (SELECT COUNT(*) FROM pay WHERE path = ?) AS uses`,
    [stored, stored, stored, stored, stored, stored],
  );
  return Number(row?.uses) === 0;
}

// Submit: the registration number is created once (it never changes afterwards) and the admission
// payment is recorded once, inside the admission lock, so pressing Submit twice (or in two tabs)
// cannot create a second student, number or payment.
export async function submitAdmissionAction(_state, formData) {
  const user = await requireUser();
  const admission = await getAdmission(user, field(formData, "id"));
  if (!admission) return { error: "Admission not found." };

  const result = await transaction(async (run) => {
    const [row] = await run(
      `SELECT m.id, m.member_id, m.approval_status, m.phone, m.course, m.a_fees, m.path, m.path3, m.commission, m.branch,
         m.payment_mode, NULLIF(DATE_FORMAT(m.doa, '%Y-%m-%d'), '0000-00-00') AS doa,
         d.member_id IS NOT NULL AS has_detail, d.signature_path, d.id_proof_path, d.id_proof_last4, d.admission_txn_ref
       FROM member m LEFT JOIN member_admission_detail d ON d.member_id = m.id WHERE m.id = ? FOR UPDATE`,
      [admission.id],
    );
    if (row.approval_status === "pending") return { id: row.id }; // already submitted (pressed twice)
    if (!["draft", "sent_back"].includes(row.approval_status)) return { error: "This admission can no longer be submitted." };
    if (!Number(row.has_detail) || !row.id_proof_last4 || !row.path || !row.signature_path || !row.id_proof_path || !row.doa) {
      return { error: "Some details or documents are missing (photo, signature, ID proof or admission date). Press Edit and add them." };
    }
    // The admission payment proof is required for every payment mode (for Cash: the cash bill).
    if (!row.path3) return { error: "The admission payment proof is missing. Press Edit and upload it." };
    if (await findDuplicate(run, { phone: row.phone, course: row.course, excludeId: row.id })) return { error: DUPLICATE };

    const studentId = row.member_id || (await newStudentId(run, row.course, row.doa));
    await run(
      `UPDATE member SET member_id = ?, approval_status = 'pending', status = 'inactive', approval_reason = NULL,
         submitted_at = NOW(), updated_at = NOW(3)
       WHERE id = ?`,
      [studentId, row.id],
    );
    // The admission payment, as admission_branch.php records it (student_id = the student ID).
    const [paid] = await run("SELECT id FROM pay WHERE student_id = ? LIMIT 1", [studentId]);
    if (!paid && Number(row.a_fees) > 0) {
      await run(
        `INSERT INTO pay (student_id, amount, date, path, commission, branch, txn_ref, payment_method, bill, remark, comm_received)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', '')`,
        [studentId, String(row.a_fees), row.doa, row.path3, String(row.commission), row.branch, row.admission_txn_ref || null,
          row.payment_mode],
      );
    }
    await logApproval(run, { memberId: row.id, action: row.approval_status === "draft" ? "submitted" : "resubmitted", user });
    return { id: row.id };
  }, ADMISSION_LOCK);

  if (result.error) return { error: result.error };
  redirect(`/branch-portal/admission/${result.id}?submitted=1`);
}

// Only a draft (never submitted: no registration number, no payment record) can be deleted.
export async function deleteDraftAction(_state, formData) {
  const user = await requireUser();
  const admission = await getAdmission(user, field(formData, "id"));
  if (!admission) return { error: "Admission not found." };
  const deleted = await transaction(async (run) => {
    const [row] = await run("SELECT id FROM member WHERE id = ? AND approval_status = 'draft' AND member_id = '' FOR UPDATE", [admission.id]);
    if (!row) return false;
    await run("DELETE FROM member_admission_detail WHERE member_id = ?", [row.id]);
    await run("DELETE FROM member WHERE id = ? AND approval_status = 'draft'", [row.id]);
    return true;
  }, ADMISSION_LOCK);
  if (!deleted) return { error: "Only a draft that has not been submitted can be deleted." };
  // The draft's files are no longer used by anything.
  for (const stored of [admission.path, admission.path2, admission.path3, admission.signature_path, admission.id_proof_path]) {
    if (stored) await deleteStoredFile(stored).catch((error) => console.error("Could not delete a draft file", error));
  }
  redirect("/branch-portal/students?deleted=1");
}
