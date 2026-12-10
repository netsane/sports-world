/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
  // Don't fight existing global CSS — important for hybrid shell
  corePlugins: {
    preflight: false,
  },
};
