# 🚀 LootOps Server Deployment Guide

This zip package contains the production-ready Next.js application, pre-built `.next` artifacts, and the custom `server.js` production entrypoint configured for automatic port handling and zero 502 Bad Gateway errors.

---

##  Quick Start (Ready in 60 Seconds)

### 1. Extract the Archive
```bash
unzip lootops-deploy.zip -d lootops
cd lootops
```

### 2. Install Production Dependencies
```bash
npm install --omit=dev
```
*(Node.js 18.18+ or 20+ LTS recommended)*

### 3. Start the Server
```bash
# Uses default port 3000 or process.env.PORT
npm start
```

---

## 🛠️ Production Setup Options

### Option A: Using PM2 (Recommended for VPS / Cloud Instances)

Install PM2 globally if not already installed:
```bash
npm install -g pm2
```

Start the application with automatic restarts:
```bash
PORT=3000 pm2 start server.js --name "lootops"
```

Save PM2 process list and configure auto-start on server boot:
```bash
pm2 save
pm2 startup
```

Useful PM2 commands:
- `pm2 logs lootops` - View real-time logs
- `pm2 restart lootops` - Restart application
- `pm2 stop lootops` - Stop application
- `pm2 status` - View memory and CPU status

---

### Option B: Using systemd (Ubuntu / Debian / CentOS)

Create a systemd service file:
```bash
sudo nano /etc/systemd/system/lootops.service
```

Paste the following configuration (replace `/var/www/lootops` with your actual path):
```ini
[Unit]
Description=LootOps Next.js Production Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/lootops
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=0.0.0.0
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable lootops
sudo systemctl start lootops
sudo systemctl status lootops
```

---

### Option C: Nginx Reverse Proxy Configuration

To serve LootOps on your domain (e.g., `lootops.me`) with SSL:

```nginx
server {
    listen 80;
    server_name lootops.me www.lootops.me;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name lootops.me www.lootops.me;

    # SSL certificates (e.g. from Let's Encrypt / Certbot)
    ssl_certificate /etc/letsencrypt/live/lootops.me/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/lootops.me/privkey.pem;

    # Gzip Compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static assets cache header
    location /_next/static/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        expires 365d;
        access_log off;
    }
}
```

---

### Option D: Rebuilding on the Server (Optional)

If you modify source code on the server, you can rebuild at any time:
```bash
npm install
npm run build
npm start
```

---

## ⚙️ Environment Variables

Create or edit `.env.local` in the project root:

```ini
# Port (Auto-detected from hosting environment if set)
PORT=3000

# Canonical Site URL
NEXT_PUBLIC_SITE_URL=https://lootops.me

# Optional browser analytics, disabled by default
NEXT_PUBLIC_LOOTOPS_ANALYTICS=false

# Discord webhooks for free-game alerts (optional)
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/123/first_token,https://discord.com/api/webhooks/456/second_token

# Discord webhooks for admin visitor alerts (optional, use private admin channels)
ADMIN_DISCORD_WEBHOOK_URL=
```

Separate webhook URLs with commas and restart the server after editing the environment. If you also set `DISCORD_WEBHOOK_URLS` or `ADMIN_DISCORD_WEBHOOK_URLS`, the app combines the lists and removes duplicate destinations.

Set `NEXT_PUBLIC_LOOTOPS_ANALYTICS=true` at build time if you want to load the Storage analytics script in the browser. Browsers with tracking protection may block its requests.

Visitors can subscribe with a Discord or LootOps Cloud Notifications webhook at `/discord-alerts`. For LootOps Cloud, copy the private URL from **Notifications → Channels**. The server sends a confirmation message to that channel when it subscribes. The server stores subscription URLs in `data/discord_subscriptions.json` and delivers alerts through the five-minute background poller. Run a single app instance with a writable, persistent `data/` directory so subscriptions and delivery history survive deployments.

Keep `data/discord_deliveries/` on that persistent volume. It prevents the poller and page refreshes from sending the same active giveaway to a destination again. Use the admin dashboard’s **Send test** action when you need a sample notification.

To manage those subscriptions on a separate subdomain, deploy the [LootOps Webhook Admin](admin/README.md).

---

## 🔒 Verification & Health Check

After starting your server, verify it responds with:
```bash
curl -I http://localhost:3000
curl -I http://localhost:3000/sitemap.xml
curl -I http://localhost:3000/robots.txt
```
All should return `HTTP/1.1 200 OK`.
