/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: 'hsl(222 47% 11%)',
          light: 'hsl(210 40% 98%)'
        }
      }
    }
  },
  plugins: []
};

