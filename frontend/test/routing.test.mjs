import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveRoute } from '../src/router.js';
import { html } from '../src/dom.js';
test('Routes distinguish creation, details, editing and protected screens', () => {
  assert.deepEqual(resolveRoute('/campaigns/new'), { name: 'create' });
  assert.deepEqual(resolveRoute('/campaigns/abc'), { name: 'detail', id: 'abc' });
  assert.deepEqual(resolveRoute('/campaigns/abc/edit/'), { name: 'edit', id: 'abc' });
  assert.equal(resolveRoute('/admin/campaigns').name, 'moderation');
  assert.equal(resolveRoute('/my/donations').name, 'donations');
  assert.equal(resolveRoute('/campaigns/%ZZ').name, 'missing');
  assert.equal(resolveRoute('/unknown').name, 'missing');
});
test('User content cannot inject HTML into text or attribute values', () => {
  const title = '<img src=x onerror=alert(1)>', value = '\" autofocus onfocus=alert(1) x=\"';
  const result = html`<h1>${title}</h1><input value="${value}">${[html`<b>Safe</b>`, '<script>bad()</script>']}`.value;
  assert.ok(!result.includes('<img')); assert.ok(!result.includes('<script>'));
  assert.ok(result.includes('&lt;img')); assert.ok(result.includes('value="&quot;'));
  assert.ok(result.includes('<b>Safe</b>'));
});
