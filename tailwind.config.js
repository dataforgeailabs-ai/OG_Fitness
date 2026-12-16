/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        og: {
          black: '#09090B',
          charcoal: '#141418',
          card: '#1C1C22',
          border: '#2A2A34',
          neon: '#39FF14',
          neonHover: '#32E010',
          muted: '#9CA3AF'
        }
      }
    }
  },
  plugins: []
};
