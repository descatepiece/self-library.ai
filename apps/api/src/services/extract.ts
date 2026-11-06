import { OcrProvider } from '../providers/ocr';
import { isDecompressionRatioSafe } from './magicBytes';
import { cleanText } from './clean';
import { PageText } from './chunk';
import { AppError, ErrorCode } from '../lib/errors';

export interface ExtractedDocument {
  pages: PageText[];
  pageCount: number;
  languageHint?: string;
}

const EXTRACT_TIMEOUT_MS = 60_000;

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer!);
  }
}

function stripXml(xml: string): string {
  return xml
    .replace(/<a:t[^>]*>/g, '')
    .replace(/<\/a:t>/g, ' ')
    .replace(/<w:t[^>]*>/g, '')
    .replace(/<\/w:t>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractPdf(buffer: Buffer): Promise<ExtractedDocument> {
  const mod = await import('pdf-parse');
  const pdfParse = (mod as any).default ?? mod;
  const data = await pdfParse(buffer);
  const raw: string = data.text || '';
  const pageCount: number = data.numpages || 1;
  const split = raw.split(/\f/);
  const pages: PageText[] =
    split.length > 1
      ? split.map((text, i) => ({ page: i + 1, text: cleanText(text) }))
      : paginatePlain(cleanText(raw), pageCount);
  return { pages: pages.filter((p) => p.text), pageCount };
}

function paginatePlain(text: string, pageCount: number): PageText[] {
  if (pageCount <= 1) return [{ page: 1, text }];
  const size = Math.ceil(text.length / pageCount);
  const pages: PageText[] = [];
  for (let i = 0; i < pageCount; i++) {
    pages.push({ page: i + 1, text: text.slice(i * size, (i + 1) * size) });
  }
  return pages;
}

async function extractDocx(buffer: Buffer): Promise<ExtractedDocument> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  const text = cleanText(result.value || '');
  return { pages: text ? [{ page: 1, text }] : [], pageCount: 1 };
}

async function extractPptx(buffer: Buffer): Promise<ExtractedDocument> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(buffer);
  let compressed = 0;
  let uncompressed = 0;
  zip.forEach((_name, file) => {
    const dir = file as any;
    compressed += dir._data?.compressedSize ?? 0;
    uncompressed += dir._data?.uncompressedSize ?? 0;
  });
  if (compressed && uncompressed && !isDecompressionRatioSafe(compressed, uncompressed)) {
    throw new AppError(ErrorCode.UNSAFE_FILE, 'Archive expansion ratio is too high');
  }

  const names = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)/)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)/)?.[1] || 0);
      return na - nb;
    });

  const pages: PageText[] = [];
  for (let i = 0; i < names.length; i++) {
    const xml = await zip.files[names[i]].async('string');
    const notesName = names[i].replace('slides/slide', 'notesSlides/notesSlide');
    const notesXml = zip.files[notesName] ? await zip.files[notesName].async('string') : '';
    const text = cleanText(`${stripXml(xml)}\n${stripXml(notesXml)}`);
    if (text) pages.push({ page: i + 1, heading: `Slide ${i + 1}`, text });
  }
  return { pages, pageCount: names.length || pages.length };
}

async function extractPlain(buffer: Buffer): Promise<ExtractedDocument> {
  const text = cleanText(buffer.toString('utf8'));
  return { pages: text ? [{ page: 1, text }] : [], pageCount: 1 };
}

async function extractImage(buffer: Buffer, ocr: OcrProvider, languages: string[]): Promise<ExtractedDocument> {
  const text = cleanText(await ocr.extractText(buffer, languages));
  return { pages: text ? [{ page: 1, text }] : [], pageCount: 1 };
}

export async function extractDocument(
  buffer: Buffer,
  mime: string,
  ocr: OcrProvider,
  languages: string[],
): Promise<ExtractedDocument> {
  const run = async (): Promise<ExtractedDocument> => {
    switch (mime) {
      case 'application/pdf':
        return extractPdf(buffer);
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        return extractDocx(buffer);
      case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
        return extractPptx(buffer);
      case 'text/plain':
      case 'text/markdown':
        return extractPlain(buffer);
      case 'image/png':
      case 'image/jpeg':
      case 'image/webp':
        return extractImage(buffer, ocr, languages);
      default:
        throw new AppError(ErrorCode.UNSUPPORTED, 'Unsupported file type');
    }
  };

  return withTimeout(run(), EXTRACT_TIMEOUT_MS, 'extract');
}
