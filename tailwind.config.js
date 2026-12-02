module.exports = {
  content: ['./src/**/*.{js,jsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        paper: '#EEF4F6',
        ink: '#0C2233',
        line: '#C9DCE3',
        mist: '#4A6577',
        volt: '#1B5CFF',
        alarm: '#D83A1E',
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        body: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        sonar: {
          '0%': { transform: 'scale(1)', opacity: '0.5' },
          '100%': { transform: 'scale(2.3)', opacity: '0' },
        },
      },
      animation: { sonar: 'sonar 3.6s ease-out infinite' },
    },
  },
  plugins: [],
}