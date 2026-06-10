/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#4f46e5', // indigo-600
          light: '#6366f1',
          dark: '#3730a3',
        },
        success: {
          DEFAULT: '#22c55e', // green-500
          light: '#4ade80',
          dark: '#166534',
        },
        warning: {
          DEFAULT: '#f59e0b', // amber-500
          light: '#fbbf24',
          dark: '#92400e',
        },
        danger: {
          DEFAULT: '#ef4444', // red-500
          light: '#f87171',
          dark: '#991b1b',
        },
        surface: {
          light: '#ffffff', // white
          dark: '#0f172a', // slate-900
        },
        card: {
          light: '#f8fafc', // slate-50
          dark: '#1e293b', // slate-800
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
