import BranchDetailsPage from "@/src/legacy-pages/BranchDetailsPage";
import JsonLd from "@/components/JsonLd";
import { branches, getBranchBySlug } from "@/src/data/siteData";
import { createMetadata, pageSchema } from "@/lib/seo";

export function generateStaticParams() {
  return branches.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const branch = getBranchBySlug(slug);
  if (!branch)
    return {
      ...createMetadata({
        title: "Branch Not Found | Gyanjog",
        description: "The requested Gyanjog branch could not be found.",
        path: `/branches/${slug}`,
      }),
      robots: { index: false, follow: false },
    };
  return createMetadata({
    title: `${branch.name} Branch | Gyanjog Group`,
    description: `Visit Gyanjog ${branch.name} branch. Find branch address, contact numbers and branch head information.`,
    path: `/branches/${slug}`,
  });
}
export default async function Page({ params }) {
  const { slug } = await params;
  const branch = getBranchBySlug(slug);
  const schema = [
    ...pageSchema({
      title: branch
        ? `${branch.name} Branch | Gyanjog Group`
        : "Branch Not Found | Gyanjog",
      description: branch
        ? `Visit Gyanjog ${branch.name} branch. Find branch address, contact numbers and branch head information.`
        : "The requested Gyanjog branch could not be found.",
      path: `/branches/${slug}`,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Branches", path: "/branches" },
        ...(branch ? [{ name: branch.name, path: `/branches/${slug}` }] : []),
      ],
    }),
    ...(branch
      ? [
          {
            "@context": "https://schema.org",
            "@type": ["EducationalOrganization", "LocalBusiness"],
            name: `Gyanjog ${branch.name} Study Centre`,
            url: `https://gyanjog-web.vercel.app/branches/${slug}`,
            telephone: branch.phones?.[0],
            address: {
              "@type": "PostalAddress",
              streetAddress: branch.address,
              addressCountry: "IN",
            },
            parentOrganization: {
              "@type": "EducationalOrganization",
              name: "Gyanjog Institute of Psychology and Spiritual Development",
              url: "https://gyanjog-web.vercel.app",
            },
          },
        ]
      : []),
  ];
  return (
    <>
      <JsonLd data={schema} />
      <BranchDetailsPage />
    </>
  );
}
