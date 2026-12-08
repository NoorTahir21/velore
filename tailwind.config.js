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
        ink: "#F5F3EE", // primary text outside the hero
        silver: "#9E9EA8",
        champagne: "#C9B89D",
        "electric-red": "#F05A5F", // brighter red: 4.5:1+ for small text on dark
        // Site theme (everything outside the hero studio): dark surfaces, light text
        paper: "#0B0B0D", // page background
        mist: "#131317", // alternate section background
        slate: "#A3A3AD", // secondary text
        carbon: "#111114", // dark ink used inside the light hero studio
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
