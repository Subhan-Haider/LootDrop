# LootOps Webhook Admin

Run this directory as a separate Node.js 22.9+ service. No dependencies need to be installed.

1. Set `ADMIN_PUBLIC_URL` to the exact admin origin, such as `https://admin.lootops.me`. Set `LOOTOPS_SITE_URL` to your main LootOps server's canonical origin. For local use, copy [the environment example](.env.example) to `.env`.
2. Run `npm start` from this directory. Point your admin subdomain's HTTPS reverse proxy at the service port. `PORT` defaults to 3100.

Sign in with an existing LootOps Storage account whose `/auth/me` response has the role `admin` or `super_admin`. Provision roles in LootOps Storage. The admin app sends sign-in credentials to LootOps Storage and stores the session in a host-only HttpOnly cookie with `SameSite=Strict` and `Secure` on HTTPS. For webhook management, the admin app forwards the session token to the configured main LootOps server, which verifies the role with LootOps Storage on each request.

The dashboard adds and removes free-game subscriptions on the main site. Use **Send test** next to any webhook to send a labeled Discord message. The test leaves giveaway delivery history unchanged. The dashboard displays webhook IDs and keeps tokens private. Edit server-configured destinations in the main site's environment. The main site needs a writable, persistent data directory for subscriptions and delivery history.

Under **Subscription backup**, download an encrypted copy of saved subscriptions or restore a backup from the same site. Restore adds missing subscriptions and preserves existing ones. Server-configured webhooks stay in the environment. Keep the main site's private `data/discord_backup.key` file on its persistent volume across deployments. A lost key makes older exports unreadable.

Run `npm test` to exercise the admin flow against mocked Storage and LootOps APIs.
