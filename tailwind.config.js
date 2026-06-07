/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{html,ts,tsx}'],
  theme: {
    extend: {
      animation: {
        'pulse-glow': 'pulseGlow 1.8s ease-in-out infinite',
        'fade-in': 'fadeIn 0.15s ease-out forwards',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': {
            boxShadow: '0 0 12px 4px rgba(251,191,36,0.7), 0 0 28px 8px rgba(251,191,36,0.3)',
            borderColor: 'rgba(251,191,36,1)',
          },
          '50%': {
            boxShadow: '0 0 20px 8px rgba(251,191,36,0.9), 0 0 48px 16px rgba(251,191,36,0.5)',
            borderColor: 'rgba(255,215,0,1)',
          },
        },
        fadeIn: {
          from: { opacity: 0, transform: 'translateY(6px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
