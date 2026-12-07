import { defineConfig } from "tsup";

const shared = {
  format: ["esm", "cjs"] as ("esm" | "cjs")[],
  dts: true,
  sourcemap: true,
  external: ["react", "react-dom", "@tanstack/react-query"],
};

export default defineConfig([
  // grid: client components -> keep the "use client" directive
  { ...shared, entry: { index: "src/index.ts", query: "src/query/index.ts" }, banner: { js: '"use client";' } },
  // theme: no hooks, safe to import from Server Components
  { ...shared, entry: { theme: "src/theme/index.ts" } },
]);
