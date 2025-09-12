module.exports = {
  apps: [
    {
      name: 'vben-backend',
      script: '.output/server/index.mjs',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3100,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3100,
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: 3100,
      },
      // Logging
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,

      // Auto restart settings
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',

      // Advanced settings
      node_args: '--max-old-space-size=1024',

      // Health monitoring
      min_uptime: '10s',
      max_restarts: 10,

      // Environment file
      env_file: '.env',
    },
  ],
};
