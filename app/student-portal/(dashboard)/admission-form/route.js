import { buildFormPdf, formResponse, getFormData } from "@/lib/enrolment/form-pdf";
import { getEnrolment } from "@/lib/student/data";
import { getCurrentStudent } from "@/lib/student/session";

// The signed-in student's own filled admission form. ?enrolment=<member row id>[&view=1]
// getEnrolment only returns the student's own enrolments, so any other id is a 404.
export async function GET(request) {
  const student = await getCurrentStudent();
  if (!student) return new Response("Please sign in to the student portal.", { status: 401 });
  if (student.mustChange) return new Response("Please choose a new password first.", { status: 403 });

  const enrolment = await getEnrolment(student, request.nextUrl.searchParams.get("enrolment") ?? "");
  if (!enrolment?.hasForm) return new Response("Not found.", { status: 404 });

  const data = await getFormData(enrolment.id);
  if (!data) return new Response("Not found.", { status: 404 });
  const view = request.nextUrl.searchParams.get("view") === "1";
  return formResponse(await buildFormPdf(data), data, { download: !view });
}
