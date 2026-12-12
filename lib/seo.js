import { siteConfig } from "@/constants/siteConfig";

export function createMetadata({ title, description, path = "/", image = siteConfig.defaultImage, keywords = [] }) {
  const canonical = new URL(path, siteConfig.url).toString();
  const imageUrl = image.startsWith("http") ? image : new URL(image, siteConfig.url).toString();
  return {
    title,
    description,
    keywords: ["Gyanjog", "psychology", "counselling", "professional training", ...keywords],
    alternates: { canonical },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    openGraph: {
      type: "website", siteName: siteConfig.name, title, description, url: canonical,
      images: [{ url: imageUrl, alt: "Educational programmes and activities at Gyanjog Group" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
  };
}

export function pageSchema({ title, description, path = "/", breadcrumbs = [] }) {
  const url = new URL(path, siteConfig.url).toString();
  return [
    {
      "@context": "https://schema.org", "@type": "WebPage", name: title,
      description, url, isPartOf: { "@type": "WebSite", name: siteConfig.name, url: siteConfig.url },
      publisher: { "@type": "EducationalOrganization", name: siteConfig.legalName, url: siteConfig.url },
    },
    ...(breadcrumbs.length ? [{
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({
        "@type": "ListItem", position: index + 1, name: item.name,
        item: new URL(item.path, siteConfig.url).toString(),
      })),
    }] : []),
  ];
}
