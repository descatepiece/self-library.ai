// src/lib/sanitize.ts

import { ObjectId } from 'mongodb';

const SAFE_MONGO_OPERATORS = new Set([
  '$ne',
  '$in',
  '$nin',
  '$gt',
  '$gte',
  '$lt',
  '$lte',
  '$regex',
  '$options',
  '$exists',
  '$all',
  '$elemMatch',
  '$size',
  '$set',
  '$inc',
  '$or',
  '$and',
]);

/**
 * Recursively strip disallowed keys starting with '$' (e.g. $where, $function)
 * or containing '.' from an object to prevent NoSQL injection attacks.
 * Returns a sanitized deep copy, preserving BSON types like ObjectId, Date, and RegExp.
 */
export function sanitize<T>(input: T): T {
  if (input === null || input === undefined) return input;

  if (
    input instanceof Date ||
    input instanceof ObjectId ||
    input instanceof RegExp ||
    (typeof input === 'object' && (input as any)?._bsontype === 'ObjectId')
  ) {
    return input;
  }

  if (Array.isArray(input)) {
    return input.map((item) => sanitize(item)) as unknown as T;
  }

  if (typeof input === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      // Disallow dots in keys (path injection)
      if (key.includes('.')) {
        continue;
      }
      // Allow only recognized safe MongoDB operators if key starts with '$'
      if (key.startsWith('$') && !SAFE_MONGO_OPERATORS.has(key)) {
        continue;
      }
      cleaned[key] = sanitize(value);
    }
    return cleaned as T;
  }

  return input;
}
