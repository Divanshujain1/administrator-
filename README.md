# Roxiler Systems - Store Rating & Discovery Platform

A full-stack, enterprise-grade web application built for the **FullStack Intern Coding Challenge** at **Roxiler Systems**. The platform enables normal users to discover registered stores and submit/modify 1-to-5 star ratings, empowers store owners to monitor customer feedback and rating trends, and provides system administrators with oversight across all users, stores, and platform metrics.

---

## Tech Stack

- **Frontend**: React.js (Vite), Pure CSS Design System (matching Roxiler Systems corporate identity `#010ED0`), Lucide React icons
- **Backend**: Node.js & Express.js (RESTful API architecture)
- **Database**: Relational SQL database with **Sequelize ORM**
  - **Zero-Config Default**: Embedded SQLite (`backend/data/roxillar.sqlite`) for instant out-of-the-box local evaluation and grading
  - **Enterprise Relational Option**: PostgreSQL or MySQL switchable via `.env`
- **Security & Validation**: JWT authentication, `bcryptjs` password hashing (salt rounds: 10), and strict validation with `express-validator`

---

## User Roles & Capabilities

| Capability | System Administrator | Normal User | Store Owner |
| :--- | :---: | :---: | :---: |
| **Authentication** | Unified Login | Registration & Login | Unified Login |
| **Password Management** | Admin reset/management | Update own password | Update own password |
| **Dashboard Metrics** | Total Users, Stores, Ratings | Store discovery & ratings | Average rating, rating breakdown bars |
| **Store Management** | Create stores, view list, search/filter/sort | View stores, search by Name & Address | View own store statistics |
| **User Management** | Create admin/normal/owner, filter & sort, view details | N/A | View customer feedback list |
| **Rating System** | Monitor all ratings | Submit (1-5★) & Modify rating | View ratings for own store |
| **Sorting & Filters**| Multi-column sort (Name, Email, Address, Role, Rating) | Sort by Name & Rating | Sort by Name, Email, Rating, Date |
| **Data Export** | Export Stores/Users to CSV | N/A | Export Ratings to CSV |

---

## Strict Validation Constraints

- **Full Name**: Minimum 20 characters, Maximum 60 characters
- **Address**: Maximum 400 characters
- **Password**: 8 to 16 characters, must include at least one uppercase letter and at least one special character (`!@#$%^&*(),.?":{}|<>_\-+=[\]\\]`)
- **Email**: Standard RFC 5322 email validation
- **Rating**: Integer between 1 and 5 (inclusive)

---

## Quick-Start Guide

### Prerequisites
- Node.js (v18+)
- npm (v9+)

### 1. Backend Setup & Seeding

```bash
cd backend
npm install
npm run seed     # Synchronizes database schema and seeds initial demo dataset
npm start        # Starts Express server on http://localhost:5000
```

### 2. Frontend Setup & Launch

```bash
cd frontend
npm install
npm run dev      # Starts Vite dev server on http://localhost:5173
```

Open your browser at `http://localhost:5173`.

---

## Evaluator Pre-Seeded Credentials

The login page features **1-Click Evaluator Buttons** to test all three roles with one click:

| Role | Email | Password | Assigned Store |
| :--- | :--- | :--- | :--- |
| **System Administrator** | `admin@roxiler.com` | `Admin@1234` | Full System Governance |
| **Store Owner** | `owner@techhaven.com` | `Owner@1234` | TechHaven Electronics & Computing Hub |
| **Normal User** | `user@community.com` | `User@1234` | Community Reviewer (Alexander James) |

---

## Database Switching (PostgreSQL / MySQL / SQLite)

By default, the backend uses embedded SQLite located in `backend/data/roxillar.sqlite`.

To switch to **PostgreSQL**:
1. In `backend/.env`, set:
   ```env
   DB_DIALECT=postgres
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=roxillar
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   ```
2. Run `npm run seed` to initialize schema on PostgreSQL.

To switch to **MySQL**:
1. In `backend/.env`, set:
   ```env
   DB_DIALECT=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=roxillar
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   ```
2. Run `npm run seed`.

---

## API Summary

- `POST /api/auth/signup` - Register a new normal user
- `POST /api/auth/login` - Unified login for all roles
- `GET  /api/auth/me` - Fetch authenticated user profile
- `POST /api/auth/change-password` - Update password for logged-in user
- `GET  /api/admin/stats` - Total users, total stores, total ratings (Admin only)
- `GET  /api/users` - List users with search, role filter & sorting (Admin only)
- `POST /api/users` - Create user with role (Admin only)
- `GET  /api/users/:id` - User details, including store rating if owner (Admin only)
- `GET  /api/stores` - Store directory with computed average rating & user rating
- `POST /api/stores` - Create new store (Admin only)
- `POST /api/ratings` - Submit or modify 1-5 rating (Normal user only)
- `GET  /api/ratings/owner-dashboard` - Store owner metrics & user feedback list
