import type { NextConfig } from "next";

// Published as a static site on GitHub Pages, at https://<user>.github.io/<repo>/ (set NEXT_PUBLIC_BASE_PATH in CI).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const config: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["tenag"],
};
export default config;
