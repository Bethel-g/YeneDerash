import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#5B2A86",
          dark: "#4A2270",
          soft: "#F3EEF8",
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
        ink: "#1F1B24",
        page: "#FAF8FC",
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
    },
  },
  plugins: [],
};
export default config;
