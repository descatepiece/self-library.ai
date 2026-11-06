# Self Library: DESIGN.md

Single source of truth for look and feel of the app (and landing page). Any AI tool or developer must follow this file. If something here conflicts with an older prompt (LANDING_PAGE_PROMPT.md, APP_THEME_PROMPT.md), **this file wins**.

The app name is stored in one constant (`APP_NAME = "Self Library"`). If you rename the product (for example to "Self Study"), change that constant and the logo wordmark picks it up everywhere.

## 1. Feel

Calm, clear, trustworthy, warm editorial luxury. Like a thoughtful study desk with natural parchment and deep ink. Professional enough for a college student to trust, friendly and aesthetic enough for any learner to love.

- **Nomiki Palette Inspiration**:
  - **CREME (`#EEE4DA`)**: Warm parchment canvas & sidebar surface.
  - **SAND (`#D8C4AC`)**: Structure, dividers, borders, and tactile UI surfaces.
  - **DUSTY PINK (`#C8A49F`)**: Subtle highlights, citation badges, and gentle accents.
  - **BURGUNDY (`#4D0E13`)**: Core brand anchor, bold typography, buttons, and wordmark emphasis.
- Soft creme and deep burgundy in light mode; deep burgundy-tinted noir in dark mode. No harsh neon, no pure artificial blues.
- Rounded corners, generous spacing, clear hierarchy.
- Humanized: friendly Hinglish microcopy, honest states, no hype words, no fake numbers.

## 2. Colour system (60-30-10)

- **60%** surfaces: page background (`--bg`), cards (`--surface`), sidebar (`--sidebar` / Creme `#EEE4DA`).
- **30%** structure: text, headings, borders (`--border` / Sand `#D8C4AC`).
- **10%** brand: Burgundy (`#4D0E13`) for primary brand, links, buttons, and wordmark; Dusty Pink (`#C8A49F`) for citations and delicate accents.

### Tokens

Put in `styles/tokens.css`. Components use **only** these variables. No hard-coded hex, no `text-white`, `text-black`, `text-gray-*`, `bg-black`, `bg-white`, `bg-zinc-*` in components.

```css
:root {
  color-scheme: light;

  /* Surfaces - Nomiki Creme & Soft Canvas */
  --bg:           #F8F4F0;  /* soft canvas */
  --surface:      #FFFFFF;  /* cards, panels, inputs */
  --sidebar:      #EEE4DA;  /* CREME sidebar and topbar */
  --surface-2:    #F3EAE2;  /* secondary surfaces */
  --surface-3:    #EADBCE;  /* hover state surfaces */
  --border:       #D8C4AC;  /* SAND borders */
  --border-strong:#C8A49F;  /* DUSTY PINK dividers & active outlines */

  /* Text - Deep Burgundy Ink */
  --text:         #380B0F;  /* deep burgundy body & headings (15.7:1 - AAA) */
  --text-soft:    #68252C;  /* secondary burgundy (10.2:1 - AAA) */
  --text-faint:   #7A3F45;  /* placeholders, meta (7.3:1 - AAA) */

  /* Brand - Burgundy */
  --primary:       #4D0E13; /* BURGUNDY */
  --primary-hover: #38090C;
  --primary-soft:  #F3EAE2;
  --primary-fg:    #EEE4DA; /* CREME text on burgundy */
  --ring:          #4D0E13;

  /* Main action */
  --cta:           #4D0E13; /* BURGUNDY main action */
  --cta-hover:     #38090C;
  --cta-fg:        #EEE4DA; /* CREME */
  --cta-border:    #380B0F;

  /* Highlighter (citations, search hits) - DUSTY PINK TINT */
  --highlight-soft:#EBDCD8;

  /* Status */
  --success:#15803D; --success-soft:#DCFCE7;
  --danger: #981B26; --danger-soft: #FCEBEB;
  --info:   #1D4ED8; --info-soft:   #DBEAFE;
  --warning:#8A5200; --warning-soft:#FDF3E3;
}

:root[data-theme="dark"] {
  color-scheme: dark;

  /* Surfaces - Deep Burgundy Noir */
  --bg:#14080A; --surface:#1E0E12; --sidebar:#100608;
  --surface-2:#241217; --surface-3:#321A20;
  --border:#381C22; --border-strong:#542E36;

  /* Text - Soft Creme & Sand */
  --text:#F5EFEB; --text-soft:#D8C4AC; --text-faint:#A68D89;

  /* Brand - Dusty Rose / Pink */
  --primary:#F0B3AB; --primary-hover:#FCD4CE; --primary-soft:#2E1318;
  --primary-fg:#380B0F; --ring:#F0B3AB;

  /* Main action */
  --cta:#D8C4AC; --cta-hover:#E6D6C3; --cta-fg:#240609; --cta-border:#D8C4AC;

  --highlight-soft:#38171C;

  --success:#86EFAC; --success-soft:#0F2A1C;
  --danger: #FCA5A5; --danger-soft: #3B1618;
  --info:   #93C5FD; --info-soft:   #13243F;
  --warning:#FCD34D; --warning-soft:#33270B;
}
```

If the app already uses a `.dark` class, also add `.dark { ...same dark values... }`. The theme attribute or class must sit on `<html>`, and Tailwind `darkMode` must read the same one.

### Readability rules (non-negotiable)

The complaint to fix: in some mode, text, sentences or lines are hard to see. Rules to prevent it:

1. Every text/background pair passes WCAG AA, and body text passes AAA (7:1). Measured with `contrast-check.mjs` (included). **Run it after any colour change. CI must fail if it fails.**
2. Body text is `--text`. Secondary text is `--text-soft`. `--text-faint` only for placeholders and small meta.
3. Never put text directly on a colour that is not a token pair. Allowed pairs only:
   - `--text` / `--text-soft` / `--text-faint` on `--bg`, `--surface`, `--sidebar`
   - `--text` on `--primary-soft`, `--highlight-soft`
   - `--primary-fg` on `--primary`
   - `--cta-fg` on `--cta`
   - status colour on its own `-soft` background
4. Every component sets both background and text colour from tokens (no "inherits and hopes").
5. Borders, dividers and input outlines: use `--border-strong` for inputs and anything that must be seen; `--border` only for quiet separators.
6. Disabled states are still readable (use `--text-faint`, never opacity below 0.6 on text).
7. Sidebar, topbar, modals, dropdowns, toasts, tooltips, code blocks, tables, scrollbars and charts all use tokens, so they change with the theme.
8. Test both themes with the browser forced colours off and at 200% zoom.

Measured results (from `contrast-check.mjs`, all pairs pass):

| Pair | Light | Dark |
|---|---|---|
| Text on page | 13.9:1 | 16.3:1 |
| Soft text on page | 7.2:1 | 9.0:1 |
| Faint text on page | 4.9:1 | 6.3:1 |
| Teal link on page | 5.2:1 | 9.6:1 |
| Button text on teal | 5.5:1 | 9.2:1 |
| Button text on amber | 6.8:1 | 10.7:1 |
| Amber button outline on page | 4.8:1 | 10.7:1 |

## 3. Logo

Files: `logo-mark.svg` (app icon, favicon, sidebar).

Concept: an **open notebook with one highlighted line**. Books are the library; the Dusty Pink/Sand highlight is the single line the bot found in *your* notes. It replaces the plain "S".

- Mark: rounded square, Burgundy `#4D0E13`, Creme `#EEE4DA` pages, Dusty Pink `#C8A49F` highlighter bar on the right page.
- Use at 32px in the sidebar and topbar, 48px on login, 512px for the PWA icon. Export `favicon.ico`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` from the SVG.
- Keep clear space equal to a quarter of the mark's width. Do not stretch, recolour, add shadows or glows.
- On dark backgrounds the same mark works seamlessly against the dark burgundy page.

### Wordmark (the app name text)

Looks professional, two-tone, no gradients:

```css
.wordmark { font: 700 20px/1 Inter, system-ui, sans-serif; letter-spacing: -0.02em; color: var(--text); }
.wordmark b { font-weight: 700; color: var(--primary); }   /* "Library" part */
```

```html
<span class="wordmark">Self <b>Library</b></span>
```

"Self" in `--text`, "Library" in `--primary` (Burgundy). Optional: a 3px Dusty Pink bar under "Library", decorative only. Collapsed sidebar shows the mark only.

## 4. Typography

- UI and body: **Inter** (or Plus Jakarta Sans). Headings: Inter 600/700. Fraunces is optional for big page titles and the test score only.
- Indic: **Noto Sans Devanagari** (Hindi, Marathi), **Noto Sans Kannada**, loaded only when needed. Line-height 1.75 for Indic text so matras and conjuncts are never clipped.
- Sizes (px): 12 meta, 14 UI, 16 chat and reading text, 20 section title, 24 page title, 32 score.
- Reading text max width about 72 characters, line-height 1.6.
- Tabular numerals for scores and timers.

## 5. App shell and topbar

Bug being fixed: the topbar disappears when opening "Ask your notes", and only shows after a hard refresh on the dashboard. Rules so it cannot happen again:

1. **One shared layout** renders sidebar and topbar for every logged-in route (dashboard, Ask your notes, tests, notes, settings). Pages never render their own topbar.
2. The topbar is **always visible**: `position: sticky; top: 0; z-index: 40; height: 56px; background: var(--sidebar); border-bottom: 1px solid var(--border)`.
3. The page area is `height: calc(100dvh - 56px)`. The chat screen scrolls **inside** its own container (`overflow-y: auto; min-height: 0`), never the whole page, and never `h-screen`/`100vh` that pushes the topbar off screen.
4. Topbar visibility does not depend on route-level state, scroll position or an animation exit. No hide-on-scroll in the app (landing page only).
5. Topbar content: sidebar toggle, current section title, language chip, theme toggle, profile menu. All rendered immediately from server layout, not after an async effect.

## 6. Components (all tokens, both themes)

- **Primary button** (main action, once per screen): `--cta` background, `--cta-fg` text, 1px `--cta-border`, hover `--cta-hover`. Examples: Ask, Start test, Upload notes.
- **Secondary button**: `--primary` background, `--primary-fg` text. **Quiet button**: transparent, `--text` text, `--border-strong` outline.
- **Links, active sidebar item, focus ring**: `--primary`. Active item: `--primary-soft` background, `--text` text, 3px `--primary` left bar.
- **Cards**: `--surface`, 1px `--border`, radius 12, padding 16. Depth by borders, not heavy shadows.
- **Inputs**: `--surface` background, `--text` text, `--border-strong` outline, `--text-faint` placeholder, 2px `--ring` on focus.
- **Citation chip**: `--highlight-soft` background, `--text`, small radius, shows file and page.
- **"Ye tumhare notes me nahi mila" card**: `--info-soft` with info icon. Never red.
- **Status chips**: icon + text, colour from the status tokens. Never colour alone.
- **Test options**: correct = `--success` + check icon, wrong = `--danger` + cross icon, selected = `--primary` outline + `--primary-soft`.
- **Sidebar**: `--sidebar` background, `--text` text, `--border` right border. It must change with the theme like everything else.

## 7. Theme switching

- Default = system preference. Manual toggle (light / dark / system). Remember the choice in `localStorage` and apply it before first paint (tiny inline script in `<head>`) so there is no flash.
- Transition only `background-color`, `color`, `border-color` for 150 ms. Respect reduced motion.
- Set `color-scheme` so native inputs, scrollbars and form controls follow the theme.

## 8. Motion (Motion library, `motion/react`)

Light and purposeful. 120 to 250 ms springs, animate transform and opacity only, `reducedMotion="user"`. Landing page may use the richer plan in LANDING_PAGE_PROMPT.md.

## 9. Voice and microcopy

Friendly senior student, short sentences, Hinglish default. Examples: "Notes daalo", "Pucho apne notes se", "Ye tumhare notes me nahi mila, in files me dekho". Banned: revolutionize, supercharge, seamless, cutting-edge, game-changing, "AI-powered" as a headline. No fake testimonials, user counts or logos.

## 10. Do and don't

Do: use tokens everywhere, run `node contrast-check.mjs`, test both themes on every screen, keep one amber action per screen.
Don't: hard-code colours, use pure `#000`/`#FFF` page backgrounds, put grey text on tinted backgrounds, use purple-blue gradients or neon glow, style the sidebar separately from the theme.

## 11. Definition of done for any UI change

- [ ] `node contrast-check.mjs` passes
- [ ] Light and dark checked on: dashboard, Ask your notes, tests, notes, settings, modals, dropdowns, sidebar, topbar
- [ ] Topbar visible after client navigation and after hard refresh on every route
- [ ] No hard-coded colours (search for `text-white`, `text-gray`, `bg-black`, `bg-zinc`, `#fff`, `#000`)
- [ ] Hindi and Kannada text renders without clipping
- [ ] Keyboard focus visible everywhere

## 12. UI States System

Single standard for all 10 states (empty, loading, error, offline, slow, no result, permission denied, session expired, validation, success).

### Principles & Variants
1. **Tokens only**: Use `--bg`, `--surface`, `--sidebar`, `--text`, `--text-soft`, `--primary`, `--cta`, status `-soft` variables.
2. **Never colour alone**: Icon + Title + Sentence.
3. **One filled main action (`--cta`)** per screen; secondary actions are quiet or outline.
4. **Variants**:
   - `neutral`: Tinted `--surface-2` circle, `--text` icon. Used for empty lists, 404, not found.
   - `info`: Tinted `--info-soft` circle, `--info` icon. Used for "Ye tumhare notes me nahi mila", quota info, slow network banner.
   - `warning`: Tinted `--warning-soft` circle, `--warning` icon. Used for offline banner, rate-limits, session expiry.
   - `danger`: Tinted `--danger-soft` circle, `--danger` icon. Used strictly for real failures (500, crash, form invalid).
   - `success`: Tinted `--success-soft` circle, `--success` icon. Used for verified milestones, test completed, upload ready.
5. **Core Product Rule**: "Ye tumhare notes me nahi mila" is an honest retrieval state, **never an error and never red**.
6. **Timings & Motion**:
   - Skeletons: Delay appearance 200 ms to avoid flicker; retain at least 400 ms. Opacity pulse only.
   - Network timeouts: 3 s inline hint ("Network slow lag raha hai..."), 10 s cancel action, 30 s timeout.
   - Transitions: 120 to 250 ms springs/ease-out. Respect `prefers-reduced-motion`.
7. **Draft Preservation**: Never clear or lose student input on errors, offline state, or session expiry. Drafts remain in memory/sessionStorage and restore upon re-authentication.
