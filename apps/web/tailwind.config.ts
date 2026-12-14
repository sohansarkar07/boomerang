import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Off-white foundation — matches reference images
        canvas: '#F4F4F2',
        surface: '#FFFFFF',
        'surface-raised': '#F9F9F8',
        border: '#E8E8E5',
        'border-strong': '#D0D0CC',

        // Typography
        ink: '#0A0A0A',
        'ink-secondary': '#6B6B67',
        'ink-muted': '#9B9B96',

        // Single accent — restrained blue used sparingly
        accent: '#1A1A1A',
        'accent-soft': '#F0F0ED',

        // Status — muted, not garish
        success: '#1A7A4A',
        'success-bg': '#F0FAF4',
        warning: '#8A6A00',
        'warning-bg': '#FFFBEB',
        danger: '#9B1C1C',
        'danger-bg': '#FFF5F5',
        info: '#1E4ED8',
        'info-bg': '#EFF6FF',

        // Dark mode (DeFi panel variant from reference)
        dark: '#0A0A0A',
        'dark-surface': '#141414',
        'dark-border': '#2A2A2A',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      fontSize: {
        // Large financial display numbers — mixed sizing from reference
        'display-lg': ['3.5rem', { lineHeight: '1.05', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-md': ['2.5rem', { lineHeight: '1.1', letterSpacing: '-0.025em', fontWeight: '700' }],
        'display-sm': ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '600' }],
      },
      borderRadius: {
        'card': '20px',
        'pill': '999px',
        'button': '12px',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px -1px rgba(0,0,0,0.04)',
        'card-raised': '0 4px 16px 0 rgba(0,0,0,0.08), 0 1px 4px -1px rgba(0,0,0,0.04)',
        'card-hover': '0 8px 24px 0 rgba(0,0,0,0.10), 0 2px 8px -2px rgba(0,0,0,0.06)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
