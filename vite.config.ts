import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: "serve",
  },
  plugins: [
    react(),
    tailwindcss(),
    // App shell (HTML, JS, CSS, fonts, icons) offline లో కూడా open అవ్వాలి.
    // Posts data offline → Firestore cache (shared/lib/db.ts) చూసుకుంటుంది.
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        name: "WeAtBlog",
        short_name: "WeAtBlog",
        description: "Write what's on your mind. Find writers and read their posts.",
        lang: "en",
        start_url: "/",
        display: "standalone",
        background_color: "#faf9f6",
        theme_color: "#c2410c",
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff,woff2}"],
        // Code editor (Monaco, Tailwind compiler, workers) studio లో మాత్రమే: readers offline cache లోకి వద్దు
        globIgnores: [
          "**/CodePostForm-*",
          "**/*.worker-*",
          "**/editor.worker-*",
          "**/monaco*",
          // scripts/prerender-share.mjs రాసే share pages: bots కోసం మాత్రమే, offline cache వద్దు
          "@*.html",
          "@*/**",
        ],
        navigateFallback: "/index.html",
        // /__/auth/* Firebase login handler: Service Worker దీన్ని పట్టుకోకూడదు
        navigateFallbackDenylist: [/^\/__\//],
        runtimeCaching: [
          {
            // Post images (Firebase Storage): ఒకసారి చూసినవి offline లో కూడా
            urlPattern: ({ url }) =>
              url.hostname === "firebasestorage.googleapis.com" ||
              url.hostname.endsWith(".firebasestorage.app"),
            handler: "CacheFirst",
            options: {
              cacheName: "post-images",
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  // Monaco workers (?worker) dev pre-bundle లో పనిచేయవు: Monaco ని అలాగే serve చేయాలి
  optimizeDeps: { exclude: ["monaco-editor", "monaco-esm"] },
  resolve: {
    // "@/..." అంటే "src/..."
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Monaco లోని కావాల్సిన భాగాలు మాత్రమే (src/features/code-editor/monacoLean.ts)
      "monaco-esm": fileURLToPath(new URL("./node_modules/monaco-editor/esm/vs", import.meta.url)),
    },
  },
});
