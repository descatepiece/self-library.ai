export type LanguageCode =
  | 'hinglish'
  | 'en'
  | 'hi'
  | 'mr'
  | 'kn'
  | 'ta'
  | 'te'
  | 'bn'
  | 'gu';

export type AnswerStyle = 'short' | 'detailed' | 'simple' | 'exam-points';

export type DocumentStatus =
  | 'uploaded'
  | 'scanning'
  | 'processing'
  | 'ready'
  | 'failed'
  | 'rejected';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  preferredLanguage: LanguageCode;
  plan: 'free' | 'compatible' | 'max' | 'pro';
  isMinor: boolean;
  guardianConsentAt?: string;
  createdAt: string;
}

export interface Library {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  documentCount: number;
  totalSizeBytes: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudyDocument {
  id: string;
  libraryId: string;
  ownerId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  sha256: string;
  status: DocumentStatus;
  errorMessage?: string;
  detectedLanguage?: string;
  pageCount?: number;
  createdAt: string;
  updatedAt: string;
  extractedSnippet?: string;
}

export interface Citation {
  chunkId: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  snippet: string;
  score?: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  language?: LanguageCode;
  citations: Citation[];
  grounded: boolean;
  isRefusal?: boolean;
  feedback?: -1 | 0 | 1 | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  ownerId: string;
  libraryId?: string;
  title: string;
  mode: 'strict' | 'extended';
  answerStyle: AnswerStyle;
  language: LanguageCode;
  createdAt: string;
}

export interface TestQuestion {
  id: string;
  testId: string;
  position: number;
  type: 'mcq' | 'true_false' | 'fill_blank' | 'short' | 'long';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  sourceChunkIds: string[];
  sourceDocName?: string;
  sourcePage?: number;
}

export interface MockTest {
  id: string;
  ownerId: string;
  libraryId: string;
  libraryName: string;
  title: string;
  language: LanguageCode;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimitSeconds?: number;
  questions: TestQuestion[];
  createdAt: string;
}

export interface TestAttempt {
  id: string;
  testId: string;
  testTitle: string;
  libraryId: string;
  ownerId: string;
  startedAt: string;
  submittedAt?: string;
  score: number;
  maxScore: number;
  selectedAnswers: Record<string, number>;
  weakTopics: string[];
}

export type NotesKind =
  | 'notes'
  | 'summary'
  | 'flashcards'
  | 'formula_sheet'
  | 'qa_sheet';

export interface GeneratedNotes {
  id: string;
  ownerId: string;
  libraryId: string;
  libraryName: string;
  kind: NotesKind;
  language: LanguageCode;
  title: string;
  contentMd: string;
  exportKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UsageQuota {
  dailyQuestionsUsed: number;
  dailyQuestionsMax: number;
  monthlyTestsUsed: number;
  monthlyTestsMax: number;
  storageUsedBytes: number;
  storageMaxBytes: number;
  ocrPagesUsed: number;
  ocrPagesMax: number;
}
