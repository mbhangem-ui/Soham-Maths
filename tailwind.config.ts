import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#050308",
        cream: "#f5efe2",
        lilac: "#9c7be0",
        violet: "#6e4fc8",
        rose: "#d8466e",
        blossom: "#ff7fb0",
        peach: "#f0a060",
      },
      fontFamily: {
        display: ["var(--font-display)", "Arial Narrow", "sans-serif"],
        ui: ["var(--font-ui)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      letterSpacing: {
        widest2: "0.22em",
      },
      boxShadow: {
        glow: "0 0 40px rgba(156,123,224,0.25)",
        "glow-sm": "0 0 18px rgba(156,123,224,0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
