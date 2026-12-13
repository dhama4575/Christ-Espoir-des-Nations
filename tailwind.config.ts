import type { Config } from "tailwindcss";
// Design CEN v2 : blanc dominant, violet en accents, doré prestige.
// Noms conservés pour ne pas réécrire toutes les pages :
//  ink = fond de page (blanc) · ivory = couleur du texte (violet très sombre)
//  gold-light = couleur des titres (violet) · bordeaux = violet d'accent
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: "#B8962E", light: "#4C1D95", dark: "#8A6D1B" },
        bordeaux: { DEFAULT: "#5B21B6", dark: "#2E1065" },
        ink: { DEFAULT: "#FFFFFF", soft: "#F8F5FD" },
        ivory: "#2B1B47",
        crimson: "#7C3AED",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      boxShadow: {
        glow: "0 10px 30px -14px rgba(76,29,149,.35)",
        gold: "0 0 0 1px rgba(184,150,46,.55)",
      },
    },
  },
  plugins: [],
};
export default config;
