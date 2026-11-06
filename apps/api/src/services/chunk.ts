import { estimateTokens } from './clean';

export interface PageText {
  page: number;
  heading?: string;
  text: string;
}

export interface ChunkDraft {
  chunkIndex: number;
  page: number;
  heading?: string;
  text: string;
  tokenCount: number;
}

const MIN_TOKENS = 400;
const MAX_TOKENS = 700;
const OVERLAP_RATIO = 0.12;

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function overlapTail(text: string, ratio: number): string {
  const tokens = estimateTokens(text);
  const keep = Math.max(1, Math.floor(tokens * ratio));
  const chars = keep * 4;
  if (text.length <= chars) return text;
  const slice = text.slice(-chars);
  const cut = slice.indexOf(' ');
  return (cut >= 0 ? slice.slice(cut + 1) : slice).trim();
}

/**
 * Structure-aware chunking: keep pages together when small, split long pages
 * around 400–700 tokens with ~10–15% overlap. Tables (pipe/tab blocks) stay whole.
 */
export function chunkPages(pages: PageText[]): ChunkDraft[] {
  const chunks: ChunkDraft[] = [];
  let buffer = '';
  let bufferPage = pages[0]?.page ?? 1;
  let bufferHeading = pages[0]?.heading;

  const flush = (force = false) => {
    const trimmed = buffer.trim();
    if (!trimmed) return;
    const tokens = estimateTokens(trimmed);
    if (!force && tokens < MIN_TOKENS) return;
    chunks.push({
      chunkIndex: chunks.length,
      page: bufferPage,
      heading: bufferHeading,
      text: trimmed,
      tokenCount: tokens,
    });
    buffer = overlapTail(trimmed, OVERLAP_RATIO);
  };

  for (const page of pages) {
    const body = page.text.trim();
    if (!body) continue;
    if (!buffer) {
      bufferPage = page.page;
      bufferHeading = page.heading;
    }

    const tableMatch = /(?:^|\n)(?:\|.+\|\n)+/.test(body) || body.includes('\t');
    if (tableMatch && estimateTokens(body) <= MAX_TOKENS * 1.5) {
      if (buffer && estimateTokens(buffer + '\n' + body) > MAX_TOKENS) flush(true);
      buffer = buffer ? `${buffer}\n\n${body}` : body;
      if (!bufferHeading) bufferHeading = page.heading;
      if (estimateTokens(buffer) >= MIN_TOKENS) flush(true);
      continue;
    }

    const sentences = splitSentences(body);
    for (const sentence of sentences) {
      const next = buffer ? `${buffer} ${sentence}` : sentence;
      if (estimateTokens(next) > MAX_TOKENS && buffer) {
        flush(true);
        buffer = buffer ? `${buffer} ${sentence}` : sentence;
        bufferPage = page.page;
        bufferHeading = page.heading;
      } else {
        buffer = next;
        if (!bufferHeading) bufferHeading = page.heading;
      }
      if (estimateTokens(buffer) >= MAX_TOKENS) flush(true);
    }
  }

  flush(true);
  return chunks;
}
