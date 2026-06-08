/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Professional warm travel palette
        brand: {
          50: "#fef7f3",
          100: "#fceee6",
          400: "#f4a76d",
          500: "#ec8d3d",
          600: "#d67a2c",
          700: "#b85a1e",
        },
        accent: {
          50: "#eff6f9",
          100: "#dceef6",
          400: "#6ba8cd",
          500: "#3d8fbf",
          600: "#2c6fa3",
          700: "#1e4f7a",
        },
        neutral: {
          50: "#faf9f7",
          100: "#f3ede7",
          200: "#eae2da",
          300: "#d4c8bf",
          400: "#a89c91",
          500: "#8b7d72",
          600: "#6d5f55",
          700: "#4f3f38",
          800: "#3d2f28",
          900: "#2a1f18",
        },
      },
      fontFamily: {
        serif: [
          "Georgia",
          "Garamond",
          "serif",
        ],
        sans: [
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      fontSize: {
        "2xl": ["28px", { lineHeight: "36px", letterSpacing: "-0.02em" }],
        "xl": ["20px", { lineHeight: "28px", letterSpacing: "-0.01em" }],
        "lg": ["18px", { lineHeight: "26px" }],
        "base": ["16px", { lineHeight: "24px" }],
        "sm": ["14px", { lineHeight: "20px" }],
      },
      spacing: {
        "4.5": "18px",
        "5.5": "22px",
        "6.5": "26px",
      },
      keyframes: {
        "indeterminate-slide": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(250%)" },
        },
      },
      animation: {
        "indeterminate-slide": "indeterminate-slide 1.1s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
