/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B0B0D',
        surface: '#17171A',
        'surface-elevated': '#1F1F24',
        accent: {
          DEFAULT: '#FF6A2B',
          hover: '#FF7A3F',
          muted: 'rgba(255, 106, 43, 0.15)',
        },
        hero: {
          start: '#E5372B',
          end: '#FF7A2F',
        },
        positive: '#10B981',
        negative: '#EF4444',
        hairline: 'rgba(255, 255, 255, 0.08)',
      },
      borderRadius: {
        'card': '22px',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'sans-serif'],
      },
      boxShadow: {
        'glow': '0 0 30px rgba(255, 106, 43, 0.2)',
        'hero': '0 12px 32px -4px rgba(229, 55, 43, 0.35)',
      }
    },
  },
  plugins: [],
}
