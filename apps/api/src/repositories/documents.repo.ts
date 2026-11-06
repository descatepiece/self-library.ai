import { Db, ObjectId } from 'mongodb';
import { ScopedRepository } from './base';
import { DocumentDoc } from './models';
import { DocumentStatus } from '../schemas/documents.schema';

export class DocumentsRepository extends ScopedRepository<DocumentDoc> {
  static fromDb(db: Db, ownerId: string): DocumentsRepository {
    return new DocumentsRepository(db.collection<DocumentDoc>('documents'), ownerId);
  }

  async listByLibrary(libraryId: ObjectId | undefined, page = 1, limit = 20) {
    const filter = libraryId
      ? this.scoped({ libraryId, status: { $ne: 'deleted' } } as any)
      : this.scoped({ status: { $ne: 'deleted' } } as any);
    return this.collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async findByStorageKey(storageKey: string) {
    return this.collection.findOne(this.scoped({ storageKey } as any));
  }

  async findByFilename(libraryId: ObjectId, filename: string) {
    const re = new RegExp(`^${filename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    return this.collection.findOne(
      this.scoped({ libraryId, filename: re, status: { $ne: 'deleted' } } as any),
    );
  }

  async updateStatus(
    id: ObjectId,
    status: DocumentStatus | 'deleted',
    extra: Partial<DocumentDoc> = {},
  ): Promise<void> {
    await this.collection.updateOne(this.scoped({ _id: id } as any), {
      $set: { status, updatedAt: new Date(), ...extra },
    });
  }

  async tombstone(id: ObjectId): Promise<boolean> {
    const result = await this.collection.updateOne(this.scoped({ _id: id } as any), {
      $set: { status: 'deleted', updatedAt: new Date() },
    });
    return result.modifiedCount === 1 || result.matchedCount === 1;
  }
}
