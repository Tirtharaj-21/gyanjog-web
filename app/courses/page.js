import CoursesPage from "@/src/legacy-pages/CoursesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";
import { connection } from "next/server";
import { visibleCourseCards } from "@/lib/portal/course-visibility";

export const metadata = createMetadata({
  title: "Our Courses | Gyanjog Group",
  description:
    "Explore government courses and professional courses offered through Gyanjog.",
  path: "/courses",
  image: "/images/event-attendees.webp",
});
const schema = pageSchema({
  title: "Our Courses | Gyanjog Group",
  description:
    "Explore government courses and professional courses offered through Gyanjog.",
  path: "/courses",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Courses", path: "/courses" },
  ],
});
export default async function Page() {
  // Only the courses shown in Courses & Fees (course.active), read on every request.
  await connection();
  const { government, professional } = await visibleCourseCards();
  return (
    <>
      <JsonLd data={schema} />
      <CoursesPage government={government} professional={professional} />
    </>
  );
}
