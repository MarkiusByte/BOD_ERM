/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { 50:'#eef6ff',100:'#d9eaff',200:'#bcdaff',300:'#8ec3ff',400:'#59a2ff',500:'#337dff',600:'#1c5ef5',700:'#1549e1',800:'#183cb6',900:'#1a378f' },
      },
    },
  },
  plugins: [],
}
