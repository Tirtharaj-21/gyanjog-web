import Home from "@/src/legacy-pages/Home";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Gyanjog Group | Psychology, Counselling & Professional Training",
  description:
    "Discover psychology, counselling, mind-science and professional training programmes at Gyanjog Group. Explore our courses, faculty and educational initiatives.",
  path: "/",
  image: "/images/event-attendees.webp",
});
const schema = pageSchema({
  title: "Gyanjog Group | Psychology, Counselling & Professional Training",
  description:
    "Discover psychology, counselling, mind-science and professional training programmes at Gyanjog Group. Explore our courses, faculty and educational initiatives.",
  path: "/",
  breadcrumbs: [{ name: "Home", path: "/" }],
});
export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <Home />
    </>
  );
}
