/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'olive-deep': '#3B4524',
        olive: '#6B7A3A',
        cream: '#F7F1E3',
        beige: '#E5D6B8',
        gold: '#A8863A', // hairline rules and accents only, never text
        ink: '#22251A',
      },
      fontFamily: {
        sans: ['Cairo', 'system-ui', 'sans-serif'],
        display: ['"Aref Ruqaa"', 'Cairo', 'serif'],
      },
    },
  },
  plugins: [],
};
