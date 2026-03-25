import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0052CC',
        'primary-hover': '#0065FF',
        'primary-light': '#DEEBFF',
        danger: '#DE350B',
        'danger-hover': '#FF5630',
        warning: '#FF8B00',
        success: '#00875A',
        info: '#0065FF',
        neutral: {
          0: '#FFFFFF',
          100: '#F4F5F7',
          300: '#C1C7D0',
          500: '#5E6C84',
          700: '#344563',
          900: '#172B4D',
        },
        'board-bg': {
          1: '#0052CC',
          2: '#00875A',
          3: '#6554C0',
          4: '#FF5630',
          5: '#FF8B00',
          6: '#253858',
        },
        label: {
          green: '#79F2C0',
          yellow: '#F8E6A0',
          orange: '#FFD2CC',
          red: '#FFBDAD',
          purple: '#EAE6FF',
          blue: '#CCE0FF',
        },
      },
      spacing: {
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        5: '20px',
        6: '24px',
        8: '32px',
        10: '40px',
      },
      borderRadius: {
        sm: '3px',
        md: '6px',
        lg: '8px',
        xl: '12px',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(9, 30, 66, 0.08)',
        md: '0 4px 8px rgba(9, 30, 66, 0.15)',
        lg: '0 8px 24px rgba(9, 30, 66, 0.2)',
        dragging: '0 16px 32px rgba(9, 30, 66, 0.3)',
      },
      fontSize: {
        xs: ['11px', { lineHeight: '16px', fontWeight: '400' }],
        sm: ['13px', { lineHeight: '20px', fontWeight: '400' }],
        'sm-medium': ['13px', { lineHeight: '20px', fontWeight: '500' }],
        base: ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'base-medium': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'base-bold': ['14px', { lineHeight: '20px', fontWeight: '700' }],
        lg: ['16px', { lineHeight: '24px', fontWeight: '600' }],
        xl: ['20px', { lineHeight: '28px', fontWeight: '700' }],
        '2xl': ['24px', { lineHeight: '32px', fontWeight: '700' }],
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
