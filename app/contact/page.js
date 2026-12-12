import ContactPage from "@/src/legacy-pages/ContactPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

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
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <ContactPage />
    </>
  );
}
