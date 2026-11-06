import { describe, expect, it } from 'vitest';
import { signInSchema, signUpSchema } from '../src/schemas/auth.schema';
import { chatRequestSchema } from '../src/schemas/chat.schema';
import { listDocumentsQuerySchema } from '../src/schemas/documents.schema';
import { generateNotesSchema } from '../src/schemas/notes.schema';
import { generateTestSchema } from '../src/schemas/tests.schema';
import { initiateUploadSchema } from '../src/schemas/uploads.schema';
import { createLibrarySchema } from '../src/schemas/libraries.schema';
import { updateProfileSchema } from '../src/schemas/me.schema';

describe('route validation schemas', () => {
  it('rejects extra keys on auth, library, upload, and profile bodies', () => {
    expect(signInSchema.safeParse({ email: 'a@b.com', password: 'password1', extra: true }).success).toBe(false);
    expect(signUpSchema.safeParse({ email: 'nope', password: 'short', name: '' }).success).toBe(false);
    expect(createLibrarySchema.safeParse({ name: 'Physics', $gt: '' }).success).toBe(false);
    expect(
      initiateUploadSchema.safeParse({
        libraryId: 'not-an-id',
        filename: 'a.pdf',
        mime: 'application/pdf',
        sizeBytes: 10,
        sha256: 'c'.repeat(64),
      }).success,
    ).toBe(false);
    expect(updateProfileSchema.safeParse({ name: 'Aarav', nested: { $ne: 1 } }).success).toBe(false);
  });

  it('requires chat, notes, and tests to name a library', () => {
    expect(chatRequestSchema.safeParse({ question: 'hi' }).success).toBe(false);
    expect(generateNotesSchema.safeParse({ kind: 'summary' }).success).toBe(false);
    expect(generateTestSchema.safeParse({ difficulty: 'easy' }).success).toBe(false);
    expect(listDocumentsQuerySchema.safeParse({ libraryId: 'bad', page: 1 }).success).toBe(false);
  });
});
