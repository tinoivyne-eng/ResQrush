module.exports = {
  content: ['./src/**/*.{js,jsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        // Brand colours
        abyss: '#07151A', // page background
        signal: '#5AB8FF', // ice-blue accent
        alarm: '#FF5A3C', // emergency coral

        // Dark-theme remap: existing pages use these names, so they restyle automatically.
        white: '#0D2229', // card and input surface
        gray: {
          50: '#112B33',
          100: '#163640',
          200: '#1E4651',
          300: '#2F5E6B',
          400: '#6A93A0',
          500: '#7FA3AF',
          600: '#9CBCC6',
          700: '#B8D2DA',
          800: '#D3E6EA',
          900: '#EAF6F8',
        },
        blue: {
          50: '#0E2B3B',
          100: '#123850',
          600: '#5AB8FF',
          700: '#7CC8FF',
          900: '#BFE4FF',
        },
        red: {
          50: '#2B1512',
          100: '#3A1B16',
          600: '#FF5A3C',
          700: '#FF8F76',
          800: '#FFAD9B',
          900: '#FFC7BB',
        },
        green: {
          50: '#0F2A1D',
          100: '#14382A',
          600: '#3DDC84',
          700: '#6BE8A3',
          800: '#8EF0B9',
          900: '#B5F5D0',
        },
        yellow: {
          50: '#2B2410',
          100: '#3A3114',
          500: '#FBBF24',
          900: '#FDE08A',
        },
      },
      fontFamily: {
        display: ['"Chakra Petch"', 'system-ui', 'sans-serif'],
        body: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        sonar: {
          '0%': { transform: 'scale(0.6)', opacity: '0.6' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
        sweep: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        sonar: 'sonar 3.6s ease-out infinite',
        sweep: 'sweep 6s linear infinite',
      },
    },
  },
  plugins: [],
}