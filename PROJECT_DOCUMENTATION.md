# Roxiler Systems - Project Architecture & Technical Documentation

This document outlines the design decisions, relational database schema, security model, and API reference for the Store Rating Platform.

---

## Architecture Overview

```
[ Frontend Client (React + Vite) ]
                |
                |  RESTful JSON API (Port 5173 -> Proxy -> Port 5000)
                v
[ Express.js Backend Server ]
        |
        +---> Authentication & RBAC Guard (JWT + bcryptjs)
        +---> Request Validation Middleware (express-validator)
        +---> Route Handlers (Auth, Admin, Stores, Ratings, Users)
        |
        v
[ Sequelize ORM Data Layer ]
        |
        +---> Relational Engine (SQLite default / PostgreSQL / MySQL)
```

---

## Relational Database Schema (Sequelize)

### 1. `Users` (`users`)
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | Primary Key, Auto Increment | Unique user identifier |
| `name` | VARCHAR(60) | NOT NULL, 20 <= len <= 60 | User full name |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE, isEmail | Unique user email |
| `password` | VARCHAR(255) | NOT NULL | Bcrypt hashed password |
| `address` | VARCHAR(400) | NOT NULL, len <= 400 | User physical address |
| `role` | ENUM | 'ADMIN', 'USER', 'STORE_OWNER' | Access control role |
| `createdAt` | DATETIME | NOT NULL | Record creation timestamp |
| `updatedAt` | DATETIME | NOT NULL | Record update timestamp |

### 2. `Stores` (`stores`)
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | Primary Key, Auto Increment | Unique store identifier |
| `name` | VARCHAR(60) | NOT NULL, 20 <= len <= 60 | Store legal/display name |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE, isEmail | Store contact email |
| `address` | VARCHAR(400) | NOT NULL, len <= 400 | Store physical location |
| `ownerId` | INTEGER | Foreign Key -> `users.id`, Nullable | Store owner user |
| `createdAt` | DATETIME | NOT NULL | Record creation timestamp |
| `updatedAt` | DATETIME | NOT NULL | Record update timestamp |

### 3. `Ratings` (`ratings`)
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | Primary Key, Auto Increment | Unique rating record |
| `userId` | INTEGER | Foreign Key -> `users.id`, NOT NULL | Reviewing user |
| `storeId` | INTEGER | Foreign Key -> `stores.id`, NOT NULL | Target store |
| `rating` | INTEGER | NOT NULL, CHECK (1 <= rating <= 5) | Rating score |
| `createdAt` | DATETIME | NOT NULL | Timestamp submitted |
| `updatedAt` | DATETIME | NOT NULL | Timestamp modified |

**Composite Unique Index**: `(userId, storeId)` guarantees that each user has at most one rating per store, allowing updates without duplicate records.

---

## Security & Access Control

1. **Password Security**:
   - Passwords hashed using `bcryptjs` with 10 salt rounds before storage.
   - Passwords never returned in JSON responses (`attributes: { exclude: ['password'] }`).
2. **Stateless JWT Authorization**:
   - JWT tokens signed with secret key and 7-day expiration.
   - Role-based middleware `requireRole(['ADMIN'])` or `requireRole(['STORE_OWNER'])` ensures strict boundary isolation.
3. **Double-Sided Form Validation**:
   - Client-side validation for instant user feedback.
   - Server-side `express-validator` middleware for strict schema adherence:
     - Name: 20–60 characters.
     - Address: up to 400 characters.
     - Password: 8–16 characters with at least 1 uppercase and 1 special character.

---

## API Endpoints Reference

### Authentication
- `POST /api/auth/signup`: Normal user registration
- `POST /api/auth/login`: Unified login for all roles
- `GET /api/auth/me`: Fetch current authenticated profile
- `POST /api/auth/change-password`: Update password with current password verification

### Stores
- `GET /api/stores`: List stores with query parameters `?name=&address=&search=&sortField=&sortOrder=`
- `POST /api/stores`: Add new store (Admin only)

### Ratings
- `POST /api/ratings`: Submit or modify rating (Normal user only)
  - Payload: `{ "storeId": 1, "rating": 5 }`
- `GET /api/ratings/owner-dashboard`: Store owner statistics, average rating, and user feedback list

### Administration
- `GET /api/admin/stats`: Get dashboard totals (`totalUsers`, `totalStores`, `totalRatings`)
- `GET /api/users`: Filter and sort users with `?role=&name=&email=&address=&sortField=&sortOrder=`
- `POST /api/users`: Create user with specified role
- `GET /api/users/:id`: Get full user details (includes store info and rating if store owner)
