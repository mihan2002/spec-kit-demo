/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Custom colors that work well with MUI
        primary: {
          50: '#e3f2fd',
          100: '#bbdefb',
          500: '#2196f3',
          600: '#1976d2',
          700: '#1565c0',
        },
        secondary: {
          50: '#fce4ec',
          100: '#f8bbd9',
          500: '#e91e63',
          600: '#d81b60',
          700: '#c2185b',
        }
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
  // Important for MUI integration
  important: '#root',
  corePlugins: {
    preflight: false, // Disable Tailwind's reset to avoid conflicts with MUI
  }
}