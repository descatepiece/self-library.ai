/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // =========================================================================
        // A. PUBLIC LANDING PAGE PALETTE (Charcoal Black, Forest Green, Crimson Red)
        // =========================================================================
        public: {
          base: '#171717',             // Primary background charcoal
          forest: '#06110C',           // Deep atmospheric forest green
          'forest-depth': '#0B1C14',   // Secondary forest depth tone
          'forest-light': '#132E22',
          crimson: '#A31C1B',          // Main public action accent
          'crimson-hover': '#881615',
          'crimson-light': 'rgba(163, 28, 27, 0.16)',
          'crimson-border': 'rgba(163, 28, 27, 0.35)',
          'crimson-glow': 'rgba(163, 28, 27, 0.28)',
          surface: '#1E1E1E',
          'surface-subtle': '#252525',
          'surface-muted': '#2E2E2E',
          border: 'rgba(255, 255, 255, 0.08)',
        },

        // =========================================================================
        // B. LOGGED-IN APPLICATION PALETTES & WATERMELON ACCENTS
        // (Clean Black & Bright modes, Emerald & Ruby watermelon accents, NO blue/navy blue)
        // =========================================================================
        watermelon: {
          pink: '#FB7185',
          red: '#E11D48',
          ruby: '#BE123C',
          rind: '#10B981',
          rindDark: '#059669',
          seed: '#090A0B',
          glow: 'rgba(225, 29, 72, 0.25)',
        },
        mocha: {
          DEFAULT: 'var(--app-surface-subtle)',
          950: 'var(--app-bg)',
          900: 'var(--app-bg)',
          850: 'var(--app-surface)',
          800: 'var(--app-surface)',
          750: 'var(--app-surface-subtle)',
          700: 'var(--app-surface-subtle)',
          650: 'var(--app-surface-muted)',
          600: 'var(--app-surface-muted)',
          500: 'var(--accent)',
          400: 'var(--accent-hover)',
          300: 'var(--accent-light)',
          surface: 'var(--app-surface)',
          'surface-subtle': 'var(--app-surface-subtle)',
          'surface-card': 'var(--app-surface-subtle)',
          border: 'var(--app-border)',
        },
        champagne: {
          DEFAULT: 'var(--accent)',
          50: '#FDFBF7',
          100: '#FAF3E3',
          200: '#E6F4EA',
          300: '#A7F3D0',
          400: '#34D399',
          500: 'var(--accent)',
          600: 'var(--accent-hover)',
          700: 'var(--accent-dark)',
          glow: 'var(--accent-light)',
          highlight: 'var(--accent-light)',
          border: 'var(--app-border)',
        },
        amber: {
          DEFAULT: '#E11D48',
          300: '#FDA4AF',
          400: '#FB7185',
          500: '#E11D48',
          600: '#BE123C',
          700: '#9F1239',
          glow: 'rgba(225, 29, 72, 0.22)',
          light: 'rgba(225, 29, 72, 0.15)',
          border: 'rgba(225, 29, 72, 0.35)',
        },

        // Context-aware dynamic tokens (resolve based on Public vs Logged-In theme)
        app: {
          bg: 'var(--app-bg)',
          surface: 'var(--app-surface)',
          'surface-subtle': 'var(--app-surface-subtle)',
          'surface-muted': 'var(--app-surface-muted)',
          border: 'var(--app-border)',
          'border-strong': 'var(--app-border-strong)',
          ink: 'var(--app-ink)',
          'ink-secondary': 'var(--app-ink-secondary)',
          'ink-tertiary': 'var(--app-ink-tertiary)',
          'ink-muted': 'var(--app-ink-muted)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          light: 'var(--accent-light)',
          border: 'var(--accent-border)',
          dark: 'var(--accent-dark)',
        },
        study: {
          success: '#10B981',
          'success-bg': 'rgba(16, 185, 129, 0.12)',
          'success-border': 'rgba(16, 185, 129, 0.3)',
          warning: '#C8792C',          // Burnt Amber for warning/touch-up
          'warning-bg': 'rgba(200, 121, 44, 0.12)',
          'warning-border': 'rgba(200, 121, 44, 0.3)',
          error: '#EF4444',
          'error-bg': 'rgba(239, 68, 68, 0.12)',
          'error-border': 'rgba(239, 68, 68, 0.3)',
          info: '#F4D9A0',             // Champagne Gold for info
          'info-bg': 'rgba(244, 217, 160, 0.12)',
          'info-border': 'rgba(244, 217, 160, 0.3)',
        },
      },
      backgroundImage: {
        // Required Gradients
        'champagne-amber': 'linear-gradient(135deg, #F4D9A0 0%, #C8792C 100%)',
        'mocha-depth': 'linear-gradient(135deg, #17120E 0%, #5B4632 100%)',
        'forest-depth': 'radial-gradient(circle at 50% 0%, #06110C 0%, #171717 65%, #0E0E0E 100%)',
        'card-mocha': 'linear-gradient(180deg, rgba(91, 70, 50, 0.22) 0%, rgba(33, 26, 20, 0.85) 100%)',
        'public-card': 'linear-gradient(180deg, rgba(30, 30, 30, 0.85) 0%, rgba(23, 23, 23, 0.95) 100%)',
        'brand-gradient': 'linear-gradient(135deg, #F4D9A0 0%, #C8792C 100%)',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.35)',
        card: '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 1px 1px rgba(244, 217, 160, 0.08)',
        popover: '0 10px 30px -5px rgba(0, 0, 0, 0.6), 0 0 20px 0 rgba(200, 121, 44, 0.12)',
        modal: '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 40px 0 rgba(244, 217, 160, 0.12)',
        'amber-glow': '0 0 25px -4px rgba(200, 121, 44, 0.22)',
        'champagne-glow': '0 0 25px -4px rgba(244, 217, 160, 0.25)',
        'crimson-glow': '0 0 25px -4px rgba(163, 28, 27, 0.35)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Newsreader', 'Playfair Display', 'Cinzel', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        indic: ['Noto Sans Devanagari', 'Noto Sans Kannada', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
