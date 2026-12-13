// Eigen Vite-config (los van Lovable). Bouwt een statische SPA voor GitHub Pages:
// alle borddata blijft in de browser, de woordwolk praat met de Supabase Edge Function (EU).
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Versie in de URL van eigen animaties, zodat browsers na een update meteen de nieuwe laden.
const versie = (process.env["GITHUB_SHA"] ?? String(Date.now())).slice(0, 8);

export default defineConfig({
  base: process.env['BASE_PATH'] ?? "/",
  define: { __VERSIE__: JSON.stringify(versie) },
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    tanstackStart({
      spa: { enabled: true, prerender: { outputPath: "/index.html", crawlLinks: false } },
    }),
    viteReact(),
  ],
  resolve: { dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-start"] },
  server: { port: 8080 },
});
