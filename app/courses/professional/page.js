import ProfessionalCoursesPage from "@/src/legacy-pages/ProfessionalCoursesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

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
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <ProfessionalCoursesPage />
    </>
  );
}
