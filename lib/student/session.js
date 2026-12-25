import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { newToken, tokenHash } from "@/lib/portal/passwords";

// Separate cookie and session table from the branch portal, so the two logins never mix.
// A session belongs to a student account (login ID = email) and points at one of its enrolments.
export const STUDENT_COOKIE = "gj_student";
const SESSION_HOURS = 12;
export const STUDENT_LOGIN_PATH = "/student-portal/login";
export const STUDENT_HOME_PATH = "/student-portal/profile";
export const SET_PASSWORD_PATH = "/student-portal/set-password";

// An enrolment the student may use: approved by Head Office (status 'active') and its login not
// closed (login = 'no' is how the old site and Head Office close a student's login).
export const ACTIVE_STUDENT_SQL = "m.approval_status = 'approved' AND m.status = 'active' AND (m.login IS NULL OR m.login <> 'no')";

export async function createStudentSession(memberId, accountId) {
  const token = newToken();
  await query("DELETE FROM student_session WHERE expires_at < NOW()");
  await query(
    `INSERT INTO student_session (token_hash, member_id, account_id, must_change, created_at, expires_at)
     VALUES (?, ?, ?, 0, NOW(), DATE_ADD(NOW(), INTERVAL ${SESSION_HOURS} HOUR))`,
    [tokenHash(token), memberId, accountId],
  );
  (await cookies()).set(STUDENT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function destroyStudentSession() {
  const store = await cookies();
  const token = store.get(STUDENT_COOKIE)?.value;
  if (token) await query("DELETE FROM student_session WHERE token_hash = ?", [tokenHash(token)]);
  store.delete(STUDENT_COOKIE);
}

function toStudent(row) {
  return {
    id: row.id,
    accountId: row.account_id,
    memberId: row.member_id || "",
    name: row.name || "",
    // The login ID (the account's email).
    email: row.login_email,
    phone: row.phone || "",
    address: row.address || "",
    course: row.course || "",
    branch: row.branch || "",
    mustChange: Number(row.must_change_password) === 1,
  };
}

// The signed-in student for this request, or null. Checked against the database on every
// request, so logout, expiry, a closed login or a withdrawn approval takes effect at once.
export const getCurrentStudent = cache(async () => {
  const token = (await cookies()).get(STUDENT_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const [row] = await query(
    `SELECT m.id, m.member_id, m.name, m.phone, m.address, m.course, m.branch, s.account_id,
       a.email AS login_email, a.must_change_password
     FROM student_session s
     JOIN student_account a ON a.id = s.account_id
     JOIN student_account_member l ON l.account_id = a.id AND l.member_id = s.member_id
     JOIN member m ON m.id = s.member_id
     WHERE s.token_hash = ? AND s.expires_at > NOW() AND ${ACTIVE_STUDENT_SQL}`,
    [tokenHash(token)],
  );
  return row ? toStudent(row) : null;
});

// For dashboard pages and actions. A student signed in with a temporary password must choose a
// new password before anything else.
export async function requireStudent({ allowMustChange = false } = {}) {
  const student = await getCurrentStudent();
  if (!student) redirect(STUDENT_LOGIN_PATH);
  if (student.mustChange && !allowMustChange) redirect(SET_PASSWORD_PATH);
  return student;
}
