import type { NextConfig } from "next";
import { OPERATE_REDIRECTS } from "./components/navigation/nav";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      ...OPERATE_REDIRECTS.map(({ source, destination }) => ({
        source,
        destination,
        permanent: false,
      })),
      { source: "/signup", destination: "/register", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
