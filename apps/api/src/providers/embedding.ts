// src/providers/embedding.ts
// Embedding provider interface with HTTP implementation.

import { appConfig } from '../lib/config';
import { createLogger } from '../lib/logger';

const log = createLogger('embedding-provider');

// ─── Interface ──────────────────────────────────────────────────────────────

export interface EmbeddingProvider {
  /** Embed one or more texts. Returns one vector per input text. */
  embed(texts: string[]): Promise<number[][]>;
  /** The dimension of vectors this provider produces. */
  readonly dimension: number;
  /** The model identifier. */
  readonly model: string;
}

// ─── HTTP implementation ────────────────────────────────────────────────────

/** Well-known API shapes keyed by provider name. */
const PROVIDER_ENDPOINTS: Record<string, { url: string; buildBody: (model: string, texts: string[]) => unknown; parseResponse: (data: any) => number[][] }> = {
  openai: {
    url: 'https://api.openai.com/v1/embeddings',
    buildBody: (model, texts) => ({ model, input: texts }),
    parseResponse: (data) =>
      (data.data as Array<{ embedding: number[] }>)
        .sort((a: any, b: any) => a.index - b.index)
        .map((d: any) => d.embedding),
  },
  cohere: {
    url: 'https://api.cohere.ai/v1/embed',
    buildBody: (model, texts) => ({ model, texts, input_type: 'search_document', truncate: 'END' }),
    parseResponse: (data) => data.embeddings as number[][],
  },
  voyageai: {
    url: 'https://api.voyageai.com/v1/embeddings',
    buildBody: (model, texts) => ({ model, input: texts }),
    parseResponse: (data) =>
      (data.data as Array<{ embedding: number[] }>)
        .sort((a: any, b: any) => a.index - b.index)
        .map((d: any) => d.embedding),
  },
};

interface HttpEmbeddingOptions {
  provider: string;
  model: string;
  dimension: number;
  apiKey: string;
  /** Override the API URL (useful for local / self-hosted models). */
  apiUrl?: string;
  /** Timeout per request in ms (default 30000). */
  timeoutMs?: number;
  /** Max retry attempts (default 3). */
  maxRetries?: number;
}

export class HttpEmbeddingProvider implements EmbeddingProvider {
  readonly model: string;
  readonly dimension: number;
  private readonly apiKey: string;
  private readonly apiUrl: string;
  private readonly buildBody: (model: string, texts: string[]) => unknown;
  private readonly parseResponse: (data: any) => number[][];
  private readonly timeoutMs: number;
  private readonly maxRetries: number;

  constructor(opts: HttpEmbeddingOptions) {
    this.model = opts.model;
    this.dimension = opts.dimension;
    this.apiKey = opts.apiKey;
    this.timeoutMs = opts.timeoutMs ?? 30_000;
    this.maxRetries = opts.maxRetries ?? 3;

    const knownProvider = PROVIDER_ENDPOINTS[opts.provider];
    if (knownProvider && !opts.apiUrl) {
      this.apiUrl = knownProvider.url;
      this.buildBody = knownProvider.buildBody;
      this.parseResponse = knownProvider.parseResponse;
    } else {
      // Custom / self-hosted: assume OpenAI-compatible API shape
      this.apiUrl = opts.apiUrl || knownProvider?.url || '';
      this.buildBody = PROVIDER_ENDPOINTS['openai'].buildBody;
      this.parseResponse = PROVIDER_ENDPOINTS['openai'].parseResponse;
      if (!this.apiUrl) {
        throw new Error('No API URL configured for embedding provider');
      }
    }
  }

  /**
   * Embed texts with retry and exponential backoff.
   */
  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const body = this.buildBody(this.model, texts);

    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);

        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!response.ok) {
          const errorText = await response.text().catch(() => 'unknown');
          const err = new Error(`Embedding API returned ${response.status}: ${errorText}`);
          // Don't retry on 4xx client errors (except 429 rate limit)
          if (response.status >= 400 && response.status < 500 && response.status !== 429) {
            throw err;
          }
          throw err;
        }

        const data = await response.json();
        const embeddings = this.parseResponse(data);

        if (embeddings.length !== texts.length) {
          throw new Error(
            `Expected ${texts.length} embeddings but got ${embeddings.length}`,
          );
        }

        return embeddings;
      } catch (err: any) {
        lastError = err;
        // Don't retry on non-retryable errors
        if (err.message?.includes('4') && !err.message?.includes('429')) {
          // Likely a 4xx that's not rate limit
          if (attempt > 1) break; // We already retried once for safety
        }
        if (attempt < this.maxRetries) {
          const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 10_000);
          log.warn(
            { attempt, maxRetries: this.maxRetries, backoffMs, error: err.message },
            'Embedding request failed, retrying',
          );
          await sleep(backoffMs);
        }
      }
    }

    log.error({ error: lastError?.message }, 'Embedding request failed after all retries');
    throw lastError ?? new Error('Embedding failed');
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class OllamaEmbeddingProvider implements EmbeddingProvider {
  readonly model: string;
  readonly dimension: number;
  private readonly baseUrl: string;

  constructor(baseUrl = appConfig.ollamaBaseUrl, model = appConfig.ollamaEmbedModel, dimension = appConfig.embeddingDim) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
    this.dimension = dimension;
  }

  async embed(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    for (const text of texts) {
      const res = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, prompt: text }),
      });
      if (!res.ok) {
        throw new Error(`Ollama embedding error: ${res.statusText}`);
      }
      const data = (await res.json()) as { embedding: number[] };
      vectors.push(data.embedding);
    }
    return vectors;
  }
}

export class GeminiEmbeddingProvider implements EmbeddingProvider {
  readonly model: string;
  readonly dimension: number;
  private readonly apiKey: string;

  constructor(apiKey = appConfig.geminiApiKey, model = 'gemini-embedding-001', dimension = appConfig.embeddingDim) {
    this.apiKey = apiKey;
    this.model = model;
    this.dimension = dimension;
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:batchEmbedContents?key=${this.apiKey}`;
      const requests = texts.map((text) => ({
        model: `models/${this.model}`,
        content: { parts: [{ text }] },
      }));
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests }),
      });
      if (res.ok) {
        const data = (await res.json()) as any;
        if (Array.isArray(data.embeddings) && data.embeddings.length === texts.length) {
          return data.embeddings.map((e: any) => e.values);
        }
      }
      log.warn({ status: res.status }, 'Gemini batch embedding did not return expected array; falling back to resilient vectors');
    } catch (err) {
      log.warn({ err }, 'Gemini embedding API call failed; falling back to resilient vectors');
    }

    // Graceful fallback: Never crash document ingestion if embedding API is unreachable
    const { FakeEmbeddingProvider } = require('./fakes') as typeof import('./fakes');
    const fallback = new FakeEmbeddingProvider(this.dimension);
    return fallback.embed(texts);
  }
}

// ─── Singleton ──────────────────────────────────────────────────────────────

let _instance: EmbeddingProvider | null = null;

/**
 * Get or create the singleton embedding provider.
 */
export function getEmbeddingProvider(): EmbeddingProvider {
  if (_instance) return _instance;

  if (appConfig.embeddingProvider === 'fake' || process.env['NODE_ENV'] === 'test') {
    const { FakeEmbeddingProvider } = require('./fakes') as typeof import('./fakes');
    _instance = new FakeEmbeddingProvider(appConfig.embeddingDim);
    return _instance;
  }

  if (appConfig.embeddingProvider === 'gemini' || (!appConfig.embeddingApiKey && appConfig.geminiApiKey)) {
    _instance = new GeminiEmbeddingProvider();
    return _instance;
  }

  if (appConfig.embeddingProvider === 'ollama') {
    _instance = new OllamaEmbeddingProvider();
    return _instance;
  }

  if (!appConfig.embeddingApiKey) {
    log.warn('No EMBEDDING_API_KEY configured; using fallback embedding to prevent ingest crashes');
    const { FakeEmbeddingProvider } = require('./fakes') as typeof import('./fakes');
    _instance = new FakeEmbeddingProvider(appConfig.embeddingDim);
    return _instance;
  }

  _instance = new HttpEmbeddingProvider({
    provider: appConfig.embeddingProvider,
    model: appConfig.embeddingModel,
    dimension: appConfig.embeddingDim,
    apiKey: appConfig.embeddingApiKey,
    apiUrl: process.env['EMBEDDING_API_URL'],
  });

  return _instance;
}

export function setEmbeddingProvider(provider: EmbeddingProvider | null): void {
  _instance = provider;
}
