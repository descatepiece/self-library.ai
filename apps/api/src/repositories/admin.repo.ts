import { Collection, Db, ObjectId } from 'mongodb';
import { UserDoc, LibraryDoc, DocumentDoc, ChunkDoc, JobDoc, AuditLogDoc, UsageEventDoc } from './models';
import { getPlanLimits, getPlanStorageBytes, PlanType } from '../lib/plans';

export interface AdminClusterStats {
  users: {
    total: number;
    free: number;
    compatible: number;
    max: number;
    pro: number;
  };
  libraries: {
    total: number;
  };
  documents: {
    total: number;
    ready: number;
    processing: number;
    failed: number;
    totalSizeBytes: number;
  };
  chunks: {
    total: number;
  };
  jobs: {
    queued: number;
    running: number;
    succeeded: number;
    failed: number;
  };
  system: {
    dbEngine: string;
    vectorEngine: string;
    objectStorage: string;
    llmProviders: string[];
    resendMcpConfigured: boolean;
    uptimeSeconds: number;
    nodeVersion: string;
  };
}

export interface UserQuotaDetails {
  plan: PlanType;
  storage: {
    usedBytes: number;
    maxBytes: number;
    remainingBytes: number;
    percentage: number;
  };
  questions: {
    usedToday: number;
    maxPerDay: number;
    remainingToday: number;
  };
  libraries: {
    used: number;
    max: number;
    remaining: number;
  };
  tests: {
    usedThisMonth: number;
    maxPerMonth: number;
    remainingThisMonth: number;
  };
}

export interface AdminUserListItem {
  id: string;
  email: string;
  name: string;
  plan: PlanType;
  preferredLanguage: string;
  isMinor: boolean;
  libraryCount: number;
  documentCount: number;
  storageUsedBytes: number;
  quota: UserQuotaDetails;
  createdAt: Date;
  updatedAt: Date;
}

export class AdminRepository {
  private readonly usersCol: Collection<UserDoc>;
  private readonly librariesCol: Collection<LibraryDoc>;
  private readonly documentsCol: Collection<DocumentDoc>;
  private readonly chunksCol: Collection<ChunkDoc>;
  private readonly jobsCol: Collection<JobDoc>;
  private readonly auditCol: Collection<AuditLogDoc>;
  private readonly usageCol: Collection<UsageEventDoc>;

  constructor(private readonly db: Db) {
    this.usersCol = db.collection<UserDoc>('users');
    this.librariesCol = db.collection<LibraryDoc>('libraries');
    this.documentsCol = db.collection<DocumentDoc>('documents');
    this.chunksCol = db.collection<ChunkDoc>('chunks');
    this.jobsCol = db.collection<JobDoc>('jobs');
    this.auditCol = db.collection<AuditLogDoc>('auditLogs');
    this.usageCol = db.collection<UsageEventDoc>('usageEvents');
  }

  static fromDb(db: Db): AdminRepository {
    return new AdminRepository(db);
  }

  async getClusterStats(): Promise<AdminClusterStats> {
    const [
      totalUsers,
      freeUsers,
      compatibleUsers,
      maxUsers,
      proUsers,
      totalLibraries,
      totalDocs,
      readyDocs,
      processingDocs,
      failedDocs,
      storageAgg,
      totalChunks,
      queuedJobs,
      runningJobs,
      succeededJobs,
      failedJobs,
    ] = await Promise.all([
      this.usersCol.countDocuments(),
      this.usersCol.countDocuments({ plan: 'free' }),
      this.usersCol.countDocuments({ plan: 'compatible' }),
      this.usersCol.countDocuments({ plan: 'max' }),
      this.usersCol.countDocuments({ plan: 'pro' }),
      this.librariesCol.countDocuments(),
      this.documentsCol.countDocuments({ status: { $ne: 'deleted' } }),
      this.documentsCol.countDocuments({ status: 'ready' }),
      this.documentsCol.countDocuments({ status: { $in: ['queued', 'extracting', 'chunking', 'embedding'] as any } }),
      this.documentsCol.countDocuments({ status: { $in: ['failed', 'rejected'] as any } }),
      this.documentsCol.aggregate<{ totalBytes: number }>([
        { $match: { status: { $ne: 'deleted' } } },
        { $group: { _id: null, totalBytes: { $sum: '$sizeBytes' } } },
      ]).toArray(),
      this.chunksCol.countDocuments(),
      this.jobsCol.countDocuments({ status: 'queued' }),
      this.jobsCol.countDocuments({ status: 'running' }),
      this.jobsCol.countDocuments({ status: 'succeeded' }),
      this.jobsCol.countDocuments({ status: 'failed' }),
    ]);

    const totalSizeBytes = storageAgg.length > 0 ? (storageAgg[0].totalBytes || 0) : 0;

    return {
      users: {
        total: totalUsers,
        free: freeUsers,
        compatible: compatibleUsers,
        max: maxUsers,
        pro: proUsers,
      },
      libraries: {
        total: totalLibraries,
      },
      documents: {
        total: totalDocs,
        ready: readyDocs,
        processing: processingDocs,
        failed: failedDocs,
        totalSizeBytes,
      },
      chunks: {
        total: totalChunks,
      },
      jobs: {
        queued: queuedJobs,
        running: runningJobs,
        succeeded: succeededJobs,
        failed: failedJobs,
      },
      system: {
        dbEngine: 'MongoDB Atlas 7.0 (M0 / Dedicated ReplicaSet)',
        vectorEngine: 'MongoDB Atlas Vector Search ($vectorSearch, text-embedding-004)',
        objectStorage: 'Cloudflare R2 (S3-compatible, EU/APAC Tier-0)',
        llmProviders: ['Google Gemini 1.5 Flash (Free Tier)', 'Ollama Llama 3.1 8B (Local Hybrid Fallback)'],
        resendMcpConfigured: true,
        uptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
      },
    };
  }

  async listUsers(limit = 100, skip = 0): Promise<AdminUserListItem[]> {
    const rawUsers = await this.usersCol
      .find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const items: AdminUserListItem[] = [];
    for (const u of rawUsers) {
      const ownerId = u._id.toHexString();
      const plan = (u.plan || 'free') as PlanType;
      const planLimits = getPlanLimits(plan);
      const maxStorageBytes = getPlanStorageBytes(plan);

      const [libCount, docCount, sizeAgg, questionsToday, testsThisMonth] = await Promise.all([
        this.librariesCol.countDocuments({ ownerId }),
        this.documentsCol.countDocuments({ ownerId, status: { $ne: 'deleted' } }),
        this.documentsCol.aggregate<{ total: number }>([
          { $match: { ownerId, status: { $ne: 'deleted' } } },
          { $group: { _id: null, total: { $sum: '$sizeBytes' } } },
        ]).toArray(),
        this.usageCol.countDocuments({ ownerId, kind: 'chat', createdAt: { $gte: todayStart } }),
        this.usageCol.countDocuments({ ownerId, kind: 'test_gen', createdAt: { $gte: monthStart } }),
      ]);

      const usedBytes = sizeAgg.length > 0 ? (sizeAgg[0].total || 0) : 0;
      const storageRemaining = Math.max(0, maxStorageBytes - usedBytes);
      const storagePct = maxStorageBytes > 0 ? Math.min(100, (usedBytes / maxStorageBytes) * 100) : 0;

      const quota: UserQuotaDetails = {
        plan,
        storage: {
          usedBytes,
          maxBytes: maxStorageBytes,
          remainingBytes: storageRemaining,
          percentage: Number(storagePct.toFixed(1)),
        },
        questions: {
          usedToday: questionsToday,
          maxPerDay: planLimits.maxQuestionsPerDay,
          remainingToday: Math.max(0, planLimits.maxQuestionsPerDay - questionsToday),
        },
        libraries: {
          used: libCount,
          max: planLimits.maxLibraries,
          remaining: Math.max(0, planLimits.maxLibraries - libCount),
        },
        tests: {
          usedThisMonth: testsThisMonth,
          maxPerMonth: planLimits.maxTestsPerMonth,
          remainingThisMonth: Math.max(0, planLimits.maxTestsPerMonth - testsThisMonth),
        },
      };

      items.push({
        id: ownerId,
        email: u.email,
        name: u.name,
        plan,
        preferredLanguage: u.preferredLanguage || 'hinglish',
        isMinor: Boolean(u.isMinor),
        libraryCount: libCount,
        documentCount: docCount,
        storageUsedBytes: usedBytes,
        quota,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      });
    }

    return items;
  }

  async updateUserPlan(userId: string, plan: PlanType): Promise<boolean> {
    const _id = new ObjectId(userId);
    const result = await this.usersCol.updateOne(
      { _id },
      { $set: { plan, updatedAt: new Date() } },
    );
    return result.matchedCount === 1;
  }

  async getRecentAuditLogs(limit = 50): Promise<AuditLogDoc[]> {
    return this.auditCol
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }
}
