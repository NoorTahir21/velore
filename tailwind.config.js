/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./js/**/*.js"],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0B0D",
        graphite: "#131317",
        charcoal: "#1C1C22",
        studio: "#DFDCD7",
        "warm-white": "#F5F3EE",
        ink: "#111114",
        silver: "#9E9EA8",
        champagne: "#C9B89D",
        "electric-red": "#D92B2B",
        // Light theme (sections after the hero)
        paper: "#FAF9F6",
        mist: "#F0EDE8",
        slate: "#5E5E68",
      },
      fontFamily: {
        display: ['"Orbitron"', '"Space Mono"', "sans-serif"],
        sans: ['"Space Mono"', "ui-monospace", "monospace"],
        mono: ['"Space Mono"', "ui-monospace", "monospace"],
      },
      letterSpacing: {
        editorial: "-0.035em",
        tightest: "-0.045em",
      },
    },
  },
  plugins: [],
};
