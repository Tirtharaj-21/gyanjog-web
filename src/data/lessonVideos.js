// Recorded lessons for /student-videos. `folder` must match the real folder name on
// the video server exactly (case-sensitive), so do not tidy up the inconsistent names.
export const lessonCategories = [
  { slug: "child-psychology-module-1", title: "Child Psychology – Module 1", folder: "Child_Psychology_Module_1", lessonCount: 7 },
  { slug: "child-psychology-module-2", title: "Child Psychology – Module 2", folder: "Child_Psychology-Module_2", lessonCount: 5 },
  { slug: "career-development", title: "Career Development", folder: "Career_Development", lessonCount: 3 },
  { slug: "law-of-adjustment", title: "Law of Adjustment", folder: "law_of_adjustment", lessonCount: 5 },
  { slug: "law-of-engagement", title: "Law of Engagement", folder: "Law_of_Engagement", lessonCount: 7 },
  { slug: "law-of-improvement", title: "Law of Improvement", folder: "Law_of_Improvement", lessonCount: 4 },
  { slug: "law-of-inspiration", title: "Law of Inspiration", folder: "Law_of_Inspiration", lessonCount: 7 },
  { slug: "make-your-child-genius", title: "Make Your Child Genius", folder: "Make_Your_Child_Genius", lessonCount: 7 },
];

export function getLessonCategory(slug) {
  return lessonCategories.find((category) => category.slug === slug) ?? null;
}

// [1, 2, ..., lessonCount]
export function getLessons(category) {
  return Array.from({ length: category.lessonCount }, (_, index) => index + 1);
}

// Turns a URL segment into a lesson number, or null for "0", "01", "abc" or a number that is too high.
export function parseLessonNumber(category, value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const lesson = Number(value);
  return lesson <= category.lessonCount ? lesson : null;
}

function getVideoBaseUrl() {
  try {
    const url = new URL(process.env.LESSON_VIDEO_BASE_URL);
    if (url.protocol !== "https:") return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

// Server-side only. Returns null when LESSON_VIDEO_BASE_URL is missing or is not a valid https:// URL.
export function getLessonVideoUrl(category, lesson) {
  const baseUrl = getVideoBaseUrl();
  return baseUrl && `${baseUrl}/${encodeURIComponent(category.folder)}/lesson_${lesson}.mp4`;
}
