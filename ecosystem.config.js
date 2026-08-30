module.exports = {
  apps: [
    {
      name: 'https-webhook',
      script: './server.js',
      env: {
        PORT: 3000,
        NODE_ENV: 'production'
      },
      watch: false,
      autorestart: true,
      max_restarts: 10
    }
  ]
};
