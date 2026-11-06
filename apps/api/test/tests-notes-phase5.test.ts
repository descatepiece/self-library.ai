import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { ObjectId, MongoClient, Db } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { buildApp } from '../src/app';
import { ensureIndexes } from '../src/lib/mongo';
import { FakeEmbeddingProvider, FakeLlmProvider } from '../src/providers/fakes';
import { setLlmProvider } from '../src/providers/llm';
import { setEmbeddingProvider } from '../src/providers/embedding';
import { MemoryStorageProvider, setStorageProvider } from '../src/providers/storage';
import { ChunksRepository } from '../src/repositories/chunks.repo';
import { DocumentsRepository } from '../src/repositories/documents.repo';
import { LibrariesRepository } from '../src/repositories/libraries.repo';
import { signUp } from './helpers';

describe('Phase 5: Tests Generation, Attempts, Grading & Notes Export', () => {
  let mongod: MongoMemoryServer;
  let client: MongoClient;
  let db: Db;
  let app: any;
  let storage: MemoryStorageProvider;
  let fakeLlm: FakeLlmProvider;
  let fakeEmbedder: FakeEmbeddingProvider;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    client = new MongoClient(mongod.getUri());
    await client.connect();
    db = client.db('phase5_test');
    await ensureIndexes(db);

    storage = new MemoryStorageProvider();
    setStorageProvider(storage);
    fakeLlm = new FakeLlmProvider();
    setLlmProvider(fakeLlm);

    fakeEmbedder = new FakeEmbeddingProvider(8);
    setEmbeddingProvider(fakeEmbedder);

    const built = await buildApp({ db, storage, logger: false });
    await built.ready();
    app = built;
  });

  afterAll(async () => {
    await app?.close();
    await client?.close();
    await mongod?.stop();
  });

  it('generates a 10-question test, takes an attempt, grades in code & model, and reviews results', async () => {
    // 1. Setup user and study notes
    const signup = await signUp(app, 'examstudent@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;
    const user = signup.json().user;
    const ownerId = user.id;

    const libsRepo = LibrariesRepository.fromDb(db, ownerId);
    const docsRepo = DocumentsRepository.fromDb(db, ownerId);
    const chunksRepo = ChunksRepository.fromDb(db, ownerId);

    const now = new Date();
    const lib = await libsRepo.insert({
      ownerId,
      name: 'Physics Semester 1',
      description: 'Solid Mechanics & Elasticity',
      documentCount: 1,
      totalSizeBytes: 2000,
      createdAt: now,
      updatedAt: now,
    });

    const doc = await docsRepo.insert({
      ownerId,
      libraryId: lib._id,
      filename: 'mechanics.pdf',
      mime: 'application/pdf',
      sizeBytes: 2000,
      storageKey: 'uploads/mech.pdf',
      sha256: 'a'.repeat(64),
      status: 'ready',
      createdAt: now,
      updatedAt: now,
    });

    const [vec] = await fakeEmbedder.embed(['Elasticity Hookes law Youngs modulus stress strain']);
    await chunksRepo.bulkInsert([
      {
        ownerId,
        libraryId: lib._id,
        documentId: doc._id,
        chunkIndex: 0,
        page: 1,
        heading: 'Hooke’s Law',
        text: 'Hooke’s law states that stress is directly proportional to strain within the elastic limit. Young’s modulus E is the ratio of tensile stress to tensile strain.',
        tokenCount: 30,
        embedding: vec,
        embeddingModel: 'fake-8',
        createdAt: now,
      },
    ]);

    // 2. Configure FakeLlm for 10 questions generation and MCQ verifier pass
    const sampleQuestions = Array.from({ length: 10 }, (_, i) => ({
      type: 'mcq',
      question: `Question ${i + 1}: According to Hooke's law, stress is directly proportional to which quantity?`,
      options: ['Strain', 'Volume', 'Density', 'Velocity'],
      correct_index: 0,
      explanation: 'Hookes law states stress is proportional to strain in linear elastic regions.',
      topic: 'Elasticity',
      source_ids: ['S1'],
    }));

    fakeLlm.setResponse((prompt) => {
      if (prompt.system.includes('exam questions')) {
        return JSON.stringify({ questions: sampleQuestions });
      }
      if (prompt.system.includes('verify')) {
        return JSON.stringify({ supported: true, single_correct: true, reason: 'Verified from snippet' });
      }
      return 'OK';
    });

    // 3. Generate test
    const genRes = await app.inject({
      method: 'POST',
      url: '/v1/tests',
      cookies: { session: cookie },
      payload: {
        libraryId: lib._id.toHexString(),
        documentIds: [doc._id.toHexString()],
        questionCount: 10,
        difficulty: 'medium',
      },
    });

    expect(genRes.statusCode).toBe(200);
    const test = genRes.json();
    expect(test.questionCount).toBe(10);
    expect(test.questions).toHaveLength(10);
    // Anti-cheating check: correctIndex must not be exposed in the test view
    expect(test.questions[0].correctIndex).toBeUndefined();
    expect(test.questions[0].answer).toBeUndefined();

    // 4. Start an attempt
    const attemptRes = await app.inject({
      method: 'POST',
      url: `/v1/tests/${test.id}/attempts`,
      cookies: { session: cookie },
      payload: {},
    });

    expect(attemptRes.statusCode).toBe(200);
    const attempt = attemptRes.json();
    expect(attempt.status).toBe('in_progress');
    expect(attempt.maxScore).toBe(10);

    // 5. Answer 7 questions correctly (index 0) and 3 incorrectly (index 1)
    const answers = test.questions.map((q: any, i: number) => ({
      questionId: q.id,
      chosenIndex: i < 7 ? 0 : 1, // First 7 correct, last 3 wrong
    }));

    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/v1/attempts/${attempt.id}`,
      cookies: { session: cookie },
      payload: { answers },
    });
    expect(patchRes.statusCode).toBe(200);

    // 6. Submit and grade
    const submitRes = await app.inject({
      method: 'POST',
      url: `/v1/attempts/${attempt.id}/submit`,
      cookies: { session: cookie },
      payload: {},
    });

    expect(submitRes.statusCode).toBe(200);
    const graded = submitRes.json();
    expect(graded.status).toBe('submitted');
    expect(graded.score).toBe(7); // 7 out of 10
    expect(graded.maxScore).toBe(10);
    expect(graded.answers).toHaveLength(10);
    expect(graded.answers[0].score).toBe(1);
    expect(graded.answers[0].feedback).toBe('Correct!');
    expect(graded.answers[8].score).toBe(0);
    expect(graded.answers[8].feedback).toContain('Incorrect');

    // 7. Verify review via GET
    const reviewRes = await app.inject({
      method: 'GET',
      url: `/v1/attempts/${attempt.id}`,
      cookies: { session: cookie },
    });
    expect(reviewRes.statusCode).toBe(200);
    expect(reviewRes.json().score).toBe(7);

    // 8. Idempotency guard: submitting an already submitted test fails
    const reSubmitRes = await app.inject({
      method: 'POST',
      url: `/v1/attempts/${attempt.id}/submit`,
      cookies: { session: cookie },
      payload: {},
    });
    expect(reSubmitRes.statusCode).toBe(409);
    expect(reSubmitRes.json().error.code).toBe('TEST_ALREADY_SUBMITTED');
  });

  it('generates structured notes and exports to PDF and DOCX with Hindi and Kannada text', async () => {
    const signup = await signUp(app, 'notesuser@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;
    const user = signup.json().user;
    const ownerId = user.id;

    const libsRepo = LibrariesRepository.fromDb(db, ownerId);
    const docsRepo = DocumentsRepository.fromDb(db, ownerId);
    const chunksRepo = ChunksRepository.fromDb(db, ownerId);

    const now = new Date();
    const lib = await libsRepo.insert({
      ownerId,
      name: 'Multilingual Science Notes',
      description: 'Hindi & Kannada physics notes',
      documentCount: 1,
      totalSizeBytes: 1000,
      createdAt: now,
      updatedAt: now,
    });

    const doc = await docsRepo.insert({
      ownerId,
      libraryId: lib._id,
      filename: 'indic_notes.txt',
      mime: 'text/plain',
      sizeBytes: 1000,
      storageKey: 'uploads/indic.txt',
      sha256: 'b'.repeat(64),
      status: 'ready',
      createdAt: now,
      updatedAt: now,
    });

    const [vec] = await fakeEmbedder.embed(['Hooke law in Hindi and Kannada']);
    await chunksRepo.bulkInsert([
      {
        ownerId,
        libraryId: lib._id,
        documentId: doc._id,
        chunkIndex: 0,
        page: 1,
        heading: 'Indic Physics',
        text: 'हुक का नियम: प्रतिबल विकृति के समानुपाती होता है। ಸ್ಥಿತಿಸ್ಥಾಪಕತ್ವ ನಿಯಮ: ಒತ್ತಡವು ವಿಕೃತಿಗೆ ನೇರ ಅನುಪಾತದಲ್ಲಿರುತ್ತದೆ.',
        tokenCount: 40,
        embedding: vec,
        embeddingModel: 'fake-8',
        createdAt: now,
      },
    ]);

    const generatedMarkdown = `# Multilingual Physics Study Guide

## 1. हुक का नियम (Hooke's Law in Hindi)
- **प्रतिबल (Stress)**: प्रति इकाई क्षेत्रफल पर लगने वाला आंतरिक प्रत्यनयन बल।
- **विकृति (Strain)**: बाह्य बल के कारण विरूपण।
- सूत्र: \`प्रतिबल = E × विकृति\`

## 2. ಸ್ಥಿತಿಸ್ಥಾಪಕತ್ವ ನಿಯಮ (Elasticity in Kannada)
- **ಒತ್ತಡ (Stress)** ಮತ್ತು **ವಿಕೃತಿ (Strain)**
- ಸೂತ್ರ: \`ಒತ್ತಡ = E × ವಿಕೃತಿ\`

### Quick Revision
हुक का नियम केवल प्रत्यास्थता सीमा (elastic limit) के भीतर ही लागू होता है।`;

    fakeLlm.setResponse(generatedMarkdown);

    // 1. Generate Notes
    const notesRes = await app.inject({
      method: 'POST',
      url: '/v1/notes',
      cookies: { session: cookie },
      payload: {
        libraryId: lib._id.toHexString(),
        kind: 'summary',
        language: 'hinglish',
        title: 'Elasticity Master Notes',
      },
    });

    expect(notesRes.statusCode).toBe(200);
    const note = notesRes.json();
    expect(note.title).toBe('Elasticity Master Notes');
    expect(note.contentMd).toContain('हुक का नियम');
    expect(note.contentMd).toContain('ಸ್ಥಿತಿಸ್ಥಾಪಕತ್ವ ನಿಯಮ');

    // 2. Export to PDF
    const pdfExportRes = await app.inject({
      method: 'GET',
      url: `/v1/notes/${note.id}/export?format=pdf`,
      cookies: { session: cookie },
    });

    expect(pdfExportRes.statusCode).toBe(200);
    const pdfData = pdfExportRes.json();
    expect(pdfData.downloadUrl).toBeDefined();
    expect(pdfData.filename).toContain('.pdf');

    // Verify stored PDF buffer
    const updatedNote = await app.inject({ method: 'GET', url: `/v1/notes/${note.id}`, cookies: { session: cookie } });
    const exportKey = updatedNote.json().exportKey;
    expect(exportKey).toBeDefined();
    const pdfBuffer = await storage.getObject(exportKey);
    expect(pdfBuffer.toString('utf8')).toContain('%PDF-1.4');

    // 3. Export to DOCX
    const docxExportRes = await app.inject({
      method: 'GET',
      url: `/v1/notes/${note.id}/export?format=docx`,
      cookies: { session: cookie },
    });

    expect(docxExportRes.statusCode).toBe(200);
    const docxData = docxExportRes.json();
    expect(docxData.downloadUrl).toBeDefined();
    expect(docxData.filename).toContain('.docx');

    const updatedNoteDocx = await app.inject({ method: 'GET', url: `/v1/notes/${note.id}`, cookies: { session: cookie } });
    const docxKey = updatedNoteDocx.json().exportKey;
    const docxBuffer = await storage.getObject(docxKey);
    // Verify PK zip header
    expect(docxBuffer[0]).toBe(0x50);
    expect(docxBuffer[1]).toBe(0x4b);
  });
});
