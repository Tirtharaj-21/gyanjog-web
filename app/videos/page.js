import VideosPage from "@/src/legacy-pages/VideosPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Videos and Lectures | Gyanjog Group",
  description:
    "Watch educational videos, lectures, seminars and learning sessions from Gyanjog.",
  path: "/videos",
});
const schema = pageSchema({
  title: "Videos and Lectures | Gyanjog Group",
  description:
    "Watch educational videos, lectures, seminars and learning sessions from Gyanjog.",
  path: "/videos",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Videos", path: "/videos" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <VideosPage />
    </>
  );
}
