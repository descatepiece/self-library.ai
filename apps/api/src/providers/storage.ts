import fs from 'fs/promises';
import path from 'path';
import { appConfig } from '../lib/config';
import { createLogger } from '../lib/logger';

const log = createLogger('storage');

export interface StorageProvider {
  putObject(key: string, body: Buffer, contentType: string): Promise<void>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
  headObject(key: string): Promise<{ exists: boolean; sizeBytes: number }>;
  getSignedUploadUrl(key: string, contentType: string, sizeBytes: number): Promise<string>;
  getSignedDownloadUrl(key: string, filename: string): Promise<string>;
}

function safeKey(key: string): string {
  return key.replace(/\.\./g, '').replace(/^\/+/, '');
}

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly root = process.env['LOCAL_STORAGE_DIR'] || path.join(process.cwd(), '.data', 'storage')) {}

  private fullPath(key: string): string {
    return path.join(this.root, safeKey(key));
  }

  async putObject(key: string, body: Buffer, _contentType: string): Promise<void> {
    const dest = this.fullPath(key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, body);
  }

  async getObject(key: string): Promise<Buffer> {
    return fs.readFile(this.fullPath(key));
  }

  async deleteObject(key: string): Promise<void> {
    await fs.unlink(this.fullPath(key)).catch(() => undefined);
  }

  async headObject(key: string): Promise<{ exists: boolean; sizeBytes: number }> {
    try {
      const stat = await fs.stat(this.fullPath(key));
      return { exists: true, sizeBytes: stat.size };
    } catch {
      return { exists: false, sizeBytes: 0 };
    }
  }

  async getSignedUploadUrl(key: string, _contentType: string, _sizeBytes: number): Promise<string> {
    return `${appConfig.apiOrigin}/v1/uploads/blob/${encodeURIComponent(key)}`;
  }

  async getSignedDownloadUrl(key: string, filename: string): Promise<string> {
    const q = new URLSearchParams({ filename });
    return `${appConfig.apiOrigin}/v1/files/${encodeURIComponent(key)}?${q.toString()}`;
  }
}

export class MemoryStorageProvider implements StorageProvider {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    this.objects.set(key, { body, contentType });
  }

  async getObject(key: string): Promise<Buffer> {
    const obj = this.objects.get(key);
    if (!obj) throw new Error(`Object not found: ${key}`);
    return obj.body;
  }

  async deleteObject(key: string): Promise<void> {
    this.objects.delete(key);
  }

  async headObject(key: string): Promise<{ exists: boolean; sizeBytes: number }> {
    const obj = this.objects.get(key);
    if (!obj) return { exists: false, sizeBytes: 0 };
    return { exists: true, sizeBytes: obj.body.length };
  }

  async getSignedUploadUrl(key: string): Promise<string> {
    return `${appConfig.apiOrigin}/v1/uploads/blob/${encodeURIComponent(key)}`;
  }

  async getSignedDownloadUrl(key: string, filename: string): Promise<string> {
    return `${appConfig.apiOrigin}/v1/files/${encodeURIComponent(key)}?filename=${encodeURIComponent(filename)}`;
  }
}

export class S3StorageProvider implements StorageProvider {
  private clientPromise: Promise<any> | null = null;

  private async client() {
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        const { S3Client } = await import('@aws-sdk/client-s3');
        const endpoint =
          appConfig.r2Endpoint ||
          (appConfig.r2AccountId ? `https://${appConfig.r2AccountId}.r2.cloudflarestorage.com` : undefined);
        return new S3Client({
          region: 'auto',
          endpoint,
          forcePathStyle: true,
          credentials: {
            accessKeyId: appConfig.r2AccessKeyId,
            secretAccessKey: appConfig.r2SecretAccessKey,
          },
        });
      })();
    }
    return this.clientPromise;
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.client();
    await client.send(
      new PutObjectCommand({
        Bucket: appConfig.r2Bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async getObject(key: string): Promise<Buffer> {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.client();
    const res = await client.send(new GetObjectCommand({ Bucket: appConfig.r2Bucket, Key: key }));
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) throw new Error(`Empty object: ${key}`);
    return Buffer.from(bytes);
  }

  async deleteObject(key: string): Promise<void> {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.client();
    await client.send(new DeleteObjectCommand({ Bucket: appConfig.r2Bucket, Key: key }));
  }

  async headObject(key: string): Promise<{ exists: boolean; sizeBytes: number }> {
    try {
      const { HeadObjectCommand } = await import('@aws-sdk/client-s3');
      const client = await this.client();
      const res = await client.send(new HeadObjectCommand({ Bucket: appConfig.r2Bucket, Key: key }));
      return { exists: true, sizeBytes: res.ContentLength ?? 0 };
    } catch {
      return { exists: false, sizeBytes: 0 };
    }
  }

  async getSignedUploadUrl(key: string, contentType: string, sizeBytes: number): Promise<string> {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const client = await this.client();
    return getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: appConfig.r2Bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: sizeBytes,
      }),
      { expiresIn: appConfig.signedUrlTtlSeconds },
    );
  }

  async getSignedDownloadUrl(key: string, filename: string): Promise<string> {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const client = await this.client();
    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: appConfig.r2Bucket,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${filename.replace(/"/g, '')}"`,
      }),
      { expiresIn: appConfig.signedUrlTtlSeconds },
    );
  }
}

let _storage: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (_storage) return _storage;
  const kind = process.env['STORAGE_PROVIDER'] || 'local';
  if (kind === 's3' || kind === 'r2') {
    _storage = new S3StorageProvider();
    log.info('Using S3/R2 storage provider');
  } else if (kind === 'memory') {
    _storage = new MemoryStorageProvider();
    log.info('Using in-memory storage provider');
  } else {
    _storage = new LocalStorageProvider();
    log.info('Using local filesystem storage provider');
  }
  return _storage;
}

export function setStorageProvider(provider: StorageProvider | null): void {
  _storage = provider;
}
