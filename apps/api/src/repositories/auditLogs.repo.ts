import { Collection, Db } from 'mongodb';
import { AuditLogDoc } from './models';

export class AuditLogsRepository {
  constructor(private readonly col: Collection<AuditLogDoc>) {}

  static fromDb(db: Db): AuditLogsRepository {
    return new AuditLogsRepository(db.collection<AuditLogDoc>('auditLogs'));
  }

  async log(entry: Omit<AuditLogDoc, 'createdAt'>): Promise<void> {
    await this.col.insertOne({
      ...entry,
      createdAt: new Date(),
    });
  }

  async findByOwner(ownerId: string, limit = 50): Promise<AuditLogDoc[]> {
    return this.col
      .find({ ownerId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }
}

