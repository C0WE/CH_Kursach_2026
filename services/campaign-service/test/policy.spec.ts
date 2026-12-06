import { canRead, assertTransition } from '../src/policy';
const owner = { sub: 'owner', role: 'user' as const },
  stranger = { sub: 'stranger', role: 'user' as const },
  admin = { sub: 'admin', role: 'admin' as const };
describe('Доступ и модерация', () => {
  test('Неопубликованные акции скрыты от гостя и других пользователей', () => {
    for (const status of ['pending', 'rejected', 'completed']) {
      const campaign = { creatorId: owner.sub, status };
      expect(canRead(campaign)).toBe(false);
      expect(canRead(campaign, stranger)).toBe(false);
      expect(canRead(campaign, owner)).toBe(true);
      expect(canRead(campaign, admin)).toBe(true);
    }
  });
  test('Активные акции доступны гостям', () =>
    expect(canRead({ creatorId: 'owner', status: 'active' })).toBe(true));
  test('Только администратор одобряет заявку', () => {
    const c = { creatorId: 'owner', status: 'pending' };
    expect(() => assertTransition(c, 'active', owner)).toThrow();
    expect(() => assertTransition(c, 'active', admin)).not.toThrow();
  });
  test('Активный сбор завершает владелец или администратор', () => {
    const c = { creatorId: 'owner', status: 'active' };
    expect(() => assertTransition(c, 'completed', stranger)).toThrow();
    expect(() => assertTransition(c, 'completed', owner)).not.toThrow();
    expect(() => assertTransition(c, 'completed', admin)).not.toThrow();
  });
  test('Повторная публикация отклонённой акции запрещена', () =>
    expect(() =>
      assertTransition({ creatorId: 'owner', status: 'rejected' }, 'active', admin),
    ).toThrow());
});
