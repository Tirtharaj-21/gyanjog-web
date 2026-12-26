"use server";

import { notFound, redirect } from "next/navigation";
import { query, transaction } from "@/lib/db";
import { logApproval } from "@/lib/portal/admissions";
import {
  ADMISSION_LOCK, commissionFor, EMAIL_PATTERN, emailBelongsToSomeoneElse, field, latin1, newStudentId, normalizeEmail, todayIst,
} from "@/lib/portal/enrolment";
import { requireUser } from "@/lib/portal/session";
import {
  accountForMember, attachAccount, linkEarlierEnrolments, newTemporaryPassword, replacePassword, sendLoginDetails,
} from "@/lib/student/accounts";

// Head Office actions on an admission. Each one checks on the server that the signed-in account is
// Head Office (a branch or a student calling it directly gets "not found"), changes data only
// through a POST (Server Action), changes a row only from the state it expects (so two people
// pressing the same button change it once), and adds a row to approval_log.

const VERSION_SQL = "COALESCE(DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i:%s.%f'), '')";
const ALREADY = "This student was already updated. Please reload.";

async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return user;
}

const memberId = (formData) => {
  const id = field(formData, "id");
  return /^[1-9]\d{0,9}$/.test(id) ? Number(id) : null;
};

function readReason(formData) {
  const reason = field(formData, "reason").replace(/\s+/g, " ");
  if (reason.length < 3) return { error: "Please write the reason." };
  if (reason.length > 500 || !latin1(reason)) return { error: "Write the reason in English, up to 500 characters." };
  return { reason };
}

const done = (id, saved) => redirect(`/admin/approvals/${id}?saved=${saved}`);

async function loadMember(id) {
  const [row] = await query(
    `SELECT id, name, email, phone, course, member_id, approval_status, login, path3,
       NULLIF(DATE_FORMAT(doa, '%Y-%m-%d'), '0000-00-00') AS doa, ${VERSION_SQL} AS version
     FROM member WHERE id = ?`,
    [id],
  );
  return row ?? null;
}

// APPROVE. In one transaction: the member row changes only if it is still pending and unchanged
// since the review page was opened; the student account is created (or this course is added to
// the student's existing account, keeping its password) and the action is logged. The login
// details are sent only after the transaction is saved, by the one request that approved it.
export async function approveAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const version = field(formData, "version");
  const member = id && (await loadMember(id));
  if (!member) return { error: "Student not found." };
  if (member.approval_status !== "pending") return { error: ALREADY };
  if (member.version !== version) return { error: "The branch changed this form. Please review it again." };
  const email = normalizeEmail(member.email);
  if (!EMAIL_PATTERN.test(email)) return { error: "This student has no valid email address. Add the email first (below)." };

  const temp = await newTemporaryPassword();
  let result;
  try {
    result = await transaction(async (run) => {
      const changed = await run(
        `UPDATE member SET approval_status = 'approved', status = 'active', login = 'yes', approved_by = ?,
           approved_at = NOW(), approval_reason = NULL
         WHERE id = ? AND approval_status = 'pending' AND ${VERSION_SQL} = ?`,
        [user.id, id, version],
      );
      if (changed.affectedRows !== 1) {
        const [now] = await run(`SELECT approval_status, ${VERSION_SQL} AS version FROM member WHERE id = ?`, [id]);
        return { error: now?.approval_status !== "pending" ? ALREADY : "The branch changed this form. Please review it again." };
      }
      // Old-site admissions waiting without a student ID get one now (new ones got it on Submit).
      let studentId = member.member_id;
      if (!studentId) {
        studentId = await newStudentId(run, member.course, member.doa || todayIst());
        await run("UPDATE member SET member_id = ? WHERE id = ?", [studentId, id]);
      }
      const account = await attachAccount(run, { memberId: id, email, tempHash: temp.hash });
      await logApproval(run, { memberId: id, action: "approved", user });
      return { account, studentId };
    }, ADMISSION_LOCK);
  } catch (error) {
    console.error("Approval failed", error.code ?? error.message);
    return { error: "The approval could not be saved (check that the course is valid). Nothing was changed." };
  }
  if (result.error) return { error: result.error };

  const sent = await sendLoginDetails({
    memberId: id, accountId: result.account.accountId, email, phone: member.phone, name: member.name,
    course: member.course, studentId: result.studentId, password: result.account.created ? temp.password : null,
  });
  done(id, sent.delivered ? "approved" : "approved_not_sent");
}

// SEND BACK: the branch corrects the form and submits it again (it then returns to Pending).
export async function sendBackAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const { reason, error } = readReason(formData);
  if (error) return { error };
  const changed = await transaction(async (run) => {
    const result = await run(
      "UPDATE member SET approval_status = 'sent_back', status = 'inactive', approval_reason = ? WHERE id = ? AND approval_status = 'pending'",
      [reason, id],
    );
    if (result.affectedRows !== 1) return false;
    await logApproval(run, { memberId: id, action: "sent_back", reason, user });
    return true;
  });
  if (!changed) return { error: ALREADY };
  done(id, "sent_back");
}

// The admission payment rows of an enrolment (old rule: student_id = its student ID or row id).
const PAYMENT_ROWS = "student_id IN (?, ?) AND student_id <> ''";

// REJECT: never deletes anything. The record stays (status inactive, the student cannot log in),
// and the branch commission on its payments that has not been paid out yet is set to 0, so it is
// not counted in what is due to the branch. "Move back to Pending" restores it.
export async function rejectAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const { reason, error } = readReason(formData);
  if (error) return { error };
  const changed = await transaction(async (run) => {
    const [member] = await run("SELECT member_id FROM member WHERE id = ? FOR UPDATE", [id]);
    if (!member) return false;
    const result = await run(
      `UPDATE member SET approval_status = 'rejected', status = 'inactive', approval_reason = ?
       WHERE id = ? AND approval_status IN ('pending', 'sent_back')`,
      [reason, id],
    );
    if (result.affectedRows !== 1) return false;
    await run(`UPDATE pay SET commission = '0' WHERE ${PAYMENT_ROWS} AND comm_received = ''`, [member.member_id, String(id)]);
    await logApproval(run, { memberId: id, action: "rejected", reason, user });
    return true;
  });
  if (!changed) return { error: ALREADY };
  done(id, "rejected");
}

// MOVE BACK TO PENDING (a rejection made by mistake).
export async function moveToPendingAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const changed = await transaction(async (run) => {
    const [member] = await run("SELECT member_id, admission_type FROM member WHERE id = ? FOR UPDATE", [id]);
    if (!member) return false;
    const result = await run(
      "UPDATE member SET approval_status = 'pending', status = 'inactive', approval_reason = NULL WHERE id = ? AND approval_status = 'rejected'",
      [id],
    );
    if (result.affectedRows !== 1) return false;
    // The commission of payments not yet paid out, by the old rule (30% new, 10% re-admission).
    const payments = await run(`SELECT id, amount FROM pay WHERE ${PAYMENT_ROWS} AND comm_received = ''`, [member.member_id, String(id)]);
    for (const payment of payments) {
      const amount = Math.round(Number.parseFloat(String(payment.amount).replace(/[^\d.]/g, "")) || 0);
      await run("UPDATE pay SET commission = ? WHERE id = ?", [String(commissionFor(amount, member.admission_type)), payment.id]);
    }
    await logApproval(run, { memberId: id, action: "moved_to_pending", user });
    return true;
  });
  if (!changed) return { error: ALREADY };
  done(id, "pending");
}

// CLOSE / OPEN LOGIN of an approved student (member.login, as on the old site). Closing ends the
// student's sessions at once; the next page they open asks them to log in, and login is refused.
export async function setLoginAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const open = field(formData, "login") === "yes";
  const changed = await transaction(async (run) => {
    const result = await run(
      "UPDATE member SET login = ? WHERE id = ? AND approval_status = 'approved' AND login <> ?",
      [open ? "yes" : "no", id, open ? "yes" : "no"],
    );
    if (result.affectedRows !== 1) return false;
    if (!open) await run("DELETE FROM student_session WHERE member_id = ?", [id]);
    await logApproval(run, { memberId: id, action: open ? "login_opened" : "login_closed", user });
    return true;
  });
  if (!changed) return { error: ALREADY };
  done(id, open ? "login_opened" : "login_closed");
}

// SEND / RESEND LOGIN DETAILS of an approved student: a new temporary password, sent by email and
// phone. Also used for students approved on the old website, who get their account here.
// A student who already has an account keeps the current password until the new one has reached
// them: the new password replaces it only after the mail server accepted the email (or the SMS was
// sent). If sending fails, nothing changes for the student and Head Office sees the reason.
export async function sendLoginAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const member = id && (await loadMember(id));
  if (!member) return { error: "Student not found." };
  if (member.approval_status !== "approved") return { error: "Login details are sent only to approved students." };
  if (member.login === "no") return { error: "This student's login is closed. Open it first." };
  const linked = await accountForMember(id);
  const email = linked?.email ?? normalizeEmail(member.email);
  if (!EMAIL_PATTERN.test(email)) return { error: "This student has no valid email address. Add the email first." };

  const temp = await newTemporaryPassword();
  // A new account starts with the new temporary password (there is no older password to keep).
  const account = await transaction(async (run) => {
    const attached = await attachAccount(run, { memberId: id, email, tempHash: temp.hash });
    await linkEarlierEnrolments(run, { accountId: attached.accountId, email, phone: member.phone });
    return attached;
  }, ADMISSION_LOCK);

  const sent = await sendLoginDetails({
    memberId: id, accountId: account.accountId, email, phone: member.phone, name: member.name, course: member.course,
    studentId: member.member_id || `GJ/${id}`, password: temp.password,
  });
  await transaction(async (run) => {
    if (sent.delivered && !account.created) await replacePassword(run, account.accountId, temp.hash);
    if (sent.delivered) await logApproval(run, { memberId: id, action: "login_sent", user });
  }, ADMISSION_LOCK);

  if (field(formData, "back") === "list") return { sent };
  done(id, sent.delivered ? "login_sent" : "login_failed");
}

// Head Office adds or corrects the email of a student who has no login account yet (for example an
// old student whose email is missing). Once an account exists, its login ID is not changed here.
export async function updateEmailAction(_state, formData) {
  const user = await requireAdmin();
  const id = memberId(formData);
  const member = id && (await loadMember(id));
  if (!member) return { error: "Student not found." };
  if (await accountForMember(id)) return { error: "This student already has a login account; its login ID cannot be changed here." };
  const email = normalizeEmail(field(formData, "email"));
  if (!EMAIL_PATTERN.test(email) || email.length > 70 || !latin1(email)) return { error: "Enter a valid email address (up to 70 characters)." };
  const [person] = await query("SELECT name, DATE_FORMAT(dob, '%Y-%m-%d') AS dob FROM member WHERE id = ?", [id]);
  if (await emailBelongsToSomeoneElse(email, { phone: member.phone, name: person.name, dob: person.dob, excludeId: id })) {
    return { error: "This email already belongs to another student. Please use a different email address." };
  }
  await transaction(async (run) => {
    await run("UPDATE member SET email = ? WHERE id = ?", [email, id]);
    await logApproval(run, { memberId: id, action: "email_changed", user });
  });
  done(id, "email");
}
