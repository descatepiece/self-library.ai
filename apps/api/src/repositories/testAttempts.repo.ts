import { Db, ObjectId, WithId } from 'mongodb';
import { ScopedRepository } from './base';
import { TestAttemptAnswerDoc, TestAttemptDoc } from './models';

export class TestAttemptsRepository extends ScopedRepository<TestAttemptDoc> {
  static fromDb(db: Db, ownerId: string): TestAttemptsRepository {
    return new TestAttemptsRepository(db.collection<TestAttemptDoc>('testAttempts'), ownerId);
  }

  async findByTest(testId: ObjectId): Promise<WithId<TestAttemptDoc>[]> {
    return this.collection
      .find(this.scoped({ testId } as any))
      .sort({ createdAt: -1 })
      .toArray();
  }

  async listAll(page = 1, limit = 50): Promise<WithId<TestAttemptDoc>[]> {
    return this.collection
      .find(this.scoped())
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
  }

  async updateAnswers(id: ObjectId, answers: TestAttemptAnswerDoc[]): Promise<void> {
    await this.collection.updateOne(this.scoped({ _id: id, status: 'in_progress' } as any), {
      $set: { answers, updatedAt: new Date() },
    });
  }

  async submit(id: ObjectId, score: number, answers: TestAttemptAnswerDoc[]): Promise<void> {
    const now = new Date();
    await this.collection.updateOne(this.scoped({ _id: id } as any), {
      $set: {
        score,
        answers,
        status: 'submitted',
        submittedAt: now,
        updatedAt: now,
      },
    });
  }

  async deleteByTest(testId: ObjectId): Promise<number> {
    const result = await this.collection.deleteMany(this.scoped({ testId } as any));
    return result.deletedCount ?? 0;
  }
}

