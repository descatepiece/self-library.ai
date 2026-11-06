import { Db, ObjectId } from 'mongodb';
import { ScopedRepository } from './base';
import { ChunkDoc } from './models';
import { ATLAS_VECTOR_SEARCH_INDEX_NAME, ATLAS_TEXT_SEARCH_INDEX_NAME } from '../lib/atlasIndexes';

export interface ChunkSearchResult extends ChunkDoc {
  _id: ObjectId;
  score: number;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

export class ChunksRepository extends ScopedRepository<ChunkDoc> {
  static fromDb(db: Db, ownerId: string): ChunksRepository {
    return new ChunksRepository(db.collection<ChunkDoc>('chunks'), ownerId);
  }

  async deleteByDocument(documentId: ObjectId): Promise<number> {
    const result = await this.collection.deleteMany(this.scoped({ documentId } as any));
    return result.deletedCount ?? 0;
  }

  async bulkInsert(docs: ChunkDoc[]): Promise<number> {
    if (docs.length === 0) return 0;
    const payload = docs.map((d) => ({ ...d, ownerId: this.ownerId }));
    const result = await this.collection.insertMany(payload, { ordered: false });
    return result.insertedCount;
  }

  /**
   * Search chunks by vector similarity using Atlas Vector Search ($vectorSearch).
   * Falls back to in-memory cosine ranking on local MongoDB for dev/testing.
   */
  async vectorSearch(params: {
    queryVector: number[];
    libraryId: ObjectId;
    documentIds?: ObjectId[];
    limit?: number;
  }): Promise<ChunkSearchResult[]> {
    const limit = params.limit ?? 30;
    const filter: Record<string, unknown> = {
      ownerId: this.ownerId,
      libraryId: params.libraryId,
    };
    if (params.documentIds && params.documentIds.length > 0) {
      filter.documentId = { $in: params.documentIds };
    }

    // Try Atlas $vectorSearch first
    try {
      const pipeline = [
        {
          $vectorSearch: {
            index: ATLAS_VECTOR_SEARCH_INDEX_NAME,
            path: 'embedding',
            queryVector: params.queryVector,
            numCandidates: Math.max(100, limit * 4),
            limit,
            filter,
          },
        },
        {
          $project: {
            _id: 1,
            ownerId: 1,
            libraryId: 1,
            documentId: 1,
            chunkIndex: 1,
            page: 1,
            heading: 1,
            text: 1,
            tokenCount: 1,
            embedding: 1,
            embeddingModel: 1,
            createdAt: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ];
      const results = await this.collection.aggregate<ChunkSearchResult>(pipeline).toArray();
      if (results.length > 0) return results;
    } catch {
      // Fallback for local testing / non-Atlas environment
    }

    // Local in-memory fallback
    const candidates = await this.collection.find(this.scoped(filter as any)).toArray();
    const scored = candidates.map((c) => ({
      ...c,
      score: cosineSimilarity(params.queryVector, c.embedding),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit) as ChunkSearchResult[];
  }

  /**
   * Search chunks by keyword text matching using Atlas Search ($search).
   * Falls back to regex query on local MongoDB.
   */
  async textSearch(params: {
    query: string;
    libraryId: ObjectId;
    documentIds?: ObjectId[];
    limit?: number;
  }): Promise<ChunkSearchResult[]> {
    const limit = params.limit ?? 30;
    const filterClauses: any[] = [
      { equals: { path: 'ownerId', value: this.ownerId } },
      { equals: { path: 'libraryId', value: params.libraryId } },
    ];
    if (params.documentIds && params.documentIds.length > 0) {
      filterClauses.push({
        in: { path: 'documentId', value: params.documentIds },
      });
    }

    // Try Atlas Search
    try {
      const pipeline = [
        {
          $search: {
            index: ATLAS_TEXT_SEARCH_INDEX_NAME,
            compound: {
              must: [{ text: { query: params.query, path: 'text' } }],
              filter: filterClauses,
            },
          },
        },
        {
          $project: {
            _id: 1,
            ownerId: 1,
            libraryId: 1,
            documentId: 1,
            chunkIndex: 1,
            page: 1,
            heading: 1,
            text: 1,
            tokenCount: 1,
            embedding: 1,
            embeddingModel: 1,
            createdAt: 1,
            score: { $meta: 'searchScore' },
          },
        },
        { $limit: limit },
      ];
      const results = await this.collection.aggregate<ChunkSearchResult>(pipeline).toArray();
      if (results.length > 0) return results;
    } catch {
      // Fallback for local testing
    }

    // Local regex fallback
    const words = params.query.split(/\s+/).filter((w) => w.length > 2);
    if (words.length === 0) return [];
    const regexPattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const filter: Record<string, unknown> = {
      ownerId: this.ownerId,
      libraryId: params.libraryId,
      text: { $regex: regexPattern, $options: 'i' },
    };
    if (params.documentIds && params.documentIds.length > 0) {
      filter.documentId = { $in: params.documentIds };
    }

    const matches = await this.collection.find(this.scoped(filter as any)).limit(limit).toArray();
    return matches.map((m) => ({ ...m, score: 1.0 })) as ChunkSearchResult[];
  }

  /**
   * Measure actual storage footprint in bytes for a document's chunks
   */
  async getDocumentStorageStats(documentId: ObjectId): Promise<{
    chunkCount: number;
    totalTextBytes: number;
    totalVectorBytes: number;
    estimatedBsonBytes: number;
  }> {
    const chunks = await this.collection.find(this.scoped({ documentId } as any)).toArray();
    let totalTextBytes = 0;
    let totalVectorBytes = 0;
    for (const c of chunks) {
      totalTextBytes += Buffer.byteLength(c.text, 'utf8');
      totalVectorBytes += (c.embedding?.length ?? 0) * 4; // float32 = 4 bytes per dimension
    }
    // Estimated BSON overhead is ~150 bytes per document (ObjectIds, timestamps, field names)
    const estimatedBsonBytes = totalTextBytes + totalVectorBytes + chunks.length * 150;
    return {
      chunkCount: chunks.length,
      totalTextBytes,
      totalVectorBytes,
      estimatedBsonBytes,
    };
  }
}
