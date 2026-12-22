import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets your own devices load the dev server's assets: over Tailscale (100.x addresses and
  // *.ts.net names) or the local network.
  allowedDevOrigins: ["100.*.*.*", "*.ts.net", "**.ts.net", "192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  cacheComponents: true,
  partialPrefetching: true,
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
