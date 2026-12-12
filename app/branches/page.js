import BranchesPage from "@/src/legacy-pages/BranchesPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Our Branches | Gyanjog Group",
  description: "Find Gyanjog study centres and branches across West Bengal.",
  path: "/branches",
});
const schema = pageSchema({
  title: "Our Branches | Gyanjog Group",
  description: "Find Gyanjog study centres and branches across West Bengal.",
  path: "/branches",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Branches", path: "/branches" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <BranchesPage />
    </>
  );
}
