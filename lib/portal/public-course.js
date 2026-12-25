import "server-only";
import { getCourseByName } from "@/lib/portal/course-fees";
import { CONTACT_FOR_FEE, inrAmount, installmentsOf } from "@/lib/portal/fee-plan";
import { getStudentCourse } from "@/src/data/studentCourses";

// What a public course page shows from the course table (Head Office → Courses & Fees):
// the duration and the fee rows. Returns { duration, feeRows, contactMessage }.
// - duration is "" when the table has none (the page then keeps its own text);
// - feeRows is empty and contactMessage set when no fee is set, or the table cannot be read.
// A fee is never guessed.

const titleCase = (text) => String(text).toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

function installmentText(parts) {
  if (parts.every((part) => part === parts[0])) return `${inrAmount(parts[0])} × ${parts.length}`;
  return parts.map(inrAmount).join(" + ");
}

export async function liveCourseInfo(slug, { bookingAmount } = {}) {
  const entry = getStudentCourse(slug);
  const unavailable = { duration: "", feeRows: [], contactMessage: CONTACT_FOR_FEE };
  if (!entry) return unavailable;
  let course = null;
  try {
    for (const name of entry.dbNames) {
      course = await getCourseByName(name);
      if (course) break;
    }
  } catch (error) {
    console.error("Course page: the course table could not be read", error);
    return unavailable;
  }
  if (!course) return unavailable;

  const parts = installmentsOf(course);
  const feeRows = [
    course.courseFee && ["Course Fee", inrAmount(course.courseFee)],
    course.offerFee && ["Offer Fee", inrAmount(course.offerFee)],
    course.oneTimeFee && ["One Time Payment", inrAmount(course.oneTimeFee)],
    parts && ["Installment", installmentText(parts)],
  ].filter(Boolean);
  // The booking amount is not part of the course fee; it is shown only next to real fees.
  if (feeRows.length && bookingAmount) feeRows.push(["Booking Amount", bookingAmount]);
  return {
    duration: course.duration ? titleCase(course.duration) : "",
    feeRows,
    contactMessage: feeRows.length ? "" : CONTACT_FOR_FEE,
  };
}
