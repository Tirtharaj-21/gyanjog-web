"use server";

import { redirect } from "next/navigation";
import { checkLogin, passwordProblem, requestPasswordReset, resetPassword } from "@/lib/portal/auth";
import { createSession, destroySession, HOME_PATH, LOGIN_PATH } from "@/lib/portal/session";

export async function loginAction(_state, formData) {
  const login = String(formData.get("login") ?? "");
  const result = await checkLogin(login, String(formData.get("password") ?? ""));
  if (result.error) return { error: result.error, login };
  await createSession(result.branchId);
  redirect(HOME_PATH);
}

export async function logoutAction() {
  await destroySession();
  redirect(LOGIN_PATH);
}

export async function forgotPasswordAction(_state, formData) {
  try {
    const result = await requestPasswordReset(formData.get("email"));
    if (result.error) return { error: result.error };
  } catch (error) {
    console.error("Password reset email failed", error);
    return { error: "The reset email could not be sent. Please try again later or contact Head Office." };
  }
  return { sent: true };
}

export async function resetPasswordAction(_state, formData) {
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, String(formData.get("confirm") ?? ""));
  if (problem) return { error: problem };
  if (!(await resetPassword(String(formData.get("token") ?? ""), password))) {
    return { error: "This reset link is invalid or has expired. Please request a new one." };
  }
  redirect(`${LOGIN_PATH}?reset=1`);
}
