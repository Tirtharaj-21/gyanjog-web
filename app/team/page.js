import TeamPage from "@/src/legacy-pages/TeamPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Our Team | Gyanjog Group",
  description: "Meet the trainers, faculty and team members of Gyanjog Group.",
  path: "/team",
});
const schema = pageSchema({
  title: "Our Team | Gyanjog Group",
  description: "Meet the trainers, faculty and team members of Gyanjog Group.",
  path: "/team",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Team", path: "/team" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <TeamPage />
    </>
  );
}
