import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        surface: 'var(--color-surface)',
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        line: 'var(--color-line)',
        divider: 'var(--color-divider)',
        pine: 'var(--color-pine)',
        'pine-deep': 'var(--color-pine-deep)',
        amber: 'var(--color-amber)',
        sky: 'var(--color-sky)',
        'pine-tint': 'var(--color-pine-tint)',
        'pine-tint-ink': 'var(--color-pine-tint-ink)',
        'amber-tint': 'var(--color-amber-tint)',
        'amber-tint-ink': 'var(--color-amber-tint-ink)',
        'sky-tint': 'var(--color-sky-tint)',
        'sky-tint-ink': 'var(--color-sky-tint-ink)',
        decorative: 'var(--color-decorative)',
        disabled: 'var(--color-disabled)',
        medical: 'var(--color-medical)',
        'on-dark': 'var(--color-on-dark)',
        'on-dark-muted': 'var(--color-on-dark-muted)',
        'on-dark-faint': 'var(--color-on-dark-faint)',
        'on-dark-tint': 'var(--color-on-dark-tint)',
        'on-dark-amber': 'var(--color-on-dark-amber)',
        'on-pine-tint': 'var(--color-on-pine-tint)',
      },
      borderRadius: {
        sm: '12px',
        DEFAULT: '14px',
        md: '14px',
        lg: '16px',
        xl: '18px',
        '2xl': '20px',
      },
      fontFamily: {
        sans: ['var(--font-plex-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-plex-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}

export default config
