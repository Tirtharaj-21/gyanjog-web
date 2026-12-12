import GyanjogPage from "@/src/legacy-pages/GyanjogPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "About Gyanjog Group | Education, Psychology & Training",
  description:
    "Learn about Gyanjog Group, its educational mission, psychology programmes, counselling initiatives and professional skill development activities.",
  path: "/about-gyanjog",
  image: "/assets/logo.webp",
});
const schema = pageSchema({
  title: "About Gyanjog Group | Education, Psychology & Training",
  description:
    "Learn about Gyanjog Group, its educational mission, psychology programmes, counselling initiatives and professional skill development activities.",
  path: "/about-gyanjog",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "About Gyanjog", path: "/about-gyanjog" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <GyanjogPage />
    </>
  );
}
