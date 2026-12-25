import { buildFormPdf, formResponse, getFormData } from "@/lib/enrolment/form-pdf";
import { getCurrentUser } from "@/lib/portal/session";
import { getStudent } from "@/lib/portal/students";

// GET /branch-portal/students/{member id}/admission-form          download (Print Out)
// GET /branch-portal/students/{member id}/admission-form?view=1   the same file shown in the preview
// The filled 4-page admission form (a draft has no registration number yet, so it is left blank). Head Office: any student; a branch: only its own students
// (getStudent applies that rule on the server, so another branch's student is "not found").
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in to the branch portal.", { status: 401 });
  const { id } = await params;
  const student = await getStudent(user, id);
  if (!student?.hasForm) return new Response("Student not found.", { status: 404 });
  const data = await getFormData(student.id);
  if (!data) return new Response("Student not found.", { status: 404 });
  const view = request.nextUrl.searchParams.get("view") === "1";
  return formResponse(await buildFormPdf(data), data, { download: !view });
}
