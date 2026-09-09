# Roxillar Platform - Production Deployment Guide

This guide provides a step-by-step walkthrough to deploy the complete full-stack application:
- 🌐 **Frontend**: Deployed on **Vercel** (Global Edge CDN)
- ⚙️ **Backend**: Deployed on **Render** (Node.js Web Service)
- 🗄️ **Database**: **Render PostgreSQL**, **Neon.tech**, **Supabase**, or **SQLite**

---

## 🗄️ Step 1: Set Up the Database (PostgreSQL)

You can choose either a dedicated Cloud PostgreSQL database or use the built-in SQLite engine.

### Option A: Free Serverless PostgreSQL via [Neon.tech](https://neon.tech) (Recommended)
1. Go to [https://neon.tech](https://neon.tech) and create a free account.
2. Click **Create Project** (Name: `roxillar-db`).
3. Under Dashboard, copy your **Connection String** (`postgres://...`).
4. Save this connection string as your `DATABASE_URL`.

### Option B: Free PostgreSQL via [Render PostgreSQL](https://render.com)
1. On your Render dashboard, click **New +** -> **PostgreSQL**.
2. Set Name: `roxillar-postgres`, Database: `roxillar`, User: `postgres`.
3. Choose the **Free** instance type.
4. Once provisioned, copy the **Internal Database URL** (or External Database URL).

---

## ⚙️ Step 2: Deploy Backend to [Render](https://render.com)

1. Go to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub repository: `https://github.com/Divanshujain1/administrator-`.
4. Configure the Web Service settings:
   - **Name**: `roxillar-backend`
   - **Region**: Choose closest to you (e.g., Singapore / Oregon / Frankfurt)
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
5. Scroll down to **Environment Variables** and add:
   | Key | Value | Notes |
   |---|---|---|
   | `NODE_ENV` | `production` | Production mode |
   | `PORT` | `10000` | Render default port |
   | `JWT_SECRET` | `roxillar_super_secret_jwt_key_2026_production` | Or generate a random string |
   | `DATABASE_URL` | `postgres://...` *(from Step 1)* | If using PostgreSQL |
   | `DB_DIALECT` | `sqlite` | *Only if not using PostgreSQL* |

6. Click **Create Web Service**.
7. Render will build and start your server. When ready, copy your public backend URL:
   `https://roxillar-backend.onrender.com`

---

## 🌐 Step 3: Deploy Frontend to [Vercel](https://vercel.com)

1. Go to [Vercel Dashboard](https://vercel.com/new).
2. Click **Add New...** -> **Project** and import your GitHub repository: `Divanshujain1/administrator-`.
3. In the project configuration screen:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click *Edit* and select `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Expand **Environment Variables** and add:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://roxillar-backend.onrender.com` *(Your Render Backend URL from Step 2)* |

5. Click **Deploy**.
6. Vercel will build your project in ~30 seconds and generate your live production URL (e.g. `https://roxillar.vercel.app`).

---

## 🔑 Step 4: Verify Deployment & Default Accounts

Once deployed, test your live URL:

1. **System Administrator Account**:
   - Email: `admin@roxiler.com`
   - Password: `AdminPassword123!`

2. **Store Owner Account**:
   - Email: `owner@techhaven.com`
   - Password: `OwnerPassword123!`

3. **Normal User Account**:
   - Email: `user@example.com`
   - Password: `UserPassword123!`

---

## 🛠️ Summary of Deployment Ready Files

- [`backend/config/database.js`](file:///d:/roxillar/backend/config/database.js): Automatically detects `DATABASE_URL` and applies SSL connection rules for cloud databases.
- [`frontend/src/services/api.js`](file:///d:/roxillar/frontend/src/services/api.js): Uses `VITE_API_URL` dynamically for production.
- [`frontend/vercel.json`](file:///d:/roxillar/frontend/vercel.json): Handles client-side SPA routing redirects.
- [`render.yaml`](file:///d:/roxillar/render.yaml): Render Blueprint manifest.
