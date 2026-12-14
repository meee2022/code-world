import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Cloudflare's Git build does not receive the local .env.production file.
if (process.env.CF_PAGES === "1" && process.env.CF_PAGES_BRANCH === "master") {
  process.env.VITE_STUDIO_CONNECTED ??= "true";
  process.env.VITE_SITE_URL ??= "https://codeworld.qa";
  process.env.VITE_CONVEX_URL ??= "https://compassionate-fly-938.convex.cloud";
}

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: { input: { main: "index.html", studio: "preview.html" } },
  },
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.git/**",
        "**/.private/**",
        "**/invoices/**",
        "**/*.{crt,pem}",
      ],
    },
  },
});
