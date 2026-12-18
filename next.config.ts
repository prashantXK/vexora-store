import type { NextConfig } from "next";

const securityHeaders = [
  // Clickjacking: the app never frames itself on purpose.
  { key: "X-Frame-Options", value: "DENY" },
  // Never MIME-sniff user content.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Referrers stay same-origin — no paths leak to third parties.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The storefront needs no powerful platform features.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Prisma ships native engine binaries — keep them out of the server bundle
  serverExternalPackages: ["@prisma/client", "@prisma/engines"],
  images: {
    // AVIF first (smallest payloads), WebP fallback
    formats: ["image/avif", "image/webp"],
    // Optimized images stay at the CDN edge for 30 days instead of
    // re-validating against the function region every 60s (default) —
    // every revalidation was a US roundtrip for visitors in India.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Raw static media never changes under the same path — cache hard
      // at the edge and in browsers (the video and any direct image hits).
      {
        source: "/videos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
