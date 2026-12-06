import { Actor, fail } from './common';
export function canRead(campaign: { status: string; creatorId: string }, user?: Actor) {
  return campaign.status === 'active' || user?.sub === campaign.creatorId || user?.role === 'admin';
}
export function assertTransition(
  campaign: { status: string; creatorId: string },
  next: string,
  user: Actor,
) {
  if (campaign.status === 'pending' && ['active', 'rejected'].includes(next)) {
    if (user.role !== 'admin')
      fail(403, 'ADMIN_REQUIRED', 'Только администратор может модерировать акции');
    return;
  }
  if (campaign.status === 'active' && next === 'completed') {
    if (user.role !== 'admin' && user.sub !== campaign.creatorId)
      fail(403, 'NOT_OWNER', 'Недостаточно прав');
    return;
  }
  fail(409, 'INVALID_TRANSITION', 'Этот переход статуса недоступен');
}
