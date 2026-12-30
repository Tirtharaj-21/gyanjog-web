"use server";

import { redirect } from "next/navigation";
import { passwordProblem } from "@/lib/portal/auth";
import {
  changeStudentPassword,
  checkStudentLogin,
  requestStudentPasswordReset,
  resetStudentPassword,
  reusesCurrentPassword,
  verifyCurrentPassword,
} from "@/lib/student/auth";
import {
  createStudentSession,
  destroyStudentSession,
  requireStudent,
  SET_PASSWORD_PATH,
  STUDENT_HOME_PATH,
  STUDENT_LOGIN_PATH,
} from "@/lib/student/session";
import { getStudentCourse } from "@/src/data/studentCourses";

export async function studentLoginAction(_state, formData) {
  const email = String(formData.get("email") ?? "").trim();
  const courseSlug = getStudentCourse(String(formData.get("course") ?? ""))?.slug ?? "";
  const result = await checkStudentLogin({ email, password: formData.get("password"), courseSlug });
  if (result.error) return { error: result.error, email };
  await createStudentSession(result.memberId, result.accountId);
  // A temporary password must be changed first (requireStudent also enforces this on every page).
  if (result.mustChange) redirect(SET_PASSWORD_PATH);
  if (result.notEnrolled) redirect(`/student-portal/courses?course=${encodeURIComponent(result.notEnrolled)}`);
  redirect(STUDENT_HOME_PATH);
}

export async function studentLogoutAction() {
  await destroyStudentSession();
  redirect(STUDENT_LOGIN_PATH);
}

export async function studentForgotPasswordAction(_state, formData) {
  try {
    const result = await requestStudentPasswordReset(formData.get("email"));
    if (result.error) return { error: result.error };
  } catch (error) {
    console.error("Student password reset email failed", error.code ?? error.name);
    return { error: "The reset email could not be sent. Please try again later or contact your branch." };
  }
  return { sent: true };
}

export async function studentResetPasswordAction(_state, formData) {
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, String(formData.get("confirm") ?? ""));
  if (problem) return { error: problem };
  let saved;
  try {
    // The token is checked again here, on the server, and used up only if the password is saved.
    saved = await resetStudentPassword(String(formData.get("token") ?? ""), password);
  } catch (error) {
    // Never log the token or the password.
    console.error("Student password reset not saved:", error?.code ?? error?.name, error?.sqlMessage ?? "");
    return { error: "Your new password could not be saved right now. Please try again in a few minutes." };
  }
  if (!saved) {
    return { error: "This reset link is invalid or has expired. Please request a new link.", expired: true };
  }
  redirect(`${STUDENT_LOGIN_PATH}?reset=1`);
}

export async function studentSetPasswordAction(_state, formData) {
  const student = await requireStudent({ allowMustChange: true });
  if (!student.mustChange && !(await verifyCurrentPassword(student, formData.get("current")))) {
    return { error: "Your current password is not correct." };
  }
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, String(formData.get("confirm") ?? ""));
  if (problem) return { error: problem };
  if (await reusesCurrentPassword(student, password)) {
    return { error: student.mustChange ? "Choose a password different from the temporary password." : "Choose a password different from the current one." };
  }
  await changeStudentPassword(student, password);
  redirect(`${STUDENT_HOME_PATH}?password=changed`);
}
