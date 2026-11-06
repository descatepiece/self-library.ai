/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        sidebar: 'var(--sidebar)',
        text: 'var(--text)',
        soft: 'var(--text-soft)',
        border: 'var(--border)',
        primary: {
          DEFAULT: 'var(--primary)',
          fg: 'var(--primary-fg)',
        },
        paper: {
          bg: 'var(--bg)',
          surface: 'var(--surface)',
          'surface-2': 'var(--surface-2)',
          text: 'var(--text)',
          'text-soft': 'var(--text-soft)',
          primary: 'var(--primary)',
          'primary-fg': 'var(--primary-fg)',
          accent: 'var(--accent)',
          'accent-text': 'var(--accent-text)',
          highlight: 'var(--highlight)',
          border: 'var(--border)',
          ring: 'var(--ring)',
        },
        // =========================================================================
        // A. PUBLIC LANDING PAGE PALETTE (Watermelon UI: Deep Obsidian, Emerald, Ruby)
        // =========================================================================
        public: {
          base: '#08090A',             // Deep Obsidian Slate Canvas
          forest: '#050709',
          'forest-depth': '#0B0E13',
          'forest-light': '#121720',
          crimson: '#E11D48',          // Watermelon Ruby
          'crimson-hover': '#BE123C',
          'crimson-light': 'rgba(225, 29, 72, 0.16)',
          'crimson-border': 'rgba(225, 29, 72, 0.35)',
          'crimson-glow': 'rgba(225, 29, 72, 0.28)',
          surface: '#0E1015',          // Obsidian Studio Card
          'surface-subtle': '#141820',
          'surface-muted': '#1D222D',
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
        'brand-gradient': 'linear-gradient(135deg, #10B981 0%, #E11D48 100%)',
        'forest-depth': 'radial-gradient(circle at 50% 0%, #0D131A 0%, #08090A 65%, #040506 100%)',
        'public-card': 'linear-gradient(180deg, rgba(14, 16, 21, 0.85) 0%, rgba(8, 9, 10, 0.95) 100%)',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.45)',
        card: '0 4px 20px -2px rgba(0, 0, 0, 0.6), 0 0 1px 1px rgba(255, 255, 255, 0.06)',
        popover: '0 10px 30px -5px rgba(0, 0, 0, 0.7), 0 0 20px 0 rgba(16, 185, 129, 0.12)',
        modal: '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 40px 0 rgba(16, 185, 129, 0.15)',
        'emerald-glow': '0 0 25px -4px rgba(16, 185, 129, 0.28)',
        'crimson-glow': '0 0 25px -4px rgba(225, 29, 72, 0.32)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        fraunces: ['Fraunces', 'Georgia', 'serif'],
        handwriting: ['Caveat', 'Kalam', 'cursive'],
        serif: ['Fraunces', 'Newsreader', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        devanagari: ['Noto Sans Devanagari', 'sans-serif'],
        kannada: ['Noto Sans Kannada', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
