// src/services/rag.ts
import { ObjectId, WithId } from 'mongodb';
import { appConfig } from '../lib/config';
import { AppError, ErrorCode } from '../lib/errors';
import { createLogger } from '../lib/logger';
import { getPlanLimits, PlanType } from '../lib/plans';
import { EmbeddingProvider } from '../providers/embedding';
import { LlmProvider } from '../providers/llm';
import { ChunksRepository, ChunkSearchResult } from '../repositories/chunks.repo';
import { ConversationsRepository } from '../repositories/conversations.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { MessagesRepository } from '../repositories/messages.repo';
import { MessageCitation, MessageDoc } from '../repositories/models';
import { UsageEventsRepository } from '../repositories/usageEvents.repo';
import { UsersRepository } from '../repositories/users.repo';
import { buildQueryRewritePrompt, buildStrictSystemPrompt, buildStrictUserMessage } from './prompts';

const log = createLogger('rag');

export interface RagRequest {
  ownerId: string;
  libraryId: ObjectId;
  documentIds?: ObjectId[];
  conversationId?: ObjectId;
  question: string;
  mode?: 'strict' | 'extended';
  answerLanguage?: string;
  style?: 'concise' | 'detailed' | 'explain-like-5';
}

export interface RagResult {
  conversationId: ObjectId;
  answer: string;
  citations: MessageCitation[];
  grounded: boolean;
  suggestedFiles?: string[];
  suggestedTopics?: string[];
}

export interface RagDeps {
  users: UsersRepository;
  libraries: LibrariesRepository;
  documents: DocumentsRepository;
  chunks: ChunksRepository;
  conversations: ConversationsRepository;
  messages: MessagesRepository;
  usageEvents: UsageEventsRepository;
  embedder: EmbeddingProvider;
  llm: LlmProvider;
}

export function detectLanguage(text: string, fallback = 'hinglish'): string {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/\b(kya|kaise|hai|ye|isme|batao|nahi|kyu|kaun|kaise)\b/i.test(text)) return 'hinglish';
  return fallback;
}

export function notInNotesMessage(language: string): string {
  switch (language.toLowerCase()) {
    case 'hi':
      return 'यह जानकारी आपके नोट्स में नहीं मिली। कृपया जांचें कि क्या किसी अन्य फ़ाइल में यह विषय शामिल है।';
    case 'kn':
      return 'ಈ ಮಾಹಿತಿಯು ನಿಮ್ಮ ಟಿಪ್ಪಣಿಗಳಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ.';
    case 'en':
      return 'This information was not found in your notes. Please check if another file covers this topic.';
    case 'hinglish':
    default:
      return 'Ye information aapke notes me nahi mili. Kripya check karein ki kya kisi aur file me ye topic cover hai.';
  }
}

/**
 * Merge vector and keyword search results using Reciprocal Rank Fusion (k = 60).
 */
export function reciprocalRankFusion(
  vectorResults: ChunkSearchResult[],
  textResults: ChunkSearchResult[],
  k = 60,
  maxChunks = 8,
): { chunks: ChunkSearchResult[]; maxScore: number } {
  const scoreMap = new Map<string, { chunk: ChunkSearchResult; rrf: number; bestSim: number }>();

  vectorResults.forEach((chunk, index) => {
    const id = chunk._id.toHexString();
    const rank = index + 1;
    const current = scoreMap.get(id);
    const rrfScore = 1 / (k + rank);
    const sim = chunk.score || 0;
    if (current) {
      current.rrf += rrfScore;
      current.bestSim = Math.max(current.bestSim, sim);
    } else {
      scoreMap.set(id, { chunk, rrf: rrfScore, bestSim: sim });
    }
  });

  textResults.forEach((chunk, index) => {
    const id = chunk._id.toHexString();
    const rank = index + 1;
    const current = scoreMap.get(id);
    const rrfScore = 1 / (k + rank);
    const sim = chunk.score || 0;
    if (current) {
      current.rrf += rrfScore;
      current.bestSim = Math.max(current.bestSim, sim);
    } else {
      scoreMap.set(id, { chunk, rrf: rrfScore, bestSim: sim });
    }
  });

  const merged = Array.from(scoreMap.values());
  merged.sort((a, b) => b.rrf - a.rrf);

  const top = merged.slice(0, maxChunks);
  const maxScore = top.length > 0 ? Math.max(...top.map((t) => t.bestSim)) : 0;

  return {
    chunks: top.map((t) => t.chunk),
    maxScore,
  };
}

export async function runRagPipeline(
  req: RagRequest,
  deps: RagDeps,
  onToken?: (token: string) => Promise<void> | void,
): Promise<RagResult> {
  // 1. Verify Library Ownership
  const library = await deps.libraries.findById(req.libraryId);
  if (!library) {
    throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');
  }

  // 2. Verify Document Scopes (if specified)
  const allowedDocIds: ObjectId[] = [];
  const docFilenameMap = new Map<string, string>();
  if (req.documentIds && req.documentIds.length > 0) {
    for (const docId of req.documentIds) {
      const doc = await deps.documents.findById(docId);
      if (!doc || doc.libraryId.toHexString() !== req.libraryId.toHexString() || doc.status === 'deleted') {
        throw new AppError(ErrorCode.NOT_FOUND, 'One or more specified documents were not found');
      }
      if (doc.status !== 'ready') {
        throw new AppError(ErrorCode.BAD_REQUEST, `Document ${doc.filename} is not ready for chat yet (status: ${doc.status})`);
      }
      allowedDocIds.push(doc._id);
      docFilenameMap.set(doc._id.toHexString(), doc.filename);
    }
  }

  // 3. Check Daily Question Quota
  const user = await deps.users.findById(req.ownerId);
  const plan = (user?.plan ?? 'free') as PlanType;
  const limits = getPlanLimits(plan);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dailyCount = await deps.usageEvents.getDailyCount('chat', today);
  if (dailyCount >= limits.maxQuestionsPerDay) {
    throw new AppError(ErrorCode.QUESTION_LIMIT_REACHED, 'Daily question limit reached. Upgrade your plan or try again tomorrow.');
  }

  // 4. Conversation resolution & History
  let conversationId = req.conversationId;
  let previousMessages: WithId<MessageDoc>[] = [];
  if (conversationId) {
    const conv = await deps.conversations.findById(conversationId);
    if (!conv) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Conversation not found');
    }
    previousMessages = await deps.messages.getRecentHistory(conversationId, 4);
  } else {
    const title = req.question.slice(0, 48) + (req.question.length > 48 ? '...' : '');
    const now = new Date();
    const newConv = await deps.conversations.insert({
      ownerId: req.ownerId,
      libraryId: req.libraryId,
      title,
      mode: req.mode ?? 'strict',
      createdAt: now,
      updatedAt: now,
    });
    conversationId = newConv._id;
  }

  // 5. Query rewriting for multi-turn conversations (only when referential or short)
  let searchQuery = req.question;
  if (previousMessages.length > 0) {
    const isReferentialOrShort =
      req.question.trim().split(/\s+/).length <= 4 ||
      /\b(it|this|that|these|those|more|explain|elaborate|aur|kya|kyun|kaise)\b/i.test(req.question);

    if (isReferentialOrShort) {
      try {
        const historySummary = previousMessages
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n');
        const rewritePrompt = buildQueryRewritePrompt(req.question, historySummary);
        const rewritten = await deps.llm.generate({
          system: 'You rewrite user follow-up questions into standalone search queries. Output ONLY the query.',
          user: rewritePrompt,
          temperature: 0.0,
          maxTokens: 100,
        });
        if (rewritten.text.trim()) {
          searchQuery = rewritten.text.trim();
        }
      } catch (err) {
        log.warn({ err }, 'Query rewrite failed, proceeding with original question');
      }
    }
  }

  // 6. Embed Query & Hybrid Retrieval
  const [queryVec] = await deps.embedder.embed([searchQuery]);
  const vectorResults = await deps.chunks.vectorSearch({
    queryVector: queryVec,
    libraryId: req.libraryId,
    documentIds: allowedDocIds.length > 0 ? allowedDocIds : undefined,
    limit: 30,
  });

  const textResults = await deps.chunks.textSearch({
    query: searchQuery,
    libraryId: req.libraryId,
    documentIds: allowedDocIds.length > 0 ? allowedDocIds : undefined,
    limit: 30,
  });

  // 7. Reciprocal Rank Fusion & Relevance Gate
  const { chunks, maxScore } = reciprocalRankFusion(vectorResults, textResults, 60, 8);
  const lang = req.answerLanguage || detectLanguage(req.question, 'hinglish');

  // Relevance gate check: only fail if zero chunks retrieved or score is negligible
  const gateFailed = chunks.length === 0 || (maxScore > 0 && maxScore < 0.05);
  if (gateFailed) {
    const notInNotes = notInNotesMessage(lang);
    if (onToken) {
      await onToken(notInNotes);
    }

    // Persist messages with grounded: false
    const now = new Date();
    await deps.messages.insert({
      ownerId: req.ownerId,
      conversationId,
      role: 'user',
      content: req.question,
      language: lang,
      citations: [],
      grounded: true,
      createdAt: now,
    });

    await deps.messages.insert({
      ownerId: req.ownerId,
      conversationId,
      role: 'assistant',
      content: notInNotes,
      language: lang,
      citations: [],
      grounded: false,
      createdAt: now,
    });

    await deps.conversations.touch(conversationId);

    // List available document titles as suggestions
    const docsInLib = await deps.documents.listByLibrary(req.libraryId, 1, 5);
    const suggestedFiles = docsInLib.map((d) => d.filename);

    return {
      conversationId,
      answer: notInNotes,
      citations: [],
      grounded: false,
      suggestedFiles,
    };
  }

  // 8. Build Snippets and Strict Grounded Prompt
  // Pre-fetch document names if not already cached
  for (const c of chunks) {
    const docIdStr = c.documentId.toHexString();
    if (!docFilenameMap.has(docIdStr)) {
      const d = await deps.documents.findById(c.documentId);
      if (d) docFilenameMap.set(docIdStr, d.filename);
    }
  }

  const snippetMap = new Map<number, ChunkSearchResult>();
  const snippetStrings = chunks.map((c, i) => {
    const snippetIndex = i + 1;
    snippetMap.set(snippetIndex, c);
    const fname = docFilenameMap.get(c.documentId.toHexString()) || 'Notes';
    return `[S${snippetIndex}] Source: ${fname}, Page: ${c.page}\n${c.text}`;
  });

  const notesContext = snippetStrings.join('\n\n');
  const style = req.style || 'detailed';
  const systemPrompt = buildStrictSystemPrompt({ answerLanguage: lang, style });
  const userMessage = buildStrictUserMessage({ notesContext, question: req.question });

  // 9. Call LLM (streaming or generate)
  let answerText = '';
  let inputTokens = 0;
  let outputTokens = 0;

  if (onToken) {
    const streamRes = await deps.llm.stream(
      {
        system: systemPrompt,
        user: userMessage,
        temperature: 0.1,
        maxTokens: 1024,
      },
      onToken,
    );
    answerText = streamRes.text;
    inputTokens = streamRes.inputTokens;
    outputTokens = streamRes.outputTokens;
  } else {
    const genRes = await deps.llm.generate({
      system: systemPrompt,
      user: userMessage,
      temperature: 0.1,
      maxTokens: 1024,
    });
    answerText = genRes.text;
    inputTokens = genRes.inputTokens;
    outputTokens = genRes.outputTokens;
  }

  // 10. Extract and Verify Citations
  const citations: MessageCitation[] = [];
  const seenSnippetIndices = new Set<number>();
  const citationMatches = answerText.matchAll(/\[S(\d+)\]/g);

  for (const match of citationMatches) {
    const sIndex = parseInt(match[1], 10);
    if (seenSnippetIndices.has(sIndex)) continue;
    seenSnippetIndices.add(sIndex);

    const chunk = snippetMap.get(sIndex);
    if (chunk) {
      const docName = docFilenameMap.get(chunk.documentId.toHexString()) || 'Uploaded Notes';
      citations.push({
        chunkId: chunk._id.toHexString(),
        documentId: chunk.documentId.toHexString(),
        documentName: docName,
        page: chunk.page,
        pageNumber: chunk.page,
        snippet: chunk.text.slice(0, 200),
      });
    }
  }

  // Fallback: if LLM answered but emitted no [S1] citations, auto-cite the top
  // retrieved chunks so the user always sees which PDF was used as the source.
  if (citations.length === 0 && chunks.length > 0 && answerText.trim().length > 0) {
    const seen = new Set<string>();
    for (const chunk of chunks.slice(0, 3)) {
      const docIdStr = chunk.documentId.toHexString();
      if (seen.has(docIdStr)) continue;
      seen.add(docIdStr);
      const docName = docFilenameMap.get(docIdStr) || 'Uploaded Notes';
      citations.push({
        chunkId: chunk._id.toHexString(),
        documentId: docIdStr,
        documentName: docName,
        page: chunk.page,
        pageNumber: chunk.page,
        snippet: chunk.text.slice(0, 200),
      });
    }
  }

  // 11. Persist Messages & Usage Event
  const now = new Date();
  await deps.messages.insert({
    ownerId: req.ownerId,
    conversationId,
    role: 'user',
    content: req.question,
    language: lang,
    citations: [],
    grounded: true,
    createdAt: now,
  });

  await deps.messages.insert({
    ownerId: req.ownerId,
    conversationId,
    role: 'assistant',
    content: answerText,
    language: lang,
    citations,
    grounded: true,
    createdAt: now,
  });

  await deps.conversations.touch(conversationId);

  await deps.usageEvents.record({
    kind: 'chat',
    inputTokens,
    outputTokens,
  });

  return {
    conversationId,
    answer: answerText,
    citations,
    grounded: true,
  };
}
