import { Db, ObjectId, WithId } from 'mongodb';
import { ScopedRepository } from './base';
import { TestDoc } from './models';

export class TestsRepository extends ScopedRepository<TestDoc> {
  static fromDb(db: Db, ownerId: string): TestsRepository {
    return new TestsRepository(db.collection<TestDoc>('tests'), ownerId);
  }

  async listByLibrary(libraryId: ObjectId, page = 1, limit = 20): Promise<WithId<TestDoc>[]> {
    return this.collection
      .find(this.scoped({ libraryId } as any))
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async listAll(page = 1, limit = 50): Promise<WithId<TestDoc>[]> {
    return this.collection
      .find(this.scoped())
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async deleteByLibrary(libraryId: ObjectId): Promise<number> {
    const result = await this.collection.deleteMany(this.scoped({ libraryId } as any));
    return result.deletedCount ?? 0;
  }
}

