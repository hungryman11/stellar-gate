import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b1220",
        panel: "#111a2e",
        panel2: "#16223c",
        line: "#243353",
        accent: "#34d399",
      },
    },
  },
  plugins: [],
};
export default config;
