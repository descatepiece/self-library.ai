// src/routes/chat.ts
import { FastifyPluginAsync } from 'fastify';
import { ObjectId } from 'mongodb';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { getEmbeddingProvider } from '../providers/embedding';
import { getLlmProvider } from '../providers/llm';
import { ChunksRepository } from '../repositories/chunks.repo';
import { ConversationsRepository } from '../repositories/conversations.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { MessagesRepository } from '../repositories/messages.repo';
import { UsageEventsRepository } from '../repositories/usageEvents.repo';
import { UsersRepository } from '../repositories/users.repo';
import { chatRequestSchema, conversationParamsSchema, listConversationsQuerySchema } from '../schemas/chat.schema';
import { runRagPipeline } from '../services/rag';

function serializeConversation(conv: any) {
  return {
    _id: conv._id.toHexString(),
    id: conv._id.toHexString(),
    ownerId: conv.ownerId,
    libraryId: conv.libraryId.toHexString(),
    title: conv.title,
    mode: conv.mode,
    createdAt: conv.createdAt.toISOString(),
    updatedAt: conv.updatedAt.toISOString(),
  };
}

function serializeMessage(msg: any) {
  return {
    _id: msg._id.toHexString(),
    id: msg._id.toHexString(),
    conversationId: msg.conversationId.toHexString(),
    role: msg.role,
    content: msg.content,
    language: msg.language,
    citations: msg.citations || [],
    grounded: msg.grounded,
    createdAt: msg.createdAt.toISOString(),
  };
}

export const chatRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', fastify.authenticate);

  fastify.post('/chat', async (request, reply) => {
    const body = parseWith(chatRequestSchema, request.body);
    const ownerId = request.user!.ownerId;

    const users = UsersRepository.fromDb(fastify.mongo);
    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const chunks = ChunksRepository.fromDb(fastify.mongo, ownerId);
    const conversations = ConversationsRepository.fromDb(fastify.mongo, ownerId);
    const messages = MessagesRepository.fromDb(fastify.mongo, ownerId);
    const usageEvents = UsageEventsRepository.fromDb(fastify.mongo, ownerId);
    const embedder = getEmbeddingProvider();
    const llm = getLlmProvider();

    const deps = {
      users,
      libraries,
      documents,
      chunks,
      conversations,
      messages,
      usageEvents,
      embedder,
      llm,
    };

    const isSse = request.headers.accept?.includes('text/event-stream');

    if (isSse) {
      reply.hijack();

      const origin = request.headers.origin;
      const sseHeaders: Record<string, string> = {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      };

      if (origin) {
        sseHeaders['Access-Control-Allow-Origin'] = origin;
        sseHeaders['Access-Control-Allow-Credentials'] = 'true';
        sseHeaders['Vary'] = 'Origin';
      } else {
        sseHeaders['Access-Control-Allow-Origin'] = '*';
      }

      reply.raw.writeHead(200, sseHeaders);
      reply.raw.write(': connected\n\n');

      try {
        const result = await runRagPipeline(
          {
            ownerId,
            libraryId: new ObjectId(body.libraryId),
            documentIds: body.documentIds?.map((id) => new ObjectId(id)),
            conversationId: body.conversationId ? new ObjectId(body.conversationId) : undefined,
            question: body.question,
            mode: body.mode,
            answerLanguage: body.answerLanguage,
            style: body.style,
          },
          deps,
          async (token) => {
            reply.raw.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
          },
        );

        reply.raw.write(
          `data: ${JSON.stringify({
            type: 'done',
            conversationId: result.conversationId.toHexString(),
            citations: result.citations,
            grounded: result.grounded,
            suggestedFiles: result.suggestedFiles,
          })}\n\n`,
        );
      } catch (err: any) {
        const code = err instanceof AppError ? err.code : ErrorCode.INTERNAL;
        const message = err instanceof AppError ? err.message : 'Chat processing failed';
        reply.raw.write(`data: ${JSON.stringify({ type: 'error', error: { code, message } })}\n\n`);
      } finally {
        reply.raw.end();
      }
      return reply;
    }

    // Standard JSON response
    const result = await runRagPipeline(
      {
        ownerId,
        libraryId: new ObjectId(body.libraryId),
        documentIds: body.documentIds?.map((id) => new ObjectId(id)),
        conversationId: body.conversationId ? new ObjectId(body.conversationId) : undefined,
        question: body.question,
        mode: body.mode,
        answerLanguage: body.answerLanguage,
        style: body.style,
      },
      deps,
    );

    return {
      conversationId: result.conversationId.toHexString(),
      answer: result.answer,
      citations: result.citations,
      grounded: result.grounded,
      suggestedFiles: result.suggestedFiles,
    };
  });

  fastify.get('/conversations', async (request) => {
    const query = parseWith(listConversationsQuerySchema, request.query);
    const repos = ConversationsRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const items = await repos.list(query.page, query.limit);
    return { items: items.map(serializeConversation) };
  });

  fastify.get('/conversations/:id', async (request) => {
    const params = parseWith(conversationParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const convRepos = ConversationsRepository.fromDb(fastify.mongo, ownerId);
    const msgRepos = MessagesRepository.fromDb(fastify.mongo, ownerId);

    const conv = await convRepos.findById(params.id);
    if (!conv) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Conversation not found');
    }

    const messages = await msgRepos.listByConversation(conv._id);
    return {
      conversation: serializeConversation(conv),
      messages: messages.map(serializeMessage),
    };
  });
};
