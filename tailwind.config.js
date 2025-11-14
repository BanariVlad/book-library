const nativewind = require('nativewind/preset');

module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './hooks/**/*.{js,jsx,ts,tsx}',
    './providers/**/*.{js,jsx,ts,tsx}',
    './services/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [nativewind],
  theme: {
    extend: {
      colors: {
        canvas: '#0f172a',
        surface: '#111827',
        highlight: '#1f2937',
        primary: '#38bdf8',
        secondary: '#cbd5f5',
        success: '#34d399',
        warning: '#f59e0b',
        danger: '#f87171',
        neutral: '#94a3b8',
      },
    },
  },
  plugins: [],
};

