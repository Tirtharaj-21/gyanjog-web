import RecognitionPage from "@/src/legacy-pages/RecognitionPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Recognition and Approvals | Gyanjog Group",
  description:
    "Explore Gyanjog Institute's certificates and official recognition.",
  path: "/recognition",
});
const schema = pageSchema({
  title: "Recognition and Approvals | Gyanjog Group",
  description:
    "Explore Gyanjog Institute's certificates and official recognition.",
  path: "/recognition",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Recognition", path: "/recognition" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <RecognitionPage />
    </>
  );
}
