# 🌟 Roxiler Systems — Store Rating & Discovery Platform

[![Frontend Deployed on Vercel](https://img.shields.io/badge/Frontend-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com)
[![Backend Deployed on Render](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://administrator-djx4.onrender.com)
[![Database PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%20%2F%20SQLite-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Build Status](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions%20Passed-brightgreen?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/Divanshujain1/administrator-/actions)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

An enterprise-grade, full-stack web application engineered for the **FullStack Technical Assessment**. The platform delivers a high-performance retail store discovery ecosystem featuring multi-role access governance (RBAC), community 1-to-5 star rating submissions, merchant review response management, system audit logging, and automated CSV report generation.

---

## 🔗 Live Deployments & Repository

| Service | Environment | Live URL |
|---|---|---|
| 🌐 **Frontend Application** | Production (Vercel) | [https://frontend-divanshujain1s-projects.vercel.app](https://frontend-divanshujain1s-projects.vercel.app) |
| ⚙️ **Backend REST API** | Production (Render) | [https://administrator-djx4.onrender.com](https://administrator-djx4.onrender.com) |
| 🗄️ **API Health Check** | Live Database Status | [https://administrator-djx4.onrender.com/api/health](https://administrator-djx4.onrender.com/api/health) |
| 🐙 **GitHub Repository** | Source Code & CI/CD | [https://github.com/Divanshujain1/administrator-](https://github.com/Divanshujain1/administrator-) |

---

## 🏛️ High-Level System Architecture

```mermaid
graph TD
    Client["🌐 React 18 + Vite SPA (Vercel CDN)"]
    API["⚙️ Node.js + Express REST API (Render Cloud)"]
    DB[("🗄️ PostgreSQL / SQLite (Sequelize ORM)")]
    Audit["🛡️ Audit Logger System"]
    OAuth["🔥 Google Firebase OAuth2"]

    Client -->|HTTPS REST / JWT| API
    Client -->|Google Popup Auth| OAuth
    OAuth -->|Token Verification| API
    API -->|CRUD & Aggregations| DB
    API -->|Security & Action Events| Audit
    Audit -->|Audit Trail Logs| DB
```

---

## 👥 Role-Based Access Control (RBAC) Matrix

The system provides dedicated portals tailored to each participant's workflow:

### 1. 🛡️ System Administrator Console
- **Platform Analytics**: Real-time counters for Total Users, Total Registered Stores, Total Ratings, and Platform Satisfaction Index.
- **Store Directory Governance**: Filter stores by Name, Email, Address, Category, and Average Rating thresholds. Multi-attribute header sorting.
- **User Management**: Add new Administrators, Store Owners, or Normal Users. Inspect individual user profiles with modal breakdown.
- **Store Owner Inspection**: Displays owned store name, location, and computed average rating directly inside the user table.
- **Security Audit Trail**: Real-time event log tracking user sign-ins, registrations, password changes, store creations, and rating responses.
- **Data Export Center**: One-click **CSV report generation** for both Stores Directory and Users Management.

### 2. 🏪 Store Owner (Merchant Intelligence Portal)
- **Store Score Analytics**: Real-time average star score calculation with percentage satisfaction breakdown.
- **Star Distribution Chart**: Interactive 1–5 star distribution velocity bars with click-to-filter capability.
- **Customer Feedback Auditing**: Search and filter customer ratings by reviewer name, email, star score, and submission timestamp.
- **💬 Merchant Response System**: Store owners can post official replies/comments directly to customer reviews.
- **CSV Data Exporter**: Download complete customer review histories and merchant reply logs as formatted `.csv` files.

### 3. 👤 Normal User (Consumer Discovery Portal)
- **Store Discovery**: Search through registered retail stores by Name and Physical Address.
- **Category Filter Pills**: Quick-filter by tags (Technology, Organic Goods, Culinary, Fitness, etc.).
- **Rating Submissions & Modifications**: Submit 1 to 5 star ratings. Users can modify their previously submitted rating anytime with in-place database UPSERT.
- **Store Response View**: Displays the official merchant response badge under customer reviews.

---

## 🔑 Evaluator Quick-Access Demo Credentials

The login screen features **1-Click Demo Fill Buttons** to evaluate any role instantly:

| Role | Email | Password | Pre-Assigned Context |
|---|---|---|---|
| **System Administrator** | `admin@roxiler.com` | `Admin@1234` | Full system governance, store/user creation, audit logs |
| **Store Owner** | `owner@techhaven.com` | `Owner@1234` | TechHaven Electronics & Computing Hub (Reviews & Replies) |
| **Normal User** | `user@example.com` | `User@1234` | Community Consumer (Store rating & review submission) |

---

## 🔒 Strict Data Validation & Integrity Rules

All input payloads are verified on both the frontend and backend using `express-validator`:

- **Full Name**: Strict length of **20 to 60 characters**.
- **Address**: Maximum **400 characters**.
- **Password Policy**: **8 to 16 characters**, requiring at least one uppercase letter (`A-Z`) and at least one special character (`!@#$%^&*...`). Hashed via `bcryptjs` with salt cost factor 10.
- **Email Validation**: RFC 5322 compliant unique email addresses.
- **Rating Constraint**: Integer check strictly between **1 and 5** (inclusive).
- **Composite Unique Key**: `(userId, storeId)` database constraint prevents duplicate ratings per store per user.

---

## 📊 Database Schema (Sequelize ORM)

```
+------------------+         1 : 1          +------------------+
|      users       |------------------------|      stores      |
+------------------+ (Owner)                +------------------+
| id (PK)          |                        | id (PK)          |
| name (20-60)     |                        | name (20-60)     |
| email (Unique)   |                        | email (Unique)   |
| password (Hash)  |                        | address (<=400)  |
| address (<=400)  |                        | category         |
| role (ENUM)      |                        | ownerId (FK)     |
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
| ownerReply (TEXT)                                            |
| ownerRepliedAt (TIMESTAMP)                                   |
| UNIQUE INDEX (userId, storeId)                               |
+--------------------------------------------------------------+
```

---

## 📡 REST API Reference

### Authentication & Account
| Method | Endpoint | Access | Description |
|---|---|:---:|---|
| `POST` | `/api/auth/signup` | Public | Register new normal user |
| `POST` | `/api/auth/login` | Public | Unified login returning JWT token & user profile |
| `POST` | `/api/auth/google` | Public | Google Firebase OAuth2 login & account provisioning |
| `GET` | `/api/auth/me` | Authenticated | Retrieve authenticated user session |
| `POST` | `/api/auth/change-password` | Authenticated | Update user password with policy verification |

### Administrator Endpoints
| Method | Endpoint | Access | Description |
|---|---|:---:|---|
| `GET` | `/api/admin/stats` | Admin | Aggregate counts for users, stores, and ratings |
| `GET` | `/api/admin/audit-logs` | Admin | Query system security audit trail |
| `GET` | `/api/stores` | Authenticated | Filterable & sortable store directory |
| `POST` | `/api/stores` | Admin | Register new store and assign owner |
| `GET` | `/api/users` | Admin | Filterable & sortable user list |
| `POST` | `/api/users` | Admin | Create new user with specific role |
| `GET` | `/api/users/:id` | Admin | Full user profile & owned store score |

### Ratings & Merchant Portal
| Method | Endpoint | Access | Description |
|---|---|:---:|---|
| `POST` | `/api/ratings` | Normal User | Submit new rating or modify existing score (1–5★) |
| `GET` | `/api/ratings/owner-dashboard` | Store Owner | Store feedback analytics, average score, and reviews |
| `POST` | `/api/ratings/:id/reply` | Store Owner | Post official merchant response to a customer review |

---

## 💻 Local Development Setup

### Prerequisites
- **Node.js** (v18.0 or higher)
- **npm** (v9.0 or higher)

### 1. Clone the Repository
```bash
git clone https://github.com/Divanshujain1/administrator-.git
cd administrator-
```

### 2. Backend Installation & Startup
```bash
cd backend
npm install
npm run seed     # Synchronizes schema and seeds demo accounts
npm start        # Launches API on http://localhost:5000
```

### 3. Frontend Installation & Startup
```bash
cd ../frontend
npm install
npm run dev      # Launches Vite dev server on http://localhost:5173
```

Open your browser at `http://localhost:5173`.

---

## 🛠️ Technology Stack Breakdown

- **Frontend**: React 18, Vite, Vanilla CSS Design System, Lucide Icons.
- **Backend**: Node.js, Express.js, Sequelize ORM v6.
- **Databases Supported**: PostgreSQL (Production), SQLite (Zero-setup local), MySQL.
- **Security**: JSON Web Tokens (JWT), `bcryptjs`, `express-validator`, CORS policy.
- **Deployment & CI/CD**: Vercel (Frontend), Render (Backend & PostgreSQL), GitHub Actions.

---

## 👨‍💻 Developer & Author

**Divanshu Jain**  
- 📞 **Phone**: [+91 8905502534](tel:8905502534)  
- ✉️ **Email**: [gokharudivanshu@gmail.com](mailto:gokharudivanshu@gmail.com)  
- 🐙 **GitHub**: [@Divanshujain1](https://github.com/Divanshujain1)  
- 💼 **Portfolio / Code Assessment**: [Roxiler Full-Stack Project](https://github.com/Divanshujain1/administrator-)
