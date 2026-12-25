import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/portal/session";
import { getStudent } from "@/lib/portal/students";
import { openStoredFile } from "@/lib/portal/files";

// Serves a student's uploaded document after checking the student belongs to the user's branch.
// ?student=<id>&doc=photo|qualification|admissionProof|signature|idProof   or   ?student=<id>&payment=<pay id>
export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in to the branch portal.", { status: 401 });
  const params = request.nextUrl.searchParams;
  const student = await getStudent(user, params.get("student") ?? "");
  if (!student) return new Response("Not found.", { status: 404 });

  let stored = null;
  const payment = params.get("payment");
  if (payment) {
    if (!student.installments.some((p) => String(p.id) === payment)) return new Response("Not found.", { status: 404 });
    [{ path: stored } = {}] = await query("SELECT path FROM pay WHERE id = ?", [Number(payment)]);
  } else if (Object.hasOwn(student.files, params.get("doc") ?? "")) {
    stored = student.files[params.get("doc")];
  }

  const file = stored && (await openStoredFile(stored));
  if (!file) {
    return new Response("This file is not available here (it may have been uploaded on the old website).", {
      status: 404,
    });
  }
  return new Response(file.body, {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
