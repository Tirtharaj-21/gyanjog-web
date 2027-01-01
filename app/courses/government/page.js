import GovernmentCoursesPage from "@/src/legacy-pages/GovernmentCoursesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { visibleCourseCards } from "@/lib/portal/course-visibility";

export const metadata = createMetadata({
  title: "Government Courses | Gyanjog Group",
  description:
    "Explore government-recognised and professional training programmes offered through Gyanjog.",
  path: "/courses/government",
  image: "/images/event-attendees.webp",
});
const schema = pageSchema({
  title: "Government Courses | Gyanjog Group",
  description:
    "Explore government-recognised and professional training programmes offered through Gyanjog.",
  path: "/courses/government",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Courses", path: "/courses" },
    { name: "Government Courses", path: "/courses/government" },
  ],
});
// The proxy sends this address to /courses (307), which lists every visible course. If this page
// is reached all the same, it shows only the visible courses, or goes to /courses with none.
export default async function Page() {
  await connection();
  const { government } = await visibleCourseCards();
  if (!government.length) redirect("/courses");
  return (
    <>
      <JsonLd data={schema} />
      <GovernmentCoursesPage courses={government} />
    </>
  );
}
