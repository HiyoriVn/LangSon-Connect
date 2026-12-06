/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Nunito"', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ls: {
          emerald: '#157A4B',
          emeraldDark: '#0F5C38',
          emeraldLight: '#E8F6EF',
          teal: '#1B8A7A',
          mint: '#F2FAF6',
          bg: '#F3FAF6',
          gold: '#F59E0B',
          peach: '#FF8A80',
          blue: '#0F4C81',
        },
      },
    },
  },
  plugins: [],
};
