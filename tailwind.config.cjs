/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#060606',
        card: '#0f0f0f',
        line: 'rgba(255,255,255,.09)',
        lineHot: 'rgba(255,255,255,.55)',
        ink: '#f1f1f1',
        mute: '#8d8d8d',
        ghost: 'rgba(255,255,255,.14)',
        glow: 'rgba(255,255,255,.085)',
        grain: '.07',
      },
      fontFamily: {
        syne: ['Syne', 'system-ui', 'sans-serif'],
        garamond: ['Cormorant Garamond', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}