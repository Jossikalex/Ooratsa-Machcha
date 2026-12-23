import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cream: "#f7f1e7",
        espresso: "#30221e",
        coffee: "#71452f",
        caramel: "#a45128",
        sage: "#516650",
        blush: "#efdfca",
      },
      opacity: {
        15: "0.15",
        35: "0.35",
        45: "0.45",
        55: "0.55",
        65: "0.65",
        85: "0.85",
      },
      fontFamily: {
        display: ['"DM Serif Display"', "Georgia", "Cambria", "serif"],
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        soft: "0 24px 60px -40px rgba(47, 33, 23, 0.45)",
        card: "0 10px 30px -10px rgba(47, 33, 23, 0.08), 0 1px 3px rgba(47, 33, 23, 0.04)",
        "card-hover": "0 20px 40px -15px rgba(47, 33, 23, 0.15), 0 4px 6px rgba(47, 33, 23, 0.05)",
      },
      transitionTimingFunction: {
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "scale-up": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both",
        "slide-in": "slide-in 0.3s cubic-bezier(0.16, 1, 0.3, 1) both",
        "scale-up": "scale-up 0.3s cubic-bezier(0.16, 1, 0.3, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
