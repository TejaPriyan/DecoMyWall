import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  reactStrictMode: true,
  poweredByHeader: false,
  // Emit OpenGraph & Twitter meta tags synchronously in <head> (never streamed at end of <body>)
  // so WhatsApp, Instagram, Telegram, iMessage, and SMS always attach the wall image preview.
  htmlLimitedBots: /.*/,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/*opengraph-image*": [
      "./public/assets/cute/og-*.png",
      "./node_modules/@fontsource/fredoka/files/fredoka-latin-*-normal.woff",
    ],
    "/*twitter-image*": [
      "./public/assets/cute/og-*.png",
      "./node_modules/@fontsource/fredoka/files/fredoka-latin-*-normal.woff",
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      ...["/llms.txt", "/llms-full.txt", "/favicon.svg", "/apple-icon.svg"].map(
        (source) => ({
          source,
          headers: [
            {
              key: "Cache-Control",
              value:
                "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
            },
          ],
        })
      ),
      {
        source: "/w/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        source: "/reveal/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        source: "/dashboard/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/create/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/auth/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
