import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { newToken, tokenHash } from "@/lib/portal/passwords";

const COOKIE = "gj_portal";
const SESSION_HOURS = 12;
export const LOGIN_PATH = "/branch-portal/login";
export const HOME_PATH = "/branch-portal/profile";

export async function createSession(branchId) {
  const token = newToken();
  await query("DELETE FROM branch_session WHERE expires_at < NOW()");
  await query(
    `INSERT INTO branch_session (token_hash, branch_id, created_at, expires_at)
     VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ${SESSION_HOURS} HOUR))`,
    [tokenHash(token), branchId],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await query("DELETE FROM branch_session WHERE token_hash = ?", [tokenHash(token)]);
  store.delete(COOKIE);
}

export function toUser(row) {
  return {
    id: row.id,
    branchName: row.branch_name,
    code: row.code,
    owner: row.owner,
    address: row.address,
    phone: row.phone,
    email: row.email,
    photo: row.photo,
    // The old PHP portal treats the branch with code "admin" (Head Office) as the administrator.
    isAdmin: row.code === "admin",
  };
}

// The signed-in branch for this request, or null. Checked against the database on every
// request, so logging out, an expired session or a deactivated branch takes effect at once.
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const [row] = await query(
    `SELECT b.id, b.branch_name, b.code, b.owner, b.address, b.phone, b.email, b.photo
     FROM branch_session s JOIN branch b ON b.id = s.branch_id
     WHERE s.token_hash = ? AND s.expires_at > NOW() AND b.status = 'active'`,
    [tokenHash(token)],
  );
  return row ? toUser(row) : null;
});

// For pages and Server Actions.
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN_PATH);
  return user;
}
