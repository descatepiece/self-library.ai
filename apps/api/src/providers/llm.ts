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
    this.model = model || 'gemini-2.5-flash';
  }

  private buildBody(prompt: LlmPrompt, modelName: string) {
    const isFlash38 = modelName.includes('3.8');
    return {
      contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
      systemInstruction: prompt.system ? { parts: [{ text: prompt.system }] } : undefined,
      generationConfig: {
        temperature: prompt.temperature ?? 0.1,
        maxOutputTokens: prompt.maxTokens ?? 1024,
        ...(isFlash38 ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    };
  }

  async generate(prompt: LlmPrompt): Promise<LlmResponse> {
    if (!this.apiKey) {
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Gemini API key is not configured');
    }

    // Candidate fallback models to try if the primary model hits temporary 503 high demand or 429 quota
    const candidateModels = Array.from(
      new Set([this.model, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'])
    );

    let lastErrorDetail = '';
    let lastStatus = 500;

    for (let i = 0; i < candidateModels.length; i++) {
      const targetModel = candidateModels[i];
      const url = `${this.baseUrl}/${targetModel}:generateContent?key=${this.apiKey}`;

      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.buildBody(prompt, targetModel)),
        });

        if (res.ok) {
          const data = (await res.json()) as any;
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          const inputTokens =
            data.usageMetadata?.promptTokenCount ??
            Math.ceil((prompt.system.length + prompt.user.length) / 4);
          const outputTokens = data.usageMetadata?.candidatesTokenCount ?? Math.ceil(text.length / 4);

          if (targetModel !== this.model) {
            log.info(
              { originalModel: this.model, fallbackModel: targetModel },
              '[Gemini] Candidate model succeeded after primary returned high-demand/error'
            );
          }

          return { text, inputTokens, outputTokens };
        }

        lastStatus = res.status;
        const err = await res.text().catch(() => '');
        try {
          const parsed = JSON.parse(err);
          lastErrorDetail = parsed.error?.message || err;
        } catch {
          lastErrorDetail = err;
        }

        // If 503 (high demand), 429 (rate-limited), or 404 (model not found), fall back to next model
        if (res.status === 503 || res.status === 429 || res.status === 404) {
          log.warn(
            { status: res.status, model: targetModel, err: lastErrorDetail },
            `[Gemini] Model ${targetModel} returned ${res.status}; attempting next available candidate model`
          );
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }

        // For other client errors (e.g. 400 Bad Request, 403 Forbidden), break early
        break;
      } catch (fetchErr: any) {
        lastErrorDetail = fetchErr?.message || 'fetch failed';
        log.warn({ err: lastErrorDetail, model: targetModel }, '[Gemini] Fetch failed; attempting next candidate');
      }
    }

    log.error({ status: lastStatus, err: lastErrorDetail }, 'All Gemini candidate models failed');
    throw new AppError(ErrorCode.AI_UNAVAILABLE, `Gemini API error (${lastStatus}): ${lastErrorDetail}`);
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    // Generate with resilient model fallback and stream tokens smoothly
    const gen = await this.generate(prompt);
    const tokens = gen.text.match(/\S+|\s+/g) || [gen.text];
    for (const tok of tokens) {
      await onToken(tok);
    }
    return gen;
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
    let primaryErr: any = null;
    try {
      return await this.primary.generate(prompt);
    } catch (err: any) {
      primaryErr = err;
      log.warn({ err: err?.message }, '[Hybrid LLM] Primary provider failed or rate-limited; attempting fallback');
    }

    try {
      return await this.fallback.generate(prompt);
    } catch (fallbackErr: any) {
      const pMsg = primaryErr?.message || 'Primary provider failed';
      const fMsg = fallbackErr?.message || 'Fallback provider failed';
      throw new AppError(ErrorCode.AI_UNAVAILABLE, `${pMsg} (Fallback Ollama also unreachable: ${fMsg})`);
    }
  }

  async stream(prompt: LlmPrompt, onToken: (token: string) => Promise<void> | void): Promise<LlmResponse> {
    let primaryErr: any = null;
    try {
      return await this.primary.stream(prompt, onToken);
    } catch (err: any) {
      primaryErr = err;
      log.warn({ err: err?.message }, '[Hybrid LLM] Primary provider stream failed; attempting fallback');
    }

    try {
      return await this.fallback.stream(prompt, onToken);
    } catch (fallbackErr: any) {
      const pMsg = primaryErr?.message || 'Primary provider failed';
      const fMsg = fallbackErr?.message || 'Fallback provider failed';
      throw new AppError(ErrorCode.AI_UNAVAILABLE, `${pMsg} (Fallback Ollama also unreachable: ${fMsg})`);
    }
  }
}

// ─── Factory & Dynamic Runtime Configuration ────────────────────────────────

export interface DynamicModelConfig {
  provider: 'hybrid' | 'gemini' | 'ollama' | 'anthropic';
  geminiModel: string;
  geminiApiKey?: string;
  ollamaModel: string;
  ollamaBaseUrl: string;
  anthropicModel: string;
  anthropicApiKey?: string;
  temperature: number;
}

let activeLlmProvider: LlmProvider | null = null;

let currentModelConfig: DynamicModelConfig = {
  provider: (appConfig.llmProvider as any) || 'hybrid',
  geminiModel: appConfig.geminiModel || 'gemini-2.5-flash',
  geminiApiKey: appConfig.geminiApiKey,
  ollamaModel: appConfig.ollamaModel || 'llama3.1',
  ollamaBaseUrl: appConfig.ollamaBaseUrl || 'http://localhost:11434',
  anthropicModel: appConfig.llmModelChat || 'claude-sonnet-4-20250514',
  anthropicApiKey: appConfig.anthropicApiKey,
  temperature: 0.1,
};

export function getModelConfig(): DynamicModelConfig {
  return { ...currentModelConfig };
}

export function updateModelConfig(partial: Partial<DynamicModelConfig>): DynamicModelConfig {
  currentModelConfig = { ...currentModelConfig, ...partial };
  const geminiKey = currentModelConfig.geminiApiKey || appConfig.geminiApiKey;
  const anthropicKey = currentModelConfig.anthropicApiKey || appConfig.anthropicApiKey;

  const gemini = new GeminiLlmProvider(geminiKey, currentModelConfig.geminiModel);
  const ollama = new OllamaLlmProvider(currentModelConfig.ollamaBaseUrl, currentModelConfig.ollamaModel);
  const anthropic = new AnthropicLlmProvider(anthropicKey, currentModelConfig.anthropicModel);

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
