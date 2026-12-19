import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type HtmlTagDescriptor, type Plugin } from "vite";

// Link previews need full addresses. Vercel gives the live domain at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = host ? `https://${host}` : "http://localhost:4173";

const sitePages: Plugin = {
  name: "site-pages",
  transformIndexHtml: (html, { bundle, path }) => {
    const tags: HtmlTagDescriptor[] = [];
    // Vercel Web Analytics. The script only exists on Vercel.
    if (host) tags.push({ tag: "script", attrs: { defer: true, src: "/_vercel/insights/script.js" }, injectTo: "head" });
    // The 3D world starts downloading with the page, not after it.
    const world = Object.values(bundle ?? {}).find((file) => file.type === "chunk" && file.name === "world");
    if (world && path === "/index.html") tags.push({ tag: "link", attrs: { rel: "modulepreload", crossorigin: true, fetchpriority: "low", href: `/${world.fileName}` }, injectTo: "head" });
    return { html: html.replaceAll("__SITE__", site), tags };
  },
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
