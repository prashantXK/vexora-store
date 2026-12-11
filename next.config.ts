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
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Prisma ships native engine binaries — keep them out of the server bundle
  serverExternalPackages: ["@prisma/client", "@prisma/engines"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
