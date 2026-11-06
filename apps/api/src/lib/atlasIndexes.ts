// src/lib/atlasIndexes.ts
import { Collection } from 'mongodb';
import { logger } from './logger';
import { appConfig } from './config';

export const ATLAS_VECTOR_SEARCH_INDEX_NAME = 'vector_index';
export const ATLAS_TEXT_SEARCH_INDEX_NAME = 'text_index';

/**
 * Atlas Vector Search index definition on chunks.embedding
 * Filter fields: ownerId, libraryId, documentId
 */
export function getAtlasVectorIndexDefinition(dim = appConfig.embeddingDim) {
  return {
    name: ATLAS_VECTOR_SEARCH_INDEX_NAME,
    type: 'vectorSearch' as const,
    definition: {
      fields: [
        {
          type: 'vector',
          path: 'embedding',
          numDimensions: dim,
          similarity: 'cosine',
        },
        {
          type: 'filter',
          path: 'ownerId',
        },
        {
          type: 'filter',
          path: 'libraryId',
        },
        {
          type: 'filter',
          path: 'documentId',
        },
      ],
    },
  };
}

/**
 * Atlas Search compound full-text index on chunks.text
 * Filter fields: ownerId, libraryId, documentId
 */
export function getAtlasTextSearchIndexDefinition() {
  return {
    name: ATLAS_TEXT_SEARCH_INDEX_NAME,
    definition: {
      mappings: {
        dynamic: false,
        fields: {
          text: {
            type: 'string',
            analyzer: 'lucene.standard',
          },
          ownerId: {
            type: 'string',
          },
          libraryId: {
            type: 'objectId',
          },
          documentId: {
            type: 'objectId',
          },
        },
      },
    },
  };
}

/**
 * Attempt to ensure Atlas search indexes on MongoDB Atlas.
 * In local MongoDB (which lacks the Atlas Search daemon), this is caught and logged safely.
 */
export async function ensureAtlasSearchIndexes(chunksCollection: Collection<any>): Promise<void> {
  // Vector Search Index
  try {
    const vectorDef = getAtlasVectorIndexDefinition();
    if (typeof (chunksCollection as any).createSearchIndex === 'function') {
      await (chunksCollection as any).createSearchIndex(vectorDef);
      logger.info({ index: ATLAS_VECTOR_SEARCH_INDEX_NAME }, 'Atlas Vector Search index created or verified');
    }
  } catch (err: any) {
    // Expected to fail on local non-Atlas standalone Mongo
    logger.debug({ err: err?.message }, 'Skipping Atlas Vector Search index creation (requires MongoDB Atlas)');
  }

  // Full Text Search Index
  try {
    const textDef = getAtlasTextSearchIndexDefinition();
    if (typeof (chunksCollection as any).createSearchIndex === 'function') {
      await (chunksCollection as any).createSearchIndex(textDef);
      logger.info({ index: ATLAS_TEXT_SEARCH_INDEX_NAME }, 'Atlas Search text index created or verified');
    }
  } catch (err: any) {
    logger.debug({ err: err?.message }, 'Skipping Atlas Text Search index creation (requires MongoDB Atlas)');
  }
}

