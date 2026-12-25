// Links each course on the website (by its URL slug) to the course name(s) stored in
// member.course, so the login page can show the chosen course and check the enrolment.
// Names must match the database exactly; old spellings stay listed so existing students match.
export const studentCourses = [
  // Professional courses (/courses/professional)
  {
    slug: "child-counselling-certificate-course",
    title: "Child Counselling Certificate Course",
    dbNames: ["Child Counselling Certificate Course (3 Months)"],
  },
  {
    slug: "diploma-in-child-counselling",
    title: "Diploma in Child Counselling",
    dbNames: ["Diploma in Child Counselling (6 Months)"],
  },
  {
    slug: "neuro-linguistic-programming-nlp",
    title: "Neuro Linguistic Programming (NLP)",
    dbNames: ["Neuro Linguistic Programming (NLP) : 6 Months"],
  },
  {
    slug: "career-counselling-certificate-course",
    title: "Career Counselling Certificate Course",
    dbNames: ["Career Counselling Certificate Course (2 Months)"],
  },
  {
    slug: "residential-training-programme",
    title: "Residential Training Programme",
    dbNames: ["Residential Training Programme Mind Training and Therapy"],
  },
  {
    slug: "post-graduate-diploma-in-counselling-psychology",
    title: "Post Graduate Diploma in Counselling Psychology",
    dbNames: ["Post Graduate Diploma in Counselling Psychology"],
  },
  // Government (NSDC) courses (/courses/government); names as on the branch admission form.
  {
    slug: "certified-child-counselor-certified-course",
    title: "Certified Child Counselor",
    dbNames: ["Certified Child Counselor"],
  },
  {
    slug: "psychological-counselor-and-therapist-pg-diploma",
    title: "Psychological Counselor and Therapist (PG Diploma)",
    dbNames: ["Psychological Counselor and Therapist"],
  },
  {
    slug: "counselor-and-special-child-therapist-diploma-course",
    title: "Counselor and Special Child Therapist (Diploma)",
    dbNames: ["Counselor and Special Child Therapist (1 Year)"],
  },
  {
    slug: "certified-career-counselor",
    title: "Certified Career Counselor",
    dbNames: ["Certified Career Counselor (2 Months)"],
  },
];

export function getStudentCourse(slug) {
  return studentCourses.find((course) => course.slug === slug) ?? null;
}

// The website title for a member.course value, or the stored value itself.
export function courseTitle(dbName) {
  return studentCourses.find((course) => course.dbNames.includes(dbName))?.title ?? dbName;
}

// URL slug used by the course cards, the same rule as the existing course pages.
export function courseSlug(title) {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
