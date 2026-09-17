# PACEE Venue (VenueOS)

Venue-facing operations console for PACEE facilities (courts, turfs, arenas).

## Stack

- Next.js 15 (App Router)
- React + TypeScript
- Tailwind CSS
- pnpm

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) for Overview.

Legacy `/operate/*` paths redirect to the flat routes below.

## App shell

Full left navigation matches the VenueOS reference (6 groups / 28 items). Page bodies are placeholders except Overview.

Nav config: `components/navigation/nav.ts`  
Shell: `components/shell/` · routes: `app/(app)/`

## Primary routes

| Path | Section |
|------|---------|
| `/` | Overview |
| `/calendar` | Calendar |
| `/bookings` | Bookings |
| `/bulk` | Bulk Bookings |
| `/facilities` | Facilities |
| `/open-matches` | Open Matches |

Plus Customers, Money, Operations, Grow, and Control sections — see the sidebar.
