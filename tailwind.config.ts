import type { Config } from "tailwindcss";
// Couleurs du ministère : violet, doré, blanc
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: "#D4AF37", light: "#F0D77A", dark: "#A8841F" },
        bordeaux: { DEFAULT: "#5B21B6", dark: "#2E1065" },
        ink: { DEFAULT: "#1A0B2E", soft: "#261243" },
        ivory: "#FFFFFF",
        crimson: "#7C3AED",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      boxShadow: { glow: "0 0 40px -12px rgba(212,175,55,.35)" },
    },
  },
  plugins: [],
};
export default config;
