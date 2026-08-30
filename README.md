# HTTPS Webhook Server

This project runs a small Node.js webhook receiver that accepts POST requests on `/webhook` and forwards the incoming text to Telegram when the Telegram credentials are configured.

## Features
- Health check endpoint at `/`
- Webhook endpoint at `/webhook`
- Telegram message forwarding with `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`

## Setup
1. Install Node.js 18 or newer.
2. Create environment variables:
   - `PORT` (optional, defaults to `3000`)
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `SSL_KEY_PATH` and `SSL_CERT_PATH` (optional, enable HTTPS if both are set)
3. Start the server:
   - `npm start`

## Test locally
- Health check:
  - `curl http://localhost:3000/`
- Send a sample webhook:
  - `curl -X POST -H "Content-Type: application/json" -d '{"text":"Hello from the webhook"}' http://localhost:3000/webhook`

## Production HTTPS setup
If `SSL_KEY_PATH` and `SSL_CERT_PATH` are configured, the app automatically starts with HTTPS instead of HTTP.

Example:
- `PORT=443`
- `SSL_KEY_PATH=/etc/letsencrypt/live/example.com/privkey.pem`
- `SSL_CERT_PATH=/etc/letsencrypt/live/example.com/fullchain.pem`

You can also run the app with PM2 or a systemd service. A ready-to-use PM2 config is included in `ecosystem.config.js`.

## One-click VPS setup for HTTPS + PM2
Run the following on a Linux server that has a domain already pointing to it:

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
sudo npm install -g pm2
cd /var/www/https-your-server-url-webhook
npm install
cp .env.example .env
```

Then add your real values in `.env`:

```bash
PORT=3000
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

Create the Nginx reverse proxy configuration:

```bash
sudo nano /etc/nginx/sites-available/https-webhook
```

Use:

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name example.com www.example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then enable it:

```bash
sudo ln -s /etc/nginx/sites-available/https-webhook /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d example.com -d www.example.com
pm2 start ecosystem.config.js
pm2 save
```

## Notes
If Telegram credentials are not set, the server still accepts the webhook request and responds with a success message, but it will not forward the message.
