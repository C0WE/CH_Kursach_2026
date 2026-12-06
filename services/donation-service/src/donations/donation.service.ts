import { Injectable } from '@nestjs/common';
import { DonationRepository } from './donation.repository';
import { fail } from '../common';
import { CampaignClient } from '../campaign-client';
import { PaymentProvider } from '../payment';
import { CreateDto } from './dto';

const serialize = (d: any) => ({ ...d, amountMinor: Number(d.amountMinor) });
@Injectable()
export class DonationService {
  constructor(
    private readonly db: DonationRepository,
    private readonly campaigns: CampaignClient,
    private readonly payment: PaymentProvider,
  ) {}
  async create(dto: CreateDto, userId: string) {
    const c = await this.campaigns.eligibility(dto.campaignId);
    if (!c.acceptsDonations || c.status !== 'active' || c.currency !== dto.currency)
      fail(409, 'CAMPAIGN_NOT_ACTIVE', 'Акция не принимает пожертвования');
    return serialize(
      await this.db.create({
        data: {
          ...dto,
          amountMinor: BigInt(dto.amountMinor),
          userId,
          attempts: { create: { externalReference: this.payment.reference() } },
        },
      }),
    );
  }
  async mine(userId: string) {
    return (
      await this.db.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 200 })
    ).map(serialize);
  }
  async total(campaignId: string) {
    const result = await this.db.aggregate({
      where: { campaignId, status: 'success' },
      _sum: { amountMinor: true },
      _count: true,
    });
    return {
      campaignId,
      amountMinor: (result._sum.amountMinor ?? 0n).toString(),
      currency: 'RUB',
      donationsCount: result._count,
    };
  }
  async confirm(id: string, userId: string) {
    if (process.env.DEMO_PAYMENTS_ENABLED !== 'true')
      fail(403, 'DEMO_DISABLED', 'Тестовая оплата отключена');
    return this.db.transaction(async (tx) => {
      const donation = await tx.donation.findUnique({ where: { id } });
      if (!donation) fail(404, 'DONATION_NOT_FOUND', 'Пожертвование не найдено');
      if (donation.userId !== userId)
        fail(403, 'NOT_OWNER', 'Доступно только автору пожертвования');
      if (donation.status === 'success') return serialize(donation);
      if (donation.status !== 'pending')
        fail(409, 'INVALID_PAYMENT_STATE', 'Этот платёж нельзя подтвердить');
      const changed = await tx.donation.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'success', paidAt: new Date() },
      });
      if (changed.count) {
        const attempts = await tx.paymentAttempt.updateMany({
          where: { donationId: id, status: 'created' },
          data: { status: 'confirmed' },
        });
        if (attempts.count !== 1)
          fail(409, 'INVALID_PAYMENT_ATTEMPT', 'Платёжная попытка отсутствует или неоднозначна');
      }
      return serialize(await tx.donation.findUniqueOrThrow({ where: { id } }));
    });
  }
}
