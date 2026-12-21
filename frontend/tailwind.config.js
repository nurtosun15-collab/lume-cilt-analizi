/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Beauty/kozmetik estetiği için yumuşak ana palet.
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
        // Derin kontrast / lüks vurgu.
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
        // Şampanya / altın aksan (premium dokunuş).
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
        glow: "0 0 0 1px rgba(208,85,104,0.10), 0 18px 50px -18px rgba(141,79,151,0.45)",
        "glow-lg": "0 0 0 1px rgba(208,85,104,0.10), 0 30px 80px -24px rgba(141,79,151,0.55)",
        inner_soft: "inset 0 1px 0 0 rgba(255,255,255,0.6)",
      },
      backgroundImage: {
        "gradient-brand": "linear-gradient(120deg,#d05568 0%,#8d4f97 55%,#c79a4b 120%)",
        "gradient-brand-soft": "linear-gradient(120deg,#fbe8ea 0%,#efe3f1 60%,#faf3e6 110%)",
        shimmer:
          "linear-gradient(110deg,transparent 30%,rgba(255,255,255,0.55) 50%,transparent 70%)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.94)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-14px)" },
        },
        blob: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(30px,-30px) scale(1.08)" },
          "66%": { transform: "translate(-22px,18px) scale(0.94)" },
        },
        shimmer: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(120%)" },
        },
        gradientShift: {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        glowPulse: {
          "0%,100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.06)" },
        },
        sparkle: {
          "0%,100%": { opacity: "0.4", transform: "scale(0.8) rotate(0deg)" },
          "50%": { opacity: "1", transform: "scale(1.15) rotate(15deg)" },
        },
        spinSlow: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-up": "fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fadeIn 0.7s ease both",
        "scale-in": "scaleIn 0.5s cubic-bezier(0.22,1,0.36,1) both",
        floaty: "floaty 6s ease-in-out infinite",
        blob: "blob 18s ease-in-out infinite",
        shimmer: "shimmer 2.5s ease-in-out infinite",
        "gradient-shift": "gradientShift 8s ease infinite",
        "glow-pulse": "glowPulse 4s ease-in-out infinite",
        sparkle: "sparkle 3s ease-in-out infinite",
        "spin-slow": "spinSlow 9s linear infinite",
      },
    },
  },
  plugins: [],
};
