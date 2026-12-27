# LootOps Webhook Admin

Run this directory as a separate Node.js 22.9+ service. No dependencies need to be installed.

1. Generate a bridge secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
2. Set `LOOTOPS_WEBHOOK_ADMIN_KEY` to that same secret in the main LootOps server environment and the admin service environment. Restart the main server after adding it.
3. Set `ADMIN_PUBLIC_URL` to the exact admin origin, such as `https://admin.lootops.me`, and set `LOOTOPS_SITE_URL` to the canonical origin that serves the main LootOps API with no redirects. For local use, copy [the environment example](.env.example) to `.env` and fill in the bridge key.
4. Run `npm start` from this directory. Point your admin subdomain's HTTPS reverse proxy at the service port. `PORT` defaults to 3100.

Sign in with an existing LootOps Storage account whose `/auth/me` response has `role: "admin"`. Provision roles in LootOps Storage. The admin service forwards credentials and the bearer token only to `https://storage.lootops.me`. The browser stores the token in a host-only HttpOnly cookie with `SameSite=Strict` and `Secure` on HTTPS. The main application receives only the bridge key on server-to-server requests. Both servers must keep that key private.

The dashboard adds and removes free-game subscriptions on the main site. Webhook IDs are visible and tokens are masked by omission. Server-configured webhook IDs are also listed and are edited in the main site's environment. The main site still needs its existing writable, persistent data directory. The admin app does not need access to those files.

Run `npm test` to exercise the admin flow against mocked Storage and LootOps APIs.
