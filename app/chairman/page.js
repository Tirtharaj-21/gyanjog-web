import ChairmanPage from "@/src/legacy-pages/ChairmanPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Chandan Chakraborty | Founder & Chairman of Gyanjog",
  description:
    "Learn about Chandan Chakraborty, Gyanjog's Founder and Chairman, his work in clinical psychology, child psychology, counselling and psychological education.",
  path: "/chairman",
  image: "/assets/mic.webp",
});
const schema = pageSchema({
  title: "Chandan Chakraborty | Founder & Chairman of Gyanjog",
  description:
    "Learn about Chandan Chakraborty, Gyanjog's Founder and Chairman, his work in clinical psychology, child psychology, counselling and psychological education.",
  path: "/chairman",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Chairman", path: "/chairman" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <ChairmanPage />
    </>
  );
}
