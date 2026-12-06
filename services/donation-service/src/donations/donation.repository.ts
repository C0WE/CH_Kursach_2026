import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
@Injectable()
export class DonationRepository {
  constructor(private readonly db: PrismaService) {}
  create(args: Prisma.DonationCreateArgs) {
    return this.db.donation.create(args);
  }
  findMany(args: Prisma.DonationFindManyArgs) {
    return this.db.donation.findMany(args);
  }
  aggregate(args: { where: Prisma.DonationWhereInput; _sum: { amountMinor: true }; _count: true }) {
    return this.db.donation.aggregate(args);
  }
  transaction<T>(action: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.db.$transaction(action);
  }
}
