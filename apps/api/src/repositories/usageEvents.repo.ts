import { Db, ObjectId } from 'mongodb';
import { ScopedRepository } from './base';
import { UsageEventDoc } from './models';

export class UsageEventsRepository extends ScopedRepository<UsageEventDoc> {
  static fromDb(db: Db, ownerId: string): UsageEventsRepository {
    return new UsageEventsRepository(db.collection<UsageEventDoc>('usageEvents'), ownerId);
  }

  async record(event: Omit<UsageEventDoc, 'ownerId' | 'createdAt'>): Promise<void> {
    await this.insert({
      ...event,
      ownerId: this.ownerId,
      createdAt: new Date(),
    } as any);
  }

  async getDailyCount(kind: UsageEventDoc['kind'], since: Date): Promise<number> {
    return this.collection.countDocuments(
      this.scoped({
        kind,
        createdAt: { $gte: since },
      } as any)
    );
  }

  async getDailyTokens(since: Date): Promise<{ input: number; output: number }> {
    const results = await this.collection
      .aggregate<{ totalInput: number; totalOutput: number }>([
        {
          $match: this.scoped({
            createdAt: { $gte: since },
          } as any),
        },
        {
          $group: {
            _id: null,
            totalInput: { $sum: { $ifNull: ['$inputTokens', 0] } },
            totalOutput: { $sum: { $ifNull: ['$outputTokens', 0] } },
          },
        },
      ])
      .toArray();

    return {
      input: results[0]?.totalInput ?? 0,
      output: results[0]?.totalOutput ?? 0,
    };
  }
}

