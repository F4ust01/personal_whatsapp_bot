module.exports = {
  apps: [
    {
      name: 'whatsapp-bot',
      script: 'index.js',
      watch: false,
      autorestart: true,
      restart_delay: 10000,   // Esperar 10s antes de reiniciar tras crash
      max_restarts: 10,       // Máximo 10 reinicios antes de detener
      env: {
        NODE_ENV: 'production',
      },
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: './logs/error.log',
      out_file: './logs/output.log',
      merge_logs: true,
    },
  ],
};
