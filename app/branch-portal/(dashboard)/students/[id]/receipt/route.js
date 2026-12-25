import { getCurrentUser } from "@/lib/portal/session";
import { getStudent } from "@/lib/portal/students";
import { getOrCreateReceipt, receiptPayment, RECEIPT_SLOTS } from "@/lib/portal/money-receipts";
import { moneyReceiptPdf } from "@/lib/portal/receipt";

// GET /branch-portal/students/{member id}/receipt?slot=admission|1|2|3
// Head Office may download any student's receipts; a branch only its own students'
// (getStudent applies that rule on the server, so another branch's student is "not found").
// The first download saves the letter number and date; later downloads reuse them and
// never record a payment.
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in to the branch portal.", { status: 401 });
  const { id } = await params;
  const slot = new URL(request.url).searchParams.get("slot") ?? "admission";
  if (!RECEIPT_SLOTS.includes(slot)) return new Response("Unknown receipt.", { status: 400 });

  const student = await getStudent(user, id);
  if (!student) return new Response("Student not found.", { status: 404 });
  const payment = receiptPayment(student, slot);
  if (!payment) return new Response("This payment has not been made, so there is no receipt.", { status: 404 });

  const saved = await getOrCreateReceipt(student, payment);
  const pdf = await moneyReceiptPdf({ ...payment, ...saved }, student);
  const label = slot === "admission" ? "Admission" : `Installment_${slot}`;
  const name = `${label}_Receipt_${student.studentId}`.replace(/[^\w-]+/g, "_");
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
