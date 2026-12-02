import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#FDFBF7",
          100: "#FAF7F2",
          200: "#F2ECE1",
          300: "#E5DBC8",
          400: "#D5C5AB",
        },
        maroon: {
          50: "#FDF2F4",
          100: "#FCE7EB",
          200: "#F5C2CC",
          500: "#8E283F",
          600: "#6B1D2F",
          700: "#541524",
          800: "#3E0E1A",
          900: "#280810",
        },
        gold: {
          100: "#FAF1D6",
          200: "#F2DFAA",
          300: "#E5C76B",
          400: "#D5B148",
          500: "#C59B27",
          600: "#A67F18",
          700: "#85630E",
        },
        ink: {
          900: "#1F1D1A",
          800: "#322E29",
          700: "#4A453E",
          600: "#5F5950",
          500: "#756E64",
          400: "#948C81",
          300: "#B8B0A4",
          200: "#D6D0C7",
          100: "#ECE8E1",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
        serif: ["'Cormorant Garamond'", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 2px 12px -2px rgba(31, 29, 26, 0.06)",
        "card-hover": "0 10px 28px -6px rgba(107, 29, 47, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;

