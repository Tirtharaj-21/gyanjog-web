/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    // Admission form uploads (up to three 1 MB files). Vercel's request limit is 4.5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
  // The admission form master copy (private/, never public/) must be in the server bundle of
  // every route that produces the filled form.
  outputFileTracingIncludes: {
    "/branch-portal/**": ["./private/enrolment-form/**/*"],
    "/admin/**": ["./private/enrolment-form/**/*"],
    "/student-portal/**": ["./private/enrolment-form/**/*"],
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.youtube.com" }],
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      {
        source: "/web/:path*",
        destination: "/",
        permanent: true,
      },
      // The recorded lessons moved behind the student login. Old links still work: they open the
      // same lesson in the portal, which asks visitors to sign in first. Temporary, so the old
      // address can be reused later if needed.
      { source: "/student-videos", destination: "/student-portal/videos", permanent: false },
      { source: "/student-videos/:path*", destination: "/student-portal/videos/:path*", permanent: false },
      // Students no longer register themselves: admissions are made by a branch in the branch
      // portal. The old registration addresses open the contact page (temporary redirect).
      { source: "/register", destination: "/contact", permanent: false },
      { source: "/register/:path*", destination: "/contact", permanent: false },
    ];
  },
};
module.exports = nextConfig;
