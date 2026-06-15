import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Campus palette: deep navy + amber gold + chalk white
        navy: {
          950: "#060B18",
          900: "#0B1426",
          800: "#111E38",
          700: "#1A2D50",
          600: "#243C68",
        },
        gold: {
          400: "#F4B942",
          500: "#E8A520",
          600: "#C98B10",
        },
        chalk: {
          50: "#F8F9FC",
          100: "#EFF1F7",
          200: "#D8DCE8",
        },
        accent: {
          teal: "#2DD4BF",
          rose: "#FB7185",
          violet: "#A78BFA",
          amber: "#FBBF24",
        },
      },
      fontFamily: {
        display: ["Georgia", "serif"],
        body: ["system-ui", "sans-serif"],
        mono: ["'Courier New'", "monospace"],
      },
      animation: {
        "fade-up": "fadeUp 0.4s ease-out forwards",
        "slide-in": "slideIn 0.3s ease-out",
        "pulse-dot": "pulseDot 1.5s ease-in-out infinite",
        shimmer: "shimmer 1.5s infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideIn: {
          "0%": { opacity: "0", transform: "translateX(-10px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.5", transform: "scale(0.8)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
