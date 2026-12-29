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

// The search text as used: spaces at the ends removed, runs of spaces made one, at most 100 characters.
export function cleanSearch(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
}

// LIKE pattern for "contains", with %, _ and \ matched as normal characters.
const contains = (text) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

// Phones are stored as 10 digits. Typed numbers may have spaces, dashes, brackets, a +91 (or 91)
// country code or a leading 0; returns the digits to look for, or "" when the text is not a number.
export function phoneDigits(text) {
  if (!/^[+\d\s().-]+$/.test(text)) return "";
  let digits = text.replace(/\D/g, "");
  if (/^\+\s*91/.test(text) || (digits.length === 12 && digits.startsWith("91"))) digits = digits.slice(2);
  digits = digits.replace(/^0+/, ""); // Indian mobile numbers never start with 0
  return digits.length >= 3 ? digits : "";
}

// Name: every typed word must appear (any case, any order). Registration number: any part
// (GMBDA/CC/112249, 112249, GYAN/JAN/2027/111555). Phone: full or partial, see phoneDigits.
// Every value is a parameter: the typed text never becomes part of the SQL.
function searchClause(text) {
  const parts = [];
  const params = [];
  const words = text.split(" ").filter(Boolean);
  parts.push(`(${words.map(() => "m.name LIKE ?").join(" AND ")})`);
  params.push(...words.map(contains));
  parts.push("m.member_id LIKE ?");
  params.push(contains(text.replace(/\s+/g, "")));
  const digits = phoneDigits(text);
  if (digits) {
    parts.push("REPLACE(REPLACE(REPLACE(m.phone, ' ', ''), '-', ''), '+', '') LIKE ?");
    params.push(contains(digits));
  }
  return { sql: `(${parts.join(" OR ")})`, params };
}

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
  const text = cleanSearch(search);
  if (text) {
    const found = searchClause(text);
    where.push(found.sql);
    params.push(...found.params);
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
