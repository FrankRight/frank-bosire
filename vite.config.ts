import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// Link previews need full addresses. Vercel gives the live domain at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = host ? `https://${host}` : "http://localhost:4173";

const sitePages: Plugin = {
  name: "site-pages",
  transformIndexHtml: (html) => ({
    html: html.replaceAll("__SITE__", site),
    // Vercel Web Analytics. The script only exists on Vercel.
    tags: host ? [{ tag: "script", attrs: { defer: true, src: "/_vercel/insights/script.js" }, injectTo: "head" }] : [],
  }),
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n` });
    this.emitFile({
      type: "asset",
      fileName: "sitemap.xml",
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc></url>\n</urlset>\n`,
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), sitePages],
  build: { rolldownOptions: { input: ["index.html", "404.html"] } },
});
