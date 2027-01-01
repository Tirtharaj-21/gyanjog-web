import "server-only";
import { cache } from "react";
import { query } from "@/lib/db";
import { getCourseByName } from "@/lib/portal/course-fees";
import { getStudentsByIds } from "@/lib/portal/students";
import { ACTIVE_STUDENT_SQL } from "@/lib/student/session";
import { courseTitle, currentCourseName, oldCourseDuration, sameCourseNames } from "@/src/data/studentCourses";

const placeholders = (values) => values.map(() => "?").join(",");
// Every name the student's courses have had (the old and new name of a renamed course are the same
// course), so lesson access and live classes saved under either name still apply.
const allNames = (courses) => [...new Set(courses.flatMap(sameCourseNames))];
const number = (value) => {
  const parsed = Number.parseFloat(String(value ?? "").trim());
  return Number.isFinite(parsed) ? parsed : null;
};
const round = (value) => Math.round(value * 100) / 100;

// Stored file references this site can serve: Vercel Blob, local dev uploads, or a file
// the old PHP site saved under profile/ (needs LEGACY_FILES_BASE_URL, see lib/portal/files.js).
export const isServableFile = (value) => /^(blob:|local:|profile\/)/.test(String(value ?? ""));

// Results as the old site's result_dashboard.php shows them: published once Head Office
// has entered the exam name and the marks. NLP and Career exams add a practical mark.
function toResult(row) {
  const examName = String(row.exam_name ?? "").trim();
  const theory = number(row.nos);
  if (!examName || theory === null) return null;
  const practical =
    examName === "NLP EXAM" ? number(row.nlp) : examName === "Career Counselling Exam" ? number(row.carrier) : null;
  const fullMarks = Number(row.full_marks) > 0 ? Number(row.full_marks) : 100;
  const total = theory + (practical ?? 0);
  const stored = number(String(row.percentage ?? "").replace("%", ""));
  return {
    examName,
    fullMarks,
    theory,
    practical,
    total,
    percentage: practical === null && stored !== null ? stored : round((total / fullMarks) * 100),
    examDate: row.exam_date_text || "",
    examTime: String(row.exam_time ?? "").trim(),
  };
}

function toEnrolment(row) {
  return {
    id: row.id,
    studentId: row.member_id || "",
    courseName: row.course || "",
    duration: row.course_duration || "",
    course: courseTitle(row.course || ""),
    branch: row.branch || "",
    admittedOn: row.doa_text || row.doj_text || "",
    photo: row.path || "",
    hasPhoto: isServableFile(row.path),
    certificate: row.certificate || "",
    hasCertificate: isServableFile(row.certificate),
    // From the admission form (null for enrolments made before these files were asked for).
    signature: row.signature_path || "",
    hasSignature: isServableFile(row.signature_path),
    idProof: row.id_proof_path || "",
    hasIdProof: isServableFile(row.id_proof_path),
    result: toResult(row),
    // Enrolments made with the new admission form (register page or branch admission).
    hasForm: Number(row.has_form) === 1,
  };
}

// The signed-in enrolment first, then the account's other enrolments, only those approved by
// Head Office with the login open. Never returns another student's rows: only enrolments linked
// to the signed-in student account.
export const getEnrolments = cache(async (student) => {
  const rows = await query(
    `SELECT m.id, m.member_id, m.course, m.branch, m.path, m.certificate, m.exam_name, m.full_marks, m.nos,
            m.percentage, m.nlp, m.carrier, m.exam_time, m.course_duration,
            EXISTS(SELECT 1 FROM member_admission_detail d WHERE d.member_id = m.id) AS has_form,
            (SELECT d.signature_path FROM member_admission_detail d WHERE d.member_id = m.id) AS signature_path,
            (SELECT d.id_proof_path FROM member_admission_detail d WHERE d.member_id = m.id) AS id_proof_path,
            -- The old site stores a missing date as 0000-00-00.
            NULLIF(DATE_FORMAT(m.exam_date, '%d-%m-%Y'), '00-00-0000') AS exam_date_text,
            NULLIF(DATE_FORMAT(m.doa, '%d-%m-%Y'), '00-00-0000') AS doa_text,
            NULLIF(DATE_FORMAT(m.doj, '%d-%m-%Y'), '00-00-0000') AS doj_text
     FROM student_account_member l JOIN member m ON m.id = l.member_id
     WHERE l.account_id = ? AND ${ACTIVE_STUDENT_SQL}
     ORDER BY m.id = ? DESC, m.id`,
    [student.accountId, student.id],
  );
  const enrolments = rows.map(toEnrolment);
  // Students admitted before durations were saved with them: the duration from Courses & Fees.
  for (const enrolment of enrolments.filter((e) => !e.duration)) {
    // A student who kept the old name of a renamed course keeps its old duration.
    enrolment.duration = oldCourseDuration(enrolment.courseName)
      ?? (await getCourseByName(currentCourseName(enrolment.courseName)))?.duration ?? "";
  }
  return enrolments;
});

// Fees and payments of the student's own enrolments (course fee, paid, due and the payments with
// receipts), in the same order as getEnrolments.
export async function getFeeSummaries(student) {
  const enrolments = await getEnrolments(student);
  const summaries = await getStudentsByIds(enrolments.map((e) => e.id));
  return enrolments.map((e) => ({ enrolment: e, fees: summaries.find((s) => s.id === e.id) ?? null }));
}

// The categories each of the student's courses may watch: { courseName: Set of slugs, or "*" }.
export async function getCourseLessonAccess(student) {
  const courses = [...new Set((await getEnrolments(student)).map((enrolment) => enrolment.courseName))];
  if (!courses.length) return {};
  const rows = await query(
    `SELECT course, category_slug FROM lesson_access WHERE course = '*' OR course IN (${placeholders(allNames(courses))})`,
    allNames(courses),
  );
  return Object.fromEntries(courses.map((course) => {
    const names = sameCourseNames(course);
    const own = rows.filter((row) => row.course === "*" || names.includes(row.course)).map((row) => row.category_slug);
    return [course, own.includes("*") ? "*" : new Set(own)];
  }));
}

export async function getEnrolment(student, id) {
  return (await getEnrolments(student)).find((enrolment) => String(enrolment.id) === String(id)) ?? null;
}

// Recorded-lesson categories this student may watch, from the lesson_access table.
// Returns a function slug => boolean.
export async function getLessonAccess(student) {
  const courses = [...new Set((await getEnrolments(student)).map((enrolment) => enrolment.courseName))];
  if (courses.length === 0) return () => false;
  const rows = await query(
    `SELECT category_slug FROM lesson_access WHERE course = '*' OR course IN (${placeholders(allNames(courses))})`,
    allNames(courses),
  );
  const allowed = new Set(rows.map((row) => row.category_slug));
  return (slug) => allowed.has("*") || allowed.has(slug);
}

const INDIA_OFFSET = "+05:30";

// Upcoming and running live classes for the student's courses. Times are entered in
// Indian time, whatever time zone the database server uses.
export async function getLiveClasses(student) {
  const courses = allNames((await getEnrolments(student)).map((enrolment) => enrolment.courseName));
  const rows = await query(
    `SELECT id, course, title, link, notes, duration_minutes,
            DATE_FORMAT(starts_at, '%Y-%m-%dT%H:%i:%s') AS starts_at_text
     FROM live_class
     WHERE status = 'active' AND starts_at > DATE_SUB(NOW(), INTERVAL 2 DAY)
       AND (course = '*' ${courses.length ? `OR course IN (${placeholders(courses)})` : ""})
     ORDER BY starts_at LIMIT 50`,
    courses,
  );
  const now = Date.now();
  return rows
    .map((row) => {
      const start = new Date(`${row.starts_at_text}${INDIA_OFFSET}`).getTime();
      const end = start + Math.max(Number(row.duration_minutes) || 60, 1) * 60000;
      let link = null;
      try {
        const url = new URL(row.link);
        if (url.protocol === "https:") link = url.toString();
      } catch {
        // Not a valid address: the class is listed without a join button.
      }
      return {
        id: row.id,
        title: row.title,
        course: row.course === "*" ? "All courses" : courseTitle(row.course),
        notes: row.notes || "",
        start,
        end,
        live: start <= now && now < end,
        link,
      };
    })
    .filter((item) => Number.isFinite(item.start) && item.end > now);
}
