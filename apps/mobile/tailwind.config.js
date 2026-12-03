const { tokens } = require("@plantpulse/design-tokens");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // All values come from @plantpulse/design-tokens — no color literals here.
      colors: { ...tokens.color },
      spacing: { ...tokens.space },
      borderRadius: { ...tokens.radius },
      fontSize: { ...tokens.font.size },
      fontFamily: {
        sans: [tokens.font.sans],
        mono: [tokens.font.mono],
      },
    },
  },
  plugins: [],
};
