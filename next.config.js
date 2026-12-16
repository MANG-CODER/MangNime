/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    qualities: [75],
    minimumCacheTTL: 2592000,
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    loader: "custom",
    loaderFile: "./imageLoader.js",
  },
  async headers() {
    const noStoreHeaders = [
      {
        key: "Cache-Control",
        value: "private, no-store, no-cache, must-revalidate",
      },
    ];

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/img/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      { source: "/login", headers: noStoreHeaders },
      { source: "/register", headers: noStoreHeaders },
      { source: "/forgot-password", headers: noStoreHeaders },
      { source: "/reset-password", headers: noStoreHeaders },
      { source: "/callback", headers: noStoreHeaders },
      { source: "/profile", headers: noStoreHeaders },
      { source: "/bookmark", headers: noStoreHeaders },
    ];
  },
};

module.exports = nextConfig;
