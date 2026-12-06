import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, json } from '../src/api/client.js';
test('API sends JWT and JSON, and exposes validation errors', async () => {
  const client = createApiClient({ fetchImpl: async (url, options) => {
    assert.equal(url, '/api/campaigns');
    assert.equal(options.headers.Authorization, 'Bearer token');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.body, '{"title":"Example"}');
    return Response.json({ message: ['Invalid title', 'Invalid goal'] }, { status: 400 });
  } });
  client.setToken('token');
  await assert.rejects(client.request('/campaigns', json('POST', { title: 'Example' })), /Invalid title\. Invalid goal/);
});
test('401 clears expired JWT and subsequent requests are anonymous', async () => {
  let expired = 0, calls = 0;
  const client = createApiClient({ onExpired: () => expired++, fetchImpl: async (_url, options) => {
    if (calls++ === 0) return Response.json({}, { status: 401 });
    assert.equal(options.headers.Authorization, undefined); return Response.json([]);
  } });
  client.setToken('expired');
  await assert.rejects(client.request('/auth/me'));
  await client.request('/campaigns'); assert.equal(expired, 1);
});
test('Late 401 for an old token does not log out a new session', async () => {
  let respond, expired = false;
  const pending = new Promise(resolve => { respond = resolve; });
  const client = createApiClient({ onExpired: () => { expired = true; }, fetchImpl: async (_url, options) => {
    if (options.headers.Authorization === 'Bearer old') return pending;
    assert.equal(options.headers.Authorization, 'Bearer new'); return Response.json({ id: 'new-user' });
  } });
  client.setToken('old'); const oldRequest = client.request('/auth/me');
  client.setToken('new'); respond(Response.json({}, { status: 401 }));
  await assert.rejects(oldRequest); assert.equal(expired, false);
  assert.equal((await client.request('/auth/me')).id, 'new-user');
});
test('Leaving a page aborts its fetch request', async () => {
  const controller = new AbortController();
  const client = createApiClient({ fetchImpl: async (_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true });
  }) });
  const pending = client.request('/campaigns', { signal: controller.signal });
  controller.abort(); await assert.rejects(pending, { name: 'AbortError' });
});
