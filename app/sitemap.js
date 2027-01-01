import { connection } from "next/server";
import { siteConfig } from "@/constants/siteConfig";
import { branches } from "@/src/data/siteData";
import { visibleCourseLinks } from "@/lib/portal/course-visibility";

// The course category pages are left out: they redirect to /courses, which lists the courses.
const staticRoutes = ["", "/chairman", "/about-gyanjog", "/recognition", "/courses", "/videos", "/branches", "/team", "/gallery", "/contact"];
export default async function sitemap() {
  // Only the courses shown in Courses & Fees (course.active), read on every request.
  await connection();
  const now = new Date();
  const dynamicRoutes = [
    ...branches.map((item) => `/branches/${item.slug}`),
    ...(await visibleCourseLinks()).map((item) => item.href),
  ];
  return [...staticRoutes, ...dynamicRoutes].map((path) => ({ url: new URL(path, siteConfig.url).toString(), lastModified: now, changeFrequency: path === "" ? "weekly" : "monthly", priority: path === "" ? 1 : 0.7 }));
}
