import { Injectable } from '@nestjs/common';
import { CampaignStatus } from '@prisma/client';
import { timingSafeEqual } from 'node:crypto';
import { CampaignRepository } from './campaign.repository';
import { Actor, fail } from '../common';
import { canRead, assertTransition } from '../policy';
import { CreateDto, UpdateDto, ListDto } from './dto';

const serialize = (c: any) => ({ ...c, goalAmountMinor: Number(c.goalAmountMinor) });
@Injectable()
export class CampaignService {
  constructor(private readonly db: CampaignRepository) {}
  async list(query: ListDto, user?: Actor) {
    if (query.mine === 'true' && !user) fail(401, 'LOGIN_REQUIRED', 'Войдите в аккаунт');
    if (
      query.mine !== 'true' &&
      query.status &&
      query.status !== 'active' &&
      user?.role !== 'admin'
    )
      fail(403, 'ADMIN_REQUIRED', 'Недостаточно прав');
    return (
      await this.db.findMany({
        where: {
          ...(query.mine === 'true' ? { creatorId: user!.sub } : {}),
          ...(query.status
            ? { status: query.status }
            : query.mine === 'true'
              ? {}
              : { status: 'active' as const }),
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      })
    ).map(serialize);
  }
  async get(id: string, user?: Actor) {
    const c = await this.db.findUnique({ where: { id } });
    if (!c || !canRead(c, user)) fail(404, 'CAMPAIGN_NOT_FOUND', 'Акция не найдена');
    return serialize(c);
  }
  async create(dto: CreateDto, user: Actor) {
    return serialize(
      await this.db.create({
        data: { ...dto, creatorId: user.sub, goalAmountMinor: BigInt(dto.goalAmountMinor) },
      }),
    );
  }
  async update(id: string, dto: UpdateDto, user: Actor) {
    const c = await this.db.findUnique({ where: { id } });
    if (!c) fail(404, 'CAMPAIGN_NOT_FOUND', 'Акция не найдена');
    if (c.creatorId !== user.sub) fail(403, 'NOT_OWNER', 'Редактировать акцию может только автор');
    if (c.status !== 'pending')
      fail(409, 'CAMPAIGN_NOT_PENDING', 'Изменение доступно только до модерации');
    const result = await this.db.updateMany({
      where: { id, status: 'pending' },
      data: {
        ...dto,
        ...(dto.goalAmountMinor !== undefined
          ? { goalAmountMinor: BigInt(dto.goalAmountMinor) }
          : {}),
      },
    });
    if (!result.count) fail(409, 'STATE_CHANGED', 'Статус уже изменился. Обновите страницу');
    return this.get(id, user);
  }
  async transition(id: string, status: CampaignStatus, user: Actor) {
    const c = await this.get(id, user);
    assertTransition(c, status, user);
    const result = await this.db.updateMany({ where: { id, status: c.status }, data: { status } });
    if (!result.count) fail(409, 'STATE_CHANGED', 'Статус уже изменился. Обновите страницу');
    return this.get(id, user);
  }
  async eligibility(id: string, token?: string) {
    const secret = process.env.INTERNAL_SERVICE_TOKEN;
    if (
      !secret ||
      !token ||
      Buffer.byteLength(secret) !== Buffer.byteLength(token) ||
      !timingSafeEqual(Buffer.from(secret), Buffer.from(token))
    )
      fail(401, 'SERVICE_AUTH_REQUIRED', 'Неверный сервисный ключ');
    const c = await this.db.findUnique({ where: { id } });
    if (!c) fail(404, 'CAMPAIGN_NOT_FOUND', 'Акция не найдена');
    return {
      id: c.id,
      status: c.status,
      currency: c.currency,
      acceptsDonations: c.status === 'active',
    };
  }
}
