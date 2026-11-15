import {
  GeneratedNotes,
  LanguageCode,
  Library,
  MockTest,
  NotesKind,
  StudyDocument,
  TestAttempt,
  UserProfile,
} from '../types';
import { apiFetch } from './http';

const MIME_BY_EXT: Record<string, StudyDocument['mimeType']> = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  md: 'text/markdown',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function inferMime(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

async function sha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function mapLang(value: string | undefined): LanguageCode {
  const allowed: LanguageCode[] = ['hinglish', 'en', 'hi', 'mr', 'kn', 'ta', 'te', 'bn', 'gu'];
  if (value && allowed.includes(value as LanguageCode)) return value as LanguageCode;
  const mapped: Record<string, LanguageCode> = {
    english: 'en',
    hindi: 'hi',
    marathi: 'mr',
    kannada: 'kn',
  };
  return (value && mapped[value]) || 'hinglish';
}

function mapUser(raw: any): UserProfile {
  return {
    id: raw.id || raw._id,
    email: raw.email,
    displayName: raw.displayName || raw.name || raw.email,
    preferredLanguage: mapLang(raw.preferredLanguage),
    plan: (['compatible', 'max', 'pro'].includes(raw.plan) ? raw.plan : 'free') as any,
    isMinor: Boolean(raw.isMinor),
    guardianConsentAt: raw.guardianConsentAt,
    createdAt: raw.createdAt,
  };
}

function mapLibrary(raw: any): Library {
  return {
    id: raw.id || raw._id,
    ownerId: raw.ownerId,
    name: raw.name,
    description: raw.description || '',
    documentCount: raw.documentCount ?? 0,
    totalSizeBytes: raw.totalSizeBytes ?? 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt || raw.createdAt,
  };
}

function mapDocument(raw: any): StudyDocument {
  return {
    id: raw.id || raw._id,
    libraryId: raw.libraryId,
    ownerId: raw.ownerId,
    filename: raw.filename,
    mimeType: raw.mimeType || raw.mime,
    sizeBytes: raw.sizeBytes,
    storageKey: raw.storageKey,
    sha256: raw.sha256,
    status: raw.status,
    errorMessage: raw.errorMessage || raw.errorCode,
    detectedLanguage: raw.detectedLanguage,
    pageCount: raw.pageCount,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt || raw.createdAt,
    extractedSnippet: raw.extractedSnippet,
  };
}

function mapTest(raw: any): MockTest {
  return {
    id: raw.id || raw._id,
    ownerId: raw.ownerId,
    libraryId: raw.libraryId,
    libraryName: raw.libraryName || 'My Library',
    title: raw.title,
    language: (raw.language as LanguageCode) || 'hinglish',
    difficulty: raw.difficulty || 'medium',
    timeLimitSeconds: raw.timeLimitSeconds,
    questions: (raw.questions || []).map((q: any, idx: number) => ({
      id: q.id || `q-${idx}`,
      testId: raw.id || raw._id,
      position: idx + 1,
      type: q.type || 'mcq',
      question: q.question,
      options: q.options || [],
      correctIndex: q.correctIndex ?? 0,
      explanation: q.explanation || '',
      topic: q.topic || 'General',
      sourceChunkIds: q.sourceChunkIds || [],
      sourceDocName: q.sourceDocName,
      sourcePage: q.sourcePage,
    })),
    createdAt: raw.createdAt,
  };
}

function mapAttempt(raw: any): TestAttempt {
  const selectedAnswers: Record<string, number> = {};
  if (Array.isArray(raw.answers)) {
    for (const a of raw.answers) {
      if (a.chosenIndex !== undefined) {
        selectedAnswers[a.questionId] = a.chosenIndex;
      }
    }
  } else if (raw.selectedAnswers) {
    Object.assign(selectedAnswers, raw.selectedAnswers);
  }

  return {
    id: raw.id || raw._id,
    testId: raw.testId,
    testTitle: raw.testTitle || 'Diagnostic Mock Test',
    libraryId: raw.libraryId,
    ownerId: raw.ownerId,
    startedAt: raw.startedAt,
    submittedAt: raw.submittedAt,
    score: raw.score ?? 0,
    maxScore: raw.maxScore ?? 0,
    selectedAnswers,
    weakTopics: raw.weakTopics || [],
  };
}

function mapNote(raw: any): GeneratedNotes {
  return {
    id: raw.id || raw._id,
    ownerId: raw.ownerId,
    libraryId: raw.libraryId,
    libraryName: raw.libraryName || 'My Library',
    kind: (raw.kind as NotesKind) || 'notes',
    language: (raw.language as LanguageCode) || 'hinglish',
    title: raw.title,
    contentMd: raw.contentMd || '',
    exportKey: raw.exportKey,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt || raw.createdAt,
  };
}

export const liveApi = {
  async getMe(): Promise<UserProfile> {
    return mapUser(await apiFetch('/v1/me'));
  },

  async signIn(email: string, password: string): Promise<UserProfile> {
    const res = await apiFetch<{ user: UserProfile }>('/v1/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return mapUser(res.user);
  },

  async signInWithGoogle(idToken: string): Promise<UserProfile> {
    const res = await apiFetch<{ user: UserProfile }>('/v1/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    return mapUser(res.user);
  },

  async signUp(input: {
    email: string;
    name: string;
    password: string;
    isMinor: boolean;
    guardianConsent?: boolean;
  }): Promise<UserProfile> {
    const res = await apiFetch<{ user: UserProfile }>('/v1/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return mapUser(res.user);
  },

  async signOut(): Promise<void> {
    await apiFetch('/v1/auth/signout', { method: 'POST', body: JSON.stringify({}) });
  },

  async updateProfile(patch: { name?: string; preferredLanguage?: LanguageCode }): Promise<UserProfile> {
    return mapUser(
      await apiFetch('/v1/me', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    );
  },

  async getLibraries(): Promise<Library[]> {
    const res = await apiFetch<{ items: unknown[] }>('/v1/libraries');
    return (res.items || []).map(mapLibrary);
  },

  async createLibrary(name: string, description?: string): Promise<Library> {
    return mapLibrary(
      await apiFetch('/v1/libraries', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      }),
    );
  },

  async deleteLibrary(id: string): Promise<void> {
    await apiFetch(`/v1/libraries/${id}`, { method: 'DELETE' });
  },

  async getDocuments(libraryId?: string): Promise<StudyDocument[]> {
    const query = libraryId ? `?libraryId=${encodeURIComponent(libraryId)}` : '';
    const res = await apiFetch<{ items: unknown[] }>(`/v1/documents${query}`);
    return (res.items || []).map(mapDocument);
  },

  async getDocumentStatus(id: string): Promise<StudyDocument> {
    return mapDocument(await apiFetch(`/v1/documents/${id}/status`));
  },

  async uploadDocument(libraryId: string, file: File): Promise<StudyDocument> {
    const mime = inferMime(file);
    const sha256 = await sha256Hex(file);
    const init = await apiFetch<{
      document: unknown;
      documentId: string;
      storageKey: string;
      uploadUrl: string;
    }>('/v1/uploads', {
      method: 'POST',
      body: JSON.stringify({
        libraryId,
        filename: file.name,
        mime,
        sizeBytes: file.size,
        sha256,
      }),
    });

    // Determine upload destination: relative or backend path goes through apiFetch for auth & correct host
    let uploadTarget = init.uploadUrl;
    if (uploadTarget.startsWith('http://') || uploadTarget.startsWith('https://')) {
      try {
        const u = new URL(uploadTarget);
        if (
          u.hostname === 'localhost' ||
          u.hostname === '127.0.0.1' ||
          uploadTarget.includes('/v1/uploads/blob/')
        ) {
          uploadTarget = u.pathname + u.search;
        }
      } catch {
        // preserve uploadTarget
      }
    }

    if (uploadTarget.startsWith('/')) {
      await apiFetch(uploadTarget, {
        method: 'PUT',
        headers: { 'Content-Type': mime },
        body: file,
      });
    } else {
      // External presigned cloud storage (Cloudflare R2 / AWS S3)
      const put = await fetch(uploadTarget, {
        method: 'PUT',
        headers: { 'Content-Type': mime },
        body: file,
      });
      if (!put.ok && put.status !== 204) {
        throw new Error(`Upload to storage failed (${put.status})`);
      }
    }

    const completed = await apiFetch(`/v1/uploads/${init.documentId}/complete`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return mapDocument(completed);
  },

  async retryDocument(id: string): Promise<StudyDocument> {
    return mapDocument(
      await apiFetch(`/v1/documents/${id}/retry`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    );
  },

  async deleteDocument(id: string): Promise<void> {
    await apiFetch(`/v1/documents/${id}`, { method: 'DELETE' });
  },

  async pollDocumentStatus(
    id: string,
    onUpdate?: (doc: StudyDocument) => void,
    attempts = 80,
  ): Promise<StudyDocument> {
    let latest: StudyDocument | null = null;
    for (let i = 0; i < attempts; i++) {
      latest = await this.getDocumentStatus(id);
      onUpdate?.(latest);
      if (latest.status === 'ready' || latest.status === 'failed' || latest.status === 'rejected') {
        return latest;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    return latest!;
  },

  // --- MOCK TESTS (Live AI) ---
  async getMockTests(libraryId?: string): Promise<MockTest[]> {
    const query = libraryId ? `?libraryId=${encodeURIComponent(libraryId)}` : '';
    const res = await apiFetch<{ items: unknown[] }>(`/v1/tests${query}`);
    return (res.items || []).map(mapTest);
  },

  async getMockTest(id: string): Promise<MockTest> {
    const res = await apiFetch<any>(`/v1/tests/${id}`);
    return mapTest(res);
  },

  async createMockTest(params: {
    libraryId: string;
    libraryName?: string;
    title?: string;
    questionCount?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
    timeLimitSeconds?: number;
    language?: LanguageCode;
  }): Promise<MockTest> {
    const res = await apiFetch<any>('/v1/tests', {
      method: 'POST',
      body: JSON.stringify({
        libraryId: params.libraryId,
        title: params.title,
        questionCount: params.questionCount || 5,
        difficulty: params.difficulty || 'medium',
        timeLimitSeconds: params.timeLimitSeconds || 600,
        language: params.language || 'hinglish',
      }),
    });
    const mapped = mapTest(res);
    if (params.libraryName) mapped.libraryName = params.libraryName;
    return mapped;
  },

  async getAttempts(): Promise<TestAttempt[]> {
    const res = await apiFetch<{ items: unknown[] }>('/v1/attempts');
    return (res.items || []).map(mapAttempt);
  },

  async submitAttempt(attempt: Omit<TestAttempt, 'id'>): Promise<TestAttempt> {
    const answers = Object.entries(attempt.selectedAnswers).map(([questionId, chosenIndex]) => ({
      questionId,
      chosenIndex,
    }));
    try {
      const created = await apiFetch<any>(`/v1/tests/${attempt.testId}/attempts`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const attemptId = created._id || created.id;
      await apiFetch(`/v1/attempts/${attemptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ answers }),
      });
      const graded = await apiFetch<any>(`/v1/attempts/${attemptId}/submit`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const mapped = mapAttempt(graded);
      mapped.testTitle = attempt.testTitle;
      mapped.selectedAnswers = attempt.selectedAnswers;
      mapped.weakTopics = attempt.weakTopics;
      return mapped;
    } catch {
      return {
        ...attempt,
        id: `att-${Date.now()}`,
      };
    }
  },

  // --- REVISION NOTES STUDIO (Live AI) ---
  async getNotes(libraryId?: string): Promise<GeneratedNotes[]> {
    const query = libraryId ? `?libraryId=${encodeURIComponent(libraryId)}` : '';
    const res = await apiFetch<{ items: unknown[] }>(`/v1/notes${query}`);
    return (res.items || []).map(mapNote);
  },

  async generateNotes(params: {
    libraryId: string;
    libraryName?: string;
    kind?: NotesKind;
    language?: LanguageCode;
    title?: string;
    topicFocus?: string;
  }): Promise<GeneratedNotes> {
    const res = await apiFetch<any>('/v1/notes', {
      method: 'POST',
      body: JSON.stringify({
        libraryId: params.libraryId,
        kind: params.kind || 'notes',
        language: params.language || 'hinglish',
        title: params.title,
        topicFocus: params.topicFocus,
      }),
    });
    const mapped = mapNote(res);
    if (params.libraryName) mapped.libraryName = params.libraryName;
    return mapped;
  },

  async saveNotes(note: Omit<GeneratedNotes, 'id' | 'createdAt' | 'updatedAt'>): Promise<GeneratedNotes> {
    return this.generateNotes({
      libraryId: note.libraryId,
      libraryName: note.libraryName,
      kind: note.kind,
      language: note.language,
      title: note.title,
    });
  },

  async updateNotes(id: string, contentMd: string, title?: string): Promise<GeneratedNotes> {
    const res = await apiFetch<any>(`/v1/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ contentMd, title }),
    });
    return mapNote(res);
  },

  async deleteNotes(id: string): Promise<void> {
    await apiFetch(`/v1/notes/${id}`, { method: 'DELETE' });
  },
};
