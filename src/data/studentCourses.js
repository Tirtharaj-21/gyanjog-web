// Links each course on the website (by its URL slug) to its row in the course table (courseId)
// and to the course name(s) stored in member.course, so the login page can show the chosen
// course and check the enrolment. Names must match the database exactly; old names stay listed
// so existing students match.
//
// Whether a course is shown on the public website is decided only by course.active in the
// database (Head Office → Courses & Fees), read through lib/portal/course-visibility.js.
export const studentCourses = [
  // Professional courses (/courses/professional)
  {
    slug: "child-counselling-certificate-course",
    courseId: 5,
    title: "Child Counselling Certificate Course",
    dbNames: ["Child Counselling Certificate Course (3 Months)"],
  },
  {
    slug: "diploma-in-child-counselling",
    courseId: 6,
    title: "Diploma in Child Counselling",
    dbNames: ["Diploma in Child Counselling (6 Months)"],
  },
  {
    slug: "neuro-linguistic-programming-nlp",
    courseId: 7,
    title: "Neuro Linguistic Programming (NLP)",
    dbNames: ["Neuro Linguistic Programming (NLP) : 6 Months"],
  },
  {
    slug: "career-counselling-certificate-course",
    courseId: 8,
    title: "Career Counselling Certificate Course",
    dbNames: ["Career Counselling Certificate Course (2 Months)"],
  },
  {
    slug: "residential-training-programme",
    courseId: 9,
    title: "Residential Training Programme",
    dbNames: ["Residential Training Programme Mind Training and Therapy"],
  },
  {
    slug: "post-graduate-diploma-in-counselling-psychology",
    courseId: 10,
    title: "Post Graduate Diploma in Counselling Psychology",
    dbNames: ["Post Graduate Diploma in Counselling Psychology"],
  },
  // Government (NSDC) courses (/courses/government); names as on the branch admission form.
  {
    slug: "certified-child-counselor-certified-course",
    courseId: 1,
    title: "Certified Child Counselor",
    dbNames: ["Certified Child Counselor"],
  },
  {
    // The slug is kept from the course's earlier name, so old links keep working.
    slug: "psychological-counselor-and-therapist-pg-diploma",
    courseId: 2,
    title: "Psychological Counselor and Therapist (NLP 6 Month)",
    dbNames: ["Psychological Counselor and Therapist (NLP 6 Month)", "Psychological Counselor and Therapist"],
  },
  {
    slug: "counselor-and-special-child-therapist-diploma-course",
    courseId: 3,
    title: "Counselor and Special Child Therapist (Diploma 6 Month)",
    dbNames: ["Counselor and Special Child Therapist (Diploma 6 Month)", "Counselor and Special Child Therapist (1 Year)"],
  },
  {
    slug: "certified-career-counselor",
    courseId: 4,
    title: "Certified Career Counselor",
    dbNames: ["Certified Career Counselor (2 Months)"],
  },
];

// Courses renamed on 1 Jan 2027 (db/migrations/2027-01-01_approved_courses_budge_budge.sql).
// The new name, duration and fee apply to new admissions only. Students admitted before keep the
// old name in member.course (and on their payments and certificates); the old name is the same
// course (same course.id), so lessons, live classes and the fee look-ups treat both names alike.
export const renamedCourses = [
  {
    courseId: 2,
    name: "Psychological Counselor and Therapist (NLP 6 Month)",
    oldName: "Psychological Counselor and Therapist",
    oldTitle: "Psychological Counselor and Therapist (PG Diploma)",
    oldDuration: "12 MONTHS",
  },
  {
    courseId: 3,
    name: "Counselor and Special Child Therapist (Diploma 6 Month)",
    oldName: "Counselor and Special Child Therapist (1 Year)",
    oldTitle: "Counselor and Special Child Therapist (Diploma)",
    oldDuration: "1 YEAR",
  },
];

const renamedFrom = (name) => renamedCourses.find((course) => course.oldName === name) ?? null;

// Every member.course name of the same course: [name] for most courses; the current and the old
// name for a renamed course.
export function sameCourseNames(name) {
  const renamed = renamedCourses.find((course) => course.name === name || course.oldName === name);
  return renamed ? [renamed.name, renamed.oldName] : [name];
}

// The current course table name for a member.course value (the old name of a renamed course
// gives its new name).
export const currentCourseName = (name) => renamedFrom(name)?.name ?? name;

// The duration of a renamed course as it was before the rename, for students who kept the old
// name but have no duration saved with them; null for every other name.
export const oldCourseDuration = (name) => renamedFrom(name)?.oldDuration ?? null;

export function getStudentCourse(slug) {
  return studentCourses.find((course) => course.slug === slug) ?? null;
}

// The website title for a member.course value, or the stored value itself. Students with the old
// name of a renamed course keep the old title.
export function courseTitle(dbName) {
  return renamedFrom(dbName)?.oldTitle
    ?? studentCourses.find((course) => course.dbNames.includes(dbName))?.title
    ?? dbName;
}

// URL slug used by the course cards, the same rule as the existing course pages.
export function courseSlug(title) {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
