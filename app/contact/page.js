import ContactPage from "@/src/legacy-pages/ContactPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";
import { connection } from "next/server";
import { visibleCourseLinks } from "@/lib/portal/course-visibility";

export const metadata = createMetadata({
  title: "Contact Us | Gyanjog Group",
  description:
    "Contact Gyanjog Group for course information, admissions and educational enquiries.",
  path: "/contact",
});
const schema = pageSchema({
  title: "Contact Us | Gyanjog Group",
  description:
    "Contact Gyanjog Group for course information, admissions and educational enquiries.",
  path: "/contact",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
  ],
});
export default async function Page() {
  // The enquiry form lists only the courses shown on the website (Courses & Fees), read on
  // every request.
  await connection();
  const courses = (await visibleCourseLinks()).map(({ slug, title }) => ({ slug, title }));
  return (
    <>
      <JsonLd data={schema} />
      <ContactPage courses={courses} />
    </>
  );
}
