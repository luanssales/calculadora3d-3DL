/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#181030',
          bgDeep: '#200848',
          card: '#281848',
          cardLight: '#321E5A',
          primary: '#502098',
          neon: '#8B5CF6',
          neonBright: '#A855F7',
          text: '#F8F8F8',
          muted: '#B8AED1',
          border: 'rgba(139, 92, 246, 0.24)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(139, 92, 246, 0.45)',
        'glow-sm': '0 0 14px -2px rgba(168, 85, 247, 0.35)',
        card: '0 10px 30px -12px rgba(8, 3, 20, 0.65)',
      },
    },
  },
  plugins: [],
};
