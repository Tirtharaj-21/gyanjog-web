import { siteConfig } from "@/constants/siteConfig";
import { branches } from "@/src/data/siteData";
import { governmentCourseDetails } from "@/src/data/governmentCourseDetails";
import { professionalCourseDetails } from "@/src/data/professionalCourseDetails";

const staticRoutes = ["", "/chairman", "/about-gyanjog", "/recognition", "/courses", "/courses/government", "/courses/professional", "/videos", "/branches", "/team", "/gallery", "/contact"];
export default function sitemap() {
  const now = new Date();
  const dynamicRoutes = [
    ...branches.map((item) => `/branches/${item.slug}`),
    ...governmentCourseDetails.map((item) => `/courses/government/${item.slug}`),
    ...professionalCourseDetails.map((item) => `/courses/professional/${item.slug}`),
  ];
  return [...staticRoutes, ...dynamicRoutes].map((path) => ({ url: new URL(path, siteConfig.url).toString(), lastModified: now, changeFrequency: path === "" ? "weekly" : "monthly", priority: path === "" ? 1 : 0.7 }));
}
