import "server-only";
import { query } from "@/lib/db";
import { mailErrorReason, sendMail, siteUrl } from "@/lib/portal/mail";
import {
  hashPassword,
  matchesLegacyPassword,
  MIN_PASSWORD_LENGTH,
  newToken,
  tokenHash,
  verifyPassword,
} from "@/lib/portal/passwords";

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const RESET_MINUTES = 30;
const INVALID = "Incorrect email/branch code or password.";
// Verified when no branch matches, so a wrong email takes as long as a wrong password.
let dummyHash;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password"));

// Returns { branchId } on success or { error }.
export async function checkLogin(identifier, password) {
  const login = String(identifier ?? "").trim();
  if (!login || !password) return { error: "Enter your email or branch code and your password." };

  const rows = await query(
    `SELECT id, status, password, password_hash, locked_until > NOW() AS locked,
            CEIL(TIMESTAMPDIFF(SECOND, NOW(), locked_until) / 60) AS lock_minutes
     FROM branch WHERE email = ? OR code = ? LIMIT 2`,
    [login.toLowerCase(), login],
  );
  if (rows.length !== 1) {
    await verifyPassword(password, await getDummyHash());
    return { error: INVALID };
  }
  const branch = rows[0];
  if (branch.locked) {
    return { error: `Too many failed attempts. Try again in ${branch.lock_minutes} minute(s).` };
  }

  let valid;
  if (branch.password_hash) {
    valid = await verifyPassword(password, branch.password_hash);
  } else {
    // First login on the new site with the old portal's password: keep a hash from now on.
    await verifyPassword(password, await getDummyHash());
    valid = matchesLegacyPassword(password, branch.password);
    if (valid) {
      await query("UPDATE branch SET password_hash = ? WHERE id = ?", [await hashPassword(password), branch.id]);
    }
  }

  if (!valid) {
    await query(
      `UPDATE branch SET
         locked_until = IF(failed_logins + 1 >= ?, DATE_ADD(NOW(), INTERVAL ${LOCK_MINUTES} MINUTE), locked_until),
         failed_logins = IF(failed_logins + 1 >= ?, 0, failed_logins + 1)
       WHERE id = ?`,
      [MAX_FAILED_LOGINS, MAX_FAILED_LOGINS, branch.id],
    );
    return { error: INVALID };
  }

  await query("UPDATE branch SET failed_logins = 0, locked_until = NULL WHERE id = ?", [branch.id]);
  if (branch.status !== "active") {
    return { error: "This branch account is inactive. Please contact Head Office." };
  }
  return { branchId: branch.id };
}

// Always behaves the same whether or not the email exists, so it cannot be used to find accounts.
export async function requestPasswordReset(emailInput) {
  const email = String(emailInput ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
    return { error: "Enter a valid email address." };
  }
  const [branch] = await query(
    `SELECT id, branch_name, reset_expires > DATE_ADD(NOW(), INTERVAL ${RESET_MINUTES - 2} MINUTE) AS recent
     FROM branch WHERE email = ? AND status = 'active'`,
    [email],
  );
  // At most one email every 2 minutes per branch.
  if (branch && !branch.recent) {
    const token = newToken();
    await query(
      `UPDATE branch SET reset_token_hash = ?, reset_expires = DATE_ADD(NOW(), INTERVAL ${RESET_MINUTES} MINUTE)
       WHERE id = ?`,
      [tokenHash(token), branch.id],
    );
    try {
      await sendMail({
        to: email,
        subject: "Reset your Gyanjog branch portal password",
        text: [
          `A password reset was requested for the ${branch.branch_name} branch account.`,
          "",
          `Open this link within ${RESET_MINUTES} minutes to choose a new password:`,
          siteUrl(`/branch-portal/reset-password?token=${token}`),
          "",
          "If you did not ask for this, ignore this email; your password stays the same.",
        ].join("\n"),
      });
    } catch (error) {
      // Same answer either way; the reason is in the server log, without the link.
      console.error(`Branch password reset email failed: ${mailErrorReason(error)}`);
    }
  }
  return { ok: true };
}

export async function isResetTokenValid(token) {
  if (!token || token.length > 100) return false;
  const [row] = await query(
    "SELECT id FROM branch WHERE reset_token_hash = ? AND reset_expires > NOW() AND status = 'active'",
    [tokenHash(token)],
  );
  return Boolean(row);
}

export function passwordProblem(password, confirm) {
  if (String(password ?? "").length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > 200) return "That password is too long.";
  if (password !== confirm) return "The two passwords do not match.";
  return null;
}

// Sets the new password and signs the branch out everywhere. The old PHP portal's
// plain-text password is left unchanged (see db/migrations/LATER_retire_plaintext_*.sql).
export async function resetPassword(token, password) {
  if (!token || token.length > 100) return false;
  const hash = tokenHash(token);
  const [branch] = await query(
    "SELECT id FROM branch WHERE reset_token_hash = ? AND reset_expires > NOW() AND status = 'active'",
    [hash],
  );
  if (!branch) return false;
  const result = await query(
    `UPDATE branch SET password_hash = ?, reset_token_hash = NULL, reset_expires = NULL,
       failed_logins = 0, locked_until = NULL
     WHERE id = ? AND reset_token_hash = ? AND reset_expires > NOW()`,
    [await hashPassword(password), branch.id, hash],
  );
  if (result.affectedRows !== 1) return false;
  await query("DELETE FROM branch_session WHERE branch_id = ?", [branch.id]);
  return true;
}
