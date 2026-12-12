/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#ECF8F1",
          100: "#D8F3DC",
          200: "#B7E4C7",
          300: "#95D5B2",
          400: "#74C69D",
          500: "#52B788",
          600: "#40916C",
          700: "#2D6A4F",
          800: "#1B4332",
          900: "#081C15",
        },
        neutral: {
          50: "#F8FAF9",
          100: "#F1F4F2",
          200: "#E3E8E5",
          300: "#CDD5D0",
          400: "#9AA5A0",
          500: "#6B7771",
          600: "#4B5650",
          700: "#36403B",
          800: "#232B27",
          900: "#151A17",
        },
        success: "#2D6A4F",
        warning: { 50: "#FFF8E1", 500: "#F59E0B", 700: "#B45309" },
        danger: { 50: "#FEF2F2", 500: "#EF4444", 700: "#B91C1C" },
        info: "#2563EB",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: { card: "0.75rem" },
      boxShadow: {
        card: "0 1px 3px rgba(8,28,21,0.08), 0 1px 2px rgba(8,28,21,0.04)",
      },
    },
  },
  plugins: [],
}
