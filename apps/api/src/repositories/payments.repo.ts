import { Collection, Db } from 'mongodb';
import { PaymentDoc } from './models';

export class PaymentsRepository {
  constructor(private readonly col: Collection<PaymentDoc>) {}

  static fromDb(db: Db): PaymentsRepository {
    return new PaymentsRepository(db.collection<PaymentDoc>('payments'));
  }

  async recordPayment(payment: Omit<PaymentDoc, '_id' | 'createdAt'>): Promise<PaymentDoc> {
    const doc: PaymentDoc = {
      ...payment,
      createdAt: new Date(),
    };
    const res = await this.col.insertOne(doc);
    return { ...doc, _id: res.insertedId };
  }

  async findByOwner(ownerId: string, limit = 20): Promise<PaymentDoc[]> {
    return this.col
      .find({ ownerId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }

  async findByOrderId(orderId: string): Promise<PaymentDoc | null> {
    return this.col.findOne({ orderId });
  }
}

