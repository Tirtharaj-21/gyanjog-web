import "server-only";
import { query, transaction } from "@/lib/db";
import { letterNumber, takeNumber, todayInIndia } from "@/lib/portal/numbers";

// Receipt slots shown in the student list: the admission payment and installments 1 to 3.
export const RECEIPT_SLOTS = ["admission", "1", "2", "3"];

// The payment behind a slot of a student from lib/portal/students.js, with the due amount
// left after it (course fee - discount - every payment up to and including this one),
// or null when that payment has not been made.
export function receiptPayment(student, slot) {
  if (slot === "admission") {
    if (!student.admission.payId) return null;
    return {
      payId: student.admission.payId,
      kind: "admission",
      installmentNo: null,
      amount: student.admission.paid,
      paymentDate: student.admission.paidDate,
      paymentMethod: student.admission.method,
      due: null,
    };
  }
  const n = Number(slot);
  const column = student.installmentSlots[n - 1];
  if (!column) return null;
  const index = student.installments.findIndex((p) => p.id === column.payId);
  const payment = student.installments[index];
  // Old students without an admission payment record: use the admission amount on the student.
  const admission = student.admission.payId ? student.admission.paid : student.admission.amount;
  const paidSoFar = admission + student.installments.slice(0, index + 1).reduce((sum, p) => sum + p.amount, 0);
  return {
    payId: payment.id,
    kind: "installment",
    installmentNo: n,
    amount: payment.amount,
    paymentDate: payment.date,
    paymentMethod: payment.method,
    due: student.courseFee - student.discount - paidSoFar,
  };
}

const findReceipt = async (payId, memberId) =>
  (await query(
    `SELECT letter_no AS letterNo, receipt_number AS receiptNumber,
       DATE_FORMAT(receipt_date, '%Y-%m-%d') AS receiptDate
     FROM money_receipt WHERE pay_id = ? AND member_id = ?`,
    [payId, memberId],
  ))[0];

// The receipt's letter number and date. Created (with the next receipt number) the first
// time the receipt is downloaded and stored, so every later download shows the same values.
export async function getOrCreateReceipt(student, payment) {
  const existing = await findReceipt(payment.payId, student.id);
  if (existing) return existing;
  try {
    await transaction(async (run) => {
      const number = await takeNumber(run, "money_receipt");
      const date = todayInIndia();
      await run(
        `INSERT INTO money_receipt (pay_id, member_id, kind, installment_no, receipt_number, letter_no, receipt_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [payment.payId, student.id, payment.kind, payment.installmentNo, number,
          letterNumber({ branch: student.branch, date, number }), date],
      );
    });
  } catch (error) {
    // Two first downloads at the same moment: the other one saved it (and this one's number
    // was rolled back with its transaction, so no number is skipped).
    if (error?.code !== "ER_DUP_ENTRY") throw error;
  }
  return findReceipt(payment.payId, student.id);
}
