import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base = process.env.BASE_URL || 'http://localhost:8081';
const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
async function request(path, method = 'GET', body, token) {
  const res = await fetch(base + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
test('Полный сценарий: регистрация → модерация → параллельное подтверждение', async () => {
  const email = `test-${Date.now()}@example.org`,
    password = 'test-password-123';
  assert.equal(
    (await request('/auth/register', 'POST', { name: 'Тестовый пользователь', email, password }))
      .status,
    201,
  );
  assert.equal(
    (await request('/auth/register', 'POST', { name: 'Повтор', email, password })).status,
    409,
  );
  assert.equal((await request('/auth/login', 'POST', { email, password: 'wrong' })).status, 401);
  const user = (await request('/auth/login', 'POST', { email, password })).body.accessToken;
  const admin = (
    await request('/auth/login', 'POST', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
  ).body.accessToken;
  assert.ok(user);
  assert.ok(admin);
  const data = {
    title: 'Акция для автоматического теста',
    description:
      'Поможем проверить архитектуру и все основные сценарии благотворительной платформы.',
    goalAmountMinor: 100000,
    currency: 'RUB',
  };
  assert.equal((await request('/campaigns', 'POST', data)).status, 401);
  assert.equal((await request('/campaigns', 'POST', data, 'not-a-token')).status, 401);
  const parts = user.split('.');
  parts[2] = (parts[2][0] === 'a' ? 'b' : 'a') + parts[2].slice(1);
  assert.equal((await request('/campaigns', 'POST', data, parts.join('.'))).status, 401);
  const campaign = (await request('/campaigns', 'POST', data, user)).body;
  assert.ok(campaign.id);
  assert.equal((await request(`/campaigns/${campaign.id}`)).status, 404);
  assert.equal(
    (await request(`/campaigns/${campaign.id}`, 'PATCH', { title: 'Чужая правка' }, admin)).status,
    403,
  );
  const donationData = { campaignId: campaign.id, amountMinor: 12345, currency: 'RUB' };
  assert.equal((await request('/donations', 'POST', donationData, user)).status, 409);
  assert.equal(
    (await request(`/campaigns/${campaign.id}/status`, 'PATCH', { status: 'active' }, user)).status,
    403,
  );
  assert.equal(
    (await request(`/campaigns/${campaign.id}/status`, 'PATCH', { status: 'active' }, admin)).body
      .status,
    'active',
  );
  assert.equal((await request(`/campaigns/${campaign.id}`)).status, 200);
  const donation = (await request('/donations', 'POST', donationData, user)).body;
  assert.ok(donation.id);
  assert.equal(
    (await request(`/donations/${donation.id}/confirm-demo`, 'POST', undefined, admin)).status,
    403,
  );
  const results = await Promise.all(
    Array.from({ length: 8 }, () =>
      request(`/donations/${donation.id}/confirm-demo`, 'POST', undefined, user),
    ),
  );
  assert.ok(results.every((r) => r.body.status === 'success'));
  assert.equal(
    (await request(`/donations/campaign/${campaign.id}/total`)).body.amountMinor,
    '12345',
  );
  assert.equal(
    (await request('/donations/my', 'GET', undefined, user)).body.filter(
      (d) => d.id === donation.id,
    ).length,
    1,
  );
  assert.equal(
    (await request(`/campaigns/${campaign.id}/status`, 'PATCH', { status: 'completed' }, user)).body
      .status,
    'completed',
  );
  assert.equal((await request('/donations', 'POST', donationData, user)).status, 409);
});
