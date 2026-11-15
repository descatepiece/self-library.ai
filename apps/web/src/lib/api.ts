import {
  Library,
  StudyDocument,
  MockTest,
  TestQuestion,
  TestAttempt,
  GeneratedNotes,
  UsageQuota,
  LanguageCode,
} from '../types';
import { liveApi } from './api.live';
import { isLiveApi } from './http';

export { API_BASE_URL, isLiveApi } from './http';

// Default initial state for local persistent fallback when backend is offline
const ALLOWED_EXTENSIONS = ['.pdf', '.pptx', '.docx', '.txt', '.md', '.jpg', '.jpeg', '.png', '.webp'];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB from PRD F2

const STORAGE_KEYS = {
  USER: 'selflib_user',
  LIBRARIES: 'selflib_libraries',
  DOCUMENTS: 'selflib_documents',
  CONVERSATIONS: 'selflib_conversations',
  MESSAGES: 'selflib_messages',
  TESTS: 'selflib_tests',
  ATTEMPTS: 'selflib_attempts',
  NOTES: 'selflib_notes',
  QUOTA: 'selflib_quota',
};

// Clean up any stale legacy mock seeds or hardcoded questions/notes from browser localStorage
if (typeof window !== 'undefined') {
  try {
    const legacyKeys = [
      'selflib_tests',
      'selflib_notes',
      'selflib_attempts',
      'selflib_libraries',
      'selflib_documents',
    ];
    legacyKeys.forEach((k) => {
      const val = localStorage.getItem(k);
      if (
        val &&
        (val.includes('Hooke') ||
          val.includes('Poisson') ||
          val.includes('test-1') ||
          val.includes('note-1') ||
          val.includes('Elasticity & Material Moduli') ||
          val.includes('Physics Semester 3') ||
          val.includes('lib-1') ||
          val.includes('UPSC Modern History'))
      ) {
        localStorage.removeItem(k);
      }
    });
  } catch {
    // ignore
  }
}

// Initial Seed Data aligned strictly with PRD.md / PROMPTS.md
const INITIAL_LIBRARIES: Library[] = [];

const INITIAL_DOCS: StudyDocument[] = [];

const INITIAL_TESTS: MockTest[] = [];

const INITIAL_ATTEMPTS: TestAttempt[] = [];

const INITIAL_QUOTA: UsageQuota = {
  dailyQuestionsUsed: 6,
  dailyQuestionsMax: 30,
  monthlyTestsUsed: 1,
  monthlyTestsMax: 5,
  storageUsedBytes: 11620000,
  storageMaxBytes: 104857600, // 100 MB free tier
  ocrPagesUsed: 1,
  ocrPagesMax: 50,
};

// Safe LocalStorage helpers
function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.warn(`[self-library] Corrupt localStorage for "${key}", resetting to default.`, e);
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`LocalStorage write failed for ${key}`, e);
  }
}

const localApi = {
  // --- LIBRARIES (TRD: /v1/libraries) ---
  async getLibraries(): Promise<Library[]> {
    return loadFromStorage<Library[]>(STORAGE_KEYS.LIBRARIES, INITIAL_LIBRARIES);
  },

  async createLibrary(name: string, description?: string): Promise<Library> {
    const list = await this.getLibraries();
    const newLib: Library = {
      id: `lib-${Date.now()}`,
      ownerId: 'user-default',
      name: name.trim(),
      description: description?.trim() || '',
      documentCount: 0,
      totalSizeBytes: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newLib, ...list];
    saveToStorage(STORAGE_KEYS.LIBRARIES, updated);
    return newLib;
  },

  async deleteLibrary(id: string): Promise<void> {
    const list = await this.getLibraries();
    const filtered = list.filter((l) => l.id !== id);
    saveToStorage(STORAGE_KEYS.LIBRARIES, filtered);

    // Also remove associated docs
    const docs = await this.getDocuments();
    const remainingDocs = docs.filter((d) => d.libraryId !== id);
    saveToStorage(STORAGE_KEYS.DOCUMENTS, remainingDocs);
  },

  // --- DOCUMENTS (TRD: /v1/uploads, /v1/documents) ---
  async getDocuments(libraryId?: string): Promise<StudyDocument[]> {
    const docs = loadFromStorage<StudyDocument[]>(STORAGE_KEYS.DOCUMENTS, INITIAL_DOCS);
    if (libraryId) {
      return docs.filter((d) => d.libraryId === libraryId);
    }
    return docs;
  },

  async uploadDocument(
    libraryId: string,
    file: { name: string; size: number; type: string }
  ): Promise<StudyDocument> {
    // 1. File type validation (defense in depth; mirrors UploadDropzone)
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new Error(`"${file.name}" is in an unsupported format. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}.`);
    }

    // 2. File size validation (PRD F2: 20 MB per file)
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`"${file.name}" exceeds the 20 MB file-size limit.`);
    }

    const docs = await this.getDocuments();

    // 3. Duplicate detection (PRD F2): same filename within the same library is a duplicate
    const isDuplicate = docs.some(
      (d) => d.libraryId === libraryId && d.filename.toLowerCase() === file.name.trim().toLowerCase()
    );
    if (isDuplicate) {
      throw new Error(`"${file.name}" already exists in this library. Duplicate uploads are not allowed.`);
    }

    const newDoc: StudyDocument = {
      id: `doc-${Date.now()}`,
      libraryId,
      ownerId: 'user-default',
      filename: file.name.trim(),
      mimeType: file.type || 'application/pdf',
      sizeBytes: file.size,
      storageKey: `s3_enc_${Math.random().toString(36).substring(2, 10)}`,
      sha256: `sha256_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      status: 'uploaded',
      detectedLanguage: 'en',
      pageCount: Math.max(1, Math.round(file.size / 150000)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveToStorage(STORAGE_KEYS.DOCUMENTS, [newDoc, ...docs]);

    // Update library document count and size
    const libs = await this.getLibraries();
    const updatedLibs = libs.map((l) => {
      if (l.id === libraryId) {
        return {
          ...l,
          documentCount: l.documentCount + 1,
          totalSizeBytes: l.totalSizeBytes + file.size,
          updatedAt: new Date().toISOString(),
        };
      }
      return l;
    });
    saveToStorage(STORAGE_KEYS.LIBRARIES, updatedLibs);

    return newDoc;
  },

  async updateDocumentStatus(
    id: string,
    status: StudyDocument['status'],
    errorMessage?: string,
    extractedSnippet?: string
  ): Promise<StudyDocument> {
    const docs = await this.getDocuments();
    let updatedDoc: StudyDocument | null = null;
    const updated = docs.map((d) => {
      if (d.id === id) {
        updatedDoc = {
          ...d,
          status,
          errorMessage,
          extractedSnippet: extractedSnippet || d.extractedSnippet,
          updatedAt: new Date().toISOString(),
        };
        return updatedDoc;
      }
      return d;
    });
    saveToStorage(STORAGE_KEYS.DOCUMENTS, updated);
    return updatedDoc!;
  },

  async deleteDocument(id: string): Promise<void> {
    const docs = await this.getDocuments();
    const target = docs.find((d) => d.id === id);
    const filtered = docs.filter((d) => d.id !== id);
    saveToStorage(STORAGE_KEYS.DOCUMENTS, filtered);

    if (target) {
      const libs = await this.getLibraries();
      const updatedLibs = libs.map((l) => {
        if (l.id === target.libraryId) {
          return {
            ...l,
            documentCount: Math.max(0, l.documentCount - 1),
            totalSizeBytes: Math.max(0, l.totalSizeBytes - target.sizeBytes),
            updatedAt: new Date().toISOString(),
          };
        }
        return l;
      });
      saveToStorage(STORAGE_KEYS.LIBRARIES, updatedLibs);
    }
  },

  // --- MOCK TESTS (TRD: /v1/tests, /v1/tests/{id}/attempts) ---
  async getMockTests(libraryId?: string): Promise<MockTest[]> {
    const tests = loadFromStorage<MockTest[]>(STORAGE_KEYS.TESTS, INITIAL_TESTS);
    const cleanTests = tests.filter(
      (t) =>
        t.id !== 'test-1' &&
        !JSON.stringify(t).includes('Hooke') &&
        !JSON.stringify(t).includes('Poisson') &&
        !t.title?.includes('Elasticity & Material')
    );
    if (cleanTests.length !== tests.length) {
      saveToStorage(STORAGE_KEYS.TESTS, cleanTests);
    }
    if (libraryId) {
      return cleanTests.filter((t) => t.libraryId === libraryId);
    }
    return cleanTests;
  },

  async getMockTest(id: string): Promise<MockTest | null> {
    const tests = await this.getMockTests();
    return tests.find((t) => t.id === id) || null;
  },

  async createMockTest(params: {
    libraryId: string;
    libraryName: string;
    title: string;
    questionCount: number;
    difficulty: 'easy' | 'medium' | 'hard';
    timeLimitSeconds?: number;
    language: LanguageCode;
  }): Promise<MockTest> {
    const tests = await this.getMockTests();
    const newTest: MockTest = {
      id: `test-${Date.now()}`,
      ownerId: 'user-default',
      libraryId: params.libraryId,
      libraryName: params.libraryName,
      title: params.title.trim() || 'Custom Subject Mock Test',
      language: params.language,
      difficulty: params.difficulty,
      timeLimitSeconds: params.timeLimitSeconds,
      questions: [],
      createdAt: new Date().toISOString(),
    };

    saveToStorage(STORAGE_KEYS.TESTS, [newTest, ...tests]);
    return newTest;
  },

  async getAttempts(): Promise<TestAttempt[]> {
    const atts = loadFromStorage<TestAttempt[]>(STORAGE_KEYS.ATTEMPTS, INITIAL_ATTEMPTS);
    const cleanAtts = atts.filter(
      (a) => a.id !== 'att-1' && a.testId !== 'test-1' && !a.testTitle?.includes('Elasticity')
    );
    if (cleanAtts.length !== atts.length) {
      saveToStorage(STORAGE_KEYS.ATTEMPTS, cleanAtts);
    }
    return cleanAtts;
  },

  async submitAttempt(attempt: Omit<TestAttempt, 'id'>): Promise<TestAttempt> {
    const list = await this.getAttempts();
    const newAttempt: TestAttempt = {
      ...attempt,
      id: `att-${Date.now()}`,
    };
    saveToStorage(STORAGE_KEYS.ATTEMPTS, [newAttempt, ...list]);
    return newAttempt;
  },

  // --- REVISION NOTES STUDIO (TRD: /v1/notes) ---
  async getNotes(libraryId?: string): Promise<GeneratedNotes[]> {
    const notes = loadFromStorage<GeneratedNotes[]>(STORAGE_KEYS.NOTES, []);
    const cleanNotes = notes.filter(
      (n) =>
        n.id !== 'note-1' &&
        !n.contentMd?.includes("Hooke's Law") &&
        !n.contentMd?.includes('Poisson') &&
        !n.title?.includes('Hooke')
    );
    if (cleanNotes.length !== notes.length) {
      saveToStorage(STORAGE_KEYS.NOTES, cleanNotes);
    }
    if (libraryId) {
      return cleanNotes.filter((n) => n.libraryId === libraryId);
    }
    return cleanNotes;
  },

  async saveNotes(note: Omit<GeneratedNotes, 'id' | 'createdAt' | 'updatedAt'>): Promise<GeneratedNotes> {
    const list = await this.getNotes();
    const newNote: GeneratedNotes = {
      ...note,
      id: `note-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveToStorage(STORAGE_KEYS.NOTES, [newNote, ...list]);
    return newNote;
  },

  async updateNotes(id: string, contentMd: string, title?: string): Promise<GeneratedNotes> {
    const list = await this.getNotes();
    let updated: GeneratedNotes | null = null;
    const modified = list.map((n) => {
      if (n.id === id) {
        updated = {
          ...n,
          title: title || n.title,
          contentMd,
          updatedAt: new Date().toISOString(),
        };
        return updated;
      }
      return n;
    });
    saveToStorage(STORAGE_KEYS.NOTES, modified);
    return updated!;
  },

  async deleteNotes(id: string): Promise<void> {
    const list = await this.getNotes();
    saveToStorage(
      STORAGE_KEYS.NOTES,
      list.filter((n) => n.id !== id)
    );
  },

  // --- USAGE QUOTA & PROFILE ---
  async getQuota(): Promise<UsageQuota> {
    return loadFromStorage<UsageQuota>(STORAGE_KEYS.QUOTA, INITIAL_QUOTA);
  },

  async deleteUserData(): Promise<void> {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  },
};

export const api = {
  getLibraries: () => (isLiveApi() ? liveApi.getLibraries() : localApi.getLibraries()),
  createLibrary: (name: string, description?: string) =>
    isLiveApi() ? liveApi.createLibrary(name, description) : localApi.createLibrary(name, description),
  deleteLibrary: (id: string) => (isLiveApi() ? liveApi.deleteLibrary(id) : localApi.deleteLibrary(id)),
  getDocuments: (libraryId?: string) =>
    isLiveApi() ? liveApi.getDocuments(libraryId) : localApi.getDocuments(libraryId),
  uploadDocument: (libraryId: string, file: File | { name: string; size: number; type: string }) => {
    if (isLiveApi()) {
      if (!(file instanceof File)) {
        throw new Error('A File object is required when uploading to the API');
      }
      return liveApi.uploadDocument(libraryId, file);
    }
    return localApi.uploadDocument(libraryId, file);
  },
  updateDocumentStatus: localApi.updateDocumentStatus.bind(localApi),
  getDocumentStatus: (id: string) => liveApi.getDocumentStatus(id),
  pollDocumentStatus: liveApi.pollDocumentStatus.bind(liveApi),
  retryDocument: (id: string) => liveApi.retryDocument(id),
  deleteDocument: (id: string) => (isLiveApi() ? liveApi.deleteDocument(id) : localApi.deleteDocument(id)),
  getMockTests: (libraryId?: string) =>
    isLiveApi() ? liveApi.getMockTests(libraryId) : localApi.getMockTests(libraryId),
  getMockTest: (id: string) =>
    isLiveApi() ? liveApi.getMockTest(id) : localApi.getMockTest(id),
  createMockTest: (params: any) =>
    isLiveApi() ? liveApi.createMockTest(params) : localApi.createMockTest(params),
  getAttempts: () =>
    isLiveApi() ? liveApi.getAttempts() : localApi.getAttempts(),
  submitAttempt: (attempt: any) =>
    isLiveApi() ? liveApi.submitAttempt(attempt) : localApi.submitAttempt(attempt),
  getNotes: (libraryId?: string) =>
    isLiveApi() ? liveApi.getNotes(libraryId) : localApi.getNotes(libraryId),
  generateNotes: (params: any) =>
    isLiveApi() ? liveApi.generateNotes(params) : localApi.saveNotes(params),
  saveNotes: (note: any) =>
    isLiveApi() ? liveApi.saveNotes(note) : localApi.saveNotes(note),
  updateNotes: (id: string, contentMd: string, title?: string) =>
    isLiveApi() ? liveApi.updateNotes(id, contentMd, title) : localApi.updateNotes(id, contentMd, title),
  deleteNotes: (id: string) =>
    isLiveApi() ? liveApi.deleteNotes(id) : localApi.deleteNotes(id),
  getQuota: localApi.getQuota.bind(localApi),
  deleteUserData: async () => {
    if (isLiveApi()) {
      try {
        await liveApi.signOut();
      } catch {
        // still wipe local copies
      }
    }
    return localApi.deleteUserData();
  },
  getMe: () => liveApi.getMe(),
  signIn: (email: string, password: string) => liveApi.signIn(email, password),
  signInWithGoogle: (idToken: string) => liveApi.signInWithGoogle(idToken),
  signUp: liveApi.signUp.bind(liveApi),
  signOut: () => liveApi.signOut(),
  updateProfile: liveApi.updateProfile.bind(liveApi),
};
