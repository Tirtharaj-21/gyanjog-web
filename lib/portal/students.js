import "server-only";
import { query } from "@/lib/db";
import { paymentTypes } from "@/lib/portal/courses";
import { parsePlan } from "@/lib/portal/fee-plan";

// How the old PHP site records money (kept as is, so both sites read the same data):
// - member.c_fees  course fee;  member.a_fees  admission amount;  member.type  one_time | installment
// - The admission payment is a `pay` row whose student_id is member.member_id (admission_branch.php).
// - Every later payment (installment) is a `pay` row whose student_id is member.id (pay.php).
// - member.discount is new (Head Office only). Due = course fee - discount - admission - installments.
// - Installments are numbered in the order they were recorded (pay.id), as their receipts are.
export const MAX_INSTALLMENTS = 3;
export const PAGE_SIZE = 25;

const STUDENT_COLUMNS = `id, member_id, name, phone, email, course, type, admission_type, status, login,
  approval_status, approval_reason,
  a_fees, c_fees, discount, branch, NULLIF(DATE_FORMAT(doa, '%Y-%m-%d'), '0000-00-00') AS doa,
  path, path2, path3, installment_plan, course_duration, payment_mode, fee_not_set,
  EXISTS(SELECT 1 FROM member_admission_detail d WHERE d.member_id = member.id) AS has_form,
  (SELECT d.signature_path FROM member_admission_detail d WHERE d.member_id = member.id) AS signature_path,
  (SELECT d.id_proof_path FROM member_admission_detail d WHERE d.member_id = member.id) AS id_proof_path`;

const money = (value) => Math.round(Number.parseFloat(String(value ?? "").replace(/[^\d.]/g, "")) || 0);

// Rows a user may see: a branch sees its own students; Head Office sees all (or one branch).
function scope(user, branchFilter) {
  if (!user.isAdmin) return { sql: "branch = ?", params: [user.branchName] };
  if (branchFilter) return { sql: "branch = ?", params: [branchFilter] };
  return { sql: "1 = 1", params: [] };
}

function searchClause(search) {
  const text = String(search ?? "").trim().slice(0, 100);
  if (!text) return { sql: "", params: [] };
  const like = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return {
    sql: " AND (member_id LIKE ? OR CAST(id AS CHAR) = ? OR name LIKE ? OR phone LIKE ?)",
    params: [like, text, like, like],
  };
}

// Returns { students, total, page, pages }. With all: true, returns every matching row (export).
export async function listStudents(user, { search, branch, page = 1, all = false } = {}) {
  const where = scope(user, branch);
  const find = searchClause(search);
  const sql = `FROM member WHERE ${where.sql}${find.sql}`;
  const params = [...where.params, ...find.params];

  const [{ total }] = await query(`SELECT COUNT(*) AS total ${sql}`, params);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), pages);
  const limit = all ? "" : ` LIMIT ${PAGE_SIZE} OFFSET ${(current - 1) * PAGE_SIZE}`;
  const rows = await query(`SELECT ${STUDENT_COLUMNS} ${sql} ORDER BY id DESC${limit}`, params);
  return { students: await withPayments(rows), total: Number(total), page: current, pages };
}

// One student the user is allowed to see, or null.
export async function getStudent(user, id) {
  if (!/^[1-9]\d{0,9}$/.test(String(id))) return null;
  const where = scope(user);
  const [row] = await query(`SELECT ${STUDENT_COLUMNS} FROM member WHERE id = ? AND ${where.sql}`, [
    Number(id),
    ...where.params,
  ]);
  return row ? (await withPayments([row]))[0] : null;
}

// Students by row id with their payments, WITHOUT a branch check: only for callers that have
// already checked ownership (the student portal passes the signed-in student's own enrolments).
export async function getStudentsByIds(ids) {
  const list = ids.map(Number).filter((id) => Number.isSafeInteger(id) && id > 0);
  if (!list.length) return [];
  const rows = await query(`SELECT ${STUDENT_COLUMNS} FROM member WHERE id IN (${list.map(() => "?").join(",")}) ORDER BY id`, list);
  return withPayments(rows);
}

// The 1st, 2nd and 3rd installment columns. New payments are limited to three, but a few
// old students have more; those extra payments are added into the 3rd column (count > 1).
// payId is the payment whose receipt the column's button downloads (the 3rd one in column 3).
function slots(installments) {
  const columns = installments
    .slice(0, MAX_INSTALLMENTS - 1)
    .map((p) => ({ amount: p.amount, date: p.date, count: 1, payId: p.id }));
  const rest = installments.slice(MAX_INSTALLMENTS - 1);
  if (rest.length) {
    columns.push({
      amount: rest.reduce((sum, p) => sum + p.amount, 0),
      date: rest.at(-1).date,
      count: rest.length,
      payId: rest[0].id,
    });
  }
  return columns;
}

async function withPayments(rows) {
  if (!rows.length) return [];
  const keys = [...new Set(rows.flatMap((row) => [String(row.id), row.member_id].filter(Boolean)))];
  const payments = [];
  // Chunked so a full export stays within the placeholder limit.
  for (let i = 0; i < keys.length; i += 1000) {
    const chunk = keys.slice(i, i + 1000);
    payments.push(
      ...(await query(
        `SELECT id, student_id, amount, branch, txn_ref, path, payment_method,
           NULLIF(DATE_FORMAT(date, '%Y-%m-%d'), '0000-00-00') AS date
         FROM pay WHERE student_id IN (${chunk.map(() => "?").join(",")})
         ORDER BY id`,
        chunk,
      )),
    );
  }
  return rows.map((row) => summarize(row, payments));
}

function summarize(row, payments) {
  const sameBranch = (payment) => payment.branch.toLowerCase() === row.branch.toLowerCase();
  // Some old student IDs are shared by two students; prefer the row from the student's own branch.
  const admissionRows = payments.filter((payment) => row.member_id && payment.student_id === row.member_id);
  const admissionRow = admissionRows.find(sameBranch) ?? admissionRows[0];
  const installments = payments
    .filter((payment) => payment.student_id === String(row.id))
    .map((payment) => ({
      id: payment.id,
      amount: money(payment.amount),
      date: payment.date,
      reference: payment.txn_ref || "",
      method: payment.payment_method || "",
      hasProof: Boolean(payment.path),
    }));

  const courseFee = money(row.c_fees);
  const admissionAmount = money(row.a_fees);
  const discount = money(row.discount);
  const installmentTotal = installments.reduce((sum, payment) => sum + payment.amount, 0);

  return {
    id: row.id,
    // A draft has no registration number until the branch submits it.
    studentId: row.member_id || (row.approval_status === "draft" ? "" : `GJ/${row.id}`),
    name: row.name,
    phone: row.phone,
    email: row.email,
    course: row.course,
    branch: row.branch,
    status: row.status,
    // draft | pending | sent_back | approved | rejected (lib/portal/approval-status.js)
    approvalStatus: row.approval_status || "pending",
    approvalReason: row.approval_reason || "",
    loginClosed: row.login === "no",
    doa: row.doa || "",
    admissionType: row.admission_type,
    paymentType: paymentTypes[row.type] ?? "Not recorded",
    courseFee,
    // False when no course fee is recorded (shown as "—", never guessed).
    hasFee: courseFee > 0,
    discount,
    admission: {
      amount: admissionAmount,
      date: admissionRow?.date || row.doa || "",
      reference: admissionRow?.txn_ref || "",
      receiptNo: `GJ/${row.id}`,
      // The admission payment record (pay row). Most students admitted on the old site
      // before payments were recorded have none, so they have no admission receipt.
      payId: admissionRow?.id ?? null,
      paid: admissionRow ? money(admissionRow.amount) : 0,
      paidDate: admissionRow?.date || "",
      method: admissionRow?.payment_method || "",
    },
    installments,
    installmentSlots: slots(installments),
    totalPaid: admissionAmount + installmentTotal,
    // Course fee less every payment received (admission and installments) and any discount.
    due: courseFee - discount - admissionAmount - installmentTotal,
    files: {
      photo: row.path, qualification: row.path2, admissionProof: row.path3,
      // Signature and ID proof file: only on admissions made with the new form.
      signature: row.signature_path || null, idProof: row.id_proof_path || null,
    },
    // Saved from the course table at admission (null for students admitted before that).
    installmentPlan: parsePlan(row.installment_plan),
    courseDuration: row.course_duration || "",
    paymentMode: row.payment_mode || "",
    feeNotSet: row.fee_not_set === 1,
    // Admitted with the full admission form (has an admission form PDF).
    hasForm: Number(row.has_form) === 1,
  };
}

export async function listBranches() {
  return query(
    "SELECT id, branch_name, code FROM branch WHERE code <> 'admin' ORDER BY branch_name",
  );
}

export async function getBranchByName(name) {
  const [row] = await query(
    "SELECT branch_name, code, owner, address, phone, email FROM branch WHERE branch_name = ?",
    [name],
  );
  return row ?? null;
}
