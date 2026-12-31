import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createAdminServer } from './server.mjs';

test('authorized login, refresh, management, profile, recovery, and logout', async t => {
  const adminOrigin = 'https://admin.example.test';
  const site = 'https://www.example.test';
  const storage = 'https://storage.lootops.me';
  const token = 'mock.admin.session';
  const profile = { uid: '1', email: 'admin@example.test', name: 'Admin', role: 'admin' };
  let expired = false;
  let unavailable = false;
  let recoveryRequested = false;
  let testsSent = 0;
  const backup = 'lootops-webhooks-v1.demo_ciphertext';
  const subscriptions = new Set();
  const nativeFetch = globalThis.fetch;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const body = options.body ? JSON.parse(options.body) : {};
    if (url.startsWith(storage)) {
      if (unavailable) throw new Error('simulated network outage');
      if (url === storage + '/auth/login') {
        assert.equal(options.method, 'POST');
        if (body.password !== 'correct') return Response.json({}, { status: 401 });
        return Response.json({ success: true, token, profile: { role: 'admin' } });
      }
      if (url === storage + '/auth/forgot-password') {
        recoveryRequested = true;
        assert.deepEqual(body, { email: profile.email });
        return Response.json({ success: true });
      }
      assert.equal(url, storage + '/auth/me');
      assert.equal(options.headers.Authorization, 'Bearer ' + token);
      if (expired) return Response.json({}, { status: 401 });
      if (options.method === 'PUT') {
        assert.deepEqual(body, { name: 'Updated Admin', avatar: 'https://example.test/avatar.jpg' });
        Object.assign(profile, body);
        return new Response(null, { status: 204 });
      }
      return Response.json({ profile });
    }

    assert.equal(url, site + '/api/admin/webhooks');
    assert.equal(options.headers.Authorization, 'Bearer ' + token);
    assert.equal(options.redirect, 'error');
    if (options.method === 'POST') {
      if (body.action === 'export') return Response.json({ backup });
      if (body.action === 'import') {
        assert.equal(body.backup, backup);
        return Response.json({ added: 1 });
      }
      if (body.action === 'test') {
        assert.deepEqual(body, { action: 'test', id: '42', type: 'subscription', thread: null });
        testsSent++;
        if (testsSent === 2) return Response.json({}, { status: 422 });
        return Response.json({ ok: true });
      }
      assert.equal(body.webhookUrl, 'https://discord.com/api/webhooks/42/private_token');
      subscriptions.add('42');
    }
    if (options.method === 'DELETE') subscriptions.delete(body.id);
    return Response.json({ subscriptions: Array.from(subscriptions), configured: [] });
  });

  const server = createAdminServer({ adminUrl: adminOrigin, siteUrl: site });
  t.after(() => server.close());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = (path, { fields, upload, cookie, origin = adminOrigin } = {}) => nativeFetch(base + path, {
    method: fields || upload ? 'POST' : 'GET',
    redirect: 'manual',
    headers: { Origin: origin, ...(cookie && { Cookie: cookie }) },
    body: upload ?? (fields && new URLSearchParams(fields)),
  });

  const credentials = { email: profile.email, password: 'correct' };
  assert.equal((await call('/')).headers.get('location'), '/login');
  assert.equal((await call('/webhooks/export')).headers.get('location'), '/login');
  assert.equal((await call('/logo.png')).headers.get('content-type'), 'image/png');
  assert.equal((await call('/login')).headers.get('referrer-policy'), 'same-origin');
  assert.equal((await call('/register')).status, 404);
  assert.equal((await call('/login', { fields: credentials, origin: site })).status, 403);
  assert.equal((await call('/login', { fields: { ...credentials, email: 'invalid' } })).status, 400);
  assert.equal((await call('/login', { fields: { ...credentials, password: 'incorrect' } })).status, 401);

  profile.role = 'member';
  const denied = await call('/login', { fields: credentials });
  assert.equal(denied.status, 403);
  assert.match(await denied.text(), /returned the role “member”/);
  assert.match(denied.headers.get('set-cookie'), /Max-Age=0/);
  delete profile.role;
  const missingRole = await call('/login', { fields: credentials });
  assert.equal(missingRole.status, 403);
  assert.match(await missingRole.text(), /did not return an account role/);
  profile.role = 'admin';
  assert.equal((await call('/login', { fields: credentials })).status, 303);

  profile.role = 'super_admin';
  const signedIn = await call('/login', { fields: credentials });
  assert.equal(signedIn.status, 303);
  const session = signedIn.headers.get('set-cookie');
  assert.match(session, /^__Host-lootops_admin=mock\.admin\.session; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+; Secure$/);
  const cookie = session.split(';')[0];
  assert.match(await (await call('/', { cookie })).text(), /Discord webhooks/);
  const downloaded = await call('/webhooks/export', { cookie });
  assert.equal(downloaded.headers.get('content-disposition'), 'attachment; filename="lootops-webhooks.lootops"');
  assert.equal(await downloaded.text(), backup);
  const upload = new FormData();
  upload.append('backup', new Blob([backup]), 'lootops-webhooks.lootops');
  const restored = await call('/webhooks/import', { cookie, upload });
  assert.equal(restored.headers.get('location'), '/?notice=backup-restored');
  assert.equal((await call('/webhooks/add', {
    cookie, fields: { webhookUrl: 'https://discord.com/api/webhooks/42/private_token' },
  })).status, 303);
  const refreshed = await (await call('/', { cookie })).text();
  assert.match(refreshed, /Remove webhook 42/);
  assert.match(refreshed, /Send test to webhook 42/);
  assert.doesNotMatch(refreshed, /private_token|mock\.admin\.session/);
  const testFields = { id: '42', type: 'subscription' };
  const tested = await call('/webhooks/test', { cookie, fields: testFields });
  assert.equal(tested.headers.get('location'), '/?notice=webhook-tested');
  assert.match(await (await call('/?notice=webhook-tested', { cookie })).text(), /Test message delivered to the webhook/);
  const rejectedTest = await call('/webhooks/test', { cookie, fields: testFields });
  assert.equal(rejectedTest.status, 422);
  assert.match(await rejectedTest.text(), /The provider rejected the test/);
  assert.equal(testsSent, 2);
  assert.equal((await call('/webhooks/remove', { cookie, fields: { id: '42' } })).status, 303);
  assert.equal(subscriptions.size, 0);

  const edited = await call('/profile', { cookie, fields: {
    name: 'Updated Admin', avatar: 'https://example.test/avatar.jpg', role: 'superadmin',
  } });
  assert.equal(edited.status, 303);
  assert.match(await (await call('/', { cookie })).text(), /Updated Admin/);
  const recovery = await call('/forgot-password', { fields: { email: profile.email } });
  assert.equal(recovery.status, 200);
  assert.match(await recovery.text(), /check your inbox/);
  assert.equal(recoveryRequested, true);

  unavailable = true;
  assert.equal((await call('/', { cookie })).status, 503);
  unavailable = false;
  profile.role = 'member';
  assert.equal((await call('/webhooks/add', { cookie, fields: { webhookUrl: 'blocked' } })).status, 403);
  profile.role = 'admin';
  expired = true;
  const expiredPage = await call('/webhooks/remove', { cookie, fields: { id: '42' } });
  assert.equal(expiredPage.status, 401);
  assert.match(expiredPage.headers.get('set-cookie'), /Max-Age=0/);
  const loggedOut = await call('/logout', { cookie, fields: {} });
  assert.equal(loggedOut.headers.get('location'), '/login?notice=logged-out');
  assert.match(loggedOut.headers.get('set-cookie'), /Max-Age=0/);
});
