import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: [
    "@kozmo/ui",
    "@kozmo/demo",
    "@kozmo/api-client",
    "@kozmo/types",
  ],
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  reactStrictMode: true,
};

export default config;
