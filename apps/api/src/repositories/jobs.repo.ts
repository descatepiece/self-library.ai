import { Collection, Db, ObjectId } from 'mongodb';
import { JobDoc } from './models';

const LEASE_MS = 60_000;

export class JobsRepository {
  constructor(private readonly col: Collection<JobDoc>) {}

  static fromDb(db: Db): JobsRepository {
    return new JobsRepository(db.collection<JobDoc>('jobs'));
  }

  async enqueue(doc: Omit<JobDoc, 'createdAt' | 'updatedAt' | 'attempts' | 'status'> & Partial<JobDoc>) {
    const now = new Date();
    const job: JobDoc = {
      ...doc,
      attempts: 0,
      status: 'queued',
      maxAttempts: doc.maxAttempts ?? 3,
      createdAt: now,
      updatedAt: now,
    };
    const result = await this.col.insertOne(job as JobDoc & { _id?: ObjectId });
    return { ...job, _id: result.insertedId };
  }

  async claimNext(workerId: string, type?: JobDoc['type']): Promise<(JobDoc & { _id: ObjectId }) | null> {
    const now = new Date();
    const claimed = await this.col.findOneAndUpdate(
      {
        $or: [
          { status: 'queued', ...(type ? { type } : {}) },
          { status: 'running', leaseUntil: { $lte: now }, ...(type ? { type } : {}) },
        ],
      },
      {
        $set: {
          status: 'running',
          leaseUntil: new Date(now.getTime() + LEASE_MS),
          workerId,
          updatedAt: now,
        },
        $inc: { attempts: 1 },
      },
      { sort: { createdAt: 1 }, returnDocument: 'after' },
    );
    return claimed;
  }

  async heartbeat(id: ObjectId, workerId: string): Promise<void> {
    await this.col.updateOne(
      { _id: id, workerId, status: 'running' },
      { $set: { leaseUntil: new Date(Date.now() + LEASE_MS), updatedAt: new Date() } },
    );
  }

  async markSucceeded(id: ObjectId): Promise<void> {
    await this.col.updateOne(
      { _id: id },
      { $set: { status: 'succeeded', updatedAt: new Date() }, $unset: { leaseUntil: '', lastError: '' } },
    );
  }

  async markFailed(id: ObjectId, lastError: string, retry: boolean): Promise<void> {
    await this.col.updateOne(
      { _id: id },
      {
        $set: {
          status: retry ? 'queued' : 'failed',
          lastError,
          updatedAt: new Date(),
        },
        $unset: { leaseUntil: '' },
      },
    );
  }

  async cancelForDocument(documentId: ObjectId): Promise<void> {
    await this.col.updateMany(
      { documentId, status: { $in: ['queued', 'running'] } },
      { $set: { status: 'failed', lastError: 'cancelled:document_deleted', updatedAt: new Date() } },
    );
  }
}
