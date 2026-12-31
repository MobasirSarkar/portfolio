import mdx from "@mdx-js/rollup";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import { defineConfig } from "vite";
import { checkContent } from "./src/content/schema.ts";
import { site } from "./src/data/site.ts";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  server: { port: 4321 },
  preview: { port: 4321 },
  plugins: [
    { enforce: "pre", ...mdx({ remarkPlugins: [remarkFrontmatter, checkContent, remarkMdxFrontmatter] }) },
    tanstackStart({
      // Follows links to find every page, but not links to a section or a file.
      prerender: { enabled: true, crawlLinks: true, filter: ({ path }) => !/[#.]/.test(path) },
      pages: [{ path: "/404", prerender: { outputPath: "/404.html" }, sitemap: { exclude: true } }],
      sitemap: { enabled: true, host: site.url },
      server: { build: { inlineCss: true } },
    }),
    react(),
  ],
});
