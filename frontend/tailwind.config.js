/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        souk: {
          bg: "#F5F6FA",
          card: "#FFFFFF",
          border: "#E2E8F0",
          indigo: "#3730A3",
          solar: "#F59E0B",
          emerald: "#10B981",
          avax: "#E84142",
        },
      },
    },
  },
  plugins: [],
};
