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
        ridoh: {
          navy: {
            DEFAULT: "#163459",
            dark: "#0d223c",
            light: "#1f4a7d",
            soft: "#f0f4f9",
          },
          green: {
            DEFAULT: "#15803d",
            dark: "#14532d",
            light: "#22c55e",
            soft: "#f0fdf4",
          },
          red: {
            DEFAULT: "#dc2626",
            dark: "#b91c1c",
            light: "#ef4444",
          },
          cream: "#fbfcf9",
        },
      },
    },
  },
  plugins: [],
};
export default config;
