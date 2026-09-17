# PACEE VenueOS

> **Never Play Alone Again.** — The operational source of truth for sports venues.

PACEE VenueOS is the B2B venue operating system by **Pacee Arena Private Limited** ([pacee.in](https://pacee.in)). It manages bookings, facilities, calendars, members, events, payments, and daily operations — all from one dashboard.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 15 (App Router, Turbopack) |
| **UI** | React 19 + TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Fonts** | Syne (headings) + Outfit (body) via `next/font` |
| **Package Manager** | pnpm |

---

## Project Structure

```
PACEE-venue/
├── app/
│   ├── (auth)/                # Auth route group (no sidebar)
│   │   ├── layout.tsx         # Auth layout
│   │   ├── login/page.tsx     # Login page
│   │   └── register/page.tsx  # Multi-step registration
│   ├── operate/               # Operate dashboard (sidebar layout)
│   │   ├── layout.tsx         # Sidebar + main area
│   │   ├── page.tsx           # Overview
│   │   ├── calendar/          # Calendar
│   │   ├── bookings/          # Bookings
│   │   ├── bulk-bookings/     # Bulk Bookings
│   │   ├── facilities/        # Facilities
│   │   └── open-matches/      # Open Matches
│   ├── globals.css            # Design tokens & base styles
│   ├── layout.tsx             # Root layout (fonts, metadata)
│   └── page.tsx               # Entry redirect → /login
├── components/
│   ├── auth/                  # Auth components
│   │   ├── AuthBackground.tsx # Full-viewport animated canvas
│   │   ├── AuthBrandPanel.tsx # Brand panel (legacy)
│   │   └── AuthInput.tsx      # Reusable input component
│   └── operate/               # Operate components
│       ├── OperateSidebar.tsx  # Sidebar navigation
│       ├── OperatePageHeader.tsx
│       ├── nav.ts             # Navigation config
│       ├── mock/              # Mock data stubs
│       └── placeholders/      # Placeholder UI
└── public/                    # Static assets
```

---

## User Flow

```
/  →  /login  →  /operate (after sign-in)
                ↘ /register (Step 1: Venue → Step 2: Owner → /operate)
```

1. **`/`** — Redirects to `/login`
2. **`/login`** — Sign in with email + password → navigates to `/operate`
3. **`/register`** — Multi-step registration:
   - **Step 1** — Venue Details (name, sport type, city, state, address)
   - **Step 2** — Owner Account (name, email, phone, password + strength meter, confirm, T&C)
4. **`/operate`** — Dashboard with sidebar navigation (Overview, Calendar, Bookings, Bulk Bookings, Facilities, Open Matches)

---

## Routes

### Auth (no sidebar)

| Path | Page |
|------|------|
| `/login` | Sign in |
| `/register` | Multi-step venue + owner registration |

### Operate (sidebar layout)

| Path | Section |
|------|---------|
| `/operate` | Overview |
| `/operate/calendar` | Calendar |
| `/operate/bookings` | Bookings |
| `/operate/bulk-bookings` | Bulk Bookings |
| `/operate/facilities` | Facilities |
| `/operate/open-matches` | Open Matches |

---

## Design System

| Token | Value | Usage |
|-------|-------|-------|
| `--black` | `#0a0a0a` | Page background |
| `--dark` | `#121212` | Cards, sidebar |
| `--dark2` | `#1a1a1a` | Input backgrounds |
| `--border` | `#2a2a2a` | Borders |
| `--cream` | `#f0ece4` | Primary text |
| `--cream-dim` | `#a8a49c` | Secondary text |
| `--orange` | `#ff4500` | Brand accent, CTAs |
| `--orange-dim` | `rgba(255,69,0,0.12)` | Active nav bg |

---

## Ownership

| Module | Owner |
|--------|-------|
| **Auth** (`/login`, `/register`, `components/auth/`) | @Divanshu |
| **Operate** (`/operate/*`, `components/operate/`) | @Sumedh |

---

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — redirects to login page.

---

## Brand

- **Company**: Pacee Arena Private Limited
- **Product**: PACEE VenueOS
- **Website**: [pacee.in](https://pacee.in)
- **Tagline**: *Never Play Alone Again.*
