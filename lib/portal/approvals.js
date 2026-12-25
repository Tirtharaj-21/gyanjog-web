import "server-only";
import { query } from "@/lib/db";

// The Head Office approval list (/admin/approvals). Drafts are never shown: a branch has not
// submitted them yet.
export const APPROVAL_TABS = ["pending", "sent_back", "approved", "rejected"];
export const APPROVALS_PAGE_SIZE = 25;

const ORDER = {
  // Oldest first, so nothing waits forever.
  pending: "COALESCE(m.submitted_at, m.registered_at, m.doa) ASC, m.id ASC",
  sent_back: "COALESCE(m.submitted_at, m.registered_at, m.doa) ASC, m.id ASC",
  approved: "m.approved_at IS NULL, m.approved_at DESC, m.id DESC",
  rejected: "m.id DESC",
};

function filters({ branch, course, kind, search }) {
  const where = ["m.approval_status <> 'draft'"];
  const params = [];
  // "online": students from the retired online registration form (no branch).
  if (branch) {
    where.push("m.branch = ?");
    params.push(branch === "online" ? "" : branch);
  }
  if (course) {
    where.push("m.course = ?");
    params.push(course);
  }
  if (kind === "nsdc") where.push("m.student_type = 'NSDC'");
  if (kind === "online") where.push("m.student_type <> 'NSDC'");
  const text = String(search ?? "").trim().slice(0, 100);
  if (text) {
    const like = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
    where.push("(m.name LIKE ? OR m.phone LIKE ? OR m.member_id LIKE ?)");
    params.push(like, like, like);
  }
  return { sql: where.join(" AND "), params };
}

// Returns { counts: { pending: n, ... }, rows, total, page, pages } for one tab and the filters.
export async function listApprovals({ tab = "pending", branch = "", course = "", kind = "", search = "", page = 1 } = {}) {
  const status = APPROVAL_TABS.includes(tab) ? tab : "pending";
  const where = filters({ branch, course, kind, search });

  const countRows = await query(
    `SELECT m.approval_status AS status, COUNT(*) AS count FROM member m WHERE ${where.sql} GROUP BY m.approval_status`,
    where.params,
  );
  const counts = Object.fromEntries(APPROVAL_TABS.map((t) => [t, Number(countRows.find((r) => r.status === t)?.count ?? 0)]));
  const total = counts[status];
  const pages = Math.max(1, Math.ceil(total / APPROVALS_PAGE_SIZE));
  const current = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), pages);

  const rows = await query(
    `SELECT m.id, m.member_id, m.name, m.phone, m.branch, m.course, m.student_type, m.c_fees, m.a_fees, m.fee_not_set,
       m.path, m.login,
       DATE_FORMAT(COALESCE(m.submitted_at, m.registered_at), '%d-%m-%Y') AS submitted_on,
       NULLIF(DATE_FORMAT(m.doa, '%d-%m-%Y'), '00-00-0000') AS doa_text,
       (SELECT COALESCE(SUM(CAST(p.amount AS UNSIGNED)), 0) FROM pay p WHERE p.student_id = CAST(m.id AS CHAR)) AS installments
     FROM member m
     WHERE ${where.sql} AND m.approval_status = ?
     ORDER BY ${ORDER[status]}
     LIMIT ${APPROVALS_PAGE_SIZE} OFFSET ${(current - 1) * APPROVALS_PAGE_SIZE}`,
    [...where.params, status],
  );
  return {
    counts,
    rows: rows.map((row) => ({
      ...row,
      courseFee: Number(row.c_fees) || 0,
      paid: (Number(row.a_fees) || 0) + (Number(row.installments) || 0),
      hasPhoto: /^(blob:|local:|profile\/)/.test(String(row.path ?? "")),
    })),
    total,
    page: current,
    pages,
    tab: status,
  };
}

// Course names for the filter: the course table plus any other name stored on students.
export async function approvalCourses() {
  const rows = await query(
    `SELECT name FROM course UNION SELECT DISTINCT course FROM member WHERE course <> '' AND course <> 'Select Course' ORDER BY 1`,
  );
  return rows.map((row) => row.name);
}
