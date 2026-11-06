import { Db, ObjectId, WithId } from 'mongodb';
import { ScopedRepository } from './base';
import { MessageDoc } from './models';

export class MessagesRepository extends ScopedRepository<MessageDoc> {
  static fromDb(db: Db, ownerId: string): MessagesRepository {
    return new MessagesRepository(db.collection<MessageDoc>('messages'), ownerId);
  }

  async listByConversation(conversationId: ObjectId, limit = 50): Promise<WithId<MessageDoc>[]> {
    return this.collection
      .find(this.scoped({ conversationId } as any))
      .sort({ createdAt: 1 })
      .limit(limit)
      .toArray();
  }

  async getRecentHistory(conversationId: ObjectId, limit = 6): Promise<WithId<MessageDoc>[]> {
    const messages = await this.collection
      .find(this.scoped({ conversationId } as any))
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    return messages.reverse();
  }

  async deleteByConversation(conversationId: ObjectId): Promise<number> {
    const result = await this.collection.deleteMany(this.scoped({ conversationId } as any));
    return result.deletedCount ?? 0;
  }
}

