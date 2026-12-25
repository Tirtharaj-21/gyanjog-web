import { getCurrentUser } from "@/lib/portal/session";
import { listStudents, MAX_INSTALLMENTS } from "@/lib/portal/students";
import { dmy, installmentCell } from "@/lib/portal/format";
import { buildXlsx } from "@/lib/portal/xlsx";
import { statusLabel } from "@/lib/portal/approval-status";

// Exports the same rows as the Student List for the same search (all pages), for the
// signed-in branch only (Head Office: all branches or the selected one).
export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in to the branch portal.", { status: 401 });

  const params = request.nextUrl.searchParams;
  const { students } = await listStudents(user, {
    search: params.get("q") ?? "",
    branch: user.isAdmin ? params.get("branch") ?? "" : "",
    all: true,
  });

  const ordinals = ["1st", "2nd", "3rd"];
  const columns = [
    { header: "Student ID", width: 24 },
    { header: "Student Name", width: 28 },
    { header: "Status", width: 12 },
    { header: "Contact Number", width: 16 },
    { header: "Course Name", width: 40 },
    ...(user.isAdmin ? [{ header: "Branch", width: 18 }] : []),
    { header: "Course Fees", width: 13, type: "money" },
    { header: "Payment Type", width: 20 },
    { header: "Admission Amount", width: 18, type: "money" },
    { header: "Admission Payment Date", width: 22 },
    { header: "Admission Transaction ID", width: 26 },
    { header: "Admission Receipt No", width: 20 },
    ...ordinals.flatMap((label) => [
      { header: `${label} Installment`, width: 16, type: "money" },
      { header: `${label} Installment Date`, width: 20 },
    ]),
    { header: "Total Paid", width: 13, type: "money" },
    { header: "Due Payment", width: 14, type: "money" },
    { header: "Discount", width: 12, type: "money" },
  ];

  const rows = students.map((s) => [
    s.studentId,
    s.name,
    statusLabel(s.approvalStatus),
    s.phone,
    s.course,
    ...(user.isAdmin ? [s.branch] : []),
    // Blank when no course fee is recorded (never guessed); then there is no due either.
    s.hasFee ? s.courseFee : "",
    s.paymentType,
    s.admission.amount,
    dmy(s.admission.date),
    s.admission.reference,
    s.admission.receiptNo,
    ...Array.from({ length: MAX_INSTALLMENTS }, (_, n) => {
      const { payment, unpaid } = installmentCell(s, n);
      if (!payment) return ["", unpaid ? "Unpaid" : ""];
      return [payment.amount, dmy(payment.date) + (payment.count > 1 ? ` (${payment.count} payments, latest)` : "")];
    }).flat(),
    s.totalPaid,
    s.hasFee ? s.due : "",
    s.discount,
  ]);

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return new Response(buildXlsx({ sheetName: "Students", columns, rows }), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Gyanjog_Student_List_${today}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
