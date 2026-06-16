/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        ink: "#06040a",
        bone: "#f4f4f4",
        ash: "#737373",
        rust: "#ffab00",
      },
      fontFamily: {
        display: ['"Helvetica Now Display"', '"Helvetica Neue"', "Inter", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
    },
  },
  plugins: [],
};
