import "server-only";
import { query } from "@/lib/db";
import { installmentsOf } from "@/lib/portal/fee-plan";

// The course table (db/migrations/2026-12-26_courses_enrolment.sql) is the only source of
// course fees and durations: the forms, the admission PDF, receipts (through the fee saved on
// each student) and the public course pages all read it.

const COLUMNS = `id, name, type, duration, course_fee, offer_fee, one_time_fee, installment_1, installment_2,
  installment_3, installment_total, admission_fee, assessment_fee, active`;

export const AMOUNT_FIELDS = ["courseFee", "offerFee", "oneTimeFee", "installment1", "installment2", "installment3", "admissionFee", "assessmentFee"];
const SQL_NAMES = {
  courseFee: "course_fee", offerFee: "offer_fee", oneTimeFee: "one_time_fee", installment1: "installment_1",
  installment2: "installment_2", installment3: "installment_3", admissionFee: "admission_fee", assessmentFee: "assessment_fee",
};

const amount = (value) => (value === null || value === undefined ? null : Number(value));

function toCourse(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    duration: row.duration || "",
    courseFee: amount(row.course_fee),
    offerFee: amount(row.offer_fee),
    oneTimeFee: amount(row.one_time_fee),
    installment1: amount(row.installment_1),
    installment2: amount(row.installment_2),
    installment3: amount(row.installment_3),
    installmentTotal: amount(row.installment_total),
    admissionFee: amount(row.admission_fee),
    assessmentFee: amount(row.assessment_fee),
    active: row.active === 1,
  };
}

// All courses (Courses & Fees), or only active ones of a type (forms).
export async function listCourses({ type, activeOnly = false } = {}) {
  const where = [];
  const params = [];
  if (type) {
    where.push("type = ?");
    params.push(type);
  }
  if (activeOnly) where.push("active = 1");
  const rows = await query(
    `SELECT ${COLUMNS} FROM course ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY type DESC, id`,
    params,
  );
  return rows.map(toCourse);
}

// The active courses (course.active = 1), in the same order as Courses & Fees. The one list for
// every place where a course is chosen or managed per course: the admission form, Lesson Access
// and the public website (lib/portal/course-visibility.js). Inactive courses are never deleted;
// their students keep their course name everywhere else.
export async function activeCourses() {
  return listCourses({ activeOnly: true });
}

export async function getCourseByName(name, { activeOnly = false } = {}) {
  const [row] = await query(`SELECT ${COLUMNS} FROM course WHERE name = ?${activeOnly ? " AND active = 1" : ""}`, [String(name ?? "")]);
  return row ? toCourse(row) : null;
}

// Validates the Courses & Fees form values (strings) for one course. Returns { values } or { error }.
export function parseCourseForm(get) {
  const values = { duration: String(get("duration") ?? "").trim().toUpperCase(), active: get("active") === "on" };
  if (values.duration.length > 30 || !/^[\x20-\x7e]*$/.test(values.duration)) return { error: "Enter the duration in up to 30 English characters, e.g. 3 MONTHS." };
  for (const field of AMOUNT_FIELDS) {
    const text = String(get(field) ?? "").replace(/[,\s₹]/g, "");
    if (text === "") values[field] = null;
    else if (/^\d{1,7}$/.test(text)) values[field] = Number(text);
    else return { error: "Fees must be whole rupees (leave a box empty for “not set”)." };
  }
  const parts = [values.installment1, values.installment2, values.installment3];
  if (parts.some((p) => p !== null) && !installmentsOf(values)) {
    return { error: "Fill all three installments (or leave all three empty if there is no installment plan)." };
  }
  if ([values.oneTimeFee, ...parts].some((p) => p === 0)) return { error: "A fee cannot be ₹0; leave it empty if it is not set." };
  // The admission and assessment rows of the admission form must fit inside every total.
  const totals = [values.oneTimeFee, installmentsOf(values)?.reduce((s, p) => s + p, 0)].filter((t) => t);
  const fixed = (values.admissionFee ?? 0) + (values.assessmentFee ?? 0);
  if (totals.some((t) => fixed > t)) return { error: "Admission fee + assessment fee cannot be more than the one-time fee or the installment total." };
  return { values };
}

export async function updateCourse(id, values) {
  const parts = installmentsOf(values);
  const sets = AMOUNT_FIELDS.map((f) => `${SQL_NAMES[f]} = ?`).join(", ");
  await query(
    `UPDATE course SET duration = ?, ${sets}, installment_total = ?, active = ?, updated_at = NOW() WHERE id = ?`,
    [values.duration || null, ...AMOUNT_FIELDS.map((f) => values[f]), parts ? parts.reduce((s, p) => s + p, 0) : null,
      values.active ? 1 : 0, id],
  );
}

// Courses on the branch admission form: every active course, NSDC and online, with only the
// fields the fee box needs (the server reads the fees again when the form is saved).
export async function admissionCourseList() {
  return (await activeCourses()).filter((c) => ["nsdc", "online"].includes(c.type)).map(forForm);
}

// The fields the browser needs to show the fee box (nothing else is sent).
export const forForm = (course) => ({
  name: course.name,
  duration: course.duration,
  courseFee: course.courseFee,
  offerFee: course.offerFee,
  oneTimeFee: course.oneTimeFee,
  installment1: course.installment1,
  installment2: course.installment2,
  installment3: course.installment3,
});
