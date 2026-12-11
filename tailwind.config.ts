import type { Config } from "tailwindcss";
// Design system CEN : or royal, bordeaux, noir, ivoire, rouge profond (peu saturés)
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: "#C9A24B", light: "#E6C97A", dark: "#8F6F27" },
        bordeaux: { DEFAULT: "#5E0F1F", dark: "#3A0812" },
        ink: { DEFAULT: "#0B0A0A", soft: "#16130F" },
        ivory: "#F6F0E1",
        crimson: "#8B1A24",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "serif"],
      },
      boxShadow: { glow: "0 0 40px -10px rgba(201,162,75,.45)" },
    },
  },
  plugins: [],
};
export default config;
