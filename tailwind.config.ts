import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0c14",
        panel: "#12131f",
        neon: "#a855f7",
        magenta: "#ff3ea5",
        bone: "#e8e4d9",
        toxic: "#c8ff3d",
        blood: "#e0354f",
      },
      fontFamily: {
        pixel: ["var(--font-pixel)", "monospace"],
        kr: ["var(--font-kr)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
