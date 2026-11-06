// src/providers/llm.ts
import { appConfig } from '../lib/config';
import { AppError, ErrorCode } from '../lib/errors';
import { createLogger } from '../lib/logger';

const log = createLogger('llm-provider');

export interface LlmPrompt {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface LlmProvider {
  readonly model: string;
  generate(prompt: LlmPrompt): Promise<LlmResponse>;
  stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse>;
}

// ─── 1. Anthropic Claude Provider ─────────────────────────────────────────────

export class AnthropicLlmProvider implements LlmProvider {
  readonly model: string;
  private readonly apiKey: string;
  private readonly apiUrl = 'https://api.anthropic.com/v1/messages';

  constructor(apiKey = appConfig.anthropicApiKey, model = appConfig.llmModelChat) {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generate(prompt: LlmPrompt): Promise<LlmResponse> {
    if (!this.apiKey) {
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Anthropic API key is not configured');
    }

    const payload = {
      model: this.model,
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
      temperature: prompt.temperature ?? 0.1,
      max_tokens: prompt.maxTokens ?? 1024,
    };

    const res = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'unknown');
      log.error({ status: res.status, errText }, 'Anthropic API call failed');
      throw new AppError(ErrorCode.AI_UNAVAILABLE, 'LLM generation failed');
    }

    const data = (await res.json()) as any;
    const text = data.content?.[0]?.text ?? '';
    const inputTokens = data.usage?.input_tokens ?? 0;
    const outputTokens = data.usage?.output_tokens ?? 0;

    return { text, inputTokens, outputTokens };
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    if (!this.apiKey) {
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Anthropic API key is not configured');
    }

    const payload = {
      model: this.model,
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
      temperature: prompt.temperature ?? 0.1,
      max_tokens: prompt.maxTokens ?? 1024,
      stream: true,
    };

    const res = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => 'unknown');
      log.error({ status: res.status, errText }, 'Anthropic stream failed');
      throw new AppError(ErrorCode.AI_UNAVAILABLE, 'LLM streaming failed');
    }

    let fullText = '';
    let inputTokens = 0;
    let outputTokens = 0;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const rawJson = line.slice(6).trim();
        if (rawJson === '[DONE]') continue;
        try {
          const parsed = JSON.parse(rawJson);
          if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
            const chunk = parsed.delta.text || '';
            fullText += chunk;
            await onToken(chunk);
          } else if (parsed.type === 'message_start' && parsed.message?.usage) {
            inputTokens = parsed.message.usage.input_tokens ?? 0;
          } else if (parsed.type === 'message_delta' && parsed.usage) {
            outputTokens = parsed.usage.output_tokens ?? 0;
          }
        } catch {
          // ignore chunk parse errors
        }
      }
    }

    return { text: fullText, inputTokens, outputTokens };
  }
}

// ─── 2. Google Gemini Provider (100% Free Tier API) ──────────────────────────

export class GeminiLlmProvider implements LlmProvider {
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';

  constructor(apiKey = appConfig.geminiApiKey, model = appConfig.geminiModel) {
    this.apiKey = apiKey;
    this.model = model;
  }

  private buildBody(prompt: LlmPrompt) {
    return {
      contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
      systemInstruction: prompt.system ? { parts: [{ text: prompt.system }] } : undefined,
      generationConfig: {
        temperature: prompt.temperature ?? 0.1,
        maxOutputTokens: prompt.maxTokens ?? 1024,
      },
    };
  }

  async generate(prompt: LlmPrompt): Promise<LlmResponse> {
    if (!this.apiKey) {
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Gemini API key is not configured');
    }

    const url = `${this.baseUrl}/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(this.buildBody(prompt)),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      log.error({ status: res.status, err }, 'Gemini API generate failed');
      throw new AppError(ErrorCode.AI_UNAVAILABLE, `Gemini generation failed: ${res.status}`);
    }

    const data = (await res.json()) as any;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const inputTokens = data.usageMetadata?.promptTokenCount ?? Math.ceil((prompt.system.length + prompt.user.length) / 4);
    const outputTokens = data.usageMetadata?.candidatesTokenCount ?? Math.ceil(text.length / 4);

    return { text, inputTokens, outputTokens };
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    if (!this.apiKey) {
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Gemini API key is not configured');
    }

    const url = `${this.baseUrl}/${this.model}:streamGenerateContent?key=${this.apiKey}&alt=sse`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(this.buildBody(prompt)),
    });

    if (!res.ok || !res.body) {
      const err = await res.text().catch(() => '');
      log.error({ status: res.status, err }, 'Gemini API stream failed');
      throw new AppError(ErrorCode.AI_UNAVAILABLE, `Gemini streaming failed: ${res.status}`);
    }

    let fullText = '';
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const rawJson = line.slice(6).trim();
        try {
          const parsed = JSON.parse(rawJson);
          const chunk = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (chunk) {
            fullText += chunk;
            await onToken(chunk);
          }
        } catch {
          // ignore chunk parse errors
        }
      }
    }

    return {
      text: fullText,
      inputTokens: Math.ceil((prompt.system.length + prompt.user.length) / 4),
      outputTokens: Math.ceil(fullText.length / 4),
    };
  }
}

// ─── 3. Local Ollama Provider (100% Free & Local) ─────────────────────────────

export class OllamaLlmProvider implements LlmProvider {
  readonly model: string;
  private readonly baseUrl: string;

  constructor(baseUrl = appConfig.ollamaBaseUrl, model = appConfig.ollamaModel) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
  }

  async generate(prompt: LlmPrompt): Promise<LlmResponse> {
    const url = `${this.baseUrl}/api/chat`;
    const payload = {
      model: this.model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      stream: false,
      options: {
        temperature: prompt.temperature ?? 0.1,
        num_predict: prompt.maxTokens ?? 1024,
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      log.error({ status: res.status, err }, 'Ollama chat request failed');
      throw new AppError(ErrorCode.AI_UNAVAILABLE, 'Ollama is offline or model is not pulled');
    }

    const data = (await res.json()) as any;
    const text = data.message?.content ?? '';
    const inputTokens = data.prompt_eval_count ?? Math.ceil((prompt.system.length + prompt.user.length) / 4);
    const outputTokens = data.eval_count ?? Math.ceil(text.length / 4);

    return { text, inputTokens, outputTokens };
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    const url = `${this.baseUrl}/api/chat`;
    const payload = {
      model: this.model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      stream: true,
      options: {
        temperature: prompt.temperature ?? 0.1,
        num_predict: prompt.maxTokens ?? 1024,
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok || !res.body) {
      throw new AppError(ErrorCode.AI_UNAVAILABLE, 'Ollama streaming failed');
    }

    let fullText = '';
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          const chunk = parsed.message?.content || '';
          if (chunk) {
            fullText += chunk;
            await onToken(chunk);
          }
        } catch {
          // ignore parse errors
        }
      }
    }

    return {
      text: fullText,
      inputTokens: Math.ceil((prompt.system.length + prompt.user.length) / 4),
      outputTokens: Math.ceil(fullText.length / 4),
    };
  }
}

// ─── 4. Hybrid Fallback Provider (Gemini Free Tier -> Ollama Local Fallback) ─

export class HybridFallbackLlmProvider implements LlmProvider {
  readonly model: string;

  constructor(
    private readonly primary: LlmProvider,
    private readonly fallback: LlmProvider,
  ) {
    this.model = `${primary.model} -> ${fallback.model}`;
  }

  async generate(prompt: LlmPrompt): Promise<LlmResponse> {
    try {
      return await this.primary.generate(prompt);
    } catch (err: any) {
      log.warn({ err: err?.message }, '[Hybrid LLM] Primary provider failed or rate-limited; falling back to Ollama');
      return await this.fallback.generate(prompt);
    }
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    try {
      return await this.primary.stream(prompt, onToken);
    } catch (err: any) {
      log.warn({ err: err?.message }, '[Hybrid LLM] Primary provider stream failed; falling back to Ollama');
      return await this.fallback.stream(prompt, onToken);
    }
  }
}

// ─── Factory & Dynamic Runtime Configuration ────────────────────────────────

export interface DynamicModelConfig {
  provider: 'hybrid' | 'gemini' | 'ollama' | 'anthropic';
  geminiModel: string;
  ollamaModel: string;
  ollamaBaseUrl: string;
  anthropicModel: string;
  temperature: number;
}

let activeLlmProvider: LlmProvider | null = null;

let currentModelConfig: DynamicModelConfig = {
  provider: (appConfig.llmProvider as any) || 'hybrid',
  geminiModel: appConfig.geminiModel || 'gemini-1.5-flash',
  ollamaModel: appConfig.ollamaModel || 'llama3.1',
  ollamaBaseUrl: appConfig.ollamaBaseUrl || 'http://localhost:11434',
  anthropicModel: appConfig.llmModelChat || 'claude-sonnet-4-20250514',
  temperature: 0.1,
};

export function getModelConfig(): DynamicModelConfig {
  return { ...currentModelConfig };
}

export function updateModelConfig(partial: Partial<DynamicModelConfig>): DynamicModelConfig {
  currentModelConfig = { ...currentModelConfig, ...partial };
  const gemini = new GeminiLlmProvider(appConfig.geminiApiKey, currentModelConfig.geminiModel);
  const ollama = new OllamaLlmProvider(currentModelConfig.ollamaBaseUrl, currentModelConfig.ollamaModel);
  const anthropic = new AnthropicLlmProvider(appConfig.anthropicApiKey, currentModelConfig.anthropicModel);

  if (currentModelConfig.provider === 'gemini') {
    activeLlmProvider = gemini;
  } else if (currentModelConfig.provider === 'ollama') {
    activeLlmProvider = ollama;
  } else if (currentModelConfig.provider === 'anthropic') {
    activeLlmProvider = anthropic;
  } else {
    activeLlmProvider = new HybridFallbackLlmProvider(gemini, ollama);
  }

  log.info(
    { provider: currentModelConfig.provider, geminiModel: currentModelConfig.geminiModel, ollamaModel: currentModelConfig.ollamaModel },
    'Updated runtime LLM provider configuration'
  );

  return { ...currentModelConfig };
}

export function setLlmProvider(provider: LlmProvider): void {
  activeLlmProvider = provider;
}

export function getLlmProvider(): LlmProvider {
  if (activeLlmProvider) return activeLlmProvider;

  updateModelConfig({});
  return activeLlmProvider!;
}
