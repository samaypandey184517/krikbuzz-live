/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060b14',
          900: '#0b1220',
          850: '#0f1829',
          800: '#142036',
          700: '#1e2f4d',
        },
        pitch: {
          950: '#071510',
          900: '#0b221a',
          800: '#123528',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -12px rgba(16, 185, 129, 0.28)',
        card: '0 12px 32px -18px rgba(0, 0, 0, 0.75)',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        livePulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.45', transform: 'scale(1.15)' },
        },
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.4s ease-out both',
        'live-pulse': 'livePulse 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
