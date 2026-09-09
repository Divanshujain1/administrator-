# Database Architecture & Schema Documentation

## Roxiler Systems - FullStack Store Rating Platform

This document provides a comprehensive technical reference for the relational database schema, entity relationships, integrity constraints, and operational patterns implemented for the **Roxiler Systems Store Rating Platform**.

---

## 1. Relational Architecture Overview

The database layer is managed using **Sequelize ORM (v6)** providing native abstraction, parameterized query execution (SQL injection prevention), automated schema synchronization, and dual-engine flexibility:

- **Zero-Setup Grading Engine (Default)**: Embedded SQLite (`backend/data/roxillar.sqlite`). Requires zero external database server setup or credentials, enabling instant evaluation.
- **Enterprise Production Engine**: PostgreSQL or MySQL, seamlessly switchable by updating `.env` variables (`DB_DIALECT=postgres` or `DB_DIALECT=mysql`).

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o| STORE : "owns (STORE_OWNER)"
    USER ||--o{ RATING : "submits (USER)"
    STORE ||--o{ RATING : "receives"

    USER {
        int id PK "Auto Increment"
        string name "20-60 chars"
        string email UK "RFC compliant"
        string password "bcrypt hash (8-16 chars, 1 upper, 1 special)"
        string address "Max 400 chars"
        enum role "'ADMIN', 'STORE_OWNER', 'USER'"
        timestamp createdAt
        timestamp updatedAt
    }

    STORE {
        int id PK "Auto Increment"
        string name "20-60 chars"
        string email UK "RFC compliant"
        string address "Max 400 chars"
        int ownerId FK "Nullable -> USER.id"
        timestamp createdAt
        timestamp updatedAt
    }

    RATING {
        int id PK "Auto Increment"
        int rating "CHECK 1 <= rating <= 5"
        int userId FK "NOT NULL -> USER.id"
        int storeId FK "NOT NULL -> STORE.id"
        timestamp createdAt
        timestamp updatedAt
    }
```

---

## 3. Data Dictionary & Table Specifications

### 3.1 `Users` Table

Stores credentials, profile metadata, and access roles for all platform participants (System Administrators, Store Owners, and Normal Users).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto Increment | Unique user identifier |
| `name` | `VARCHAR(60)` | NOT NULL, Length: 20–60 chars | User's full legal/display name |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE, IsEmail | Unique RFC email for authentication |
| `password` | `VARCHAR(255)` | NOT NULL | Salted bcrypt hash (cost factor 10) |
| `address` | `TEXT` | NOT NULL, Max 400 chars | Physical street, city, state, postal code |
| `role` | `ENUM` | NOT NULL, Default: `'USER'` | Values: `'ADMIN'`, `'STORE_OWNER'`, `'USER'` |
| `createdAt` | `TIMESTAMP` | NOT NULL | Record creation timestamp |
| `updatedAt` | `TIMESTAMP` | NOT NULL | Last modification timestamp |

---

### 3.2 `Stores` Table

Stores registered commercial retail outlets and links to designated merchant owners.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto Increment | Unique store identifier |
| `name` | `VARCHAR(60)` | NOT NULL, Length: 20–60 chars | Commercial store/outlet name |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE, IsEmail | Official business contact email |
| `address` | `TEXT` | NOT NULL, Max 400 chars | Physical store address and location |
| `ownerId` | `INTEGER` | Nullable, Foreign Key -> `Users.id` | Reference to the store owner account |
| `createdAt` | `TIMESTAMP` | NOT NULL | Record creation timestamp |
| `updatedAt` | `TIMESTAMP` | NOT NULL | Last modification timestamp |

---

### 3.3 `Ratings` Table

Stores individual customer reviews submitted by normal users for registered retail stores.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto Increment | Unique rating transaction ID |
| `rating` | `INTEGER` | NOT NULL, `BETWEEN 1 AND 5` | Customer score ranging from 1 to 5 |
| `userId` | `INTEGER` | NOT NULL, Foreign Key -> `Users.id` | Reference to customer submitting rating |
| `storeId` | `INTEGER` | NOT NULL, Foreign Key -> `Stores.id` | Reference to store receiving rating |
| `createdAt` | `TIMESTAMP` | NOT NULL | Submission date and time |
| `updatedAt` | `TIMESTAMP` | NOT NULL | Modification date and time |

---

## 4. Key Constraints & Data Integrity Rules

### 4.1 Composite Unique Index on `(userId, storeId)`
To satisfy the challenge specification that **a user can rate a store only once, but can modify their rating at any time**, a composite unique constraint is enforced at both the database and ORM layers:

```javascript
indexes: [
  {
    unique: true,
    fields: ['userId', 'storeId'],
    name: 'ratings_user_store_unique'
  }
]
```

#### Operational Impact:
- **Insert**: If a user submits a review for a store they haven't rated, a new record is created.
- **Update (UPSERT)**: If a user submits a review for an already-rated store, Sequelize detects the conflict and updates the existing `rating` value in-place rather than generating duplicate records.

---

### 4.2 Strict Input Validation Matrix

| Field | Business Constraint | Enforcement Layers |
| :--- | :--- | :--- |
| **Name** | 20 to 60 characters | Frontend char counter + `express-validator` + Sequelize model validator |
| **Address** | Maximum 400 characters | Frontend textarea limit + `express-validator` + Sequelize model validator |
| **Password** | 8 to 16 characters, ≥1 uppercase letter, ≥1 special character | Frontend live regex meter + `express-validator` regex check + bcrypt hash |
| **Email** | Valid RFC email format | Frontend type check + `isEmail()` validator + Unique DB index |
| **Rating** | Integer between 1 and 5 | Star picker component + `isInt({ min: 1, max: 5 })` + DB check constraint |

---

## 5. Foreign Key Relationships & Cascading Rules

| Parent Table | Child Table | Foreign Key | Cascade Action | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `Users` | `Stores` | `ownerId` | `ON DELETE SET NULL` | Deleting an owner account preserves the commercial store record. |
| `Users` | `Ratings` | `userId` | `ON DELETE CASCADE` | Removing a user cleanly purges their submitted review transactions. |
| `Stores` | `Ratings` | `storeId` | `ON DELETE CASCADE` | Removing a store purges all associated ratings. |

---

## 6. Role-Based Access Control (RBAC) Query Matrix

| Role | Accessible Models | Allowed Operations |
| :--- | :--- | :--- |
| **System Administrator** | `Users`, `Stores`, `Ratings` | Full CRUD on Stores and Users; aggregate statistics calculation; CSV directory export. |
| **Store Owner** | `Stores`, `Ratings` (Owned) | Read-only access to ratings submitted specifically for their owned store; view reviewer names, emails, addresses. |
| **Normal User** | `Stores`, `Ratings` | Read-only access to all registered stores; create and update own ratings (1–5). |

---

## 7. Seed Dataset Summary

The platform database is pre-seeded with rich, realistic enterprise records for immediate grading:

- **Total Registered Users**: 28 accounts
  - **3 System Administrators** (`admin@roxiler.com`, `victoria.admin@roxiler.com`, `harrison.admin@roxiler.com`)
  - **8 Store Owners** across diverse commercial industries
  - **17 Normal Users** with geographically distributed addresses
- **Total Commercial Stores**: 13 retail outlets (8 assigned to owners, 5 open/unassigned)
- **Total Submitted Reviews**: 61 customer ratings across 1–5 star distributions

### Pre-Seeded Evaluator Accounts

| Role | Email | Password | Assigned Outlet / Access |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@roxiler.com` | `Admin@1234` | Full Administration Console |
| **Store Owner** | `owner@techhaven.com` | `Owner@1234` | TechHaven Electronics Hub (4.8 ★, 8 reviews) |
| **Store Owner** | `owner@gourmetartisan.com` | `Owner@1234` | Gourmet Artisan Coffee Lounge (4.4 ★, 6 reviews) |
| **Normal User** | `user@community.com` | `User@1234` | Community Reviewer Portal (5 stores rated) |

---

## 8. Switching to PostgreSQL or MySQL

To switch from the default embedded SQLite to an external SQL server, configure `.env` in `backend/.env`:

```env
PORT=5000
JWT_SECRET=super_secret_jwt_key_roxiler_2025

# Database Dialect: 'sqlite' | 'postgres' | 'mysql'
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=roxillar_db
DB_USER=postgres
DB_PASS=your_password
```

Then run the seeding script:
```bash
cd backend
node seeds/seedData.js
```
