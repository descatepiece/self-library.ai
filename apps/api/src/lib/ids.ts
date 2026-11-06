// src/lib/ids.ts
import { ObjectId } from 'mongodb';
import crypto from 'crypto';

/** Generate a request ID (compact, URL-safe) */
export function generateRequestId(): string {
  return crypto.randomBytes(12).toString('base64url');
}

/** Generate a random storage key for R2 */
export function generateStorageKey(ext: string): string {
  const rand = crypto.randomBytes(16).toString('hex');
  return `uploads/${rand}${ext ? '.' + ext.replace(/^\./, '') : ''}`;
}

/** Safe ObjectId creation — returns null on invalid strings */
export function toObjectId(value: string): ObjectId | null {
  if (!ObjectId.isValid(value)) return null;
  const oid = new ObjectId(value);
  if (oid.toHexString() !== value) return null;
  return oid;
}

/** ObjectId creation that throws on invalid */
export function requireObjectId(value: string, label = 'id'): ObjectId {
  const oid = toObjectId(value);
  if (!oid) {
    throw new Error(`Invalid ObjectId for ${label}: ${value}`);
  }
  return oid;
}

/** Create a new ObjectId */
export function newObjectId(): ObjectId {
  return new ObjectId();
}

/** Hash client IP address for GDPR/DPDP compliant audit logs */
export function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(ip || 'unknown').digest('hex').substring(0, 16);
}
