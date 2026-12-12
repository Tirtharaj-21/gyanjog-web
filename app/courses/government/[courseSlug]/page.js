import GovernmentCourseDetailsPage from "@/src/legacy-pages/GovernmentCourseDetailsPage";
import JsonLd from "@/components/JsonLd";
import { governmentCourseDetails } from "@/src/data/governmentCourseDetails";
import { createMetadata, pageSchema } from "@/lib/seo";

export function generateStaticParams() {
  return governmentCourseDetails.map(({ slug }) => ({ courseSlug: slug }));
}
export async function generateMetadata({ params }) {
  const { courseSlug } = await params;
  const course = governmentCourseDetails.find(
    (item) => item.slug === courseSlug,
  );
  const metadata = createMetadata({
    title: course
      ? `${course.title} | Gyanjog Group`
      : "Course Not Found | Gyanjog Group",
    description:
      course?.courseObjectives?.[0] ||
      `Explore the ${course?.title || "requested"} programme offered by Gyanjog.`,
    path: `/courses/government/${courseSlug}`,
  });
  return course
    ? metadata
    : { ...metadata, robots: { index: false, follow: false } };
}
export default async function Page({ params }) {
  const { courseSlug } = await params;
  const course = governmentCourseDetails.find(
    (item) => item.slug === courseSlug,
  );
  const title = course
    ? `${course.title} | Gyanjog Group`
    : "Course Not Found | Gyanjog Group";
  const description =
    course?.courseObjectives?.[0] ||
    "Explore government course programmes offered by Gyanjog.";
  const schema = [
    ...pageSchema({
      title,
      description,
      path: `/courses/government/${courseSlug}`,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Courses", path: "/courses" },
        { name: "Government Courses", path: "/courses/government" },
        ...(course
          ? [{ name: course.title, path: `/courses/government/${courseSlug}` }]
          : []),
      ],
    }),
    ...(course
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: course.title,
            description,
            provider: {
              "@type": "EducationalOrganization",
              name: "Gyanjog Institute of Psychology and Spiritual Development",
              url: "https://gyanjog-web.vercel.app",
            },
            timeRequired: course.duration,
          },
        ]
      : []),
  ];
  return (
    <>
      <JsonLd data={schema} />
      <GovernmentCourseDetailsPage />
    </>
  );
}
