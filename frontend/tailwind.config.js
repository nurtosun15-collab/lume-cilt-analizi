/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        blush: {
          50: "#fdf3f4",
          100: "#fbe8ea",
          200: "#f5cdd2",
          300: "#eda7b1",
          400: "#e07a8a",
          500: "#d05568",
          600: "#b93c50",
          700: "#9b2f41",
          800: "#7d2636",
          900: "#681f2d",
        },
        plum: {
          50: "#f8f4f9",
          100: "#efe3f1",
          200: "#dfc7e3",
          300: "#c79ecd",
          400: "#a96fb2",
          500: "#8d4f97",
          600: "#723d7c",
          700: "#5d3265",
          800: "#4d2b53",
          900: "#3f2545",
        },
        gold: {
          100: "#faf3e6",
          200: "#f2e2c4",
          300: "#e7cd9a",
          400: "#d9b36c",
          500: "#c79a4b",
          600: "#a87d39",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 10px 40px -12px rgba(80, 30, 50, 0.18)",
      },
      keyframes: {
        fadeUp: {
          "0%":   { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scaleIn: {
          "0%":   { opacity: "0", transform: "scale(0.94)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up":  "fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in":  "fadeIn 0.7s ease both",
        "scale-in": "scaleIn 0.5s cubic-bezier(0.22,1,0.36,1) both",
      },
    },
  },
  plugins: [],
};
