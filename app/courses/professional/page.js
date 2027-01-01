import ProfessionalCoursesPage from "@/src/legacy-pages/ProfessionalCoursesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { visibleCourseCards, visibleCourseLinks } from "@/lib/portal/course-visibility";

export const metadata = createMetadata({
  title: "Professional Courses | Gyanjog Group",
  description:
    "Explore professional psychology, counselling, NLP and personal development courses offered by Gyanjog.",
  path: "/courses/professional",
  image: "/images/event-attendees.webp",
});
const schema = pageSchema({
  title: "Professional Courses | Gyanjog Group",
  description:
    "Explore professional psychology, counselling, NLP and personal development courses offered by Gyanjog.",
  path: "/courses/professional",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Courses", path: "/courses" },
    { name: "Professional Courses", path: "/courses/professional" },
  ],
});
// The proxy sends this address to /courses (307), which lists every visible course. If this page
// is reached all the same, it shows only the visible courses, or goes to /courses with none.
export default async function Page() {
  await connection();
  const { professional } = await visibleCourseCards();
  if (!professional.length) redirect("/courses");
  const enquiryCourses = (await visibleCourseLinks()).map(({ slug, title }) => ({ slug, title }));
  return (
    <>
      <JsonLd data={schema} />
      <ProfessionalCoursesPage courses={professional} enquiryCourses={enquiryCourses} />
    </>
  );
}
