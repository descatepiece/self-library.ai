import { ObjectId } from 'mongodb';
import { createLogger } from '../lib/logger';
import { StorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { ConversationsRepository } from '../repositories/conversations.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { GeneratedNotesRepository } from '../repositories/generatedNotes.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { MessagesRepository } from '../repositories/messages.repo';
import { TestAttemptsRepository } from '../repositories/testAttempts.repo';
import { TestsRepository } from '../repositories/tests.repo';
import { UsersRepository } from '../repositories/users.repo';
import { AppError, ErrorCode } from '../lib/errors';

const log = createLogger('deletion');

export async function deleteDocumentFully(opts: {
  documentId: string;
  documents: DocumentsRepository;
  chunks: ChunksRepository;
  jobs: JobsRepository;
  libraries: LibrariesRepository;
  storage: StorageProvider;
}): Promise<void> {
  const doc = await opts.documents.findById(opts.documentId);
  if (!doc) {
    throw new AppError(ErrorCode.NOT_FOUND, 'Document not found');
  }

  await opts.documents.tombstone(doc._id);
  await opts.jobs.cancelForDocument(doc._id);

  try {
    await opts.chunks.deleteByDocument(doc._id);
  } catch (err) {
    log.warn({ err, documentId: doc._id.toHexString() }, 'Chunk cleanup failed; will retry');
  }

  try {
    await opts.storage.deleteObject(doc.storageKey);
  } catch (err) {
    log.warn({ err, key: doc.storageKey }, 'Storage cleanup failed; will retry');
  }

  await opts.libraries.incrementCounts(doc.libraryId, -1, -doc.sizeBytes);
}

export async function deleteLibraryFully(opts: {
  libraryId: string;
  documents: DocumentsRepository;
  chunks: ChunksRepository;
  jobs: JobsRepository;
  libraries: LibrariesRepository;
  storage: StorageProvider;
  tests?: TestsRepository;
  generatedNotes?: GeneratedNotesRepository;
}): Promise<void> {
  const library = await opts.libraries.findById(opts.libraryId);
  if (!library) {
    throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');
  }

  const docs = await opts.documents.listByLibrary(library._id, 1, 500);
  for (const doc of docs) {
    await deleteDocumentFully({
      documentId: doc._id.toHexString(),
      documents: opts.documents,
      chunks: opts.chunks,
      jobs: opts.jobs,
      libraries: opts.libraries,
      storage: opts.storage,
    });
  }

  if (opts.tests) {
    await opts.tests.deleteByLibrary(library._id);
  }
  if (opts.generatedNotes) {
    await opts.generatedNotes.deleteByLibrary(library._id);
  }

  await opts.libraries.deleteById(library._id);
}

export async function deleteAccountFully(opts: {
  ownerId: string;
  users: UsersRepository;
  libraries: LibrariesRepository;
  documents: DocumentsRepository;
  chunks: ChunksRepository;
  jobs: JobsRepository;
  conversations: ConversationsRepository;
  messages: MessagesRepository;
  tests: TestsRepository;
  testAttempts: TestAttemptsRepository;
  generatedNotes: GeneratedNotesRepository;
  storage: StorageProvider;
}): Promise<void> {
  const user = await opts.users.findById(opts.ownerId);
  if (!user) {
    throw new AppError(ErrorCode.NOT_FOUND, 'User not found');
  }

  // 1. Delete all libraries and their files
  const libs = await opts.libraries.list(1, 500);
  for (const lib of libs) {
    await deleteLibraryFully({
      libraryId: lib._id.toHexString(),
      documents: opts.documents,
      chunks: opts.chunks,
      jobs: opts.jobs,
      libraries: opts.libraries,
      storage: opts.storage,
      tests: opts.tests,
      generatedNotes: opts.generatedNotes,
    });
  }

  // 2. Delete conversations and messages
  const convs = await opts.conversations.list(1, 500);
  for (const conv of convs) {
    await opts.messages.deleteByConversation(conv._id);
    await opts.conversations.deleteById(conv._id);
  }

  // 3. Delete remaining tests and attempts
  const allTests = await opts.tests.findMany({}, 0, 500);
  for (const t of allTests) {
    await opts.testAttempts.deleteByTest(t._id);
    await opts.tests.deleteById(t._id);
  }

  // 4. Delete user record
  await opts.users.deleteById(user._id);
  log.info({ ownerId: opts.ownerId }, 'User account fully deleted');
}
