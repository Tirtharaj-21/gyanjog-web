import { NextResponse } from "next/server";

// Quick check only: sends visitors without a session cookie straight to the login page with a
// real redirect. Every page, action and download still verifies the session in the database.
const AREAS = [
  { prefix: "/branch-portal", cookie: "gj_portal", login: "/branch-portal/login" },
  // Head Office pages use the branch portal sign-in.
  { prefix: "/admin", cookie: "gj_portal", login: "/branch-portal/login" },
  { prefix: "/student-portal", cookie: "gj_student", login: "/student-portal/login" },
];

export function proxy(request) {
  const area = AREAS.find(({ prefix }) => request.nextUrl.pathname.startsWith(prefix));
  if (area && !request.cookies.has(area.cookie)) {
    return NextResponse.redirect(new URL(area.login, request.url));
  }
}

export const config = {
  matcher: [
    // Every branch portal page except the sign-in pages (login, forgot and reset password).
    "/branch-portal",
    "/branch-portal/((?!login|forgot-password|reset-password).*)",
    "/admin",
    "/admin/:path*",
    "/student-portal",
    "/student-portal/profile",
    "/student-portal/videos/:path*",
    "/student-portal/courses",
    "/student-portal/fees",
    "/student-portal/admission",
    "/student-portal/live",
    "/student-portal/certificate",
    "/student-portal/result",
    "/student-portal/set-password",
  ],
};
