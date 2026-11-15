// src/lib/config.ts
import { config as loadEnv } from 'dotenv';
import { z } from 'zod';

loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3001),
  APP_ORIGIN: z.string().default(process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000'),
  API_ORIGIN: z.string().default(process.env.RENDER_EXTERNAL_URL || 'http://localhost:3001'),
  COOKIE_DOMAIN: z.string().optional(),

  // MongoDB
  MONGODB_URI: z
    .string()
    .transform((val) => val.trim().replace(/^["']|["']$/g, ''))
    .default('mongodb://localhost:27017'),
  MONGODB_DB: z
    .string()
    .transform((val) => val.trim().replace(/^["']|["']$/g, ''))
    .default('selflibrary'),

  // Auth
  AUTH_SECRET: z.string().default('dev-secret-change-me'),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),

  // GitHub OAuth (100% Free)
  GITHUB_CLIENT_ID: z.string().default(''),
  GITHUB_CLIENT_SECRET: z.string().default(''),

  // Email
  EMAIL_PROVIDER_API_KEY: z.string().default(''),
  EMAIL_FROM: z.string().default('noreply@selflibrary.com'),

  // R2 / S3 storage
  R2_ACCOUNT_ID: z.string().default(''),
  R2_ACCESS_KEY_ID: z.string().default(''),
  R2_SECRET_ACCESS_KEY: z.string().default(''),
  R2_BUCKET: z.string().default('self-library'),
  R2_ENDPOINT: z.string().optional(),
  SIGNED_URL_TTL_SECONDS: z.coerce.number().default(3600),

  // LLM
  LLM_PROVIDER: z.string().default('hybrid'),
  ANTHROPIC_API_KEY: z.string().default(''),
  LLM_MODEL_CHAT: z.string().default('claude-sonnet-4-20250514'),
  LLM_MODEL_FAST: z.string().default('claude-haiku-4-20250514'),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  OLLAMA_BASE_URL: z.string().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().default('llama3.1'),
  OLLAMA_EMBED_MODEL: z.string().default('nomic-embed-text'),

  // Embeddings
  EMBEDDING_PROVIDER: z.string().default('openai'),
  EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
  EMBEDDING_DIM: z.coerce.number().default(768),
  EMBEDDING_API_KEY: z.string().default(''),

  // OCR
  OCR_PROVIDER: z.string().default('tesseract'),
  OCR_LANGS: z.string().default('hin,mar,kan,eng'),

  // ClamAV
  CLAMAV_ENABLED: z
    .string()
    .optional()
    .transform((val) => val === 'true' || val === '1'),
  CLAMAV_HOST: z.string().default('localhost:3310'),

  // Retrieval
  RELEVANCE_MIN_SCORE: z.coerce.number().default(0.25),

  // File limits
  MAX_FILE_MB: z.coerce.number().default(20),
  MAX_PAGES_PER_FILE: z.coerce.number().default(100),

  // Sentry
  SENTRY_DSN: z.string().default(''),

  // Turnstile
  TURNSTILE_SECRET: z.string().default(''),

  // Kill switch
  KILL_SWITCH_AI: z
    .string()
    .optional()
    .transform((val) => val === 'true' || val === '1'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  throw new Error('Environment validation failed');
}

const raw = parsed.data;

export const appConfig = {
  nodeEnv: raw.NODE_ENV,
  port: raw.PORT,
  appOrigin: raw.APP_ORIGIN,
  apiOrigin: raw.API_ORIGIN,
  cookieDomain: raw.COOKIE_DOMAIN,

  mongoUri: raw.MONGODB_URI,
  mongoDb: raw.MONGODB_DB,

  authSecret: raw.AUTH_SECRET,

  googleClientId: raw.GOOGLE_CLIENT_ID,
  googleClientSecret: raw.GOOGLE_CLIENT_SECRET,

  githubClientId: raw.GITHUB_CLIENT_ID,
  githubClientSecret: raw.GITHUB_CLIENT_SECRET,

  emailProviderApiKey: raw.EMAIL_PROVIDER_API_KEY,
  emailFrom: raw.EMAIL_FROM,

  r2AccountId: raw.R2_ACCOUNT_ID,
  r2AccessKeyId: raw.R2_ACCESS_KEY_ID,
  r2SecretAccessKey: raw.R2_SECRET_ACCESS_KEY,
  r2Bucket: raw.R2_BUCKET,
  r2Endpoint: raw.R2_ENDPOINT,
  signedUrlTtlSeconds: raw.SIGNED_URL_TTL_SECONDS,

  llmProvider: raw.LLM_PROVIDER,
  anthropicApiKey: raw.ANTHROPIC_API_KEY,
  llmModelChat: raw.LLM_MODEL_CHAT,
  llmModelFast: raw.LLM_MODEL_FAST,
  geminiApiKey: raw.GEMINI_API_KEY,
  geminiModel: raw.GEMINI_MODEL,
  ollamaBaseUrl: raw.OLLAMA_BASE_URL,
  ollamaModel: raw.OLLAMA_MODEL,
  ollamaEmbedModel: raw.OLLAMA_EMBED_MODEL,

  embeddingProvider: raw.EMBEDDING_PROVIDER,
  embeddingModel: raw.EMBEDDING_MODEL,
  embeddingDim: raw.EMBEDDING_DIM,
  embeddingApiKey: raw.EMBEDDING_API_KEY,

  ocrProvider: raw.OCR_PROVIDER,
  ocrLangs: raw.OCR_LANGS,

  clamavEnabled: raw.CLAMAV_ENABLED ?? false,
  clamavHost: raw.CLAMAV_HOST,

  relevanceMinScore: raw.RELEVANCE_MIN_SCORE,

  maxFileMb: raw.MAX_FILE_MB,
  maxPagesPerFile: raw.MAX_PAGES_PER_FILE,

  sentryDsn: raw.SENTRY_DSN,
  turnstileSecret: raw.TURNSTILE_SECRET,

  killSwitchAi: raw.KILL_SWITCH_AI ?? false,

  isProd: (): boolean => raw.NODE_ENV === 'production',
} as const;
