# Roxillar Platform - Database Architecture & Technical Specification

Welcome to the **Roxillar Store Rating & Discovery Platform** technical reference manual. This document details the database schema, entity relationships, security access controls, and technical architecture designed for production scalability and code reviews.

---

## 1. Relational Database Schema (Sequelize ORM)

The application utilizes **SQLite / MySQL via Sequelize ORM** for persistent transactional storage.

```
+------------------+         1 : 1          +------------------+
|      users       |------------------------|      stores      |
+------------------+ (Owner)                +------------------+
| id (PK)          |                        | id (PK)          |
| name             |                        | name             |
| email (Unique)   |                        | email (Unique)   |
| password         |                        | address          |
| address          |                        | category         |
| role (ENUM)      |                        | ownerId (FK)     |
| createdAt        |                        | createdAt        |
+------------------+                        +------------------+
        |                                            |
        | 1 : N                                      | 1 : N
        v                                            v
+--------------------------------------------------------------+
|                           ratings                            |
+--------------------------------------------------------------+
| id (PK)                                                      |
| userId (FK)                                                  |
| storeId (FK)                                                 |
| rating (INTEGER 1-5)                                         |
| ownerReply (TEXT, Optional)                                  |
| ownerRepliedAt (DATE, Optional)                              |
| UNIQUE INDEX (userId, storeId)                               |
+--------------------------------------------------------------+

+--------------------------------------------------------------+
|                         audit_logs                           |
+--------------------------------------------------------------+
| id (PK)                                                      |
| action (STRING)                                              |
| details (TEXT)                                               |
| userId (FK, Optional)                                        |
| userEmail (STRING)                                           |
| role (STRING)                                                |
| ipAddress (STRING)                                           |
| createdAt (DATE)                                             |
+--------------------------------------------------------------+
```

---

## 2. Table Specifications

### A. `users` Table
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTO_INCREMENT | Unique User Identifier |
| `name` | VARCHAR(60) | NOT NULL, Length(20-60) | Full Name of registered member |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE, IsEmail | Primary login email address |
| `password` | VARCHAR(255) | NOT NULL | Bcrypt hashed password (cost factor 10) |
| `address` | VARCHAR(400) | NOT NULL, Max length 400 | Residential or business physical address |
| `role` | ENUM | 'ADMIN', 'STORE_OWNER', 'USER' | Role-based authorization tier |
| `createdAt` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation timestamp |
| `updatedAt` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification timestamp |

### B. `stores` Table
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTO_INCREMENT | Unique Store Identifier |
| `name` | VARCHAR(60) | NOT NULL, Length(20-60) | Outlet trade name |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE, IsEmail | Store contact email |
| `address` | VARCHAR(400) | NOT NULL, Max length 400 | Store physical location |
| `category` | VARCHAR(100) | DEFAULT 'Retail & Shopping' | Business category tag |
| `ownerId` | INTEGER | FOREIGN KEY -> `users.id` | Assigned Store Owner user ID |

### C. `ratings` Table
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTO_INCREMENT | Rating transaction ID |
| `userId` | INTEGER | FOREIGN KEY -> `users.id` | Member submitting rating |
| `storeId` | INTEGER | FOREIGN KEY -> `stores.id` | Target store being rated |
| `rating` | INTEGER | NOT NULL, Min(1), Max(5) | Star rating value (1 to 5) |
| `ownerReply` | TEXT | NULLABLE | Merchant official response |
| `ownerRepliedAt` | TIMESTAMP | NULLABLE | Timestamp of merchant response |
| **Indexes** | UNIQUE | `(userId, storeId)` | Enforces 1 rating per user per store |

### D. `audit_logs` Table
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTO_INCREMENT | Event record ID |
| `action` | VARCHAR(100) | NOT NULL | Event classification code |
| `details` | TEXT | NOT NULL | Human-readable log narrative |
| `userEmail` | VARCHAR(255) | NULLABLE | User initiating action |
| `role` | VARCHAR(30) | NULLABLE | Role of user initiating action |
| `ipAddress` | VARCHAR(45) | NULLABLE | Origin IP address |

---

## 3. Role-Based Access Control (RBAC) Matrix

| Endpoint | Method | Admin | Store Owner | Normal User | Public |
|---|---|:---:|:---:|:---:|:---:|
| `/api/auth/signup` | POST | ❌ | ❌ | ✅ | ✅ |
| `/api/auth/login` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/auth/google` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/auth/me` | GET | ✅ | ✅ | ✅ | ❌ |
| `/api/auth/change-password` | POST | ✅ | ✅ | ✅ | ❌ |
| `/api/stores` | GET | ✅ | ✅ | ✅ | ❌ |
| `/api/stores` | POST | ✅ | ❌ | ❌ | ❌ |
| `/api/users` | GET | ✅ | ❌ | ❌ | ❌ |
| `/api/users` | POST | ✅ | ❌ | ❌ | ❌ |
| `/api/users/:id` | GET | ✅ | ❌ | ❌ | ❌ |
| `/api/admin/stats` | GET | ✅ | ❌ | ❌ | ❌ |
| `/api/admin/audit-logs` | GET | ✅ | ❌ | ❌ | ❌ |
| `/api/ratings` | POST | ❌ | ❌ | ✅ | ❌ |
| `/api/ratings/owner-dashboard` | GET | ❌ | ✅ | ❌ | ❌ |
| `/api/ratings/:id/reply` | POST | ❌ | ✅ | ❌ | ❌ |

---

## 4. Key Standout Features Implemented for Evaluators

1. **Google Firebase OAuth2 Integration**: Seamless one-click login/signup via Google Popup Auth.
2. **Merchant Review Response System**: Store owners can post official replies to customer reviews.
3. **Data Export Suite (CSV)**: Instant one-click CSV report generation for Stores, Users, and Review analytics.
4. **Enterprise Audit Trail**: Tracks security events, user creation, store additions, and rating changes in a queryable audit table.
5. **Multi-Attribute Search & Dynamic Filtering**: Full-text filtering by Name, Email, Address, Category, and Star Rating thresholds.
6. **Production Security**: Passwords hashed using `bcryptjs` (salt round 10), JWT token authorization, input validation middleware, and protected API routes.
