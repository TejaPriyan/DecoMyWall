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
        yw: {
          bg: "var(--yw-bg)",
          surface: "var(--yw-surface)",
          "surface-elevated": "var(--yw-surface-elevated)",
          ink: "var(--yw-ink)",
          "ink-muted": "var(--yw-ink-muted)",
          accent: "var(--yw-accent)",
          "accent-contrast": "var(--yw-accent-contrast)",
          secondary: "var(--yw-secondary)",
          border: "var(--yw-border)",
          gold: "var(--yw-gold)",
          danger: "var(--yw-danger)",
          success: "var(--yw-success)",
        },
        midnight: {
          900: "#162238",
          800: "#1E2F4D",
          700: "#2A3F63",
        },
        paper: {
          50: "#FBF7F0",
          100: "#F3ECE0",
          200: "#E8DEC9",
        },
        botanical: {
          700: "#1F4E46",
          600: "#2B665C",
        },
        coral: {
          500: "#D97864",
          600: "#BE5F4B",
        },
        lavender: {
          500: "#9589B3",
          600: "#786B99",
        },
        gold: {
          500: "#D4A44C",
          600: "#B58531",
        },
      },
      fontFamily: {
        serif: [
          "var(--font-serif)",
          "var(--yw-font-serif)",
          "Iowan Old Style",
          "Georgia",
          "Cambria",
          "Times New Roman",
          "serif",
        ],
        sans: [
          "var(--font-sans)",
          "var(--yw-font-sans)",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      borderRadius: {
        card: "var(--yw-radius-card, 1rem)",
        control: "var(--yw-radius-control, 0.625rem)",
        pill: "9999px",
      },
      boxShadow: {
        paper: "var(--yw-shadow-paper, 0 2px 12px rgba(22, 34, 56, 0.06))",
        elevated: "var(--yw-shadow-elevated, 0 12px 32px rgba(22, 34, 56, 0.12))",
      },
    },
  },
  plugins: [],
};

export default config;
