import { Collection, Db, ObjectId } from 'mongodb';
import { UserDoc } from './models';

export class UsersRepository {
  constructor(private readonly col: Collection<UserDoc>) {}

  static fromDb(db: Db): UsersRepository {
    return new UsersRepository(db.collection<UserDoc>('users'));
  }

  async findByEmail(email: string): Promise<(UserDoc & { _id: ObjectId }) | null> {
    return this.col.findOne({ email: email.toLowerCase() });
  }

  async findById(id: string | ObjectId): Promise<(UserDoc & { _id: ObjectId }) | null> {
    const _id = typeof id === 'string' ? new ObjectId(id) : id;
    return this.col.findOne({ _id });
  }

  async create(doc: Omit<UserDoc, 'tokenVersion'> & Partial<Pick<UserDoc, 'tokenVersion'>>): Promise<UserDoc & { _id: ObjectId }> {
    const payload: UserDoc = {
      tokenVersion: 1,
      ...doc,
    };
    const result = await this.col.insertOne(payload as UserDoc & { _id?: ObjectId });
    return { ...payload, _id: result.insertedId };
  }

  async updateProfile(
    id: string | ObjectId,
    patch: Partial<Pick<UserDoc, 'name' | 'preferredLanguage'>>,
  ): Promise<void> {
    const _id = typeof id === 'string' ? new ObjectId(id) : id;
    await this.col.updateOne({ _id }, { $set: { ...patch, updatedAt: new Date() } });
  }

  async updatePlan(id: string | ObjectId, plan: UserDoc['plan']): Promise<boolean> {
    const _id = typeof id === 'string' ? new ObjectId(id) : id;
    const res = await this.col.updateOne({ _id }, { $set: { plan, updatedAt: new Date() } });
    return res.matchedCount === 1;
  }

  async revokeAllSessions(id: string | ObjectId): Promise<number> {
    const _id = typeof id === 'string' ? new ObjectId(id) : id;
    const result = await this.col.findOneAndUpdate(
      { _id },
      { $inc: { tokenVersion: 1 }, $set: { updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    return result?.tokenVersion ?? 1;
  }

  async upsertGoogleUser(googleId: string, email: string, name: string): Promise<UserDoc & { _id: ObjectId }> {
    const now = new Date();
    const existing = await this.findByEmail(email);
    if (existing) {
      if (!existing.googleId) {
        await this.col.updateOne({ _id: existing._id }, { $set: { googleId, updatedAt: now } });
      }
      return existing;
    }

    const newUser: UserDoc = {
      email: email.toLowerCase(),
      googleId,
      name,
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor: false,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    };

    const res = await this.col.insertOne(newUser as UserDoc & { _id?: ObjectId });
    return { ...newUser, _id: res.insertedId };
  }

  async upsertGithubUser(githubId: string, email: string, name: string): Promise<UserDoc & { _id: ObjectId }> {
    const now = new Date();
    const existing = await this.findByEmail(email);
    if (existing) {
      if (!existing.githubId) {
        await this.col.updateOne({ _id: existing._id }, { $set: { githubId, updatedAt: now } });
      }
      return existing;
    }

    const newUser: UserDoc = {
      email: email.toLowerCase(),
      githubId,
      name,
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor: false,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    };

    const res = await this.col.insertOne(newUser as UserDoc & { _id?: ObjectId });
    return { ...newUser, _id: res.insertedId };
  }

  async upsertMicrosoftUser(microsoftId: string, email: string, name: string): Promise<UserDoc & { _id: ObjectId }> {
    const now = new Date();
    const existing = await this.findByEmail(email);
    if (existing) {
      if (!existing.microsoftId) {
        await this.col.updateOne({ _id: existing._id }, { $set: { microsoftId, updatedAt: now } });
      }
      return existing;
    }

    const newUser: UserDoc = {
      email: email.toLowerCase(),
      microsoftId,
      name,
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor: false,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    };

    const res = await this.col.insertOne(newUser as UserDoc & { _id?: ObjectId });
    return { ...newUser, _id: res.insertedId };
  }

  async deleteById(id: string | ObjectId): Promise<boolean> {
    const _id = typeof id === 'string' ? new ObjectId(id) : id;
    const res = await this.col.deleteOne({ _id });
    return (res.deletedCount ?? 0) > 0;
  }
}
