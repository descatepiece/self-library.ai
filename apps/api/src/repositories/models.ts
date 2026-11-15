import { ObjectId } from 'mongodb';
import { DocumentStatus } from '../schemas/documents.schema';

export interface UserDoc {
  email: string;
  passwordHash?: string;
  googleId?: string;
  githubId?: string;
  microsoftId?: string;
  name: string;
  preferredLanguage: string;
  plan: 'free' | 'compatible' | 'max' | 'pro';
  isMinor: boolean;
  guardianConsentAt?: Date;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface LibraryDoc {
  ownerId: string;
  name: string;
  description?: string;
  documentCount: number;
  totalSizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentDoc {
  ownerId: string;
  libraryId: ObjectId;
  filename: string;
  mime: string;
  sizeBytes: number;
  storageKey: string;
  sha256: string;
  status: DocumentStatus | 'deleted';
  errorCode?: string;
  pageCount?: number;
  detectedLanguage?: string;
  progress?: number;
  extractedSnippet?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChunkDoc {
  ownerId: string;
  libraryId: ObjectId;
  documentId: ObjectId;
  chunkIndex: number;
  page: number;
  heading?: string;
  text: string;
  tokenCount: number;
  language?: string;
  embedding: number[];
  embeddingModel: string;
  createdAt: Date;
}

export type JobType = 'ingest' | 'notes' | 'test' | 'export' | 'delete';
export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed';

export interface JobDoc {
  ownerId: string;
  type: JobType;
  status: JobStatus;
  documentId?: ObjectId;
  libraryId?: ObjectId;
  attempts: number;
  maxAttempts: number;
  leaseUntil?: Date;
  workerId?: string;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLogDoc {
  ownerId: string;
  action: 'signup' | 'login' | 'logout' | 'logout_all' | 'otp_request' | 'delete_file' | 'export' | 'delete_account';
  ipHash: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface OtpDoc {
  email: string;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  createdAt: Date;
}

export interface ConversationDoc {
  ownerId: string;
  libraryId: ObjectId;
  title: string;
  mode: 'strict' | 'extended';
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageCitation {
  chunkId: string;
  documentId: string;
  documentName?: string;
  page?: number;
  pageNumber?: number;
  snippet: string;
}

export interface MessageDoc {
  ownerId: string;
  conversationId: ObjectId;
  role: 'user' | 'assistant';
  content: string;
  language: string;
  citations: MessageCitation[];
  grounded: boolean;
  feedback?: 'like' | 'dislike';
  createdAt: Date;
}

export interface UsageEventDoc {
  ownerId: string;
  kind: 'chat' | 'embed' | 'ocr' | 'test_gen' | 'notes_gen';
  inputTokens?: number;
  outputTokens?: number;
  ocrPages?: number;
  costMicroUsd?: number;
  createdAt: Date;
}

export interface TestQuestionDoc {
  id: string;
  type: 'mcq' | 'short' | 'long';
  question: string;
  options?: string[];
  correctIndex?: number;
  answer?: string;
  rubric?: string;
  explanation?: string;
  topic?: string;
  sourceChunkIds: string[];
}

export interface TestDoc {
  ownerId: string;
  libraryId: ObjectId;
  title: string;
  language: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimitSeconds: number;
  questions: TestQuestionDoc[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TestAttemptAnswerDoc {
  questionId: string;
  response?: string;
  chosenIndex?: number;
  score?: number;
  feedback?: string;
}

export interface TestAttemptDoc {
  ownerId: string;
  testId: ObjectId;
  libraryId: ObjectId;
  startedAt: Date;
  submittedAt?: Date;
  score?: number;
  maxScore: number;
  status: 'in_progress' | 'submitted';
  answers: TestAttemptAnswerDoc[];
  createdAt: Date;
  updatedAt: Date;
}

export interface GeneratedNoteDoc {
  ownerId: string;
  libraryId: ObjectId;
  kind: 'summary' | 'detailed' | 'notes' | 'flashcards' | 'formula_sheet' | 'qa_sheet' | 'outline';
  language: string;
  title: string;
  contentMd: string;
  exportKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentDoc {
  _id?: ObjectId;
  ownerId: string;
  orderId: string;
  paymentId: string;
  planId: 'compatible' | 'max';
  billingCycle: 'monthly' | 'yearly';
  amountPaise: number;
  amountInr: number;
  currency: string;
  discountAppliedInr?: number;
  promoCode?: string;
  paymentMethod: string;
  status: 'completed' | 'failed' | 'refunded';
  receiptNumber: string;
  createdAt: Date;
}


