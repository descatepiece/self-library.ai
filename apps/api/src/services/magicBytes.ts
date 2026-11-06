// src/services/magicBytes.ts
// Magic-byte signatures for file type detection and MIME validation.

export interface MagicSignature {
  offset: number;
  bytes: number[];
  mime: string;
  extensions: string[];
}

/**
 * Known magic byte signatures.
 * PDF: %PDF
 * ZIP (DOCX/PPTX/XLSX): PK\x03\x04
 * PNG: \x89PNG\r\n\x1a\n
 * JPEG: \xFF\xD8\xFF
 * WebP: RIFF....WEBP
 */
const SIGNATURES: MagicSignature[] = [
  {
    offset: 0,
    bytes: [0x25, 0x50, 0x44, 0x46], // %PDF
    mime: 'application/pdf',
    extensions: ['pdf'],
  },
  {
    offset: 0,
    bytes: [0x50, 0x4b, 0x03, 0x04], // PK\x03\x04 — ZIP container (DOCX, PPTX, XLSX, etc.)
    mime: 'application/zip',
    extensions: ['zip', 'docx', 'pptx', 'xlsx'],
  },
  {
    offset: 0,
    bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], // PNG
    mime: 'image/png',
    extensions: ['png'],
  },
  {
    offset: 0,
    bytes: [0xff, 0xd8, 0xff], // JPEG
    mime: 'image/jpeg',
    extensions: ['jpg', 'jpeg'],
  },
];

/** MIME types we consider ZIP-based (Office Open XML). */
const ZIP_BASED_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // PPTX
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // XLSX
]);

/** MIME types that are plain text. */
const TEXT_MIMES = new Set([
  'text/plain',
  'text/markdown',
  'text/csv',
]);

/** All allowed MIME types for upload. */
export const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/markdown',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

/**
 * Detect the actual MIME type of a buffer using magic bytes.
 * Returns the detected MIME, or null if unrecognised.
 */
export function detectMimeFromBuffer(buffer: Buffer): string | null {
  // WebP: RIFF + WEBP at offset 8
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 && // RIFF
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50   // WEBP
  ) {
    return 'image/webp';
  }

  for (const sig of SIGNATURES) {
    if (buffer.length < sig.offset + sig.bytes.length) continue;
    let match = true;
    for (let i = 0; i < sig.bytes.length; i++) {
      if (buffer[sig.offset + i] !== sig.bytes[i]) {
        match = false;
        break;
      }
    }
    if (match) return sig.mime;
  }

  return null;
}

export interface MimeValidationResult {
  valid: boolean;
  detectedMime: string | null;
  /** Error reason if invalid. */
  reason?: string;
}

/**
 * Validate that a buffer's magic bytes match (or are compatible with) the declared MIME type.
 * For text files we skip magic-byte checks (no reliable signature).
 */
export function validateMimeType(buffer: Buffer, declaredMime: string): MimeValidationResult {
  // Check if the declared MIME is allowed at all
  if (!ALLOWED_MIMES.has(declaredMime)) {
    return { valid: false, detectedMime: null, reason: `MIME type '${declaredMime}' is not allowed` };
  }

  // Text files have no reliable magic bytes
  if (TEXT_MIMES.has(declaredMime)) {
    return { valid: true, detectedMime: declaredMime };
  }

  const detected = detectMimeFromBuffer(buffer);
  if (!detected) {
    return { valid: false, detectedMime: null, reason: 'Could not detect file type from magic bytes' };
  }

  // Direct match
  if (detected === declaredMime) {
    return { valid: true, detectedMime: detected };
  }

  // ZIP-based Office formats: magic bytes show application/zip, but declared is a specific Office MIME
  if (detected === 'application/zip' && ZIP_BASED_MIMES.has(declaredMime)) {
    return { valid: true, detectedMime: declaredMime };
  }

  return {
    valid: false,
    detectedMime: detected,
    reason: `Magic bytes indicate '${detected}' but declared MIME is '${declaredMime}'`,
  };
}

/**
 * Check decompression ratio to guard against zip bombs.
 * @param compressedSize  Size of the compressed buffer (bytes).
 * @param decompressedSize  Size after decompression (bytes).
 * @param maxRatio  Maximum allowed ratio (default 100:1).
 * @returns true if the ratio is within safe limits.
 */
export function isDecompressionRatioSafe(
  compressedSize: number,
  decompressedSize: number,
  maxRatio = 100,
): boolean {
  if (compressedSize <= 0) return false;
  return decompressedSize / compressedSize <= maxRatio;
}
