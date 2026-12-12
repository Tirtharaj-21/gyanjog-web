/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.youtube.com" }],
    formats: ["image/avif", "image/webp"],
  },
};
module.exports = nextConfig;
