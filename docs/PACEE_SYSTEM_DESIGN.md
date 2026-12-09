# PACEE System Design, Features, and User Flows

**Reviewed:** 9 December 2026  
**Repositories:** `PACEE-frontend` (`pacee-next/`) and `PACEE-backend`  
**Branch:** `dev-coder`

This guide describes the implementation visible in these repositories. It is an engineering overview, not a deployment runbook or a guarantee that every external service is configured in every environment.

## 1. What PACEE does

PACEE connects people who want to play sports. Players can discover games and other players, join or organize matches, build communities, chat, find venues, and take part in events. The backend also supports venue bookings, payment flows, notifications, player reliability and competition ratings.

The core product loop is:

1. Create an account and set up a sports profile.
2. Choose a city or share location, then discover players, games, venues, and events.
3. Send a Play Call, join a match or event, or organize a new one.
4. Coordinate with the group through chat and notifications.
5. Record attendance and results so the player network can build trust over time.

## 2. System at a glance

```mermaid
flowchart LR
    Browser[Browser: Next.js app]
    Auth[Firebase Authentication]
    API[Express REST API]
    Socket[Socket.IO realtime]
    DB[(PostgreSQL: Neon or pg)]
    Media[Cloudinary media]
    Pay[Razorpay payments]

    Browser -->|load pages and client UI| Browser
    Browser <-->|sign-in and ID token| Auth
    Browser -->|HTTP + Bearer ID token| API
    Browser <-->|authenticated realtime events| Socket
    API -->|verify ID token| Auth
    API <--> DB
    API <--> Media
    API <--> Pay
    Socket -->|authenticated user and match rooms| API
    API -->|broadcast changes| Socket
```

The frontend and backend are separate repositories. The browser calls the backend directly; the Next.js app is not a database layer or a proxy for the product API.

## 3. Main architecture

### Frontend: `PACEE-FRONTEND/pacee-next/`

- **Framework:** Next.js App Router, React, and TypeScript.
- **Route pages:** `src/app/` contains routes for sign-in, onboarding, profile, discovery, play, play calls, groups, chat, events, venues, and business pages.
- **Shared app shell:** `src/components/SiteChrome.tsx` selects the auth and location providers and shared navigation/footer for each route family.
- **Authentication state:** `src/components/AuthProvider.tsx` initializes browser Firebase Auth, watches session changes, retrieves an ID token, and loads the PACEE profile.
- **Location state:** `src/components/LocationProvider.tsx` manages the selected city, optional browser coordinates, and venue city list.
- **API access:** `src/lib/api.ts` is the common HTTP client. It adds bearer tokens when provided, enforces request timeouts, and clears the session after a 401 through the registered auth handler.
- **Realtime client:** `src/lib/socket.ts` creates the authenticated Socket.IO client used by chat, match updates, and notifications.
- **Styling:** shared styles are in `src/styles/`; route/component CSS Modules sit alongside their components.

The homepage is rendered by `src/app/page.tsx`. Its interactive activity feed is `src/components/ActivityTabs.tsx`; it reads city preference and loads public events/venues plus authenticated games/communities.

### Backend: `PACEE-backend/`

- **HTTP server:** `src/server.js` creates the Node HTTP server, attaches Socket.IO, starts the notification outbox worker, and handles graceful shutdown.
- **Express app:** `src/app.js` configures request IDs, request logging, security/CORS middleware, API routes, documentation, and error handling.
- **Routes:** `src/routes/` maps REST endpoints to controllers. Route groups include auth, profile, discover, matches, play calls, groups, chat, events, venues, bookings, payments, notifications, sports, ratings, blocks, and reports.
- **Controllers:** `src/controllers/` validates request input and shapes HTTP responses.
- **Services:** `src/services/` contains domain rules and database operations.
- **Authentication:** `src/middleware/auth.middleware.js` verifies Firebase ID tokens through Firebase Admin and resolves the Firebase UID to PACEE's internal user ID.
- **Database:** `src/config/db.js` uses Neon’s serverless PostgreSQL driver for Neon URLs and a `pg`-backed compatible query layer for non-Neon PostgreSQL connections.
- **Realtime:** `src/config/socket.js` authenticates Socket.IO connections and registers chat and match handlers.
- **External services:** Cloudinary handles uploaded images; Razorpay handles payment order/payment verification flows.

## 4. Request and data flow

### Sign-in and protected API request

1. The browser requests Firebase client configuration from `GET /api/v1/auth/client-config`.
2. Firebase Auth establishes the user session. `AuthProvider` observes the session and obtains a Firebase ID token.
3. The frontend sends the token in `Authorization: Bearer <token>` when calling a protected backend route.
4. `requireAuth` verifies the token with Firebase Admin, then looks up the matching PACEE user record in PostgreSQL.
5. The route calls its controller and service. The service reads or writes PostgreSQL, then the controller returns JSON.
6. If the backend returns 401, the shared frontend API client notifies the auth provider so it can clear the stale session.

### Discover and join a game

1. A player chooses a city and opens the play/discovery area.
2. The frontend requests match feed data from `/api/v1/matches/feed` and player recommendations from the discover routes.
3. A player opens a match, reviews availability and details, then joins or creates a match through match routes.
4. The backend applies validation, membership, capacity, and payment/commitment rules where applicable before saving changes.
5. Match changes can be broadcast over Socket.IO to subscribed clients; related chat and notification flows use the same authenticated account.

### Play Call and community loop

1. A player browses another player or a group and sends a Play Call or joins a community.
2. The backend stores the request/membership and creates the corresponding notification effects.
3. The recipient sees the change through notification APIs and realtime events, then accepts or declines where the flow supports a response.
4. Players coordinate in conversations and can return to the same group for later sessions.

### Venue booking and payment

1. A player selects a venue and a bookable slot.
2. The frontend sends a booking request to the protected bookings API.
3. For paid flows, the backend creates a Razorpay order and returns the data needed by the client checkout.
4. The client returns payment identifiers/signature; the backend verifies the signature and payment state before marking the booking/payment complete.
5. Booking state is persisted in PostgreSQL and shown through booking/venue pages.

## 5. Feature map

| Area | What it supports | Frontend / API location |
|---|---|---|
| Accounts and onboarding | Firebase session, profile synchronization, onboarding steps | `src/app/signin`, `src/app/onboarding`; `/api/v1/auth`, `/api/v1/profile` |
| Player profiles | Sports, skills, availability, photos, public player profiles | `src/app/profile`, `src/app/user/[id]`; profile routes |
| Player discovery | Browse compatible players and send Play Calls | `src/app/discover`, `src/app/play-calls`; discover and play-call routes |
| Games and matches | Create, browse, join, manage, merge, and report match results | `src/app/play`; matches and competitive-rating routes |
| Groups and communities | Browse groups, manage members, organize sessions | `src/app/groups`, `src/app/communities`; groups routes |
| Chat and notifications | Conversations, live messages, notification preferences and updates | `src/app/chat`, `src/app/notifications`; chat and notification routes + Socket.IO |
| Venues and bookings | Venue directory/details, booking checkout and status | `src/app/venues`; venues and bookings routes |
| Events | Browse, create, register, and view event details | `src/app/events`; events routes |
| Trust and safety | Blocks, reports, attendance, reliability and competitive ratings | profile, match and safety UI; blocks, reports, matches and rating routes |
| Venue media and payments | Image uploads and payment verification | Cloudinary and Razorpay integrations |

Some homepage cards are live API results while other parts of the marketing site are explanatory or demo content. The UI uses DEMO labels where demo listings are surfaced.

## 6. Current issues and follow-up areas

These are concrete observations from the checked-in code and build, not a complete production audit.

1. **Feed errors can look like empty inventory.** In `pacee-next/src/components/ActivityTabs.tsx`, event, venue, game, and group request failures are caught and converted to empty arrays. The page then renders the same empty state as a successful request with no results. The user cannot tell whether there is nothing nearby or the API failed.
2. **Games and communities on the homepage require sign-in.** `ActivityTabs` returns empty arrays for those two categories when no Firebase token is available. A logged-out visitor therefore sees the generic “No open games” or “Join or create a squad” empty copy even if public matches or groups exist. Consider public feed endpoints or an explicit sign-in prompt.
3. **Production build requires frontend API configuration.** The `npm run build` check completed, but the build logged that `NEXT_PUBLIC_API_BASE_URL` was missing. The API client intentionally fails closed in production when it is absent. Set this variable in the frontend build environment before deploying.
4. **Frontend root README deployment instructions are stale for the current app.** `PACEE-FRONTEND/README.md` describes uploading a static ZIP to Netlify, while the active `pacee-next/` application is a Next.js App Router app with dynamic routes and a separate API dependency. Confirm and document the intended deployment target and commands in one place.
5. **New-user gameplay still depends on the full setup chain.** Protected game and player flows require a Firebase session and a PACEE user record. If Firebase configuration, token verification, database connectivity, or profile synchronization is unavailable, users can be blocked before reaching core play features. Health checks and environment configuration should be monitored together.

## 7. Key configuration boundaries

| Setting / service | Used by | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Frontend build/runtime | Backend API base URL; required for production builds |
| `DATABASE_URL` | Backend | PostgreSQL connection; use a separate isolated test database for DB tests |
| Firebase client configuration | Backend endpoint and frontend Firebase SDK | Browser sign-in configuration |
| Firebase Admin credentials | Backend | Verify Firebase ID tokens and authenticate realtime connections |
| Razorpay credentials | Backend | Create and verify payment flows |
| Cloudinary credentials | Backend | Store uploaded profile and venue imagery |
| `PORT` | Backend | HTTP server listen port (defaults to 5000 in `src/server.js`) |

Keep secret values in the backend/deployment secret store. Only Firebase's public client configuration and the frontend API base URL are intended to reach the browser.

## 8. Useful source entry points

- Frontend routing and shared layout: `pacee-next/src/app/`, `pacee-next/src/components/SiteChrome.tsx`
- Frontend auth and API client: `pacee-next/src/components/AuthProvider.tsx`, `pacee-next/src/lib/api.ts`, `pacee-next/src/lib/firebase.ts`
- Frontend realtime and location: `pacee-next/src/lib/socket.ts`, `pacee-next/src/components/LocationProvider.tsx`
- Backend app and server: `PACEE-backend/src/app.js`, `PACEE-backend/src/server.js`
- Backend authorization and database: `PACEE-backend/src/middleware/auth.middleware.js`, `PACEE-backend/src/config/db.js`
- Backend endpoints and business logic: `PACEE-backend/src/routes/`, `PACEE-backend/src/controllers/`, `PACEE-backend/src/services/`
