/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        souk: {
          bg: "#070b14",
          card: "#0f172a",
          border: "#1e293b",
          solar: "#f59e0b",
          emerald: "#10b981",
          avax: "#e84142",
        },
      },
    },
  },
  plugins: [],
};
