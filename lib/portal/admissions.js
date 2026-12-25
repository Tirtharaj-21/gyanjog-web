import "server-only";
import { query } from "@/lib/db";

// Reading admissions (member rows with their admission-form details) for the branch portal and
// the Head Office approval pages, and the approval history.

// Adds one row to approval_log (never changed or deleted afterwards). user: the signed-in branch
// or Head Office account (lib/portal/session.js).
export async function logApproval(run, { memberId, action, reason = null, user }) {
  await run(
    "INSERT INTO approval_log (member_id, action, reason, done_by, done_by_name, done_at) VALUES (?, ?, ?, ?, ?, NOW())",
    [memberId, action, reason, user?.id ?? null, user?.branchName ?? ""],
  );
}

const COLUMNS = `m.id, m.member_id, m.name, m.phone, m.email, m.course, m.gender, m.address, m.qualification, m.type,
  m.payment_mode, m.branch, m.status, m.login, m.student_type, m.approval_status, m.approval_reason, m.a_fees,
  m.c_fees, m.discount, m.admission_type, m.admission_month, m.admission_year, m.path, m.path2, m.path3,
  m.course_duration, m.installment_plan, m.fee_not_set,
  NULLIF(DATE_FORMAT(m.dob, '%Y-%m-%d'), '0000-00-00') AS dob,
  NULLIF(DATE_FORMAT(m.doa, '%Y-%m-%d'), '0000-00-00') AS doa,
  DATE_FORMAT(COALESCE(m.submitted_at, m.registered_at), '%Y-%m-%d %H:%i') AS submitted_at,
  DATE_FORMAT(m.approved_at, '%Y-%m-%d %H:%i') AS approved_at, m.approved_by,
  COALESCE(DATE_FORMAT(m.updated_at, '%Y-%m-%d %H:%i:%s.%f'), '') AS version,
  d.member_id IS NOT NULL AS has_detail, d.guardian_name, d.id_proof_type, d.id_proof_last4, d.city_district,
  d.pin_code, d.apaar_id, d.sidh_candidate_id, d.signature_path, d.id_proof_path, d.admission_txn_ref`;

// One admission the user may see: Head Office any, a branch only its own. null otherwise.
export async function getAdmission(user, id) {
  if (!/^[1-9]\d{0,9}$/.test(String(id))) return null;
  const [row] = await query(
    `SELECT ${COLUMNS} FROM member m LEFT JOIN member_admission_detail d ON d.member_id = m.id
     WHERE m.id = ? ${user.isAdmin ? "" : "AND m.branch = ?"}`,
    user.isAdmin ? [Number(id)] : [Number(id), user.branchName],
  );
  if (!row) return null;
  return { ...row, hasDetail: Number(row.has_detail) === 1 };
}

export async function getApprovalHistory(memberId) {
  return query(
    `SELECT id, action, reason, done_by_name, DATE_FORMAT(done_at, '%Y-%m-%d %H:%i') AS done_at
     FROM approval_log WHERE member_id = ? ORDER BY id`,
    [memberId],
  );
}

// The saved files of an admission, as the admission form shows them when editing: the branch
// portal's files route checks the branch again before serving any of them.
export function savedFiles(admission) {
  const entry = (stored, doc) => stored
    ? { url: `/branch-portal/files?student=${admission.id}&doc=${doc}`, image: !/\.pdf$/i.test(stored) }
    : null;
  return {
    photo: entry(admission.path, "photo"),
    qualification_doc: entry(admission.path2, "qualification"),
    payment_proof: entry(admission.path3, "admissionProof"),
    signature: entry(admission.signature_path, "signature"),
    id_proof: entry(admission.id_proof_path, "idProof"),
  };
}

// Number of admissions waiting for Head Office (menu badge).
export async function pendingCount() {
  const [{ count }] = await query("SELECT COUNT(*) AS count FROM member WHERE approval_status = 'pending'");
  return Number(count);
}
