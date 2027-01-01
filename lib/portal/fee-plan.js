// Fee rules shared by the forms (browser), the Server Actions, the admission PDF and the
// course pages. No imports, so it runs anywhere. A course object has the course table's
// columns in camelCase (see lib/portal/course-fees.js); null means "not set".

// The admission form's payment mode. The printed form has boxes for the first four; Cash is
// written after them (lib/enrolment/form-pdf.js). member.payment_mode is VARCHAR(10).
export const PAYMENT_MODES = ["UPI", "NEFT", "Cheque", "Bank", "Cash"];
export const PAYMENT_OPTIONS = { one_time: "One Time", installment: "Installment" };
export const CONTACT_FOR_FEE = "Please contact the institute for the fee";

// ₹28,000 (Indian digit grouping). Empty for "not set".
export const inrAmount = (value) => (value === null || value === undefined || value === "" ? "" : `₹${Number(value).toLocaleString("en-IN")}`);

const isAmount = (value) => Number.isSafeInteger(value) && value >= 0;

// The three installments, or null when the course has no complete installment plan.
export function installmentsOf(course) {
  const parts = [course?.installment1, course?.installment2, course?.installment3];
  return parts.every((p) => isAmount(p) && p > 0) ? parts : null;
}

// Which payment options the course offers: { one_time: amount, installment: { parts, total } }.
// An option is missing when its fee is not set; {} means the fee is not set at all.
export function paymentOptionsOf(course) {
  const options = {};
  if (isAmount(course?.oneTimeFee) && course.oneTimeFee > 0) options.one_time = course.oneTimeFee;
  const parts = installmentsOf(course);
  if (parts) options.installment = { parts, total: parts.reduce((sum, p) => sum + p, 0) };
  return options;
}

// What a student pays for the chosen option, computed from the course row only (never from
// an amount sent by the browser). Returns null when the fee is not set; then any option is
// ignored and the student registers without a fee.
export function feeFor(course, option) {
  const options = paymentOptionsOf(course);
  if (!Object.keys(options).length) return { feeNotSet: true, option: "", payable: 0, plan: null };
  if (option === "installment" && options.installment) {
    return { feeNotSet: false, option, payable: options.installment.total, plan: options.installment.parts };
  }
  if (option === "one_time" && options.one_time) {
    return { feeNotSet: false, option, payable: options.one_time, plan: null };
  }
  return null; // an option this course does not offer
}

// The fee rows of the admission form (page 2). Every row is a number or null (left blank).
// Admission and assessment fees only print when both are set; tuition is what remains, so
// the three rows always add up to the total.
export function feeTableRows({ total, admissionFee, assessmentFee, feeNotSet }) {
  if (feeNotSet || !isAmount(total) || total <= 0) return { admission: null, tuition: null, assessment: null, total: null };
  const admission = isAmount(admissionFee) && admissionFee <= total ? admissionFee : null;
  const assessment = isAmount(assessmentFee) && assessmentFee <= total ? assessmentFee : null;
  if (admission !== null && assessment !== null) {
    // Both set: tuition is the rest. (Courses & Fees refuses fees larger than the total.)
    if (admission + assessment <= total) return { admission, tuition: total - admission - assessment, assessment, total };
    return { admission: null, tuition: null, assessment: null, total };
  }
  // One of them not set: that row and the tuition row stay blank.
  return { admission, tuition: null, assessment, total };
}

// "5,000 x 3" for equal installments, otherwise "4,000 + 5,000 + 6,000"; "LUMP SUM" without a plan.
export function planLabel(plan) {
  if (!plan?.length) return "LUMP SUM";
  const fmt = (n) => Number(n).toLocaleString("en-IN");
  return plan.every((p) => p === plan[0]) ? `${fmt(plan[0])} x ${plan.length}` : plan.map(fmt).join(" + ");
}

export const parsePlan = (stored) => {
  const parts = String(stored ?? "").split(",").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
  return parts.length ? parts : null;
};
