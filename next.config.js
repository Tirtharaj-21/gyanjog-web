/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // The portal searches keep the typed text (which can be a phone number) in the page address
  // (?q=...). Leave those requests out of the development request log. Production does not log
  // requests itself.
  logging: { incomingRequests: { ignore: [/[?&]q=/] } },
  // Basic security headers on every response. Other sites may not show these pages in a frame
  // (clickjacking); the site's own YouTube frames are not affected. Vercel adds HSTS itself.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
  experimental: {
    // Admission form uploads (up to three 1 MB files). Vercel's request limit is 4.5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
  // The admission form master copy and the chairman's signature for the money receipts
  // (private/, never public/) must be in the server bundle of every route that produces the
  // filled form or a receipt, when they are in the project at build time (otherwise they are
  // read from private Vercel Blob storage).
  outputFileTracingIncludes: {
    "/branch-portal/**": ["./private/enrolment-form/**/*", "./private/receipt/**/*"],
    "/admin/**": ["./private/enrolment-form/**/*"],
    "/student-portal/**": ["./private/enrolment-form/**/*", "./private/receipt/**/*"],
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
