const REPEATED_LINE_MIN = 3;

export function cleanText(raw: string): string {
  const nfc = raw.normalize('NFC');
  const lines = nfc.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd());
  const counts = new Map<string, number>();
  for (const line of lines) {
    const key = line.trim();
    if (key.length < 4 || key.length > 80) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const headers = new Set(
    [...counts.entries()].filter(([, n]) => n >= REPEATED_LINE_MIN).map(([k]) => k),
  );
  const kept = lines.filter((line) => !headers.has(line.trim()));
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
