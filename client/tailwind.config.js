/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: '#071510',
          900: '#0b221a',
          800: '#123528',
        },
      },
    },
  },
  plugins: [],
};
