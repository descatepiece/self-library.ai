import { EmbeddingProvider } from './embedding';
import { OcrProvider } from './ocr';
import { LlmPrompt, LlmProvider, LlmResponse } from './llm';

/** Deterministic embeddings for tests — never calls a paid API. */
export class FakeEmbeddingProvider implements EmbeddingProvider {
  readonly model = 'fake-embed';
  readonly dimension: number;
  constructor(dimension = 8) {
    this.dimension = dimension;
  }

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((text) => {
      const vec = new Array(this.dimension).fill(0);
      for (let i = 0; i < text.length; i++) {
        vec[i % this.dimension] += text.charCodeAt(i) / 255;
      }
      const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
      return vec.map((v) => v / norm);
    });
  }
}

export class FakeOcrProvider implements OcrProvider {
  constructor(private readonly text = 'ocr extracted text') {}
  async extractText(): Promise<string> {
    return this.text;
  }
  async terminate(): Promise<void> {}
}

export class FakeLlmProvider implements LlmProvider {
  readonly model = 'fake-claude';
  public responseText: string | ((prompt: LlmPrompt) => string);
  public lastPrompt: LlmPrompt | null = null;

  constructor(responseText: string | ((prompt: LlmPrompt) => string) = 'According to your notes [S1], stress is proportional to strain.') {
    this.responseText = responseText;
  }

  setResponse(resp: string | ((prompt: LlmPrompt) => string)): void {
    this.responseText = resp;
  }

  private resolveText(prompt: LlmPrompt): string {
    this.lastPrompt = prompt;
    if (typeof this.responseText === 'function') {
      return this.responseText(prompt);
    }
    return this.responseText;
  }

  async generate(prompt: LlmPrompt): Promise<LlmResponse> {
    const text = this.resolveText(prompt);
    return {
      text,
      inputTokens: Math.ceil((prompt.system.length + prompt.user.length) / 4),
      outputTokens: Math.ceil(text.length / 4),
    };
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    const text = this.resolveText(prompt);
    // Split by words or punctuation to simulate streaming tokens
    const tokens = text.match(/\S+|\s+/g) || [text];
    for (const tok of tokens) {
      await onToken(tok);
    }
    return {
      text,
      inputTokens: Math.ceil((prompt.system.length + prompt.user.length) / 4),
      outputTokens: Math.ceil(text.length / 4),
    };
  }
}
