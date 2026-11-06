import { Db, ObjectId, WithId } from 'mongodb';
import { ScopedRepository } from './base';
import { ConversationDoc } from './models';

export class ConversationsRepository extends ScopedRepository<ConversationDoc> {
  static fromDb(db: Db, ownerId: string): ConversationsRepository {
    return new ConversationsRepository(db.collection<ConversationDoc>('conversations'), ownerId);
  }

  async list(page = 1, limit = 20): Promise<WithId<ConversationDoc>[]> {
    return this.collection
      .find(this.scoped())
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async findByLibrary(libraryId: ObjectId, limit = 20): Promise<WithId<ConversationDoc>[]> {
    return this.collection
      .find(this.scoped({ libraryId } as any))
      .sort({ updatedAt: -1 })
      .limit(limit)
      .toArray();
  }

  async touch(id: ObjectId, newTitle?: string): Promise<void> {
    const update: any = { $set: { updatedAt: new Date() } };
    if (newTitle) {
      update.$set.title = newTitle;
    }
    await this.collection.updateOne(this.scoped({ _id: id } as any), update);
  }
}

