/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        slate: {
          50: '#FAF9F6',
          100: '#F1EFE9',
          200: '#E5E2DA',
          300: '#D3CFC5',
          400: '#A39E93',
          500: '#736E65',
          600: '#545049',
          700: '#3A3833',
          800: '#242320',
          900: '#191816',
          950: '#111110',
        },
        primary: {
          50: '#FDF5F2',
          100: '#FAE8E1',
          200: '#F4CEBF',
          300: '#EAA991',
          400: '#DE7D5B',
          500: '#BE4E26',
          600: '#A3401D',
          700: '#853317',
        },
        secondary: {
          500: '#2D6A4F',
          600: '#23533D',
        },
        ink: '#181816',
        canvas: '#F7F6F2',
        sidebar: '#F0EEE8',
        success: '#2D6A4F',
        warning: '#B45309',
        danger: '#C1352B',
      },
      fontFamily: {
        display: ['Literata', 'Georgia', 'serif'],
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(24, 24, 22, 0.04)',
        elevated: '0 6px 20px -6px rgba(24, 24, 22, 0.08), 0 1px 2px rgba(24, 24, 22, 0.04)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(6px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        scaleIn: {
          '0%': { opacity: 0, transform: 'scale(0.97)' },
          '100%': { opacity: 1, transform: 'scale(1)' },
        },
        slideIn: {
          '0%': { opacity: 0, transform: 'translateX(100%)' },
          '100%': { opacity: 1, transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.28s ease-out both',
        'fade-in': 'fadeIn 0.18s ease-out both',
        'scale-in': 'scaleIn 0.16s ease-out both',
        'slide-in': 'slideIn 0.25s cubic-bezier(0.16,1,0.3,1) both',
      },
    },
  },
  plugins: [],
};
