import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // MARGOT design system — ACADIA brand
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#1B4FD8',
          600: '#1a44c7',
          700: '#1537a6',
          900: '#0e2470',
        },
        secondary: {
          500: '#059669',
          600: '#047857',
        },
        accent: {
          500: '#D97706',
          600: '#b45309',
        },
        neutral: {
          700: '#374151',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
