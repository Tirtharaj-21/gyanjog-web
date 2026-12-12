import GovernmentCoursesPage from "@/src/legacy-pages/GovernmentCoursesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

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
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <GovernmentCoursesPage />
    </>
  );
}
