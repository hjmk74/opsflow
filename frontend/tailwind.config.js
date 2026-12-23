export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EAF4F5',
          100: '#E4F1F3',
          200: '#CDE7EA',
          300: '#A9DCE1',
          400: '#63C3CD',
          500: '#1599A8',
          600: '#08798A',
          700: '#066879',
          800: '#145565',
          900: '#123C47',
        },
        navy: '#172D35',
        sky: '#36AFC0',
      },
      boxShadow: {
        soft: '0 8px 28px rgba(37, 20, 71, .045)',
        panel: '0 14px 38px rgba(37, 20, 71, .08)',
      },
      borderRadius: { panel: '18px' },
    },
  },
  plugins: [],
};
