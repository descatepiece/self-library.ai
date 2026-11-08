// src/lib/plans.ts
// Plan limits configuration — 3-Tier Model: Free, Compatible, and Max

export interface PlanLimits {
  maxFileMb: number;
  maxPagesPerFile: number;
  maxFilesPerLibrary: number;
  maxLibraries: number;
  maxQuestionsPerDay: number;
  maxTestsPerMonth: number;
  maxOcrPagesPerMonth: number;
}

export interface PlanCatalogItem {
  id: 'free' | 'compatible' | 'max';
  name: string;
  badge?: string;
  originalMonthlyInr?: number;
  priceMonthlyInr: number;
  originalYearlyInr?: number;
  priceYearlyInr: number;
  festiveDiscountPercent?: number;
  storageMb: number;
  storageDisplay: string;
  limits: PlanLimits;
  features: string[];
}

export const FESTIVE_CONFIG = {
  enabled: true, // Can be set to false anytime after the festival to return to normal
  name: 'Diwali & Festive Dhamaka',
  badge: '🪔 Festive 50% OFF',
  promoCode: 'DIWALI50',
  discountPercent: 50,
  bannerText: '🪔 Diwali Study Dhamaka: Flat 50% OFF on all Semester & Aspirant Passes! Auto-applied at checkout.',
};

function planEnvInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (raw !== undefined) return parseInt(raw, 10);
  return fallback;
}

export const FREE_PLAN: PlanLimits = {
  maxFileMb: planEnvInt('QUOTA_MAX_FILE_MB', 20),
  maxPagesPerFile: planEnvInt('QUOTA_MAX_PAGES_PER_FILE', 100),
  maxFilesPerLibrary: planEnvInt('QUOTA_MAX_FILES_PER_LIBRARY', 10),
  maxLibraries: planEnvInt('QUOTA_MAX_LIBRARIES', 3),
  maxQuestionsPerDay: planEnvInt('QUOTA_MAX_QUESTIONS_PER_DAY', 30),
  maxTestsPerMonth: planEnvInt('QUOTA_MAX_TESTS_PER_MONTH', 5),
  maxOcrPagesPerMonth: planEnvInt('QUOTA_MAX_OCR_PAGES_PER_MONTH', 50),
};

export const COMPATIBLE_PLAN: PlanLimits = {
  maxFileMb: planEnvInt('COMPATIBLE_MAX_FILE_MB', 50),
  maxPagesPerFile: planEnvInt('COMPATIBLE_MAX_PAGES_PER_FILE', 300),
  maxFilesPerLibrary: planEnvInt('COMPATIBLE_MAX_FILES_PER_LIBRARY', 50),
  maxLibraries: planEnvInt('COMPATIBLE_MAX_LIBRARIES', 15),
  maxQuestionsPerDay: planEnvInt('COMPATIBLE_MAX_QUESTIONS_PER_DAY', 150),
  maxTestsPerMonth: planEnvInt('COMPATIBLE_MAX_TESTS_PER_MONTH', 30),
  maxOcrPagesPerMonth: planEnvInt('COMPATIBLE_MAX_OCR_PAGES_PER_MONTH', 300),
};

export const MAX_PLAN: PlanLimits = {
  maxFileMb: planEnvInt('MAX_MAX_FILE_MB', 100),
  maxPagesPerFile: planEnvInt('MAX_MAX_PAGES_PER_FILE', 800),
  maxFilesPerLibrary: planEnvInt('MAX_MAX_FILES_PER_LIBRARY', 200),
  maxLibraries: planEnvInt('MAX_MAX_LIBRARIES', 50),
  maxQuestionsPerDay: planEnvInt('MAX_MAX_QUESTIONS_PER_DAY', 500),
  maxTestsPerMonth: planEnvInt('MAX_MAX_TESTS_PER_MONTH', 100),
  maxOcrPagesPerMonth: planEnvInt('MAX_MAX_OCR_PAGES_PER_MONTH', 1000),
};

// Backward compatibility alias for existing 'pro'
export const PRO_PLAN = COMPATIBLE_PLAN;

export type PlanType = 'free' | 'compatible' | 'max' | 'pro';

export function getPlanLimits(plan: PlanType): PlanLimits {
  switch (plan) {
    case 'max':
      return MAX_PLAN;
    case 'compatible':
    case 'pro':
      return COMPATIBLE_PLAN;
    case 'free':
    default:
      return FREE_PLAN;
  }
}

export function getPlanStorageBytes(plan: PlanType): number {
  switch (plan) {
    case 'max':
      return 10 * 1024 * 1024 * 1024; // 10 GB
    case 'compatible':
    case 'pro':
      return 2 * 1024 * 1024 * 1024; // 2 GB
    case 'free':
    default:
      return 100 * 1024 * 1024; // 100 MB
  }
}

export const PLAN_CATALOG: PlanCatalogItem[] = [
  {
    id: 'free',
    name: 'Free Student',
    badge: 'Starter',
    originalMonthlyInr: 0,
    priceMonthlyInr: 0,
    originalYearlyInr: 0,
    priceYearlyInr: 0,
    storageMb: 100,
    storageDisplay: '100 MB',
    limits: FREE_PLAN,
    features: [
      '3 Study Libraries',
      '100 MB Private Vector Storage',
      '30 Grounded Questions / day',
      '5 Auto-Scored Mock Tests / month',
      '50 OCR Pages / month',
      'Standard Ingestion & Search',
    ],
  },
  {
    id: 'compatible',
    name: 'Compatible Plus',
    badge: FESTIVE_CONFIG.enabled ? '🪔 50% Diwali Off' : 'Most Popular',
    originalMonthlyInr: 299,
    priceMonthlyInr: 149,
    originalYearlyInr: 1999,
    priceYearlyInr: 999,
    festiveDiscountPercent: 50,
    storageMb: 2048,
    storageDisplay: '2 GB (~50 Textbooks)',
    limits: COMPATIBLE_PLAN,
    features: [
      '15 Study Libraries',
      '2 GB High-Speed Vector Storage',
      '150 Grounded Questions / day',
      '30 Mock Tests / month with Weak-Topic Analysis',
      '300 OCR Pages / month for Handwritten Notes',
      'Priority Background Ingestion',
      'Multi-Language Hinglish / Hindi / Kannada Support',
    ],
  },
  {
    id: 'max',
    name: 'Max Scholar',
    badge: FESTIVE_CONFIG.enabled ? '🪔 50% Diwali Off' : 'UPSC / GATE / Aspirant Pass',
    originalMonthlyInr: 699,
    priceMonthlyInr: 349,
    originalYearlyInr: 4999,
    priceYearlyInr: 2499,
    festiveDiscountPercent: 50,
    storageMb: 10240,
    storageDisplay: '10 GB (Full Syllabi)',
    limits: MAX_PLAN,
    features: [
      '50 Study Libraries (Full Multi-Year Syllabus)',
      '10 GB High-Speed Vector Storage',
      '500 Questions / day (Sub-2s TTFT)',
      '100 Mock Tests / month with In-Depth Rubric Grading',
      '1,000 OCR Pages / month for Scanned Documents',
      'Priority Gemini 1.5 Pro / High-Reasoning AI',
      'Watermark-Free Clean PDF & DOCX Export Generator',
    ],
  },
];
