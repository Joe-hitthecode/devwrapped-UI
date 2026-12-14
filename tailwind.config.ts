import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          pink: '#F6339A',
          burgundy: '#7A1E3C',
          green: '#3DDC97',
          orange: '#FF9F43',
          ink: '#0B0B0F',
          blue: '#7AB8FF',
          lime: '#D9FF4A',
        },
      },
    },
  },
  plugins: [],
};

export default config;
