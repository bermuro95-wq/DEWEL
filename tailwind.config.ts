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
        dewel: {
          navy: {
            DEFAULT: "#102A43",
            50: "#F0F4F8",
            100: "#D9E2EC",
            200: "#BCCCDC",
            300: "#9FB3C8",
            400: "#829AB1",
            500: "#627D98",
            600: "#486581",
            700: "#334E68",
            800: "#243B53",
            900: "#102A43",
            950: "#0A1929",
          },
          teal: {
            DEFAULT: "#0D9488",
            50: "#F0FDFA",
            100: "#CCFBF1",
            200: "#99F6E4",
            300: "#5EEAD4",
            400: "#2DD4BF",
            500: "#0D9488",
            600: "#0F766E",
            700: "#115E59",
            800: "#134E4A",
            900: "#134E4A",
          },
          primary: {
            DEFAULT: "#102A43",
            50: "#F0F4F8",
            100: "#D9E2EC",
            200: "#BCCCDC",
            300: "#9FB3C8",
            400: "#829AB1",
            500: "#0D9488",
            600: "#0F766E",
            700: "#115E59",
            800: "#243B53",
            900: "#102A43",
            950: "#0A1929",
          },
          accent: {
            DEFAULT: "#0D9488",
            50: "#F0FDFA",
            100: "#CCFBF1",
            200: "#99F6E4",
            500: "#0D9488",
            600: "#0F766E",
            700: "#115E59",
          },
          neutral: {
            50: "#F7FAFC",
            100: "#EDF2F7",
            200: "#E2E8F0",
            300: "#CBD5E1",
            400: "#94A3B8",
            500: "#64748B",
            600: "#475569",
            700: "#334155",
            800: "#1E293B",
            900: "#172B4D",
            950: "#0F172A",
          },
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 8px 30px rgba(16, 42, 67, 0.06)",
        card: "0 4px 20px rgba(16, 42, 67, 0.05)",
        elevated: "0 12px 40px rgba(16, 42, 67, 0.1)",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out forwards",
        "fade-in": "fade-in 0.4s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
