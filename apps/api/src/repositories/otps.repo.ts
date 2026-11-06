import { Collection, Db } from 'mongodb';
import { OtpDoc } from './models';
import { hashPassword, verifyPassword } from '../lib/password';
import { AppError, ErrorCode } from '../lib/errors';

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

export class OtpsRepository {
  constructor(private readonly col: Collection<OtpDoc>) {}

  static fromDb(db: Db): OtpsRepository {
    return new OtpsRepository(db.collection<OtpDoc>('otps'));
  }

  async createOtp(email: string, plainOtp: string): Promise<void> {
    const codeHash = await hashPassword(plainOtp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    await this.col.updateOne(
      { email: email.toLowerCase() },
      {
        $set: {
          codeHash,
          attempts: 0,
          maxAttempts: MAX_ATTEMPTS,
          expiresAt,
          createdAt: now,
        },
      },
      { upsert: true },
    );
  }

  async verifyOtp(email: string, plainOtp: string): Promise<boolean> {
    const normalized = email.toLowerCase();
    const record = await this.col.findOne({ email: normalized });

    if (!record) {
      throw new AppError(ErrorCode.BAD_REQUEST, 'Invalid or expired OTP');
    }

    if (new Date() > record.expiresAt) {
      await this.col.deleteOne({ email: normalized });
      throw new AppError(ErrorCode.BAD_REQUEST, 'OTP has expired. Please request a new one.');
    }

    if (record.attempts >= record.maxAttempts) {
      await this.col.deleteOne({ email: normalized });
      throw new AppError(ErrorCode.RATE_LIMITED, 'Too many incorrect attempts. Please request a new OTP.');
    }

    const matches = await verifyPassword(plainOtp, record.codeHash);
    if (!matches) {
      await this.col.updateOne({ email: normalized }, { $inc: { attempts: 1 } });
      throw new AppError(ErrorCode.BAD_REQUEST, 'Incorrect OTP code');
    }

    // Single-use: delete upon successful verification
    await this.col.deleteOne({ email: normalized });
    return true;
  }
}

