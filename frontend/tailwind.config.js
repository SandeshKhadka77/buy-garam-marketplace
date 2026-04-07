/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'neutral-bg': '#F8F9FB',
        'neutral-surface': '#FFFFFF',
        'neutral-border': '#E7EAF0',
        'text-primary': '#1F2937',
        'text-secondary': '#4B5563',
        'accent-dark': '#0B2A4A',
        'action-primary': '#0A66C2',
        'action-primary-hover': '#0856A5',
        success: '#16A34A',
        warning: '#CA8A04',
        error: '#DC2626',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease',
        'slide-up': 'slideUp 0.3s ease',
        'pop-in': 'popIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        popIn: {
          '0%': { transform: 'scale(0.9)', opacity: 0 },
          '80%': { transform: 'scale(1.05)', opacity: 1 },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
