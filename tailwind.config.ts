// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f7f7',
          100: '#dcebec',
          200: '#bcd8d9',
          300: '#93bdbd',
          400: '#699e9e',
          500: '#4f8383',
          600: '#3d6868',
          700: '#335555',
          800: '#2c4646',
          900: '#273c3c',
        },
      },
    },
  },
  plugins: [],
};

export default config;