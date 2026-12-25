import { getOrCreateReceipt, receiptPayment, RECEIPT_SLOTS } from "@/lib/portal/money-receipts";
import { moneyReceiptPdf } from "@/lib/portal/receipt";
import { getFeeSummaries } from "@/lib/student/data";
import { getCurrentStudent } from "@/lib/student/session";

// GET /student-portal/receipt?enrolment=<member row id>&slot=admission|1|2|3
// The signed-in student's own money receipt (the same receipt the branch downloads). Only the
// student's own approved enrolments are looked at, so any other id is "not found".
export async function GET(request) {
  const student = await getCurrentStudent();
  if (!student) return new Response("Please sign in to the student portal.", { status: 401 });
  if (student.mustChange) return new Response("Please choose a new password first.", { status: 403 });
  const params = request.nextUrl.searchParams;
  const slot = params.get("slot") ?? "";
  if (!RECEIPT_SLOTS.includes(slot)) return new Response("Unknown receipt.", { status: 400 });

  const own = (await getFeeSummaries(student)).find(({ enrolment }) => String(enrolment.id) === params.get("enrolment"));
  const fees = own?.fees;
  const payment = fees && receiptPayment(fees, slot);
  if (!payment) return new Response("Not found.", { status: 404 });

  const saved = await getOrCreateReceipt(fees, payment);
  const pdf = await moneyReceiptPdf({ ...payment, ...saved }, fees);
  const label = slot === "admission" ? "Admission" : `Installment_${slot}`;
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${`${label}_Receipt_${fees.studentId}`.replace(/[^\w-]+/g, "_")}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
