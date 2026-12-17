import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "2rem", lg: "4rem", xl: "5rem", "2xl": "6rem" },
      screens: { "2xl": "1440px" },
    },
    extend: {
      colors: {
        // Brand — Saffron orange (Nepal warmth)
        brand: {
          50: "#fff0f0",
          100: "#ffdcdc",
          200: "#ffbcbc",
          300: "#ff9a9a",
          400: "#ff7b7b",
          500: "#c8283c",
          600: "#b8152a",
          700: "#8f1020",
          800: "#6b0c18",
          900: "#4a0811",
          950: "#2a0409",
        },
        // Navy — Deep blue (from logo)
        navy: {
          400: "#3d6aa8",
          500: "#10294b",
          600: "#0c1f3a",
          700: "#0a1830",
          900: "#060d1a",
        },
        // Prayer flag accents
        flag: {
          red: "#c84630",
          blue: "#2a5d8f",
          green: "#4a7c4e",
          yellow: "#e9a829",
        },
        // Gold — Himalayan warmth
        gold: {
          50: "#fffaf0",
          100: "#fff1d6",
          200: "#fde3a8",
          300: "#f9cf6e",
          400: "#f2b33d",
          500: "#e0a022",
          600: "#b97f12",
          700: "#926210",
          800: "#6e4a0e",
          900: "#4e350c",
        },
        // Sky — altitude blue
        sky: {
          50: "#f0fbff",
          100: "#e0f5fe",
          200: "#b9ecfd",
          300: "#90e0ef",
          400: "#48cae4",
          500: "#00b4d8",
          600: "#0096c7",
          700: "#0077b6",
          800: "#005f8a",
          900: "#014f6e",
        },
        // Base
        base: {
          50: "#f3f0ea",
          100: "#e4e0d8",
          200: "#c9c5bd",
          300: "#a3a8b1",
          400: "#8a909b",
          500: "#646a75",
          600: "#2b323d",
          700: "#232a33",
          800: "#1c2129",
          900: "#171b22",
          950: "#0f1217",
        },
        // Glass system
        glass: {
          white: "rgba(255,255,255,0.08)",
          "white-border": "rgba(255,255,255,0.12)",
          dark: "rgba(10,15,10,0.85)",
        },
      },

      fontFamily: {
        display: ["var(--font-lora)", "Georgia", "serif"],
        body: ["var(--font-fira)", "system-ui", "sans-serif"],
        mono: ["var(--font-dm-mono)", "Courier New", "monospace"],
        nepali: ["var(--font-mukta)", "sans-serif"],
        bricolage: ["var(--font-fira)", "system-ui", "sans-serif"],
      },

      fontSize: {
        "display-2xl": ["clamp(72px,10vw,120px)", { lineHeight: "0.9", letterSpacing: "-0.03em" }],
        "display-xl": ["clamp(52px,7vw,88px)", { lineHeight: "0.92", letterSpacing: "-0.025em" }],
        "display-lg": ["clamp(40px,5.5vw,68px)", { lineHeight: "0.95", letterSpacing: "-0.02em" }],
        "display-md": ["clamp(32px,4vw,52px)", { lineHeight: "1.0", letterSpacing: "-0.015em" }],
        "display-sm": ["clamp(24px,3vw,36px)", { lineHeight: "1.1", letterSpacing: "-0.01em" }],
      },

      backgroundImage: {
        "hero-gradient": "linear-gradient(to bottom, rgba(10,15,10,0.2) 0%, rgba(10,15,10,0.1) 40%, rgba(10,15,10,0.75) 80%, rgba(10,15,10,1) 100%)",
        "card-gradient": "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)",
        "glass-gradient": "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))",
        "brand-gradient": "linear-gradient(135deg, #b8152a, #ff7b7b)",
        "gold-gradient": "linear-gradient(135deg, #e0a022, #f2b33d)",
        "aurora": "radial-gradient(ellipse at 50% 50%, rgba(45,106,79,0.15), transparent 70%)",
      },

      boxShadow: {
        "glass": "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08)",
        "card": "0 8px 32px rgba(0,0,0,0.2)",
        "card-hover": "0 24px 56px rgba(0,0,0,0.35)",
        "brand": "0 8px 32px rgba(45,106,79,0.35)",
        "brand-lg": "0 16px 48px rgba(45,106,79,0.45)",
        "gold": "0 8px 32px rgba(231,111,81,0.3)",
      },

      animation: {
        "fade-up": "fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) forwards",
        "fade-in": "fadeIn 0.5s ease-out forwards",
        "slide-in-right": "slideInRight 0.5s cubic-bezier(0.22,1,0.36,1) forwards",
        "float": "float 6s ease-in-out infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4,0,0.6,1) infinite",
        "shimmer": "shimmer 2s linear infinite",
        "spin-slow": "spin 8s linear infinite",
      },

      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(32px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(24px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },

      transitionTimingFunction: {
        "spring": "cubic-bezier(0.22, 1, 0.36, 1)",
        "smooth": "cubic-bezier(0.4, 0, 0.2, 1)",
      },

      borderRadius: {
        none: "0",
        sm: "1px",
        DEFAULT: "2px",
        md: "2px",
        lg: "3px",
        xl: "4px",
        "2xl": "4px",
        "3xl": "6px",
        "4xl": "8px",
        "5xl": "8px",
        full: "9999px",
      },

      backdropBlur: {
        xs: "4px",
      },

      spacing: {
        "18": "4.5rem",
        "22": "5.5rem",
        "88": "22rem",
        "104": "26rem",
        "120": "30rem",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
  ],
};

export default config;
