// src/providers/ocr.ts
// OCR provider interface and implementations.

import { createLogger } from '../lib/logger';

const log = createLogger('ocr-provider');

// ─── Interface ──────────────────────────────────────────────────────────────

export interface OcrProvider {
  /** Extract text from an image buffer using the given language codes (e.g. 'hin', 'eng'). */
  extractText(imageBuffer: Buffer, languages: string[]): Promise<string>;
  /** Dispose of any held resources (e.g. Tesseract workers). */
  terminate(): Promise<void>;
}

// ─── Tesseract implementation ───────────────────────────────────────────────

/**
 * Local OCR using tesseract.js.
 * Supports hin (Hindi), mar (Marathi), kan (Kannada), eng (English) and
 * any other Tesseract-supported lang code.
 */
export class TesseractOcrProvider implements OcrProvider {
  private scheduler: any = null;
  private initPromise: Promise<void> | null = null;
  private workerCount: number;

  constructor(workerCount = 2) {
    this.workerCount = workerCount;
  }

  private async init(languages: string[]): Promise<void> {
    if (this.scheduler) return;

    // Dynamically import tesseract.js (it's a large module)
    const Tesseract = await import('tesseract.js');
    this.scheduler = Tesseract.createScheduler();

    const langStr = languages.join('+');
    for (let i = 0; i < this.workerCount; i++) {
      const worker = await Tesseract.createWorker(langStr, undefined, {
        // Suppress verbose logging in production
        logger: () => {},
      });
      this.scheduler.addWorker(worker);
    }

    log.info({ languages: langStr, workers: this.workerCount }, 'Tesseract scheduler initialised');
  }

  async extractText(imageBuffer: Buffer, languages: string[]): Promise<string> {
    if (!this.initPromise) {
      this.initPromise = this.init(languages);
    }
    await this.initPromise;

    const { data } = await this.scheduler.addJob('recognize', imageBuffer);
    return (data.text as string).trim();
  }

  async terminate(): Promise<void> {
    if (this.scheduler) {
      await this.scheduler.terminate();
      this.scheduler = null;
      this.initPromise = null;
      log.info('Tesseract scheduler terminated');
    }
  }
}

// ─── Vision API implementation (stub) ───────────────────────────────────────

/**
 * OCR via a hosted vision model API (e.g. Google Vision, Claude vision, GPT-4V).
 * This is a stub: implement the HTTP call when you choose a provider.
 */
export class VisionOcrProvider implements OcrProvider {
  private apiUrl: string;
  private apiKey: string;

  constructor(apiUrl: string, apiKey: string) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }

  async extractText(imageBuffer: Buffer, languages: string[]): Promise<string> {
    // TODO: implement real HTTP call to a vision model API
    // Encode buffer to base64, post to this.apiUrl with this.apiKey
    log.warn('VisionOcrProvider is a stub — returning empty string');
    throw new Error(
      'VisionOcrProvider is not yet implemented. Set OCR_PROVIDER=tesseract or implement the HTTP call.',
    );
  }

  async terminate(): Promise<void> {
    // No resources to clean up for HTTP-based provider
  }
}

// ─── Factory ────────────────────────────────────────────────────────────────

let _instance: OcrProvider | null = null;

/**
 * Get or create the singleton OCR provider based on env config.
 * Reads OCR_PROVIDER: 'tesseract' (default) or 'vision'.
 */
export function getOcrProvider(): OcrProvider {
  if (_instance) return _instance;

  const provider = process.env['OCR_PROVIDER'] || 'tesseract';

  switch (provider) {
    case 'tesseract':
      _instance = new TesseractOcrProvider();
      break;
    case 'vision':
      _instance = new VisionOcrProvider(
        process.env['VISION_OCR_API_URL'] || '',
        process.env['VISION_OCR_API_KEY'] || '',
      );
      break;
    default:
      log.warn({ provider }, 'Unknown OCR provider, falling back to Tesseract');
      _instance = new TesseractOcrProvider();
  }

  return _instance;
}

export function setOcrProvider(provider: OcrProvider | null): void {
  _instance = provider;
}
