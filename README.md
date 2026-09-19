# PACEE VenueOS

> **Never Play Alone Again.** — The operational source of truth for sports venues.

PACEE VenueOS is the B2B venue operating system by **Pacee Arena Private Limited** ([pacee.in](https://pacee.in)). It manages bookings, facilities, calendars, members, events, payments, and daily operations — all from one dashboard.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router, Turbopack) |
| **UI** | React 19 + TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Fonts** | Syne (headings) + Outfit (body) via `next/font` |
| **Package Manager** | npm / pnpm |

---

## Project Structure

```
PACEE-venue/
├── app/
│   ├── (app)/                 # Main VenueOS Dashboard shell (with AppSidebar)
│   │   ├── layout.tsx         # AppShellLayout + VenueProvider
│   │   ├── page.tsx           # Overview Dashboard (/)
│   │   ├── calendar/          # Calendar
│   │   ├── bookings/          # Bookings
│   │   ├── bulk/              # Bulk Bookings
│   │   ├── facilities/        # Facilities
│   │   ├── open-matches/      # Open Matches
│   │   └── ...                # Other VenueOS sections (Customers, Money, Grow, etc.)
│   ├── (auth)/                # Auth route group (no sidebar)
│   │   ├── layout.tsx         # Auth layout
│   │   ├── login/page.tsx     # Login page
│   │   └── register/page.tsx  # Multi-step registration
│   ├── globals.css            # Design tokens & base styles
│   └── layout.tsx             # Root layout (fonts, metadata)
├── components/
│   ├── auth/                  # Auth components (canvas animations, inputs)
│   │   ├── AuthBackground.tsx # Full-viewport animated canvas
│   │   └── AuthInput.tsx      # Reusable input component
│   ├── navigation/            # Navigation config & redirects
│   │   └── nav.ts             # 6 groups / 28 items
│   ├── operate/               # Operate components & overview widgets
│   │   ├── overview/          # Dashboard metrics, schedules, badges
│   │   └── VenueContext.tsx   # Venue context & switcher state
│   └── shell/                 # App Shell & Navigation
│       ├── AppSidebar.tsx     # Left sidebar navigation
│       └── PlaceholderPage.tsx# Reusable placeholder for subpages
└── public/                    # Static assets
```

---

## Routes

### Auth (Standalone Layout)
| Path | Page | Description |
|---|---|---|
| `/login` | Login | Sign in to VenueOS with animated interactive background |
| `/register` | Register | Multi-step venue + owner registration flow |

### VenueOS Shell (Sidebar Layout)
| Path | Section | Description |
|---|---|---|
| `/` | Overview | Daily schedule, facility status, metrics & alerts |
| `/calendar` | Operations | Real-time court & turf calendar |
| `/bookings` | Operations | Customer reservations & slot management |
| `/bulk` | Operations | Bulk & seasonal booking manager |
| `/facilities` | Operations | Turfs, courts, nets, and pricing configs |
| `/open-matches`| Operations | Open match hosting and player join manager |

---

## Ownership

| Module | Owner |
|---|---|
| **Auth** (`/login`, `/register`, `components/auth/`) | @Divanshu |
| **Operate / Shell** (`/`, `app/(app)/*`, `components/shell/`, `components/operate/`) | @Sumedh |

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the VenueOS Overview or [http://localhost:3000/login](http://localhost:3000/login) for the Auth page.
