// Courses offered on the branch admission form. The name is stored in member.course and, for
// admissions dated before 1 Jan 2027, the prefix builds the student ID as the old PHP site did
// (e.g. GYAN/NSDC/CC/111675, GMBDA/CC/112276). From 1 Jan 2027 every course uses the shared
// GYAN/{MON}/{YEAR}/{n} registration number (lib/portal/numbers.js).
// NSDC courses: as in admission_branch.php. Online courses: the prefixes found on existing students;
// the Residential Training Programme had no student IDs yet, so GMBDA/RTP/ is new.
export const admissionCourses = [
  { name: "Certified Child Counselor", prefix: "GYAN/NSDC/CC/" },
  { name: "Psychological Counselor and Therapist", prefix: "GYAN/NSDC/CPT/" },
  { name: "Counselor and Special Child Therapist (1 Year)", prefix: "GYAN/NSDC/CCD/" },
  // The same two courses under their names from 1 Jan 2027 (src/data/studentCourses.js
  // renamedCourses): the same prefixes.
  { name: "Psychological Counselor and Therapist (NLP 6 Month)", prefix: "GYAN/NSDC/CPT/" },
  { name: "Counselor and Special Child Therapist (Diploma 6 Month)", prefix: "GYAN/NSDC/CCD/" },
  { name: "Certified Career Counselor (2 Months)", prefix: "GYAN/NSDC/CCL/" },
  { name: "Child Counselling Certificate Course (3 Months)", prefix: "GMBDA/CC/" },
  { name: "Diploma in Child Counselling (6 Months)", prefix: "GMBDA/CCD/" },
  { name: "Neuro Linguistic Programming (NLP) : 6 Months", prefix: "GMBDA/NLP/" },
  { name: "Career Counselling Certificate Course (2 Months)", prefix: "GMBDA/CCL/" },
  { name: "Post Graduate Diploma in Counselling Psychology", prefix: "GMBDA/PGDCS/" },
  { name: "Residential Training Programme Mind Training and Therapy", prefix: "GMBDA/RTP/" },
];

// The old site numbered each course's students from 111555.
export const FIRST_STUDENT_NUMBER = 111555;

export const paymentTypes = {
  one_time: "One-Time Payment",
  installment: "Installment Payment",
};
