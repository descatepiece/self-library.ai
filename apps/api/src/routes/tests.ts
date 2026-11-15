// src/routes/tests.ts
import { FastifyPluginAsync } from 'fastify';
import { ObjectId } from 'mongodb';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { getLlmProvider } from '../providers/llm';
import { ChunksRepository } from '../repositories/chunks.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { TestAttemptsRepository } from '../repositories/testAttempts.repo';
import { TestsRepository } from '../repositories/tests.repo';
import { UsageEventsRepository } from '../repositories/usageEvents.repo';
import { UsersRepository } from '../repositories/users.repo';
import {
  attemptParamsSchema,
  createAttemptSchema,
  generateTestSchema,
  listTestsQuerySchema,
  submitAttemptSchema,
  testParamsSchema,
  updateAttemptSchema,
} from '../schemas/tests.schema';
import { generateTest, gradeAttempt } from '../services/tests';

function serializeTest(test: any, hideAnswers = false) {
  return {
    _id: test._id.toHexString(),
    id: test._id.toHexString(),
    ownerId: test.ownerId,
    libraryId: test.libraryId.toHexString(),
    title: test.title,
    language: test.language,
    difficulty: test.difficulty,
    timeLimitSeconds: test.timeLimitSeconds,
    questionCount: test.questions.length,
    questions: test.questions.map((q: any) => ({
      id: q.id,
      type: q.type,
      question: q.question,
      options: q.options,
      topic: q.topic,
      sourceChunkIds: q.sourceChunkIds,
      ...(hideAnswers
        ? {}
        : {
            correctIndex: q.correctIndex,
            answer: q.answer,
            rubric: q.rubric,
            explanation: q.explanation,
          }),
    })),
    createdAt: test.createdAt.toISOString(),
    updatedAt: test.updatedAt.toISOString(),
  };
}

function serializeAttempt(att: any) {
  return {
    _id: att._id.toHexString(),
    id: att._id.toHexString(),
    ownerId: att.ownerId,
    testId: att.testId.toHexString(),
    libraryId: att.libraryId.toHexString(),
    startedAt: att.startedAt.toISOString(),
    submittedAt: att.submittedAt ? att.submittedAt.toISOString() : undefined,
    score: att.score,
    maxScore: att.maxScore,
    status: att.status,
    answers: att.answers,
    createdAt: att.createdAt.toISOString(),
    updatedAt: att.updatedAt.toISOString(),
  };
}

export const testRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', fastify.authenticate);

  fastify.get('/tests', async (request) => {
    const query = parseWith(listTestsQuerySchema, request.query);
    const ownerId = request.user!.ownerId;
    const testsRepo = TestsRepository.fromDb(fastify.mongo, ownerId);

    const items = query.libraryId
      ? await testsRepo.listByLibrary(new ObjectId(query.libraryId), query.page, query.limit)
      : await testsRepo.listAll(query.page, query.limit);

    return { items: items.map((t) => serializeTest(t, false)) };
  });

  fastify.get('/attempts', async (request) => {
    const ownerId = request.user!.ownerId;
    const attemptsRepo = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);
    const items = await attemptsRepo.listAll(1, 50);
    return { items: items.map(serializeAttempt) };
  });

  fastify.post('/tests', async (request) => {
    const body = parseWith(generateTestSchema, request.body);
    const ownerId = request.user!.ownerId;

    const users = UsersRepository.fromDb(fastify.mongo);
    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const chunks = ChunksRepository.fromDb(fastify.mongo, ownerId);
    const tests = TestsRepository.fromDb(fastify.mongo, ownerId);
    const testAttempts = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);
    const usageEvents = UsageEventsRepository.fromDb(fastify.mongo, ownerId);
    const llm = getLlmProvider();

    const test = await generateTest(
      {
        ownerId,
        libraryId: new ObjectId(body.libraryId),
        documentIds: body.documentIds?.map((id) => new ObjectId(id)),
        title: body.title,
        language: body.language,
        difficulty: body.difficulty,
        questionCount: body.questionCount,
        types: body.types,
        timeLimitSeconds: body.timeLimitSeconds,
      },
      {
        users,
        libraries,
        documents,
        chunks,
        tests,
        testAttempts,
        usageEvents,
        llm,
      },
    );

    return serializeTest(test, false);
  });

  fastify.get('/tests/:id', async (request) => {
    const params = parseWith(testParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const testsRepo = TestsRepository.fromDb(fastify.mongo, ownerId);

    const test = await testsRepo.findById(params.id);
    if (!test) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Test not found');
    }

    return serializeTest(test, false);
  });

  fastify.post('/tests/:id/attempts', async (request) => {
    const params = parseWith(testParamsSchema, request.params);
    parseWith(createAttemptSchema, request.body ?? {});
    const ownerId = request.user!.ownerId;

    const testsRepo = TestsRepository.fromDb(fastify.mongo, ownerId);
    const attemptsRepo = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);

    const test = await testsRepo.findById(params.id);
    if (!test) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Test not found');
    }

    const now = new Date();
    const attempt = await attemptsRepo.insert({
      ownerId,
      testId: test._id,
      libraryId: test.libraryId,
      startedAt: now,
      maxScore: test.questions.length,
      status: 'in_progress',
      answers: [],
      createdAt: now,
      updatedAt: now,
    });

    return serializeAttempt(attempt);
  });

  fastify.patch('/attempts/:id', async (request) => {
    const params = parseWith(attemptParamsSchema, request.params);
    const body = parseWith(updateAttemptSchema, request.body);
    const ownerId = request.user!.ownerId;

    const attemptsRepo = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);
    const attempt = await attemptsRepo.findById(params.id);
    if (!attempt) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Attempt not found');
    }
    if (attempt.status === 'submitted') {
      throw new AppError(ErrorCode.TEST_ALREADY_SUBMITTED, 'Attempt has already been submitted');
    }

    await attemptsRepo.updateAnswers(attempt._id, body.answers);
    const updated = await attemptsRepo.findById(attempt._id);
    return serializeAttempt(updated);
  });

  fastify.post('/attempts/:id/submit', async (request) => {
    const params = parseWith(attemptParamsSchema, request.params);
    parseWith(submitAttemptSchema, request.body ?? {});
    const ownerId = request.user!.ownerId;

    const users = UsersRepository.fromDb(fastify.mongo);
    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const chunks = ChunksRepository.fromDb(fastify.mongo, ownerId);
    const tests = TestsRepository.fromDb(fastify.mongo, ownerId);
    const testAttempts = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);
    const usageEvents = UsageEventsRepository.fromDb(fastify.mongo, ownerId);
    const llm = getLlmProvider();

    const graded = await gradeAttempt(new ObjectId(params.id), ownerId, {
      users,
      libraries,
      documents,
      chunks,
      tests,
      testAttempts,
      usageEvents,
      llm,
    });

    return serializeAttempt(graded);
  });

  fastify.get('/attempts/:id', async (request) => {
    const params = parseWith(attemptParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const attemptsRepo = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);

    const attempt = await attemptsRepo.findById(params.id);
    if (!attempt) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Attempt not found');
    }

    return serializeAttempt(attempt);
  });
};
