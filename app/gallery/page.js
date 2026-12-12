import GalleryPage from "@/src/legacy-pages/GalleryPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Gallery | Gyanjog Group",
  description:
    "Explore photographs and memorable moments from Gyanjog programmes and activities.",
  path: "/gallery",
});
const schema = pageSchema({
  title: "Gallery | Gyanjog Group",
  description:
    "Explore photographs and memorable moments from Gyanjog programmes and activities.",
  path: "/gallery",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "Gallery", path: "/gallery" },
  ],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <GalleryPage />
    </>
  );
}
