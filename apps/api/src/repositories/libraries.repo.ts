import { Db, ObjectId } from 'mongodb';
import { ScopedRepository } from './base';
import { LibraryDoc } from './models';

export class LibrariesRepository extends ScopedRepository<LibraryDoc> {
  static fromDb(db: Db, ownerId: string): LibrariesRepository {
    return new LibrariesRepository(db.collection<LibraryDoc>('libraries'), ownerId);
  }

  async list(page = 1, limit = 20): Promise<(LibraryDoc & { _id: ObjectId })[]> {
    return this.collection
      .find(this.scoped())
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async incrementCounts(id: ObjectId, docsDelta: number, bytesDelta: number): Promise<void> {
    await this.collection.updateOne(this.scoped({ _id: id } as any), {
      $inc: { documentCount: docsDelta, totalSizeBytes: bytesDelta },
      $set: { updatedAt: new Date() },
    });
  }

  async updateFields(id: ObjectId, fields: Partial<Pick<LibraryDoc, 'name' | 'description'>>): Promise<void> {
    await this.collection.updateOne(this.scoped({ _id: id } as any), {
      $set: { ...fields, updatedAt: new Date() },
    });
  }
}
