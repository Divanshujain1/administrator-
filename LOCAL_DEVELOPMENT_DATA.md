# Local development data

PACEE persists application records in PostgreSQL. The backend uses `DATABASE_URL`; Neon URLs use Neon's HTTP driver, while local PostgreSQL URLs use the `pg` driver. Firebase Admin credentials (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) enable token verification and are not needed to seed these database rows. Razorpay variables are needed only for payment flows. The frontend uses `NEXT_PUBLIC_API_BASE_URL` and defaults to `http://localhost:5001` when it is unset.

The seeder permits local PostgreSQL only with `ALLOW_LOCAL_DEMO_SEED=1`, or the specifically approved PACEE development Neon host/database only with `ALLOW_NEON_DEMO_SEED=1`. It rejects other hosted database URLs. Do not point this at production or shared user data.

## Start an isolated local PostgreSQL database (PowerShell)

Requires Docker Desktop:

```powershell
docker run --name pacee-local-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pacee_dev -p 5456:5432 -d postgres:16
$env:DATABASE_URL = 'postgres://postgres:postgres@localhost:5456/pacee_dev'
node scripts/run-migrations.js
$env:ALLOW_LOCAL_DEMO_SEED = '1'
$env:ALLOW_LOCAL_DEMO_SEED = '1'
npm.cmd run seed:local-demo
```

The seed creates three fictional users, three illustrative venues, three future public events, and three future public matches. It uses stable IDs, is safe to re-run, and wraps inserts in a transaction. It does not create Firebase accounts or real login credentials. Treat demo names/locations as fictional and do not travel to them.

Point the backend at this local database by setting `DATABASE_URL` in its local environment and restart it. Keep the same local URL for migration and seed commands. Do not run the existing `seed-explore-content.js` for this purpose; that older script is restricted to a hosted test database and seeds events, not sample accounts/matches.

To stop local Postgres without deleting its data:

```powershell
docker stop pacee-local-pg
```

To resume, use `docker start pacee-local-pg`. Deleting the container removes its database unless a Docker volume was added.

## PACEE development Neon

For the approved PACEE development Neon database, from `PACEE-backend`:

```powershell
$env:ALLOW_NEON_DEMO_SEED = '1'
npm.cmd run seed:local-demo
```

The backend `.env` must already point to the dedicated development database. The command checks the host/database allowlist before connecting. Public fictional events and venues are returned by the normal API and appear in the Events page; matches remain behind the authenticated match feed. The frontend does not embed these records.
