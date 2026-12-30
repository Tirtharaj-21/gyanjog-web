import "server-only";
import { cookies, headers } from "next/headers";
import { query, transaction } from "@/lib/db";
import { ADMISSION_LOCK } from "@/lib/portal/enrolment";
import { mailErrorReason, sendMail, siteUrl } from "@/lib/portal/mail";
import { hashPassword, matchesLegacyPassword, newToken, tokenHash, verifyPassword } from "@/lib/portal/passwords";
import { linkEarlierEnrolments, TEMP_PASSWORD_HOURS } from "@/lib/student/accounts";
import { ACTIVE_STUDENT_SQL, STUDENT_COOKIE } from "@/lib/student/session";
import { getStudentCourse } from "@/src/data/studentCourses";

// Student login with a student account: login ID = email, password = the temporary password sent
// after approval (changed at first login) or the student's own password. Only hashes are stored.

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const RESET_MINUTES = 30;
const INVALID = "Incorrect email ID or password.";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let dummyHash;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password"));

export const normalizeEmail = (value) => String(value ?? "").trim().toLowerCase();

// ---------------------------------------------------------------- failed attempts
// 5 wrong passwords block that email AND that IP address for 15 minutes. Both are stored only as
// SHA-256 hashes (student_login_failure).
const emailKey = (email) => tokenHash(`student-email:${email}`);
async function ipKey() {
  const list = await headers();
  const ip = (list.get("x-forwarded-for") ?? "").split(",")[0].trim() || list.get("x-real-ip") || "unknown";
  return tokenHash(`student-ip:${ip}`);
}

async function lockedMinutes(keys) {
  const [row] = await query(
    `SELECT MAX(CEIL(TIMESTAMPDIFF(SECOND, NOW(), locked_until) / 60)) AS minutes
     FROM student_login_failure WHERE key_hash IN (${keys.map(() => "?").join(",")}) AND locked_until > NOW()`,
    keys,
  );
  return Number(row?.minutes ?? 0);
}

async function recordFailure(keys) {
  await query("DELETE FROM student_login_failure WHERE updated_at < DATE_SUB(NOW(), INTERVAL 1 DAY)");
  for (const key of keys) {
    await query(
      `INSERT INTO student_login_failure (key_hash, failed, locked_until, updated_at) VALUES (?, 1, NULL, NOW())
       ON DUPLICATE KEY UPDATE
         locked_until = IF(failed + 1 >= ?, DATE_ADD(NOW(), INTERVAL ${LOCK_MINUTES} MINUTE), locked_until),
         failed = IF(failed + 1 >= ?, 0, failed + 1),
         updated_at = NOW()`,
      [key, MAX_FAILED_LOGINS, MAX_FAILED_LOGINS],
    );
  }
}

// ---------------------------------------------------------------- students of the old website
// Students approved before student accounts existed have no account. They get one from Head Office
// ("Send login details") or by "Forgot password". Two more ways, used only on their first login:
//   * a password they already chose on this website (student_credential), always;
//   * the old date-of-birth password, ONLY while STUDENT_OLD_LOGIN=on (off by default; it is the
//     old login that this website replaces). The new password must then be chosen at once.
const oldLoginOn = () => process.env.STUDENT_OLD_LOGIN === "on";

function birthDateCandidates(password) {
  const match = /^(\d{2})[-/.](\d{2})[-/.](\d{4})$/.exec(password.trim());
  return match ? [password, `${match[3]}-${match[2]}-${match[1]}`] : [password];
}

async function accountFromOldLogin(email, password) {
  const rows = await query(
    `SELECT m.id, m.phone, m.password, c.password_hash
     FROM member m LEFT JOIN student_credential c ON c.member_id = m.id
     WHERE LOWER(TRIM(m.email)) = ? AND m.approval_status = 'approved' ORDER BY m.id LIMIT 20`,
    [email],
  );
  let found = null;
  for (const row of rows) {
    if (row.password_hash && (await verifyPassword(password, row.password_hash))) {
      found = { row, chosen: true };
      break;
    }
    if (oldLoginOn() && birthDateCandidates(password).some((value) => matchesLegacyPassword(value, row.password))) {
      found = { row, chosen: false };
      break;
    }
  }
  if (!found) return null;
  const hash = await hashPassword(password);
  return transaction(async (run) => {
    const [existing] = await run("SELECT id, password_hash FROM student_account WHERE email = ? FOR UPDATE", [email]);
    if (existing?.password_hash) return null; // an account with a password: only that password works
    let accountId = existing?.id;
    if (!accountId) {
      const result = await run(
        "INSERT INTO student_account (email, password_hash, must_change_password, created_at, updated_at) VALUES (?, NULL, 0, NOW(), NOW())",
        [email],
      );
      accountId = result.insertId;
    }
    await run(
      `UPDATE student_account SET password_hash = ?, must_change_password = ?,
         temp_password_expires_at = ${found.chosen ? "NULL" : `DATE_ADD(NOW(), INTERVAL ${TEMP_PASSWORD_HOURS} HOUR)`}, updated_at = NOW()
       WHERE id = ?`,
      [hash, found.chosen ? 0 : 1, accountId],
    );
    await run(
      "INSERT IGNORE INTO student_account_member (member_id, account_id, created_at) VALUES (?, ?, NOW())",
      [found.row.id, accountId],
    );
    await linkEarlierEnrolments(run, { accountId, email, phone: found.row.phone });
    return Number(accountId);
  }, ADMISSION_LOCK);
}

// ---------------------------------------------------------------- login
// Returns { accountId, memberId, notEnrolled } or { error }. Why an account cannot be used
// (waiting for approval, rejected, login closed, temporary password expired) is told only after
// a correct password, so the form never reveals anything about an email address.
export async function checkStudentLogin({ email: emailInput, password, courseSlug }) {
  const email = normalizeEmail(emailInput);
  password = String(password ?? "");
  if (!EMAIL_PATTERN.test(email) || email.length > 190 || !password || password.length > 200) {
    return { error: "Enter your email ID (login ID) and your password." };
  }
  const keys = [emailKey(email), await ipKey()];
  const minutes = await lockedMinutes(keys);
  if (minutes > 0) return { error: `Too many failed attempts. Try again in ${minutes} minute(s).` };

  const [account] = await query(
    `SELECT id, password_hash, must_change_password,
       (temp_password_expires_at IS NOT NULL AND temp_password_expires_at < NOW()) AS expired
     FROM student_account WHERE email = ?`,
    [email],
  );
  let accountId = null;
  let expired = false;
  if (account?.password_hash) {
    if (await verifyPassword(password, account.password_hash)) {
      accountId = account.id;
      expired = Number(account.must_change_password) === 1 && Number(account.expired) === 1;
    }
  } else {
    await verifyPassword(password, await getDummyHash());
    accountId = await accountFromOldLogin(email, password);
  }
  if (!accountId) {
    await recordFailure(keys);
    return { error: INVALID };
  }
  await query("DELETE FROM student_login_failure WHERE key_hash = ?", [keys[0]]);
  if (expired) {
    return { error: `Your temporary password has expired (it works for ${TEMP_PASSWORD_HOURS} hours). Use “Forgot password?” to choose a new one, or ask your branch to request new login details.` };
  }

  const rows = await query(
    `SELECT m.id, m.course, m.approval_status, m.login, (${ACTIVE_STUDENT_SQL}) AS usable
     FROM student_account_member l JOIN member m ON m.id = l.member_id WHERE l.account_id = ? ORDER BY m.id`,
    [accountId],
  );
  const usable = rows.filter((row) => Number(row.usable) === 1);
  if (usable.length === 0) {
    if (rows.some((row) => row.approval_status === "approved" && row.login === "no")) {
      return { error: "Your login has been closed by Head Office. Please contact your branch." };
    }
    if (rows.some((row) => row.approval_status === "rejected")) {
      return { error: "Your admission was not approved, so you cannot log in. Please contact your branch." };
    }
    return { error: "Your admission is waiting for approval by Head Office. You will receive your login details after approval." };
  }

  // A course chosen on the course page: open it if the student is enrolled in it.
  const course = courseSlug ? getStudentCourse(courseSlug) : null;
  const match = course ? usable.find((row) => course.dbNames.includes(row.course)) : null;
  const [flags] = await query("SELECT must_change_password FROM student_account WHERE id = ?", [accountId]);
  return {
    accountId: Number(accountId),
    memberId: (match ?? usable[0]).id,
    notEnrolled: course && !match ? course.slug : "",
    mustChange: Number(flags?.must_change_password) === 1,
  };
}

// ---------------------------------------------------------------- passwords of a signed-in student
async function accountHash(student) {
  const [row] = await query("SELECT password_hash FROM student_account WHERE id = ?", [student.accountId]);
  return row?.password_hash ?? null;
}

export async function verifyCurrentPassword(student, password) {
  password = String(password ?? "");
  if (!password || password.length > 200) return false;
  const hash = await accountHash(student);
  return Boolean(hash) && verifyPassword(password, hash);
}

// True when the new password is the temporary password the student signed in with.
export async function reusesCurrentPassword(student, password) {
  const hash = await accountHash(student);
  return Boolean(hash) && verifyPassword(String(password), hash);
}

// Changes the signed-in student's password. Other sessions of the account are ended; this one
// stays signed in. The temporary password stops working.
export async function changeStudentPassword(student, password) {
  await query(
    `UPDATE student_account SET password_hash = ?, must_change_password = 0, temp_password_expires_at = NULL, updated_at = NOW()
     WHERE id = ?`,
    [await hashPassword(password), student.accountId],
  );
  const current = tokenHash((await cookies()).get(STUDENT_COOKIE)?.value ?? "");
  await query("DELETE FROM student_session WHERE account_id = ? AND token_hash <> ?", [student.accountId, current]);
}

// ---------------------------------------------------------------- forgot password
// Same answer whether or not the email exists, so it cannot be used to find students. A student
// approved on the old website gets an account here (linked to their approved enrolments with the
// same email and phone); the link goes only to that email.
export async function requestStudentPasswordReset(emailInput) {
  const email = normalizeEmail(emailInput);
  if (!EMAIL_PATTERN.test(email) || email.length > 190) return { error: "Enter a valid email address." };

  const [recent] = await query(
    "SELECT 1 FROM student_password_reset WHERE email = ? AND created_at > DATE_SUB(NOW(), INTERVAL 2 MINUTE)",
    [email],
  );
  if (recent) return { ok: true }; // at most one email every 2 minutes per address

  const [student] = await query(
    `SELECT m.id, m.name, m.phone FROM member m
     WHERE m.approval_status = 'approved' AND m.status = 'active' AND (m.login IS NULL OR m.login <> 'no')
       AND (m.id IN (SELECT l.member_id FROM student_account_member l JOIN student_account a ON a.id = l.account_id WHERE a.email = ?)
         OR LOWER(TRIM(m.email)) = ?)
     ORDER BY m.id LIMIT 1`,
    [email, email],
  );
  if (!student) return { ok: true };

  await transaction(async (run) => {
    const [account] = await run("SELECT id FROM student_account WHERE email = ? FOR UPDATE", [email]);
    let accountId = account?.id;
    if (!accountId) {
      const result = await run(
        "INSERT INTO student_account (email, password_hash, must_change_password, created_at, updated_at) VALUES (?, NULL, 0, NOW(), NOW())",
        [email],
      );
      accountId = result.insertId;
      await linkEarlierEnrolments(run, { accountId, email, phone: student.phone });
    }
  }, ADMISSION_LOCK);

  const token = newToken();
  await query("DELETE FROM student_password_reset WHERE expires_at < NOW()");
  await query(
    `INSERT INTO student_password_reset (token_hash, email, created_at, expires_at)
     VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ${RESET_MINUTES} MINUTE))`,
    [tokenHash(token), email],
  );
  try {
    await sendMail({
      to: email,
      subject: "Reset your Gyanjog student portal password",
      text: [
        `Hello ${student.name || "student"},`,
        "",
        `Open this link within ${RESET_MINUTES} minutes to choose a new password for the Gyanjog student portal:`,
        siteUrl(`/student-portal/reset-password?token=${token}`),
        "",
        "The link works once. If you did not ask for this, ignore this email; your password stays the same.",
      ].join("\n"),
    });
  } catch (error) {
    // The same answer is shown either way (it must not reveal which emails belong to students);
    // the reason is in the server log, without the link.
    console.error(`Student password reset email failed: ${mailErrorReason(error)}`);
  }
  return { ok: true };
}

export async function isStudentResetTokenValid(token) {
  if (!token || token.length > 100) return false;
  const [row] = await query(
    "SELECT 1 FROM student_password_reset WHERE token_hash = ? AND expires_at > NOW()",
    [tokenHash(token)],
  );
  return Boolean(row);
}

// Sets the account's password, then ends all its sessions. Each link works once; every other
// link sent to the same address stops working too. Checking the link, saving the password and
// using up the link happen in ONE transaction: if anything fails, the link still works and the
// old password stays. Returns true, or false for a missing, wrong, expired or used link.
export async function resetStudentPassword(token, password) {
  if (!token || token.length > 100) return false;
  const hash = tokenHash(token);
  const passwordHash = await hashPassword(password); // slow on purpose: done before the transaction
  return transaction(async (run) => {
    // FOR UPDATE: two submits of the same link wait for each other; the second finds it used.
    const [reset] = await run(
      "SELECT email FROM student_password_reset WHERE token_hash = ? AND expires_at > NOW() FOR UPDATE",
      [hash],
    );
    if (!reset) return false;
    const [account] = await run("SELECT id FROM student_account WHERE email = ? FOR UPDATE", [reset.email]);
    if (!account) return false;
    await run(
      `UPDATE student_account SET password_hash = ?, must_change_password = 0, temp_password_expires_at = NULL, updated_at = NOW()
       WHERE id = ?`,
      [passwordHash, account.id],
    );
    await run("DELETE FROM student_password_reset WHERE email = ?", [reset.email]);
    await run("DELETE FROM student_session WHERE account_id = ?", [account.id]);
    await run("DELETE FROM student_login_failure WHERE key_hash = ?", [emailKey(reset.email)]);
    return true;
  });
}
