import { Fraunces, Hind_Siliguri } from "next/font/google";
import SiteShell from "@/components/layout/SiteShell";
import JsonLd from "@/components/JsonLd";
import { siteConfig } from "@/constants/siteConfig";
import { visibleCourseLinks } from "@/lib/portal/course-visibility";
import "@/styles/global.css";
import "@/styles/animations.css";
import "@/styles/responsive-fix.css";
import "@/styles/chairman.css";
import "@/styles/gyanjog.css";
import "@/styles/navigation-hover.css";

const fraunces = Fraunces({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-fraunces", display: "swap" });
const hindSiliguri = Hind_Siliguri({ subsets: ["latin", "bengali"], weight: ["400", "500", "600", "700"], variable: "--font-hind-siliguri", display: "swap" });

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#12458f" };

export const metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.defaultTitle,
  description: siteConfig.defaultDescription,
  applicationName: siteConfig.name,
  category: "education",
  icons: { icon: "/assets/logo-192.webp", shortcut: "/assets/logo-192.webp", apple: "/assets/logo-192.webp" },
  manifest: "/manifest.webmanifest",
};

const organizationSchema = [
  {
    "@context": "https://schema.org", "@type": "EducationalOrganization",
    name: siteConfig.legalName, alternateName: siteConfig.name, url: siteConfig.url,
    logo: new URL(siteConfig.logo, siteConfig.url).toString(),
    description: "An institution focused on education, psychology, counselling, professional training and human development.",
    telephone: siteConfig.phone, email: siteConfig.email, address: { "@type": "PostalAddress", ...siteConfig.address }, sameAs: siteConfig.sameAs,
  },
  { "@context": "https://schema.org", "@type": "WebSite", name: siteConfig.name, url: siteConfig.url, publisher: { "@type": "EducationalOrganization", name: siteConfig.legalName } },
];

export default async function RootLayout({ children }) {
  // The footer's course links: only courses shown in Courses & Fees. Read when a page is built;
  // saving a course in Courses & Fees rebuilds the pages (revalidatePath in portal-actions.js).
  const footerCourses = (await visibleCourseLinks()).map(({ title, href }) => ({ title, href }));
  return (
    <html lang="en" className={`${fraunces.variable} ${hindSiliguri.variable}`}>
      <body>
        <JsonLd data={organizationSchema} />
        <SiteShell footerCourses={footerCourses}>{children}</SiteShell>
      </body>
    </html>
  );
}
