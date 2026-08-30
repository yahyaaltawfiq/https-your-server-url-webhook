const http = require('http');
const https = require('https');
const fs = require('fs');
const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);
const botToken = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const sslKeyPath = process.env.SSL_KEY_PATH;
const sslCertPath = process.env.SSL_CERT_PATH;

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'https-webhook',
    telegramConfigured: Boolean(botToken && chatId)
  });
});

app.post('/webhook', async (req, res) => {
  const payload = req.body || {};
  const text = payload.text || payload.message || payload.payload || JSON.stringify(payload);

  if (!text || (typeof text === 'string' && text.trim() === '')) {
    return res.status(400).json({
      ok: false,
      message: 'Request body is missing a text field.'
    });
  }

  if (!botToken || !chatId) {
    return res.json({
      ok: true,
      message: 'Webhook received successfully but Telegram is not configured.'
    });
  }

  try {
    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: String(text)
      })
    });

    const telegramData = await response.json();

    if (!response.ok || telegramData.ok === false) {
      return res.status(502).json({
        ok: false,
        message: 'Telegram delivery failed.',
        details: telegramData
      });
    }

    return res.json({
      ok: true,
      message: 'Webhook received and forwarded to Telegram.'
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: 'Failed to send the message to Telegram.',
      error: error.message
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: 'Route not found.'
  });
});

const startServer = () => {
  if (sslKeyPath && sslCertPath) {
    const httpsOptions = {
      key: fs.readFileSync(sslKeyPath),
      cert: fs.readFileSync(sslCertPath)
    };

    https.createServer(httpsOptions, app).listen(port, () => {
      console.log(`HTTPS server listening on port ${port}`);
    });
    return;
  }

  http.createServer(app).listen(port, () => {
    console.log(`HTTP server listening on port ${port}`);
  });
};

startServer();
