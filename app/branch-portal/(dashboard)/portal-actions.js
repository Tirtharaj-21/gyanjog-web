"use server";

import { revalidatePath } from "next/cache";
import { forgetVisibleCourses } from "@/lib/portal/course-visibility";
import { redirect } from "next/navigation";
import { query, transaction } from "@/lib/db";
import { commissionFor, field, isoDate, latin1, todayIst } from "@/lib/portal/enrolment";
import { logApproval } from "@/lib/portal/admissions";
import { listCourses, parseCourseForm, updateCourse } from "@/lib/portal/course-fees";
import { readUpload, saveUpload } from "@/lib/portal/files";
import { PAYMENT_METHODS } from "@/lib/portal/form-options";
import { requireUser } from "@/lib/portal/session";
import { getStudent, MAX_INSTALLMENTS } from "@/lib/portal/students";

const MAX_FEE = 1000000;

function wholeRupees(value, { min = 0, max = MAX_FEE } = {}) {
  if (!/^\d{1,7}$/.test(value)) return null;
  const amount = Number(value);
  return amount >= min && amount <= max ? amount : null;
}

export async function recordPaymentAction(_state, formData) {
  const user = await requireUser();
  const student = await getStudent(user, field(formData, "student"));
  if (!student) return { error: "Student not found." };
  // As on the old site: further payments only after Head Office has approved the admission.
  if (student.approvalStatus !== "approved") return { error: "Payments can be recorded only after Head Office approves this admission." };

  const values = {
    amount: field(formData, "amount"),
    date: field(formData, "date"),
    txn_ref: field(formData, "txn_ref"),
    payment_method: field(formData, "payment_method"),
  };
  const errors = {};
  const amount = wholeRupees(values.amount, { min: 1 });
  if (amount === null) errors.amount = "Enter the amount received in whole rupees.";
  const date = isoDate(values.date);
  if (!date || date > todayIst() || date < "2020-01-01") errors.date = "Enter the payment date (not in the future).";
  if (values.txn_ref.length > 100 || !latin1(values.txn_ref)) errors.txn_ref = "Enter the transaction ID (up to 100 characters).";
  if (!PAYMENT_METHODS.includes(values.payment_method)) errors.payment_method = "Choose how the payment was made.";
  const proof = await readUpload(formData.get("proof"), "Payment proof");
  if (proof.error) errors.proof = proof.error;
  if (Object.keys(errors).length) return { errors, values };

  if (values.txn_ref) {
    const [used] = await query("SELECT id FROM pay WHERE txn_ref = ? LIMIT 1", [values.txn_ref]);
    if (used) return { errors: { txn_ref: "A payment with this transaction ID is already recorded." }, values };
  }

  let path;
  try {
    path = await saveUpload(proof.file, "payment-proofs");
  } catch (error) {
    console.error("Upload failed", error);
    return { error: "The payment proof could not be uploaded. Please try again.", values };
  }

  const problem = await transaction(async (run) => {
    // Lock the student row so two payments for the same student are recorded one after the other.
    const [member] = await run(
      "SELECT id, c_fees, a_fees, discount, admission_type, branch, approval_status FROM member WHERE id = ? FOR UPDATE",
      [student.id],
    );
    if (member.approval_status !== "approved") return "Payments can be recorded only after Head Office approves this admission.";
    const earlier = await run("SELECT amount FROM pay WHERE student_id = ?", [String(member.id)]);
    if (earlier.length >= MAX_INSTALLMENTS) return `All ${MAX_INSTALLMENTS} installments are already recorded for this student.`;
    const paid = earlier.reduce((sum, p) => sum + (Math.round(Number.parseFloat(String(p.amount).replace(/[^\d.]/g, ""))) || 0), 0);
    const due = member.c_fees - member.discount - member.a_fees - paid;
    if (amount > due) return `The amount is more than the due payment (₹${Math.max(due, 0).toLocaleString("en-IN")}).`;
    // As pay.php records it: student_id is the member row id.
    await run(
      `INSERT INTO pay (student_id, amount, date, path, commission, branch, txn_ref, payment_method, bill, remark, comm_received)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', '')`,
      [String(member.id), String(amount), date, path, String(commissionFor(amount, member.admission_type)), member.branch,
        values.txn_ref || null, values.payment_method],
    );
    return null;
  });
  if (problem) return { error: problem, values };
  redirect(`/branch-portal/payments?student=${student.id}&saved=payment`);
}

export async function updateDiscountAction(_state, formData) {
  const user = await requireUser();
  if (!user.isAdmin) return { error: "Only Head Office can change discounts." };
  const student = await getStudent(user, field(formData, "student"));
  if (!student) return { error: "Student not found." };
  const discount = wholeRupees(field(formData, "discount"));
  // The discount may not exceed what is still unpaid (otherwise the due would go negative).
  const limit = Math.max(0, student.courseFee - student.totalPaid);
  if (discount === null || discount > limit) {
    return { error: `Enter a discount between ₹0 and ₹${limit.toLocaleString("en-IN")}.` };
  }
  await query("UPDATE member SET discount = ? WHERE id = ?", [discount, student.id]);
  redirect(`/branch-portal/payments?student=${student.id}&saved=discount`);
}

// Head Office only: the SIDH Candidate ID printed on page 1 of the admission form.
export async function updateSidhAction(_state, formData) {
  const user = await requireUser();
  if (!user.isAdmin) return { error: "Only Head Office can add the SIDH Candidate ID." };
  const student = await getStudent(user, field(formData, "student"));
  if (!student?.hasForm) return { error: "Student not found." };
  const value = field(formData, "sidh_candidate_id").toUpperCase();
  if (value && !/^[A-Z0-9][A-Z0-9/-]{0,39}$/.test(value)) {
    return { error: "Enter the SIDH Candidate ID (letters, digits, / and -; up to 40 characters)." };
  }
  await transaction(async (run) => {
    await run("UPDATE member_admission_detail SET sidh_candidate_id = ?, updated_at = NOW() WHERE member_id = ?", [value || null, student.id]);
    await logApproval(run, { memberId: student.id, action: "sidh_changed", reason: value || "(removed)", user });
  });
  // From the approval review page, go back there; otherwise to Payment Update.
  redirect(field(formData, "back") === "review" ? `/admin/approvals/${student.id}?saved=sidh` : `/branch-portal/payments?student=${student.id}&saved=sidh`);
}

// Head Office only: Courses & Fees. Students already registered keep the fee saved with them.
// Courses & Fees: one course. `input` is { id, duration, active, courseFee, ... } with the fees as
// digit strings ("" = not set). The same checks as before run here on the server, whatever the
// page sent. Answers { ok, course } with the saved values, or { error }.
export async function saveCourseFeesAction(input) {
  const user = await requireUser();
  if (!user.isAdmin) return { error: "Only Head Office can change courses and fees." };
  const id = Number(input?.id);
  try {
    const [course] = Number.isSafeInteger(id) ? await query("SELECT id, name FROM course WHERE id = ?", [id]) : [];
    if (!course) return { error: "Course not found. Refresh the page and try again." };
    const get = (name) => {
      if (name === "active") return input?.active === true ? "on" : null;
      const value = input?.[name];
      return typeof value === "string" ? value : null;
    };
    const parsed = parseCourseForm(get);
    if (parsed.error) return { error: parsed.error };
    await updateCourse(id, parsed.values);
    // The public course pages read the table on every request; the footer's course links are part
    // of every page, so every page is refreshed (a course shown or hidden changes them).
    forgetVisibleCourses();
    revalidatePath("/", "layout");
    revalidatePath("/branch-portal/courses");
    const [saved] = await listCourses().then((all) => all.filter((c) => c.id === id));
    return { ok: true, course: saved };
  } catch (error) {
    console.error(`Course ${id} not saved:`, error?.code ?? error?.message);
    return { error: "Not saved: the database could not be reached. Please try again." };
  }
}
