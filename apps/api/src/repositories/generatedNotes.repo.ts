import { Db, ObjectId, WithId } from 'mongodb';
import { ScopedRepository } from './base';
import { GeneratedNoteDoc } from './models';

export class GeneratedNotesRepository extends ScopedRepository<GeneratedNoteDoc> {
  static fromDb(db: Db, ownerId: string): GeneratedNotesRepository {
    return new GeneratedNotesRepository(db.collection<GeneratedNoteDoc>('generatedNotes'), ownerId);
  }

  async listByLibrary(libraryId: ObjectId, page = 1, limit = 20): Promise<WithId<GeneratedNoteDoc>[]> {
    return this.collection
      .find(this.scoped({ libraryId } as any))
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async listAll(page = 1, limit = 50): Promise<WithId<GeneratedNoteDoc>[]> {
    return this.collection
      .find(this.scoped())
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async updateContent(id: ObjectId, contentMd: string, title?: string): Promise<WithId<GeneratedNoteDoc> | null> {
    const update: any = { contentMd, updatedAt: new Date() };
    if (title) update.title = title;
    await this.collection.updateOne(this.scoped({ _id: id } as any), { $set: update });
    return this.findById(id);
  }

  async setExportKey(id: ObjectId, exportKey: string): Promise<void> {
    await this.collection.updateOne(this.scoped({ _id: id } as any), {
      $set: { exportKey, updatedAt: new Date() },
    });
  }

  async deleteByLibrary(libraryId: ObjectId): Promise<number> {
    const result = await this.collection.deleteMany(this.scoped({ libraryId } as any));
    return result.deletedCount ?? 0;
  }
}

