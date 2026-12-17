/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#070B16', 900: '#0A1020', 850: '#0E1527', 800: '#121B31', 700: '#1C2742', 600: '#2A3757' },
        fg: { DEFAULT: '#E6EBFA', soft: '#B4BEDB', mute: '#7E89AA' },
        electric: '#4C7DFF',
        violet: { DEFAULT: '#8B5CF6' },
        cyan: { DEFAULT: '#22D3EE' },
        churn: '#FB7185',
        stay: '#22D3EE',
        risk: { low: '#34D399', medium: '#FBBF24', high: '#F43F5E' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(2,6,23,0.7)',
        glow: '0 0 0 1px rgba(76,125,255,0.35), 0 10px 40px -10px rgba(76,125,255,0.45)',
      },
      borderRadius: { xl2: '1.25rem' },
    },
  },
  plugins: [],
}
