import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#6E3485",
          dark: "#4A0A63",
          soft: "#A2FAFA",
        },
        accent: {
          DEFAULT: "#A2FAFA",
          dark: "#7CE7E7",
          soft: "#EAFEFE",
        },
        emergency: {
          DEFAULT: "#B42318",
          dark: "#912018",
          soft: "#FDECEA",
        },
        success: {
          DEFAULT: "#067647",
          soft: "#ECFDF3",
        },
        warning: {
          DEFAULT: "#93370D",
          soft: "#FFFAEB",
        },
        info: {
          DEFAULT: "#175CD3",
          soft: "#EFF8FF",
        },
        ink: "#4A0A63",
        page: "#F5FEFE",
        surface: "#FFFFFF",
        control: "#82778F",
        border: "#D8D2DE",
      },
      fontFamily: {
        sans: ["var(--font-noto-sans)", "var(--font-noto-ethiopic)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        control: "8px",
        card: "12px",
      },
      spacing: {
        "4.5": "1.125rem",
        "18": "4.5rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(31,27,36,0.04), 0 6px 16px rgba(31,27,36,0.04)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #4A0A63 0%, #6E3485 100%)",
        "brand-gradient-hover": "linear-gradient(135deg, #3D0852 0%, #5C2B70 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
