import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDevServer } from '../scripts/dev.mjs';
test('Static server supports deep links, JS MIME and real 404 for missing assets', async () => {
  const server = createDevServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(base + '/campaigns/example', { headers: { Accept: 'text/html' } });
    assert.equal(page.status, 200); assert.match(await page.text(), /src\/main\.js/);
    const js = await fetch(base + '/src/main.js'); assert.equal(js.status, 200); assert.match(js.headers.get('content-type'), /javascript/);
    assert.equal((await fetch(base + '/src/missing.js')).status, 404);
    assert.equal((await fetch(base + '/package.json')).status, 404);
    assert.equal((await fetch(base + '/src/..%2f..%2fpackage.json')).status, 403);
    assert.equal((await fetch(base + '/api/unknown')).status, 404);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
