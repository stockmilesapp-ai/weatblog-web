import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

// public/favicon.svg నుంచి మిగతా icons అన్నీ: npm run icons
// favicon లో orange background ఉంది, కాబట్టి apple / maskable కి కూడా అదే రంగు (తెల్ల అంచులు రావు)
const brand = "#c2410c";

export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    ...minimal2023Preset,
    apple: { sizes: [180], padding: 0, resizeOptions: { background: brand, fit: "contain" } },
    maskable: { sizes: [512], padding: 0.2, resizeOptions: { background: brand, fit: "contain" } },
  },
  images: ["public/favicon.svg"],
});
