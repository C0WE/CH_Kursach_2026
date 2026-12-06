import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
const base = process.env.BASE_URL || 'http://localhost:8081';
const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
function compose(action, service) {
  const result = spawnSync('docker', ['compose', action, service], { stdio: 'inherit' });
  assert.equal(result.status, 0, `docker compose ${action} ${service}`);
}
async function request(path, method = 'GET', body, token) {
  const response = await fetch(base + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => ({})) };
}
async function ready(path, token) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await request(path, 'GET', undefined, token)).status === 200) return;
    } catch {}
    await setTimeout(500);
  }
  assert.fail(`Сервис не восстановился: ${path}`);
}
test('Независимость сервисов при отказах (Docker Compose)', async () => {
  const token = (
    await request('/auth/login', 'POST', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
  ).body.accessToken;
  assert.ok(token);
  const campaigns = (await request('/campaigns')).body;
  assert.ok(campaigns.length, 'Нужна хотя бы одна активная кампания');
  const id = campaigns[0].id;
  compose('stop', 'donation-service');
  try {
    assert.equal((await request('/campaigns')).status, 200);
    assert.ok((await request(`/donations/campaign/${id}/total`)).status >= 500);
  } finally {
    compose('start', 'donation-service');
    await ready('/donations/my', token);
  }
  const before = (await request('/donations/my', 'GET', undefined, token)).body.length;
  compose('stop', 'campaign-service');
  try {
    assert.equal(
      (
        await request(
          '/donations',
          'POST',
          { campaignId: id, amountMinor: 100, currency: 'RUB' },
          token,
        )
      ).status,
      503,
    );
    assert.equal((await request('/donations/my', 'GET', undefined, token)).body.length, before);
  } finally {
    compose('start', 'campaign-service');
    await ready('/campaigns');
  }
  compose('stop', 'auth-service');
  try {
    assert.equal((await request('/campaigns?mine=true', 'GET', undefined, token)).status, 200);
    assert.ok(
      (
        await request('/auth/login', 'POST', {
          email: env.ADMIN_EMAIL,
          password: env.ADMIN_PASSWORD,
        })
      ).status >= 500,
    );
  } finally {
    compose('start', 'auth-service');
    await ready('/auth/me', token);
  }
});
