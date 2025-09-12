# Database Setup Guide untuk aaPanel

## 1. Setup MySQL Database di aaPanel

### Langkah 1: Buat Database

1. Login ke aaPanel dashboard
2. Pergi ke **Database** > **MySQL**
3. Klik **Add Database**
4. Isi form:
   - Database Name: `vben_admin`
   - Username: `vben_user` (atau sesuai kebutuhan)
   - Password: Generate password yang kuat
   - Access Host: `localhost` atau `%` untuk akses dari mana saja
5. Klik **Submit**

### Langkah 2: Catat Informasi Database

Setelah database dibuat, catat informasi berikut:

```
Host: localhost (atau IP server)
Port: 3306 (default MySQL)
Database: vben_admin
Username: vben_user
Password: [password yang dibuat]
```

## 2. Konfigurasi Environment Variables

### Update file .env di server:

```bash
# Database Configuration
DATABASE_URL="mysql://vben_user:your_password@localhost:3306/vben_admin"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"

# Server Configuration
PORT=3100
NODE_ENV=production

# CORS Configuration
CORS_ORIGIN="https://yourdomain.com"

# Upload Configuration
UPLOAD_MAX_SIZE=5242880
UPLOAD_ALLOWED_TYPES="image/jpeg,image/png,image/gif,image/webp"

# Session Configuration
SESSION_SECRET="your-session-secret-key-change-this-in-production"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 3. Deploy dan Setup Database

### Langkah 1: Upload dan Install Dependencies

```bash
# Upload project ke server
# Install dependencies
pnpm install

# Generate Prisma Client
pnpm db:generate
```

### Langkah 2: Push Database Schema

```bash
# Push schema ke database (untuk development/testing)
pnpm db:push

# Atau buat migration (untuk production)
pnpm db:migrate
```

### Langkah 3: Seed Database dengan Data Mock

```bash
# Jalankan seeder untuk mengisi data awal
pnpm db:seed
```

## 4. Verifikasi Setup

### Cek Database Connection

```bash
# Test koneksi database
node -e "require('./utils/database.ts').checkDatabaseHealth().then(console.log)"
```

### Cek Data di Database

```bash
# Buka Prisma Studio untuk melihat data
pnpm db:studio
```

## 5. Setup PM2 untuk Production

### Install PM2 (jika belum ada)

```bash
npm install -g pm2
```

### Buat file ecosystem.config.js

```javascript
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
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
    },
  ],
};
```

### Deploy dengan PM2

```bash
# Build aplikasi
pnpm build

# Start dengan PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 startup
pm2 startup
```

## 6. Nginx Configuration

### Setup reverse proxy di aaPanel

1. Pergi ke **Website** > **Site Settings**
2. Pilih domain/subdomain untuk backend
3. Klik **Reverse Proxy**
4. Add proxy rule:
   - Target URL: `http://127.0.0.1:3100`
   - Path: `/api/` (atau sesuai kebutuhan)

### Atau manual Nginx config:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3100/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
}
```

## 7. Security Checklist

- [ ] Ganti semua default passwords dan secrets
- [ ] Setup firewall untuk membatasi akses database
- [ ] Enable SSL/HTTPS
- [ ] Setup rate limiting
- [ ] Regular backup database
- [ ] Monitor logs dan performance

## 8. Troubleshooting

### Database Connection Issues

```bash
# Test MySQL connection
mysql -u vben_user -p -h localhost vben_admin

# Check MySQL service status
sudo systemctl status mysql
```

### PM2 Issues

```bash
# Check PM2 status
pm2 status

# View logs
pm2 logs vben-backend

# Restart application
pm2 restart vben-backend
```

### Prisma Issues

```bash
# Reset database (CAUTION: This will delete all data)
pnpm db:reset

# Regenerate Prisma Client
pnpm db:generate
```
