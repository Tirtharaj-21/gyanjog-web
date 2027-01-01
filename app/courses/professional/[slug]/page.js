import ProfessionalCourseDetailsPage from "@/src/legacy-pages/ProfessionalCourseDetailsPage";
import JsonLd from "@/components/JsonLd";
import { professionalCourseDetails } from "@/src/data/professionalCourseDetails";
import { createMetadata, pageSchema } from "@/lib/seo";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { liveCourseInfo } from "@/lib/portal/public-course";
import { isCourseVisible, visibleCourseLinks } from "@/lib/portal/course-visibility";

export function generateStaticParams() {
  return professionalCourseDetails.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = professionalCourseDetails.find((item) => item.slug === slug);
  const metadata = createMetadata({
    title: course
      ? `${course.title} | Gyanjog Group`
      : "Course Not Found | Gyanjog Group",
    description:
      course?.overview || "Explore professional courses offered by Gyanjog.",
    path: `/courses/professional/${slug}`,
  });
  return course
    ? metadata
    : { ...metadata, robots: { index: false, follow: false } };
}
export default async function Page({ params }) {
  const { slug } = await params;
  const course = professionalCourseDetails.find((item) => item.slug === slug);
  // Duration and fee come from the course table on every request (Courses & Fees).
  await connection();
  // A hidden course (Courses & Fees) is not shown; the proxy normally redirects before this.
  if (!course || !(await isCourseVisible(slug))) redirect("/courses");
  const live = course ? await liveCourseInfo(slug) : null;
  const title = course
    ? `${course.title} | Gyanjog Group`
    : "Course Not Found | Gyanjog Group";
  const description =
    course?.overview || "Explore professional courses offered by Gyanjog.";
  const schema = [
    ...pageSchema({
      title,
      description,
      path: `/courses/professional/${slug}`,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Courses", path: "/courses" },
        ...(course
          ? [{ name: course.title, path: `/courses/professional/${slug}` }]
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
            timeRequired: live?.duration || course.duration,
          },
        ]
      : []),
  ];
  return (
    <>
      <JsonLd data={schema} />
      <ProfessionalCourseDetailsPage live={live} enquiryCourses={(await visibleCourseLinks()).map(({ slug, title }) => ({ slug, title }))} />
    </>
  );
}
