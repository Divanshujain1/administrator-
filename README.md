# PACEE Venue (VenueOS)

Venue-facing operations console for PACEE facilities (courts, turfs, arenas).

## Stack

- Next.js 15 (App Router)
- React + TypeScript
- Tailwind CSS
- pnpm

## Ownership

- **Operate** (`/operate/*`) — this module (routes, layout, sidebar)
- **Login / Auth** — owned by another developer (do not add here)

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000/operate](http://localhost:3000/operate)  
(`/` redirects to `/operate` for local Operate work.)

## Operate routes

| Path | Section |
|------|---------|
| `/operate` | Overview |
| `/operate/calendar` | Calendar |
| `/operate/bookings` | Bookings |
| `/operate/bulk-bookings` | Bulk Bookings |
| `/operate/facilities` | Facilities |
| `/operate/open-matches` | Open Matches |

Operate UI lives under `app/operate/` and `components/operate/`.
