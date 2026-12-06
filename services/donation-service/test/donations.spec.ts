import { DonationRepository } from '../src/donations/donation.repository';
import 'reflect-metadata';
import { DonationService } from '../src/donations/donation.service';
import { CampaignClient } from '../src/campaign-client';
import { DemoPaymentAdapter } from '../src/payment';
describe('Пожертвования', () => {
  const dto = { campaignId: 'campaign', amountMinor: 10000, currency: 'RUB' };
  test('Неактивная кампания: 409 без записи в БД', async () => {
    const db: any = { donation: { create: jest.fn() } };
    const client: any = {
      eligibility: jest
        .fn()
        .mockResolvedValue({ status: 'pending', acceptsDonations: false, currency: 'RUB' }),
    };
    await expect(
      new DonationService(new DonationRepository(db), client, new DemoPaymentAdapter()).create(
        dto,
        'user',
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(db.donation.create).not.toHaveBeenCalled();
  });
  test('Недоступный сервис акций: 503 без записи', async () => {
    const original = global.fetch;
    global.fetch = jest.fn().mockRejectedValue(new Error('network'));
    const db: any = { donation: { create: jest.fn() } };
    try {
      await expect(
        new DonationService(
          new DonationRepository(db),
          new CampaignClient(),
          new DemoPaymentAdapter(),
        ).create(dto, 'user'),
      ).rejects.toMatchObject({ status: 503 });
      expect(db.donation.create).not.toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledTimes(2);
    } finally {
      global.fetch = original;
    }
  });
  test('Повторное подтверждение не меняет сумму и попытку', async () => {
    process.env.DEMO_PAYMENTS_ENABLED = 'true';
    const donation: any = { id: 'id', userId: 'user', status: 'pending', amountMinor: 10000n };
    const tx: any = {
      donation: {
        findUnique: jest.fn(async () => ({ ...donation })),
        updateMany: jest.fn(async () => {
          donation.status = 'success';
          return { count: 1 };
        }),
        findUniqueOrThrow: jest.fn(async () => ({ ...donation })),
      },
      paymentAttempt: { updateMany: jest.fn(async () => ({ count: 1 })) },
    };
    const db: any = { $transaction: (fn: any) => fn(tx) };
    const service = new DonationService(
      new DonationRepository(db),
      {} as any,
      new DemoPaymentAdapter(),
    );
    await service.confirm('id', 'user');
    await service.confirm('id', 'user');
    expect(tx.donation.updateMany).toHaveBeenCalledTimes(1);
    expect(tx.paymentAttempt.updateMany).toHaveBeenCalledTimes(1);
  });
  test('Чужой платёж подтвердить нельзя', async () => {
    process.env.DEMO_PAYMENTS_ENABLED = 'true';
    const tx: any = { donation: { findUnique: async () => ({ userId: 'owner' }) } };
    const service = new DonationService(
      new DonationRepository({ $transaction: (fn: any) => fn(tx) } as any),
      {} as any,
      new DemoPaymentAdapter(),
    );
    await expect(service.confirm('id', 'stranger')).rejects.toMatchObject({ status: 403 });
  });
  test('При выключенном demo БД не вызывается', async () => {
    process.env.DEMO_PAYMENTS_ENABLED = 'false';
    const db: any = { $transaction: jest.fn() };
    await expect(
      new DonationService(new DonationRepository(db), {} as any, new DemoPaymentAdapter()).confirm(
        'id',
        'user',
      ),
    ).rejects.toMatchObject({ status: 403 });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
