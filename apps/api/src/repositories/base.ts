import { Collection, Filter, ObjectId, OptionalUnlessRequiredId, WithId } from 'mongodb';
import { sanitize } from '../lib/sanitize';
import { requireObjectId } from '../lib/ids';

export class ScopedRepository<T extends { ownerId: string }> {
  constructor(
    protected readonly collection: Collection<T>,
    protected readonly ownerId: string,
  ) {}

  protected scoped(filter: Filter<T> = {}): Filter<T> {
    const cleaned = sanitize(filter) as Filter<T>;
    return { ...cleaned, ownerId: this.ownerId };
  }

  async findById(id: string | ObjectId): Promise<WithId<T> | null> {
    const _id = typeof id === 'string' ? requireObjectId(id) : id;
    return this.collection.findOne(this.scoped({ _id } as Filter<T>));
  }

  async findMany(filter: Filter<T> = {}, skip = 0, limit = 20): Promise<WithId<T>[]> {
    return this.collection
      .find(this.scoped(filter))
      .skip(skip)
      .limit(limit)
      .toArray();
  }

  async count(filter: Filter<T> = {}): Promise<number> {
    return this.collection.countDocuments(this.scoped(filter));
  }

  async insert(doc: OptionalUnlessRequiredId<T>): Promise<WithId<T>> {
    const payload = { ...doc, ownerId: this.ownerId } as OptionalUnlessRequiredId<T>;
    const result = await this.collection.insertOne(payload);
    return { ...(payload as T), _id: result.insertedId } as WithId<T>;
  }

  async deleteById(id: string | ObjectId): Promise<boolean> {
    const _id = typeof id === 'string' ? requireObjectId(id) : id;
    const result = await this.collection.deleteOne(this.scoped({ _id } as Filter<T>));
    return result.deletedCount === 1;
  }
}
