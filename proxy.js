import { NextResponse } from "next/server";
import { isCourseVisible } from "@/lib/portal/course-visibility";

// Quick check only: sends visitors without a session cookie straight to the login page with a
// real redirect. Every page, action and download still verifies the session in the database.
const AREAS = [
  { prefix: "/branch-portal", cookie: "gj_portal", login: "/branch-portal/login" },
  // Head Office pages use the branch portal sign-in.
  { prefix: "/admin", cookie: "gj_portal", login: "/branch-portal/login" },
  { prefix: "/student-portal", cookie: "gj_student", login: "/student-portal/login" },
];

// Course pages. The category pages are not used while /courses lists the courses itself, and a
// course hidden in Courses & Fees (course.active = 0) is not shown: both send the visitor to
// /courses with a temporary redirect (307), so the address works again once the course is shown.
const COURSE_PAGE = /^\/courses\/(?:government|professional)(?:\/([^/]+))?\/?$/;

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const course = COURSE_PAGE.exec(pathname);
  if (course) {
    if (!course[1] || !(await isCourseVisible(course[1]))) {
      return NextResponse.redirect(new URL("/courses", request.url), 307);
    }
    return;
  }
  const area = AREAS.find(({ prefix }) => pathname.startsWith(prefix));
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
    "/courses/government",
    "/courses/government/:slug",
    "/courses/professional",
    "/courses/professional/:slug",
  ],
};
