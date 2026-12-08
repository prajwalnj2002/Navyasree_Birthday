import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        script: ["var(--font-script)", "cursive"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      colors: { ink: "#0d0710", wine: "#5b0b1f", rose: { deep: "#a3112f", soft: "#f3b6bd" }, gold: { DEFAULT: "#e8c37a", light: "#fbe7b8" }, cream: "#fff6ea" },
    },
  },
  plugins: [],
} satisfies Config;
