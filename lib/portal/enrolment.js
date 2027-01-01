import "server-only";
import { admissionCourses, FIRST_STUDENT_NUMBER } from "@/lib/portal/courses";
import { sameCourseNames } from "@/src/data/studentCourses";
import { getCourseByName } from "@/lib/portal/course-fees";
import { feeFor, PAYMENT_MODES } from "@/lib/portal/fee-plan";
import { GENDERS, ID_PROOF_TYPES, normalizeIdNumber } from "@/lib/portal/form-options";
import { encryptIdProof } from "@/lib/portal/id-proof";
import { nextRegistrationNumber, usesNewRegistration } from "@/lib/portal/numbers";
import { query } from "@/lib/db";

// The branch admission form: the student's details, the course with its fee (always read from
// the course table), the registration number and saving the student. Columns and values as the
// old PHP site writes them, plus the approval columns (db/migrations/2026-12-28_*.sql).

export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
export const field = (formData, name) => String(formData.get(name) ?? "").trim();
// The old tables are latin1: characters outside it would be stored as "?".
export const latin1 = (value) => /^[\x20-\x7e\xa0-\xff]*$/.test(value);
export const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const normalizeEmail = (value) => String(value ?? "").trim().toLowerCase();

export function isoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : null;
}

const STUDENT_FIELDS = ["name", "guardian_name", "dob", "gender", "id_proof_type", "address", "city_district",
  "pin_code", "phone", "email", "email_confirm", "qualification", "apaar_id", "course", "type", "payment_mode"];

// Reads and checks the student's details. The ID proof number is returned separately and is
// never sent back to the browser. keepIdNumber: when editing, an empty number keeps the saved one.
export function readStudentFields(formData, { keepIdNumber = false } = {}) {
  const values = Object.fromEntries(STUDENT_FIELDS.map((n) => [n, field(formData, n)]));
  const idNumber = normalizeIdNumber(field(formData, "id_proof_number"));
  const errors = {};
  const today = todayIst();

  if (values.name.length < 2 || values.name.length > 100 || !latin1(values.name)) {
    errors.name = "Enter the full name as on the Aadhaar / ID proof, in English letters.";
  }
  if (values.guardian_name.length < 2 || values.guardian_name.length > 100 || !latin1(values.guardian_name)) {
    errors.guardian_name = "Enter the father's, mother's or guardian's name in English letters.";
  }
  const dob = isoDate(values.dob);
  if (!dob || dob >= today || dob < "1930-01-01") errors.dob = "Enter a valid date of birth.";
  if (!GENDERS.includes(values.gender)) errors.gender = "Choose the gender.";
  const idType = ID_PROOF_TYPES.find((t) => t.value === values.id_proof_type);
  if (!idType) errors.id_proof_type = "Choose the ID proof type.";
  else if (!(keepIdNumber && !idNumber) && !idType.pattern.test(idNumber)) {
    errors.id_proof_number = `Enter a valid ${idType.value} number (${idType.hint}).`;
  }
  if (values.address.length < 5 || values.address.length > 800 || !latin1(values.address)) {
    errors.address = "Enter the full address in English letters.";
  }
  if (values.city_district.length < 2 || values.city_district.length > 100 || !latin1(values.city_district)) {
    errors.city_district = "Enter the city or district.";
  }
  if (!/^[1-9]\d{5}$/.test(values.pin_code)) errors.pin_code = "Enter the 6-digit PIN code.";
  // Login details are sent to this phone number and email, so both are required.
  if (!/^[6-9]\d{9}$/.test(values.phone)) errors.phone = "Enter a 10-digit mobile number.";
  values.email = normalizeEmail(values.email);
  values.email_confirm = normalizeEmail(values.email_confirm);
  if (!EMAIL_PATTERN.test(values.email) || values.email.length > 70 || !latin1(values.email)) {
    errors.email = "Enter a valid email address (up to 70 characters).";
  } else if (values.email_confirm !== values.email) {
    errors.email_confirm = "The two email addresses do not match.";
  }
  if (!values.qualification || values.qualification.length > 300 || !latin1(values.qualification)) {
    errors.qualification = "Enter the highest qualification.";
  }
  values.apaar_id = values.apaar_id.replace(/\s+/g, "");
  if (values.apaar_id && !/^\d{12}$/.test(values.apaar_id)) {
    errors.apaar_id = "The APAAR ID has 12 digits (leave it empty if there is none).";
  }
  return { values, idNumber, idType, dob, errors };
}

// The chosen course (any active course, NSDC or online) and its fee, from the course table.
// The browser only sends the course name, payment option and mode; amounts it sends are ignored.
export async function readCourseChoice(values, errors) {
  const course = values.course ? await getCourseByName(values.course, { activeOnly: true }) : null;
  if (!course || !["nsdc", "online"].includes(course.type)) {
    errors.course = "Choose a course.";
    return null;
  }
  const fee = feeFor(course, values.type);
  if (!fee) errors.type = "Choose One Time or Installment.";
  if (!PAYMENT_MODES.includes(values.payment_mode)) errors.payment_mode = "Choose the payment mode.";
  // As on the old site: NSDC students are marked "NSDC", online course students are left empty.
  return fee ? { course, fee, studentType: course.type === "nsdc" ? "NSDC" : "" } : null;
}

// The fee details saved with the student (so a later change to the course does not change them).
export const feeColumns = ({ course, fee }) => ({
  c_fees: fee.payable,
  type: fee.option,
  installment_plan: fee.plan ? fee.plan.join(",") : null,
  course_duration: course.duration || null,
  fee_admission: course.admissionFee,
  fee_assessment: course.assessmentFee,
  fee_not_set: fee.feeNotSet ? 1 : 0,
});

// Student IDs before 1 Jan 2027, as the old site numbered them: course prefix + (111555 + number of
// students in the course with an ID), but never below an existing number, so a deleted record
// cannot cause a repeated ID.
// The old and new name of a renamed course count as one course.
async function oldStudentId(run, courseName, prefix) {
  const names = sameCourseNames(courseName);
  const list = names.map(() => "?").join(",");
  const [{ count, highest }] = await run(
    `SELECT SUM(course IN (${list}) AND member_id <> '') AS count,
       MAX(CASE WHEN member_id LIKE ? THEN CAST(SUBSTRING(member_id, ?) AS UNSIGNED) END) AS highest
     FROM member WHERE course IN (${list}) OR member_id LIKE ?`,
    [...names, `${prefix}%`, prefix.length + 1, ...names, `${prefix}%`],
  );
  return `${prefix}${Math.max(FIRST_STUDENT_NUMBER + Number(count ?? 0), Number(highest ?? 0) + 1)}`;
}

// Pass to transaction() for every admission save and submit: one at a time, held until the
// transaction has committed, so two students never get the same ID and duplicate checks see
// earlier admissions.
export const ADMISSION_LOCK = { lock: "gyanjog_admission" };

// From 1 Jan 2027 GYAN/{MON}/{YEAR}/{n}; before that the old per-course format.
export async function newStudentId(run, courseName, enrolmentDate) {
  if (usesNewRegistration(enrolmentDate)) return nextRegistrationNumber(run, enrolmentDate);
  const prefix = admissionCourses.find((c) => c.name === courseName)?.prefix;
  if (!prefix) throw new Error(`No student ID prefix for the course ${courseName}`);
  return oldStudentId(run, courseName, prefix);
}

// Commission rule from the old PHP site: 30% for a new admission, 10% for a re-admission.
export const commissionFor = (amount, admissionType) => Math.round((amount * (admissionType === "new" ? 30 : 10)) / 100);

// Another student (not rejected, not this one) already admitted to the same course with this phone
// (under either name of a renamed course).
export async function findDuplicate(run, { phone, course, excludeId = 0 }) {
  const names = sameCourseNames(course);
  const [row] = await run(
    `SELECT id FROM member WHERE phone = ? AND course IN (${names.map(() => "?").join(",")}) AND id <> ?
       AND approval_status <> 'rejected' LIMIT 1`,
    [phone, ...names, excludeId],
  );
  return row ?? null;
}

const sameText = (a, b) => String(a ?? "").trim().replace(/\s+/g, " ").toLowerCase()
  === String(b ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const samePerson = (row, { phone, name, dob }) => row.phone === phone || (sameText(row.name, name) && row.dob === dob);

// The login ID is the email, so one email may belong to one person only. Returns true when the
// email is already used by a DIFFERENT student (a record with neither the same phone nor the same
// name and date of birth), through a student account or another admission that is not rejected.
export async function emailBelongsToSomeoneElse(email, { phone, name, dob, excludeId = 0 }) {
  const rows = await query(
    `SELECT m.id, m.phone, m.name, DATE_FORMAT(m.dob, '%Y-%m-%d') AS dob
     FROM member m
     WHERE m.id <> ? AND m.approval_status <> 'rejected'
       AND (LOWER(TRIM(m.email)) = ?
         OR m.id IN (SELECT l.member_id FROM student_account_member l
                     JOIN student_account a ON a.id = l.account_id WHERE a.email = ?))
     LIMIT 50`,
    [excludeId, email, email],
  );
  return rows.length > 0 && !rows.some((row) => samePerson(row, { phone, name, dob }));
}

// Saves a new admission as a DRAFT (no registration number and no payment record until the branch
// submits it). Returns the new member.id. member.password is left empty: students log in with the
// student account created when Head Office approves them.
export async function insertDraft(run, { values, dob, idType, idNumber, choice, doa, branch, files, admissionFee, admissionType, txnRef }) {
  const fees = feeColumns(choice);
  await run(
    `INSERT INTO member (name, phone, email, course, dob, member_id, status, password, address, path, doa,
       path2, c_fees, a_fees, type, path3, admission_type, branch, commission, student_type,
       admission_month, admission_year, qualification, discount, gender, course_duration, installment_plan,
       payment_mode, fee_admission, fee_assessment, fee_not_set, approval_status, updated_at)
     VALUES (?, ?, ?, ?, ?, '', 'inactive', '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, 'draft', NOW(3))`,
    [values.name, values.phone, values.email, choice.course.name, dob, values.address, files.photo, doa,
      files.qualificationDoc, fees.c_fees, admissionFee, fees.type, files.paymentProof, admissionType, branch,
      commissionFor(admissionFee, admissionType), choice.studentType, values.admission_month, values.admission_year,
      values.qualification, values.gender, fees.course_duration, fees.installment_plan, values.payment_mode,
      fees.fee_admission, fees.fee_assessment, fees.fee_not_set],
  );
  const [{ memberId }] = await run("SELECT LAST_INSERT_ID() AS memberId");
  await run(
    `INSERT INTO member_admission_detail (member_id, guardian_name, id_proof_type, id_proof_encrypted,
       id_proof_last4, city_district, pin_code, apaar_id, signature_path, id_proof_path, admission_txn_ref,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [memberId, values.guardian_name, idType.value, encryptIdProof(idNumber), idNumber.slice(-4),
      values.city_district, values.pin_code, values.apaar_id || null, files.signature, files.idProof, txnRef || null],
  );
  return Number(memberId);
}

// Updates an admission that is not yet approved (same row, same registration number). Files that
// are null keep the saved ones; an empty idNumber keeps the saved ID proof number. Once the form
// has been submitted, its admission payment record is updated too. Returns false when the
// admission was approved or rejected in the meantime.
export async function updateAdmission(run, id, { values, dob, idType, idNumber, choice, doa, branch, files, admissionFee, admissionType, txnRef }) {
  const fees = feeColumns(choice);
  const share = commissionFor(admissionFee, admissionType);
  const result = await run(
    `UPDATE member SET name = ?, phone = ?, email = ?, course = ?, dob = ?, address = ?, qualification = ?,
       gender = ?, path = COALESCE(?, path), path2 = COALESCE(?, path2), path3 = COALESCE(?, path3), doa = ?,
       c_fees = ?, a_fees = ?, type = ?, admission_type = ?, branch = ?, commission = ?, student_type = ?,
       admission_month = ?, admission_year = ?, installment_plan = ?, course_duration = ?, payment_mode = ?,
       fee_admission = ?, fee_assessment = ?, fee_not_set = ?, updated_at = NOW(3)
     WHERE id = ? AND approval_status IN ('draft', 'pending', 'sent_back')`,
    [values.name, values.phone, values.email, choice.course.name, dob, values.address, values.qualification,
      values.gender, files.photo, files.qualificationDoc, files.paymentProof, doa, fees.c_fees, admissionFee, fees.type,
      admissionType, branch, share, choice.studentType, values.admission_month, values.admission_year,
      fees.installment_plan, fees.course_duration, values.payment_mode, fees.fee_admission, fees.fee_assessment,
      fees.fee_not_set, id],
  );
  if (result.affectedRows !== 1) return false;

  // Old-site admissions have no detail row yet: it is created (the caller then requires the number).
  await run(
    `INSERT INTO member_admission_detail (member_id, guardian_name, id_proof_type, id_proof_encrypted, id_proof_last4,
       city_district, pin_code, apaar_id, signature_path, id_proof_path, admission_txn_ref, created_at, updated_at)
     VALUES (?, ?, ?, '', '', ?, ?, ?, ?, ?, ?, NOW(), NOW())
     ON DUPLICATE KEY UPDATE guardian_name = VALUES(guardian_name), id_proof_type = VALUES(id_proof_type),
       city_district = VALUES(city_district), pin_code = VALUES(pin_code), apaar_id = VALUES(apaar_id),
       signature_path = COALESCE(VALUES(signature_path), signature_path),
       id_proof_path = COALESCE(VALUES(id_proof_path), id_proof_path),
       admission_txn_ref = VALUES(admission_txn_ref), updated_at = NOW()`,
    [id, values.guardian_name, idType.value, values.city_district, values.pin_code, values.apaar_id || null,
      files.signature, files.idProof, txnRef || null],
  );
  if (idNumber) {
    await run("UPDATE member_admission_detail SET id_proof_encrypted = ?, id_proof_last4 = ? WHERE member_id = ?", [
      encryptIdProof(idNumber), idNumber.slice(-4), id,
    ]);
  }

  // Already submitted: keep its admission payment record (the first pay row with its
  // registration number) in step with the form.
  const [member] = await run("SELECT member_id, path3 FROM member WHERE id = ?", [id]);
  if (member.member_id) {
    const [payment] = await run("SELECT MIN(id) AS id FROM pay WHERE student_id = ?", [member.member_id]);
    if (payment?.id) {
      await run(
        "UPDATE pay SET amount = ?, date = ?, path = ?, commission = ?, branch = ?, txn_ref = ?, payment_method = ? WHERE id = ?",
        [String(admissionFee), doa, member.path3, String(share), branch, txnRef || null, values.payment_mode, payment.id],
      );
    }
  }
  return true;
}
