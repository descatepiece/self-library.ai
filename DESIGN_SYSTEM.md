# Self Library: In-App Design System & Token Guidelines

Version 1.0 | Date: 2026-10-29

## 1. Core Principles
1. **Focus over Flash**: The study task is the hero. Chrome stays calm and quiet.
2. **Trust is Visible**: Verified citations, "Not in your notes" refusal states, and DPDP privacy guarantees are primary UI elements.
3. **Calm Colour ("Paper, ink and a highlighter")**: Warm study desk palette with Library Green for trust and Marigold for delicate highlights.
4. **Dark Mode is Primary**: High-contrast, desaturated dark desk surfaces with clean borders rather than muddy shadows.

---

## 2. Design Tokens Reference

### Light Mode ("Warm Paper")
| Token | Value | Purpose |
|---|---|---|
| `--bg` | `#FAF6EE` | App canvas background |
| `--surface` | `#FFFFFF` | Cards, active panels |
| `--surface-2` | `#F4EEDF` | Sidebar, secondary sections |
| `--surface-3` | `#EBE2CE` | Hover states, tracks |
| `--border` | `#E4DAC5` | Card outlines, dividers |
| `--border-strong` | `#CFC3A8` | Focused borders |
| `--text` | `#1B1A17` | High-contrast ink text |
| `--text-soft` | `#5B574C` | Secondary metadata |
| `--primary` | `#1F4D3F` | Library Green: CTAs, active selections |
| `--primary-soft` | `#E3EFE9` | User message bubbles, selected options |
| `--highlight` | `#F6D860` | Highlighter stroke & cited text |
| `--info-soft` | `#E1EFF6` | Honest refusal background ("Ye tumhare notes me nahi mila") |

### Dark Mode ("Study Desk")
| Token | Value | Purpose |
|---|---|---|
| `--bg` | `#14130F` | Dark app canvas |
| `--surface` | `#1D1B16` | Dark card panels |
| `--surface-2` | `#191813` | Dark sidebar surface |
| `--surface-3` | `#2A271F` | Dark hover states |
| `--border` | `#33302A` | Crisp border boundary |
| `--text` | `#F3EEE2` | Soft off-white text |
| `--text-soft` | `#B7B0A0` | Secondary slate-cream text |
| `--primary` | `#7FC8A9` | Calibrated desaturated green |
| `--primary-soft` | `#1F2E28` | Tinted dark message bubbles |
| `--highlight` | `#E9C94A` | Dark highlighter tone |
| `--info-soft` | `#1A2B36` | Honest refusal dark card |

---

## 3. Strict Rules: Do & Don't

### DO
- Use `--info-soft` and `--info` with a calm informational tone for "Ye tumhare notes me nahi mila".
- Always pair status colors with an icon and plain-language text (e.g., checkmark + "Ready").
- Use `springSnappy` for chips and buttons; `springSoft` for drawers and modals.
- Set line-height to 1.75 for Devanagari and Kannada scripts to avoid clipping matras.

### DO NOT
- Never use red for honest refusals or "not in notes" states.
- Never use purple-blue AI gradients or heavy glassmorphism.
- Never hard-code hex color codes in components.

