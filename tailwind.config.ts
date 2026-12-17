import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        msa: {
          blue: "#102F78",
          deep: "#071D4D",
          sky: "#2454B5",
          gold: "#D9A52C",
          violet: "#7043B5",
          mist: "#F4F6FA",
          ink: "#17233F",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,47,120,.06), 0 4px 16px rgba(16,47,120,.08)",
      },
    },
  },
  plugins: [],
};
export default config;
