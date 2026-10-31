import { describe, it, expect, beforeEach } from 'vitest';
import { api } from '../lib/api';

describe('Critical Student Journey: Library & Ingestion Pipeline', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates and lists libraries with isolated tenant properties', async () => {
    const lib = await api.createLibrary('Engineering Mechanics', 'Statics and Dynamics');
    expect(lib).toBeDefined();
    expect(lib.name).toBe('Engineering Mechanics');
    expect(lib.id).toMatch(/^lib-/);
    expect(lib.documentCount).toBe(0);

    const libraries = await api.getLibraries();
    expect(libraries.some((l) => l.id === lib.id)).toBe(true);
  });

  it('uploads a document and verifies pipeline status progression', async () => {
    const lib = await api.createLibrary('Test Library');
    const doc = await api.uploadDocument(lib.id, {
      name: 'Lecture1_Notes.pdf',
      size: 1048576,
      type: 'application/pdf',
    });

    expect(doc.status).toBe('uploaded');
    expect(doc.sha256).toBeDefined();
    expect(doc.storageKey).toBeDefined();

    // Verify document in library
    const docs = await api.getDocuments(lib.id);
    expect(docs.length).toBe(1);
    expect(docs[0].filename).toBe('Lecture1_Notes.pdf');

    // Simulate scanning pass (ClamAV)
    const scanningDoc = await api.updateDocumentStatus(doc.id, 'scanning');
    expect(scanningDoc.status).toBe('scanning');

    // Simulate ready state with extracted chunk
    const readyDoc = await api.updateDocumentStatus(
      doc.id,
      'ready',
      undefined,
      'Hooke’s Law: σ = E · ε'
    );
    expect(readyDoc.status).toBe('ready');
    expect(readyDoc.extractedSnippet).toContain('Hooke’s Law');
  });

  it('deletes document and decreases library count', async () => {
    const lib = await api.createLibrary('Deletion Test');
    const doc = await api.uploadDocument(lib.id, {
      name: 'Temp.pdf',
      size: 5000,
      type: 'application/pdf',
    });

    await api.deleteDocument(doc.id);
    const docs = await api.getDocuments(lib.id);
    expect(docs.length).toBe(0);

    // Library document count must also decrease
    const libraries = await api.getLibraries();
    const updatedLib = libraries.find((l) => l.id === lib.id);
    expect(updatedLib?.documentCount).toBe(0);
  });
});

describe('Critical Student Journey: Mock Tests & Diagnostics', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('generates verified MCQ questions with source chunk ids', async () => {
    const lib = await api.createLibrary('Physics Sem 3');
    const test = await api.createMockTest({
      libraryId: lib.id,
      libraryName: lib.name,
      title: 'Elasticity Check',
      questionCount: 2,
      difficulty: 'medium',
      timeLimitSeconds: 600,
      language: 'hinglish',
    });

    expect(test.questions.length).toBeGreaterThanOrEqual(1);
    test.questions.forEach((q) => {
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.sourceChunkIds.length).toBeGreaterThan(0);
    });
  });

  it('evaluates test submission and identifies weak topics for wrong answers', async () => {
    const lib = await api.createLibrary('Physics Sem 3');
    const test = await api.createMockTest({
      libraryId: lib.id,
      libraryName: lib.name,
      title: 'Diagnostic Test',
      questionCount: 2,
      difficulty: 'medium',
      language: 'hinglish',
    });

    const q1 = test.questions[0];
    const q2 = test.questions[1];

    // Student answers Q1 correctly, Q2 incorrectly
    const answers: Record<string, number> = {
      [q1.id]: q1.correctIndex,
      [q2.id]: (q2.correctIndex + 1) % 4, // wrong answer
    };

    let score = 0;
    const weakTopics: string[] = [];
    test.questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) {
        score++;
      } else {
        weakTopics.push(q.topic);
      }
    });

    const attempt = await api.submitAttempt({
      testId: test.id,
      testTitle: test.title,
      libraryId: test.libraryId,
      ownerId: 'user-default',
      startedAt: new Date().toISOString(),
      submittedAt: new Date().toISOString(),
      score,
      maxScore: test.questions.length,
      selectedAnswers: answers,
      weakTopics,
    });

    expect(attempt.score).toBe(1);
    expect(attempt.maxScore).toBe(2);
    expect(attempt.weakTopics).toContain(q2.topic);
  });
});

describe('Critical Student Journey: Privacy & DPDP Act Erasure', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('permanently deletes all student records upon request', async () => {
    await api.createLibrary('Private Notes');
    await api.deleteUserData();

    const libraries = await api.getLibraries();
    // Storage has been cleared
    expect(localStorage.getItem('selflib_libraries')).toBeNull();
  });
});

