function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function page(title, content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)} · LootOps Admin</title>
  <link rel="icon" type="image/png" href="/logo.png">
  <link rel="stylesheet" href="/styles.css">
  <script defer src="/forms.js"></script>
</head>
<body>
  <header><a class="brand" href="/"><img src="/logo.png" width="32" height="32" alt="">LootOps <span>Admin</span></a></header>
  <main>${content}</main>
</body>
</html>`;
}

function notice(message, error = false) {
  if (!message) return '';
  return `<p class="notice ${error ? 'error' : ''}" role="${error ? 'alert' : 'status'}">${escape(message)}</p>`;
}

export function signIn(message, error = false) {
  return page('Sign in', `<section class="panel narrow">
    <h1>Admin sign-in</h1>
    <p>Sign in with your LootOps administrator account.</p>
    ${notice(message, error)}
    <form action="/login" method="post" class="stack">
      <label>Email<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="1024" required></label>
      <button type="submit">Sign in</button>
    </form>
    <a class="text-link" href="/forgot-password">Forgot password?</a>
  </section>`);
}

export function recovery(message, error = false) {
  return page('Forgot password', `<section class="panel narrow">
    <h1>Forgot password</h1>
    <p>Request password recovery for your LootOps account.</p>
    ${notice(message, error)}
    <form action="/forgot-password" method="post" class="stack">
      <label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
      <button type="submit">Request recovery</button>
    </form>
    <a class="text-link" href="/login">Back to sign-in</a>
  </section>`);
}

export function httpsAvatar(value) {
  if (typeof value !== 'string' || value.length > 512) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function testWebhookForm(id, type, thread) {
  return `<form action="/webhooks/test" method="post">
    <input type="hidden" name="id" value="${escape(id)}">
    <input type="hidden" name="type" value="${escape(type)}">
    ${thread ? `<input type="hidden" name="thread" value="${escape(thread)}">` : ''}
    <button type="submit" class="secondary" aria-label="Send test to webhook ${escape(id)}${thread ? ' in thread ' + escape(thread) : ''}">Send test</button>
  </form>`;
}

export function dashboard(profile, webhooks, message, error = false) {
  const avatar = httpsAvatar(profile.avatar);
  const name = profile.name || profile.email || 'Administrator';
  const subscriptions = webhooks?.subscriptions ?? [];
  const configured = webhooks?.configured ?? [];

  return page('Discord webhooks', `
    <div class="heading">
      <div><h1>Discord webhooks</h1><p>Manage LootOps notification destinations.</p></div>
      <form action="/logout" method="post"><button type="submit" class="secondary">Sign out</button></form>
    </div>
    ${notice(message, error)}
    <div class="dashboard">
      <div class="stack">
        <section class="panel">
          <h2>Free-game subscriptions</h2>
          <form class="add" action="/webhooks/add" method="post">
            <label>Discord or LootOps Cloud webhook URL<input name="webhookUrl" type="password" inputmode="url" autocomplete="off" maxlength="512" placeholder="Paste a webhook URL" required></label>
            <button type="submit">Add webhook</button>
          </form>
          ${subscriptions.length ? `<ul class="rows">${subscriptions.map(id => `
            <li>
              <code>${escape(id)}</code>
              <div class="row-actions">
                ${testWebhookForm(id, 'subscription')}
                <form action="/webhooks/remove" method="post" data-confirm="Remove this webhook subscription?">
                  <input type="hidden" name="id" value="${escape(id)}">
                  <button type="submit" class="danger" aria-label="Remove webhook ${escape(id)}">Remove</button>
                </form>
              </div>
            </li>`).join('')}</ul>` : '<p class="empty">No subscriptions to display.</p>'}
        </section>
        <section class="panel">
          <h2>Server-configured webhooks</h2>
          <p>Edit these destinations in the main site's environment variables.</p>
          ${configured.length ? `<ul class="rows">${configured.map(item => `<li>
            <div class="webhook-label">
              <code>${escape(item.id)}${item.thread ? ' / ' + escape(item.thread) : ''}</code>
              <span>${escape(item.type)}</span>
            </div>
            ${testWebhookForm(item.id, item.type, item.thread)}
          </li>`).join('')}</ul>` : '<p class="empty">No configured destinations to display.</p>'}
        </section>
        <section class="panel">
          <h2>Subscription backup</h2>
          <p>Download an encrypted copy of saved subscriptions. Restoring adds missing subscriptions and keeps your current ones.</p>
          <a class="text-link" href="/webhooks/export" download>Download encrypted backup</a>
          <form class="add" action="/webhooks/import" method="post" enctype="multipart/form-data">
            <label>Backup file<input type="file" name="backup" accept=".lootops" required></label>
            <button type="submit" class="secondary">Restore backup</button>
          </form>
        </section>
      </div>
      <section class="panel profile">
        ${avatar ? `<img src="${escape(avatar)}" alt="" referrerpolicy="no-referrer" width="48" height="48">` : ''}
        <h2>${escape(name)}</h2>
        <p>${escape(profile.email)}</p>
        <form action="/profile" method="post" class="stack">
          <label>Display name<input name="name" value="${escape(profile.name)}" maxlength="100" required></label>
          <label>Avatar URL<input type="url" name="avatar" value="${escape(avatar)}" maxlength="512"></label>
          <button type="submit" class="secondary">Save profile</button>
        </form>
      </section>
    </div>`);
}

export function errorPage(message) {
  return page('Request unavailable', `<section class="panel narrow">
    <h1>Request unavailable</h1>
    <p role="alert">${escape(message)}</p>
    <a class="text-link" href="/">Return to LootOps Admin</a>
  </section>`);
}
