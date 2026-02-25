import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B0B0B',
        surface: '#121212',
        gold: '#C6A94A',
        'gold-hover': '#E0C46C',
        text: '#F5F5F5',
        muted: '#A0A0A0'
      },
      borderRadius: {
        xl: '12px'
      },
      boxShadow: {
        glow: '0 0 24px rgba(198,169,74,0.16)'
      },
      transitionDuration: {
        premium: '400ms'
      }
    }
  },
  plugins: []
};

export default config;
