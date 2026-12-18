import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Link previews need full addresses. Vercel gives the live domain at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = host ? `https://${host}` : "http://localhost:4173";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    { name: "site-url", transformIndexHtml: (html) => html.replaceAll("__SITE__", site) },
  ],
});
