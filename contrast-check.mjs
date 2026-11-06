// Self Library: contrast checker for Nomiki palette tokens (WCAG 2.x)
// Palette: Creme (#EEE4DA), Sand (#D8C4AC), Dusty Pink (#C8A49F), Burgundy (#4D0E13)
// Run: node contrast-check.mjs
// Exits with code 1 if any required pair fails.

const light = {
  bg: '#F8F4F0',
  surface: '#FFFFFF',
  sidebar: '#EEE4DA', // CREME
  border: '#D8C4AC',  // SAND
  borderStrong: '#C8A49F', // DUSTY PINK
  text: '#380B0F',    // Deep Burgundy
  textSoft: '#68252C',
  textFaint: '#7A3F45',
  primary: '#4D0E13', // BURGUNDY
  primaryFg: '#EEE4DA', // CREME
  primarySoft: '#F3EAE2',
  cta: '#4D0E13',
  ctaFg: '#EEE4DA',
  ctaBorder: '#380B0F',
  highlightSoft: '#EBDCD8', // DUSTY PINK TINT
  success: '#15803D',
  successSoft: '#DCFCE7',
  danger: '#981B26',
  dangerSoft: '#FCEBEB',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
  warning: '#8A5200',
  warningSoft: '#FDF3E3',
};

const dark = {
  bg: '#14080A',       // Deep Burgundy Noir
  surface: '#1E0E12',
  sidebar: '#100608',
  border: '#381C22',
  borderStrong: '#542E36',
  text: '#F5EFEB',     // Soft Creme
  textSoft: '#D8C4AC', // SAND
  textFaint: '#A68D89',
  primary: '#F0B3AB',  // DUSTY ROSE/PINK
  primaryFg: '#380B0F',
  primarySoft: '#2E1318',
  cta: '#D8C4AC',      // SAND
  ctaFg: '#240609',
  ctaBorder: '#D8C4AC',
  highlightSoft: '#38171C',
  success: '#86EFAC',
  successSoft: '#0F2A1C',
  danger: '#FCA5A5',
  dangerSoft: '#3B1618',
  info: '#93C5FD',
  infoSoft: '#13243F',
  warning: '#FCD34D',
  warningSoft: '#33270B',
};

// [foreground, background, minimum ratio]
const pairs = [
  ['text', 'bg', 7], ['text', 'surface', 7], ['text', 'sidebar', 7],
  ['textSoft', 'bg', 4.5], ['textSoft', 'surface', 4.5], ['textSoft', 'sidebar', 4.5],
  ['textFaint', 'bg', 4.5], ['textFaint', 'surface', 4.5], ['textFaint', 'sidebar', 4.5],
  ['primary', 'bg', 4.5], ['primary', 'surface', 4.5], ['primary', 'sidebar', 4.5],
  ['primaryFg', 'primary', 4.5],
  ['primary', 'primarySoft', 4.5], ['text', 'primarySoft', 7],
  ['ctaFg', 'cta', 4.5],
  ['text', 'highlightSoft', 7],
  ['success', 'bg', 4.5], ['success', 'successSoft', 4.5],
  ['danger', 'bg', 4.5], ['danger', 'dangerSoft', 4.5],
  ['info', 'bg', 4.5], ['info', 'infoSoft', 4.5],
  ['warning', 'bg', 4.5], ['warning', 'warningSoft', 4.5],
  ['ctaBorder', 'bg', 3], ['ctaBorder', 'surface', 3],
];

const lin = (c) => {
  c /= 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

let failed = 0;
for (const [name, theme] of [['LIGHT', light], ['DARK', dark]]) {
  console.log(`\n=== ${name} ===`);
  for (const [fg, bg, min] of pairs) {
    const r = ratio(theme[fg], theme[bg]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${fg.padEnd(12)} on ${bg.padEnd(14)} ${r.toFixed(2)}:1 (min ${min})`);
  }
}
console.log(failed ? `\n${failed} pair(s) FAILED` : '\nAll pairs pass');
process.exit(failed ? 1 : 0);
