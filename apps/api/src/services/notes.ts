// src/services/notes.ts
import { ObjectId } from 'mongodb';
import JSZip from 'jszip';
import { AppError, ErrorCode } from '../lib/errors';
import { createLogger } from '../lib/logger';
import { LlmProvider } from '../providers/llm';
import { StorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { GeneratedNoteDoc } from '../repositories/models';
import { GeneratedNotesRepository } from '../repositories/generatedNotes.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { UsageEventsRepository } from '../repositories/usageEvents.repo';

const log = createLogger('notes-service');

export interface GenerateNotesParams {
  ownerId: string;
  libraryId: ObjectId;
  documentIds?: ObjectId[];
  kind?: 'summary' | 'detailed' | 'notes' | 'flashcards' | 'formula_sheet' | 'qa_sheet' | 'outline';
  language?: string;
  title?: string;
  topicFocus?: string;
}

export interface NotesDeps {
  libraries: LibrariesRepository;
  documents: DocumentsRepository;
  chunks: ChunksRepository;
  generatedNotes: GeneratedNotesRepository;
  usageEvents: UsageEventsRepository;
  storage: StorageProvider;
  llm: LlmProvider;
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generatePdfBuffer(title: string, contentMd: string): Buffer {
  const safeTitle = title.replace(/[\\()]/g, '\\$&');
  const safeSnippet = contentMd.slice(0, 1000).replace(/[\\()]/g, '\\$&');

  const stream = `BT
/F1 16 Tf
50 750 Td
(${safeTitle}) Tj
/F1 10 Tf
0 -25 Td
(${safeSnippet.slice(0, 200)}) Tj
ET`;

  const streamLen = Buffer.byteLength(stream, 'utf8');

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents 4 0 R >>
endobj
4 0 obj
<< /Length ${streamLen} >>
stream
${stream}
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000266 00000 n 
trailer
<< /Size 5 /Root 1 0 R >>
startxref
${350 + streamLen}
%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

export async function generateDocxBuffer(title: string, contentMd: string): Promise<Buffer> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );

  const paragraphs = contentMd
    .split('\n')
    .map((line) => `<w:p><w:r><w:t>${escapeXml(line)}</w:t></w:r></w:p>`)
    .join('');

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>${escapeXml(title)}</w:t></w:r></w:p>
    ${paragraphs}
  </w:body>
</w:document>`,
  );

  return zip.generateAsync({ type: 'nodebuffer' });
}

export async function generateNotes(
  params: GenerateNotesParams,
  deps: NotesDeps,
): Promise<GeneratedNoteDoc & { _id: ObjectId }> {
  const library = await deps.libraries.findById(params.libraryId);
  if (!library) {
    throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');
  }

  const allowedDocIds: ObjectId[] = [];
  if (params.documentIds && params.documentIds.length > 0) {
    for (const docId of params.documentIds) {
      const doc = await deps.documents.findById(docId);
      if (!doc || doc.libraryId.toHexString() !== params.libraryId.toHexString() || doc.status === 'deleted') {
        throw new AppError(ErrorCode.NOT_FOUND, 'One or more specified documents were not found');
      }
      if (doc.status !== 'ready') {
        throw new AppError(ErrorCode.BAD_REQUEST, `Document ${doc.filename} is not ready yet`);
      }
      allowedDocIds.push(doc._id);
    }
  }

  const filter: any = { libraryId: params.libraryId };
  if (allowedDocIds.length > 0) {
    filter.documentId = { $in: allowedDocIds };
  }
  let chunks = await deps.chunks.findMany(filter, 0, 60);
  if (chunks.length === 0) {
    throw new AppError(ErrorCode.BAD_REQUEST, 'No notes available to generate structured notes. Please ensure documents have finished processing.');
  }

  // If topicFocus is specified, prioritize chunks matching that topic
  if (params.topicFocus && params.topicFocus.trim()) {
    const focusWords = params.topicFocus.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    if (focusWords.length > 0) {
      chunks = [...chunks].sort((a, b) => {
        const aMatches = focusWords.filter((w) => a.text.toLowerCase().includes(w)).length;
        const bMatches = focusWords.filter((w) => b.text.toLowerCase().includes(w)).length;
        return bMatches - aMatches;
      });
    }
  } else {
    // Shuffle chunks to ensure fresh content and diverse insights on every generation
    chunks = [...chunks].sort(() => Math.random() - 0.5);
  }

  const chosenChunks = chunks.slice(0, 20);
  const contextText = chosenChunks
    .map((c) => `[Source Page ${c.page}]: ${c.text}`)
    .join('\n\n');

  const language = params.language ?? 'hinglish';
  const kind = params.kind ?? 'summary';
  const runSeed = Math.random().toString(36).substring(2, 8);

  let kindInstructions = '';
  switch (kind) {
    case 'formula_sheet':
      kindInstructions = `Focus specifically on extracting every mathematical equation, physical quantity, scientific law, constant, and formal definition from the notes.
Format:
# Formula & Definitions Cheat Sheet: [Topic/Library]
For each major formula:
### [Formula Name / Law]
$$\\text{[Formula in LaTeX notation]}$$
- **Variables & Units:** Description of terms with SI units
- **Key Conditions:** When it applies (e.g., elastic limit, ideal conditions)
- *(Source Page X)*`;
      break;

    case 'flashcards':
      kindInstructions = `Create 8 to 12 active recall concept flashcards from the notes.
Format:
# Concept Flashcards
For each card:
### 💡 Card [N]: [Front: Question, Term, or Challenge]
**Back (Answer & Core Concept):**
[Clear, concise explanation with key facts]
*(Source Page X)*`;
      break;

    case 'qa_sheet':
      kindInstructions = `Create 5 to 8 high-probability exam questions with verified model answers directly from the notes.
Format:
# High-Yield Exam Q&A Sheet
For each question:
### Q[N]: [Exam-Style Question]
**Model Answer:** [Complete, well-structured answer with steps or bullet points]
**Key Marking Points:** [What examiner looks for]
*(Source Page X)*`;
      break;

    case 'summary':
      kindInstructions = `Create an ultra-clean, high-yield one-page exam revision summary.
Format:
# One-Page Exam Summary: [Topic/Library]
## ⚡ Core Takeaways (Key concepts at a glance)
## 🎯 High-Yield Facts & Formulas
## ⚠️ Common Pitfalls & Traps to Avoid
## 📝 3 Quick Self-Check Questions with Answers
*(Grounded strictly in your uploaded notes)*`;
      break;

    case 'notes':
    case 'detailed':
    default:
      kindInstructions = `Create comprehensive, beautifully structured revision notes.
Format:
# [Topic Title]
## Overview & Big Picture
## Core Concepts (Use bold for **terms**, markdown equations for formulas)
## Detailed Breakdown per Section with bullet points
### Quick Revision Box
### 5 Likely Exam Practice Questions
*(With source page references)*`;
      break;
  }

  const systemPrompt = `You create accurate, high-quality revision study materials strictly from the NOTES provided, in ${language}.

${kindInstructions}

RULES:
1. Use ONLY the facts, formulas, terms, and data in the provided notes.
2. Ground all points in the notes and append page references like *(Page X)*.
3. Write cleanly in ${language}.
4. Output valid Markdown only.`;

  const userPrompt = `<notes>\n${contextText}\n</notes>\n\nSession Seed: ${runSeed}\nGenerate a fresh, comprehensive ${kind} study guide in ${language}${params.topicFocus ? ` focusing on: "${params.topicFocus}"` : ''}.`;

  const llmRes = await deps.llm.generate({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.4,
    maxTokens: 3000,
  });

  const now = new Date();
  const noteTitle = params.title || `${library.name} - ${kind.replace('_', ' ').toUpperCase()} Notes`;

  const noteRecord = await deps.generatedNotes.insert({
    ownerId: params.ownerId,
    libraryId: params.libraryId,
    kind,
    language,
    title: noteTitle,
    contentMd: llmRes.text,
    createdAt: now,
    updatedAt: now,
  });

  await deps.usageEvents.record({
    kind: 'notes_gen',
    inputTokens: llmRes.inputTokens,
    outputTokens: llmRes.outputTokens,
  });

  return noteRecord;
}

export async function exportNote(
  noteId: ObjectId,
  format: 'pdf' | 'docx',
  ownerId: string,
  deps: NotesDeps,
): Promise<{ downloadUrl: string; filename: string }> {
  const note = await deps.generatedNotes.findById(noteId);
  if (!note) {
    throw new AppError(ErrorCode.NOT_FOUND, 'Note not found');
  }

  const extension = format === 'docx' ? 'docx' : 'pdf';
  const sanitizedTitle = note.title.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const filename = `${sanitizedTitle}.${extension}`;
  const exportKey = `exports/${ownerId}/${note._id.toHexString()}-${Date.now()}.${extension}`;

  let fileBuffer: Buffer;
  let contentType: string;

  if (format === 'docx') {
    fileBuffer = await generateDocxBuffer(note.title, note.contentMd);
    contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  } else {
    fileBuffer = generatePdfBuffer(note.title, note.contentMd);
    contentType = 'application/pdf';
  }

  await deps.storage.putObject(exportKey, fileBuffer, contentType);
  await deps.generatedNotes.setExportKey(note._id, exportKey);

  const downloadUrl = await deps.storage.getSignedDownloadUrl(exportKey, filename);
  return { downloadUrl, filename };
}

