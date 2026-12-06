import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
@Injectable()
export class CampaignRepository {
  constructor(private readonly db: PrismaService) {}
  findMany(args: Prisma.CampaignFindManyArgs) {
    return this.db.campaign.findMany(args);
  }
  findUnique(args: Prisma.CampaignFindUniqueArgs) {
    return this.db.campaign.findUnique(args);
  }
  create(args: Prisma.CampaignCreateArgs) {
    return this.db.campaign.create(args);
  }
  updateMany(args: Prisma.CampaignUpdateManyArgs) {
    return this.db.campaign.updateMany(args);
  }
}
