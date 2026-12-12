import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        port: "",
        pathname: "/images/**",
      },
    ],
    // Demo placeholder renders in /public/demo are SVGs we ship ourselves.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async redirects() {
    return [
      { source: "/shoes/:slug", destination: "/products/:slug", permanent: true },
      { source: "/brands/:slug", destination: "/collections/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
