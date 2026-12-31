import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { forgotPassword, getAdmin, isSessionToken, login, requestJson, ServiceError, updateProfile } from './storage-auth.mjs';
import { dashboard, errorPage, httpsAvatar, recovery, signIn } from './views.mjs';

const styles = readFileSync(new URL('./styles.css', import.meta.url));
const forms = readFileSync(new URL('./forms.js', import.meta.url));
const logo = readFileSync(new URL('./logo.png', import.meta.url));
const maxBackupSize = 1024 * 1024;
const notices = {
  'webhook-added': 'Webhook subscribed to free-game alerts.',
  'webhook-removed': 'Webhook subscription removed.',
  'webhook-tested': 'Test message delivered to the webhook.',
  'backup-restored': 'Missing subscriptions were restored from the backup.',
  'backup-unchanged': 'This backup has no missing subscriptions to restore.',
  'profile-saved': 'Profile updated.',
  'logged-out': 'You have signed out.',
};

function origin(value) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
      || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Use an HTTPS origin or a local loopback HTTP origin.');
  }
  return url.origin;
}

function sessionCookie(secure, token = '') {
  const name = secure ? '__Host-lootops_admin' : 'lootops_admin';
  return `${name}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token ? 28800 : 0}${secure ? '; Secure' : ''}`;
}

function readSession(request, secure) {
  const name = secure ? '__Host-lootops_admin' : 'lootops_admin';
  const entry = request.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(name + '='));
  const token = entry?.slice(name.length + 1);
  return isSessionToken(token) ? token : '';
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
  response.end(body);
}

function redirect(response, location, cookie) {
  send(response, 303, '', { Location: location, ...(cookie && { 'Set-Cookie': cookie }) });
}

async function readBody(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) throw new ServiceError('The form is too large.', 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readForm(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    throw new ServiceError('Submit the form to complete this request.', 415);
  }
  return new URLSearchParams((await readBody(request, 8192)).toString('utf8'));
}

async function readBackupFile(request) {
  const contentType = request.headers['content-type'];
  if (contentType?.split(';')[0] !== 'multipart/form-data') {
    throw new ServiceError('Choose an encrypted backup file.', 400);
  }
  const body = await readBody(request, maxBackupSize + 8192);
  const upload = new Response(body, { headers: { 'Content-Type': contentType } });
  const file = (await upload.formData().catch(() => null))?.get('backup');
  if (!(file instanceof File) || file.size === 0 || file.size > maxBackupSize) {
    throw new ServiceError('Choose an encrypted backup file no larger than 1 MB.', 400);
  }
  return file.text();
}

function readEmail(form) {
  const email = form.get('email')?.trim();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ServiceError('Enter a valid email address.', 400);
  }
  return email;
}

export function createAdminServer({ adminUrl, siteUrl }) {
  const adminOrigin = origin(adminUrl);
  const webhookEndpoint = origin(siteUrl) + '/api/admin/webhooks';
  const secure = adminOrigin.startsWith('https:');
  async function webhooks(token, method, body) {
    try {
      return await requestJson(webhookEndpoint, { method, body, headers: { Authorization: 'Bearer ' + token } });
    } catch (error) {
      if (error.status !== 403) throw error;
      throw new ServiceError('The main LootOps server could not confirm your admin role. Check the deployed versions of both services.', 403);
    }
  }

  async function renderDashboard(response, token, profile, message, status = 200) {
    let data;
    try {
      data = await webhooks(token, 'GET');
    } catch (error) {
      if (error.status === 401 || error.status === 403) throw error;
      message ||= 'Could not load webhooks from the main LootOps server.';
      if (status === 200) status = 503;
    }
    send(response, status, dashboard(profile, data, message, status >= 400));
  }

  async function handle(request, response) {
    const url = new URL(request.url, adminOrigin);
    const method = request.method;
    const page = url.pathname;
    const token = readSession(request, secure);

    if (method === 'GET' && page === '/styles.css') {
      return send(response, 200, styles, { 'Content-Type': 'text/css; charset=utf-8' });
    }
    if (method === 'GET' && page === '/forms.js') {
      return send(response, 200, forms, { 'Content-Type': 'text/javascript; charset=utf-8' });
    }
    if (method === 'GET' && page === '/logo.png') {
      return send(response, 200, logo, { 'Content-Type': 'image/png' });
    }
    if (method === 'POST' && request.headers.origin !== adminOrigin) {
      return send(response, 403, errorPage('This request must come from the admin site.'));
    }
    if (page === '/login' && method === 'GET') {
      const key = url.searchParams.get('notice');
      return send(response, 200, signIn(key === 'logged-out' ? notices[key] : ''));
    }
    if (page === '/login' && method === 'POST') {
      const form = await readForm(request);
      let session;
      try {
        const email = readEmail(form);
        const password = form.get('password');
        if (!password || password.length > 1024) throw new ServiceError('Enter your password.', 400);
        session = await login(email, password);
      } catch (error) {
        const status = error.status;
        const message = status === 400 ? error.message
          : status === 401 || status === 403 || status === 422 ? 'The email or password was rejected.'
          : status === 429 ? 'Too many attempts. Try again shortly.'
          : 'Could not sign in to LootOps Storage. Try again shortly.';
        return send(response, status || 503, signIn(message, true));
      }
      await getAdmin(session);
      return redirect(response, '/', sessionCookie(secure, session));
    }

    if (page === '/forgot-password' && method === 'GET') return send(response, 200, recovery());
    if (page === '/forgot-password' && method === 'POST') {
      const form = await readForm(request);
      try {
        await forgotPassword(readEmail(form));
      } catch (error) {
        if (error.status !== 404) {
          return send(response, error.status || 503, recovery(
            error.status === 400 ? 'Check the email address and try again.' : 'Could not request recovery. Try again shortly.', true
          ));
        }
      }
      return send(response, 200, recovery('If an account exists for that email, check your inbox for recovery instructions.'));
    }
    if (page === '/logout' && method === 'POST') {
      return redirect(response, '/login?notice=logged-out', sessionCookie(secure));
    }

    const exportBackup = method === 'GET' && page === '/webhooks/export';
    const restoreBackup = method === 'POST' && page === '/webhooks/import';
    const protectedForm = method === 'POST' && ['/profile', '/webhooks/add', '/webhooks/remove', '/webhooks/test'].includes(page);
    if (!(protectedForm || exportBackup || restoreBackup || (method === 'GET' && page === '/'))) {
      return send(response, 404, errorPage('Page not found.'));
    }
    if (!token) return redirect(response, '/login');
    const profile = await getAdmin(token);
    if (exportBackup || restoreBackup) {
      try {
        if (exportBackup) {
          const { backup } = await webhooks(token, 'POST', { action: 'export' });
          if (typeof backup !== 'string') throw new ServiceError('Invalid backup response', 502);
          return send(response, 200, backup, {
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': 'attachment; filename="lootops-webhooks.lootops"',
          });
        }
        const backup = await readBackupFile(request);
        const { added } = await webhooks(token, 'POST', { action: 'import', backup });
        return redirect(response, added ? '/?notice=backup-restored' : '/?notice=backup-unchanged');
      } catch (error) {
        if (error.status === 401 || error.status === 403) throw error;
        const message = error.status === 422 ? 'This backup could not be opened by the main LootOps site.'
          : error.status === 413 ? 'The encrypted backup exceeds the 1 MB limit.'
          : error.status === 400 ? error.message
          : 'Could not access webhook backups on the main LootOps site.';
        return renderDashboard(response, token, profile, message, error.status || 503);
      }
    }
    if (method === 'GET') {
      const key = url.searchParams.get('notice');
      return renderDashboard(response, token, profile, Object.hasOwn(notices, key) ? notices[key] : '');
    }

    const form = await readForm(request);
    try {
      if (page === '/profile') {
        const name = form.get('name')?.trim();
        const avatarValue = form.get('avatar')?.trim();
        const avatar = httpsAvatar(avatarValue);
        if (!name || name.length > 100 || (avatarValue && !avatar)) {
          throw new ServiceError('Enter a display name and an optional HTTPS avatar URL.', 400);
        }
        await updateProfile(token, avatar ? { name, avatar } : { name });
        return redirect(response, '/?notice=profile-saved');
      }
      if (page === '/webhooks/add') {
        await webhooks(token, 'POST', { webhookUrl: form.get('webhookUrl') });
        return redirect(response, '/?notice=webhook-added');
      }
      if (page === '/webhooks/test') {
        await webhooks(token, 'POST', {
          action: 'test',
          id: form.get('id'),
          type: form.get('type'),
          thread: form.get('thread') || null,
        });
        return redirect(response, '/?notice=webhook-tested');
      }
      await webhooks(token, 'DELETE', { id: form.get('id') });
      return redirect(response, '/?notice=webhook-removed');
    } catch (error) {
      if (error.status === 401 || error.status === 403) throw error;
      if (page === '/webhooks/test') {
        const testErrors = {
          400: 'This webhook selection is invalid.',
          404: 'This webhook is no longer configured.',
          422: 'The provider rejected the test. Check that the webhook can post to its channel.',
          429: 'The provider rate limited the test. Try again shortly.',
        };
        const message = testErrors[error.status] ?? 'Could not confirm delivery. Check the destination before sending another test.';
        return renderDashboard(response, token, profile, message, error.status || 503);
      }
      const message = error.status === 400 || error.status === 422
        ? (page === '/profile' ? 'Check the display name and avatar URL.' : 'Check the webhook URL or ID.')
        : (page === '/profile' ? 'Could not save your profile.' : 'Could not update the webhook on the LootOps server.');
      return renderDashboard(response, token, profile, message, error.status >= 400 ? error.status : 503);
    }
  }

  return createServer({ requestTimeout: 15000 }, async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    // Preserve the browser's Origin header for same-origin form submissions.
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    if (secure) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      await handle(request, response);
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        const message = error.status === 403 ? error.message : 'Your session expired. Sign in again.';
        return send(response, error.status, signIn(message, true), { 'Set-Cookie': sessionCookie(secure) });
      }
      const status = error instanceof ServiceError ? error.status : 500;
      send(response, status, errorPage(status < 500 ? error.message : 'Could not complete the request. Try again shortly.'));
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3100);
  const adminUrl = process.env.ADMIN_PUBLIC_URL || `http://localhost:${port}`;
  const server = createAdminServer({
    adminUrl,
    siteUrl: process.env.LOOTOPS_SITE_URL || 'http://localhost:3000',
  });
  const host = process.env.BIND_HOST || (adminUrl.startsWith('https:') ? '0.0.0.0' : '127.0.0.1');
  server.listen(port, host, () => console.log('LootOps Admin listening on port ' + port));
}
