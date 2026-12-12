import CoursesPage from "@/src/legacy-pages/CoursesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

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
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <CoursesPage />
    </>
  );
}
