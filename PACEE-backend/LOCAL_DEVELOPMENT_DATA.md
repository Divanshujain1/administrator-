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
npm.cmd run seed:local-demo
```

The seed creates eight fictional player profiles, six illustrative bookable test venues with 06:00-17:00 and 17:00-22:00 hourly prices, three future sample events, and three future sample matches. Open hours and prices create available slots through the normal venue API. It uses stable IDs, is safe to re-run, and wraps writes in a transaction. It does not create Firebase accounts or login credentials. The player profiles are sample data and the venue names, locations, hours, and prices are fictional; do not travel to them.

Real Pune facilities are listed separately in `public_venue_directory` with source links and a checked date. They are informational only and are never given PACEE prices or booking slots. Apply migrations on a fresh local database with `node scripts/run-migrations.js`. On the approved fresh-test Neon database, use `ALLOW_PUBLIC_DIRECTORY_WRITE=1 node scripts/apply-public-directory.js` to apply only the public directory migrations.

To exercise checkout, sign into the running app with a real test account, select a slot on a `PACEE Demo ...` venue, and continue to checkout. Set `RAZORPAY_MODE=test`, `RAZORPAY_KEY_ID` to a Razorpay Test Mode key (`rzp_test_...`), and `RAZORPAY_KEY_SECRET` to its matching test secret in the backend environment. Test payments become paid only after the existing server-side Razorpay verification succeeds. The seed does not fabricate bookings or paid payment records.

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
