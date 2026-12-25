// Shared by pages and exports (no server-only imports).
export const inr = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;
export const dmy = (iso) => (iso ? iso.split("-").reverse().join("-") : "");

// Display state of installment n (0-based) for a student from lib/portal/students.js.
export function installmentCell(student, n) {
  const payment = student.installmentSlots[n];
  if (payment) return { payment };
  return { unpaid: student.due > 0 };
}
