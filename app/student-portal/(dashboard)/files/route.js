import { openStoredFile } from "@/lib/portal/files";
import { getEnrolment } from "@/lib/student/data";
import { getCurrentStudent } from "@/lib/student/session";

// Serves the signed-in student's own admission photo, certificate, signature or ID proof.
// ?enrolment=<member id>&doc=photo|certificate|signature|idproof[&download=1]
// The enrolment must belong to the signed-in student, otherwise the answer is 404.
export async function GET(request) {
  const student = await getCurrentStudent();
  if (!student) return new Response("Please sign in to the student portal.", { status: 401 });
  if (student.mustChange) return new Response("Please choose a new password first.", { status: 403 });

  const params = request.nextUrl.searchParams;
  const doc = params.get("doc");
  const enrolment = await getEnrolment(student, params.get("enrolment") ?? "");
  const files = { photo: enrolment?.photo, certificate: enrolment?.certificate, signature: enrolment?.signature, idproof: enrolment?.idProof };
  if (!enrolment || !Object.hasOwn(files, doc ?? "")) return new Response("Not found.", { status: 404 });

  const stored = files[doc];
  const opened = stored ? await openStoredFile(stored).catch(() => null) : null;
  if (!opened) return new Response("This file is not available yet. Please contact Head Office.", { status: 404 });

  const extension = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" }[opened.type] ?? "bin";
  const name = doc === "certificate" ? `Gyanjog_Certificate_${enrolment.id}.${extension}` : `${{ idproof: "id_proof" }[doc] ?? doc}.${extension}`;
  return new Response(opened.body, {
    headers: {
      "Content-Type": opened.type || "application/octet-stream",
      "Content-Disposition": `${params.get("download") === "1" ? "attachment" : "inline"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
