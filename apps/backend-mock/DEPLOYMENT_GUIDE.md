# 🚀 Panduan Deployment Backend Mock ke aaPanel

Panduan lengkap untuk deploy backend mock Vben Admin ke server menggunakan aaPanel dengan PM2 dan MySQL.

## 📋 Prerequisites

- Server dengan aaPanel terinstall
- Node.js 18+ terinstall di server
- MySQL database tersedia
- PM2 terinstall secara global
- Domain atau subdomain yang sudah diarahkan ke server

## 🔧 Persiapan Server

### 1. Install Dependencies

```bash
# Install Node.js (jika belum ada)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
npm install -g pm2

# Install pnpm
npm install -g pnpm
```

### 2. Setup Database MySQL

1. **Buat Database di aaPanel:**
   - Login ke aaPanel
   - Pergi ke Database → MySQL
   - Klik "Add Database"
   - Nama database: `vben_admin`
   - Username: `vben_user`
   - Password: Generate password yang kuat
   - Catat credentials untuk konfigurasi

2. **Test Koneksi Database:**
   ```bash
   mysql -u vben_user -p -h localhost vben_admin
   ```

## 📁 Upload dan Setup Project

### 1. Upload Files

```bash
# Clone atau upload project ke server
cd /www/wwwroot/your-domain.com
git clone <repository-url> .

# Atau upload via aaPanel File Manager
# Upload semua file backend-mock ke direktori website
```

### 2. Install Dependencies

```bash
cd /www/wwwroot/your-domain.com/apps/backend-mock
pnpm install
```

### 3. Konfigurasi Environment

```bash
# Copy dan edit file environment
cp .env.example .env
nano .env
```

**Isi file .env untuk production:**

```env
# Database Configuration - MySQL Production
DATABASE_URL="mysql://vben_user:YOUR_PASSWORD@localhost:3306/vben_admin"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-production-2024"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"

# Server Configuration
PORT=3100
NODE_ENV=production

# CORS Configuration
CORS_ORIGIN="https://your-frontend-domain.com"

# Upload Configuration
UPLOAD_MAX_SIZE=5242880
UPLOAD_ALLOWED_TYPES="image/jpeg,image/png,image/gif,image/webp"

# Session Configuration
SESSION_SECRET="your-session-secret-production-key"
SESSION_MAX_AGE=86400000
```

### 4. Update Schema untuk MySQL

```bash
# Edit prisma/schema.prisma
nano prisma/schema.prisma
```

**Update provider ke MySQL:**

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

**Update model fields untuk MySQL:**

```prisma
model User {
  id           Int            @id @default(autoincrement())
  username     String         @unique @db.VarChar(50)
  password     String         @db.VarChar(255)
  realName     String         @db.VarChar(100)
  roles        Json           // MySQL supports JSON natively
  homePath     String?        @db.VarChar(255)
  avatar       String?        @db.VarChar(500)
  email        String?        @unique @db.VarChar(100)
  phone        String?        @db.VarChar(20)
  status       Int            @default(1)
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt

  codes        UserCode[]
  refreshTokens RefreshToken[]

  @@map("users")
}

model Menu {
  id        Int      @id @default(autoincrement())
  pid       Int?
  name      String   @db.VarChar(100)
  path      String?  @db.VarChar(255)
  component String?  @db.VarChar(255)
  type      String   @db.VarChar(20)
  status    Int      @default(1)
  authCode  String?  @db.VarChar(100)
  icon      String?  @db.VarChar(100)
  meta      Json?    // MySQL supports JSON natively
  order     Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  parent   Menu?  @relation("MenuHierarchy", fields: [pid], references: [id])
  children Menu[] @relation("MenuHierarchy")

  @@map("menus")
}

model UserCode {
  id       Int    @id @default(autoincrement())
  userId   Int
  code     String @db.VarChar(50)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, code])
  @@map("user_codes")
}

model RefreshToken {
  id        Int      @id @default(autoincrement())
  userId    Int
  token     String   @unique @db.VarChar(500)
  expiresAt DateTime
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("refresh_tokens")
}
```

### 5. Update Seed Script untuk MySQL

```bash
# Edit prisma/seed.ts untuk MySQL
nano prisma/seed.ts
```

**Update bagian roles dan meta:**

```typescript
// Untuk User roles (kembali ke JSON object)
roles: mockUser.roles, // Langsung assign array

// Untuk Menu meta (kembali ke JSON object)
meta: menuData.meta || null, // Langsung assign object
```

### 6. Setup Database

```bash
# Generate Prisma client
pnpm db:generate

# Push schema ke database
pnpm db:push

# Seed database dengan data mock
pnpm db:seed
```

### 7. Build Project

```bash
# Build untuk production
pnpm build
```

## 🚀 Deploy dengan PM2

### 1. Konfigurasi PM2

**File `ecosystem.config.js` sudah tersedia dengan konfigurasi:**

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
      // ... konfigurasi lainnya
    },
  ],
};
```

### 2. Start dengan PM2

```bash
# Start aplikasi
pm2 start ecosystem.config.js

# Cek status
pm2 status

# Lihat logs
pm2 logs vben-backend

# Restart jika diperlukan
pm2 restart vben-backend
```

### 3. Setup PM2 Startup

```bash
# Generate startup script
pm2 startup

# Save current PM2 processes
pm2 save
```

## 🌐 Konfigurasi Nginx di aaPanel

### 1. Setup Reverse Proxy

1. **Buka aaPanel → Website → Domain Settings**
2. **Pilih domain → Reverse Proxy**
3. **Add Proxy:**
   - Target URL: `http://127.0.0.1:3100`
   - Path: `/api`
   - Enable: ✅

### 2. Konfigurasi Manual Nginx (Opsional)

```nginx
location /api {
    proxy_pass http://127.0.0.1:3100;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
    proxy_read_timeout 86400;
}
```

## 🔒 Security Setup

### 1. Firewall Configuration

```bash
# Hanya allow port yang diperlukan
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

### 2. SSL Certificate

1. **Di aaPanel → Website → SSL**
2. **Pilih Let's Encrypt atau upload certificate**
3. **Enable Force HTTPS**

### 3. Database Security

```bash
# Secure MySQL installation
sudo mysql_secure_installation

# Disable remote root access
# Change default ports jika diperlukan
```

## 📊 Monitoring dan Maintenance

### 1. PM2 Monitoring

```bash
# Install PM2 monitoring
pm2 install pm2-logrotate

# Setup log rotation
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
```

### 2. Database Backup

```bash
# Setup automated backup script
#!/bin/bash
DATE=$(date +"%Y%m%d_%H%M%S")
mysqldump -u vben_user -p vben_admin > /backup/vben_admin_$DATE.sql

# Add to crontab untuk backup harian
crontab -e
# 0 2 * * * /path/to/backup-script.sh
```

### 3. Health Check

```bash
# Test API endpoints
curl -X GET http://localhost:3100/api/test
curl -X POST http://localhost:3100/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"vben","password":"123456"}'
```

## 🐛 Troubleshooting

### Common Issues:

1. **Port 3100 sudah digunakan:**

   ```bash
   sudo lsof -i :3100
   sudo kill -9 <PID>
   ```

2. **Database connection error:**

   ```bash
   # Check MySQL status
   sudo systemctl status mysql

   # Check database credentials
   mysql -u vben_user -p vben_admin
   ```

3. **PM2 process crashed:**

   ```bash
   pm2 logs vben-backend
   pm2 restart vben-backend
   ```

4. **Nginx proxy error:**
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## 📝 Post-Deployment Checklist

- [ ] Database terkoneksi dan ter-seed
- [ ] PM2 process berjalan normal
- [ ] Nginx reverse proxy configured
- [ ] SSL certificate aktif
- [ ] API endpoints dapat diakses
- [ ] CORS configuration sesuai frontend
- [ ] Backup system setup
- [ ] Monitoring tools configured
- [ ] Security measures implemented

## 🔄 Update Deployment

```bash
# Pull latest changes
git pull origin main

# Install new dependencies
pnpm install

# Run migrations if any
pnpm db:migrate

# Rebuild
pnpm build

# Restart PM2
pm2 restart vben-backend
```

---

**🎉 Selamat! Backend Vben Admin sudah berhasil di-deploy ke production dengan aaPanel, PM2, dan MySQL.**

Untuk support dan troubleshooting lebih lanjut, periksa logs PM2 dan aaPanel error logs.
