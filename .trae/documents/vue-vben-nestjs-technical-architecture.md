# Arsitektur Teknis Integrasi Vue Vben dengan NestJS

## 1. Desain Arsitektur

```mermaid
graph TD
    A[User Browser] --> B[Vue Vben Frontend]
    B --> C[Vite Dev Server/Proxy]
    C --> D[NestJS Backend API]
    D --> E[PostgreSQL Database]
    D --> F[Redis Cache]
    D --> G[JWT Authentication]
    
    subgraph "Frontend Layer (Port 5173)"
        B
        C
    end
    
    subgraph "Backend Layer (Port 3000)"
        D
        G
    end
    
    subgraph "Data Layer"
        E
        F
    end
```

## 2. Deskripsi Teknologi

- **Frontend**: Vue@3 + Vite@5 + TypeScript + Ant Design Vue + Pinia
- **Backend**: NestJS@10 + TypeScript + TypeORM + Passport JWT
- **Database**: PostgreSQL@15 (atau MySQL@8)
- **Cache**: Redis@7 (opsional untuk session management)
- **Package Manager**: pnpm (optimized untuk M1)

## 3. Definisi Route

| Route | Tujuan |
|-------|--------|
| / | Dashboard utama dengan overview data |
| /auth/login | Halaman login dengan JWT authentication |
| /auth/register | Halaman registrasi user baru |
| /profile | Profil user dan pengaturan akun |
| /users | Manajemen user (admin only) |
| /settings | Pengaturan sistem dan konfigurasi |

## 4. Definisi API

### 4.1 Core API

**Authentication Endpoints**

```
POST /api/auth/login
```

Request:
| Nama Parameter | Tipe Parameter | Wajib | Deskripsi |
|----------------|----------------|-------|----------|
| email | string | true | Email user untuk login |
| password | string | true | Password dalam plain text |

Response:
| Nama Parameter | Tipe Parameter | Deskripsi |
|----------------|----------------|----------|
| access_token | string | JWT token untuk authentication |
| refresh_token | string | Token untuk refresh access token |
| user | UserInfo | Informasi user yang login |

Contoh Request:
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

Contoh Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "admin@example.com",
    "name": "Administrator",
    "role": "admin"
  }
}
```

**User Management**

```
GET /api/users/profile
```

Headers:
| Nama Header | Tipe | Wajib | Deskripsi |
|-------------|------|-------|----------|
| Authorization | string | true | Bearer {access_token} |

Response:
| Nama Parameter | Tipe Parameter | Deskripsi |
|----------------|----------------|----------|
| id | number | ID unik user |
| email | string | Email user |
| name | string | Nama lengkap user |
| role | string | Role user (admin/user/manager) |
| createdAt | string | Tanggal pembuatan akun |

```
POST /api/users
```

Request:
| Nama Parameter | Tipe Parameter | Wajib | Deskripsi |
|----------------|----------------|-------|----------|
| email | string | true | Email user baru |
| password | string | true | Password user |
| name | string | true | Nama lengkap |
| role | string | false | Role user (default: 'user') |

## 5. Diagram Arsitektur Server

```mermaid
graph TD
    A[HTTP Request] --> B[NestJS Main]
    B --> C[Auth Guard/Middleware]
    C --> D[Controller Layer]
    D --> E[Service Layer]
    E --> F[Repository Layer]
    F --> G[(PostgreSQL Database)]
    
    C --> H[JWT Strategy]
    H --> I[Passport Module]
    
    E --> J[Redis Cache]
    
    subgraph "NestJS Application"
        B
        C
        D
        E
        F
        H
        I
    end
    
    subgraph "External Services"
        G
        J
    end
```

## 6. Model Data

### 6.1 Definisi Model Data

```mermaid
erDiagram
    USER ||--o{ USER_ROLE : has
    USER ||--o{ REFRESH_TOKEN : owns
    USER {
        int id PK
        string email UK
        string password_hash
        string name
        string avatar
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    USER_ROLE {
        int id PK
        int user_id FK
        string role
        timestamp created_at
    }
    
    REFRESH_TOKEN {
        int id PK
        int user_id FK
        string token
        timestamp expires_at
        timestamp created_at
    }
```

### 6.2 Data Definition Language

**User Table (users)**
```sql
-- Create users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    avatar VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active);

-- Insert initial admin user
INSERT INTO users (email, password_hash, name) VALUES 
('admin@example.com', '$2b$10$example_hash', 'Administrator');
```

**User Roles Table (user_roles)**
```sql
-- Create user_roles table
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'manager', 'user')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role);

-- Insert initial admin role
INSERT INTO user_roles (user_id, role) VALUES (1, 'admin');
```

**Refresh Tokens Table (refresh_tokens)**
```sql
-- Create refresh_tokens table
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
```

**TypeORM Entities (TypeScript)**

```typescript
// user.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { UserRole } from './user-role.entity';
import { RefreshToken } from './refresh-token.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => UserRole, userRole => userRole.user)
  roles: UserRole[];

  @OneToMany(() => RefreshToken, refreshToken => refreshToken.user)
  refreshTokens: RefreshToken[];
}
```