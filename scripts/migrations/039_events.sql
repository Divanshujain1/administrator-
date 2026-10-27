-- Module: Events (Phase 1 — schema + seed)
-- Dependency: 002_users, 001_sports
--
-- Product events (tournaments, open days, coaching, etc.) — distinct from
-- player-created matches and from rating_events (competitive rating audit).

-- Optional sport used by seed / coaching sessions
INSERT INTO sports (name) VALUES ('Pickleball')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS events (
  id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id     UUID           REFERENCES users(id) ON DELETE SET NULL,
  title            TEXT           NOT NULL,
  type             VARCHAR(40)    NOT NULL
                     CHECK (type IN (
                       'pacee-organised-match',
                       'community-tournament',
                       'turf-open-day',
                       'city-challenge',
                       'corporate-league',
                       'coaching-session'
                     )),
  sport_id         INTEGER        NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
  city             TEXT           NOT NULL,
  venue            TEXT           NOT NULL,
  event_date       DATE           NOT NULL,
  start_time       TIME           NOT NULL,
  end_time         TIME           NOT NULL,
  capacity         INTEGER        NOT NULL CHECK (capacity >= 1),
  fee_inr          NUMERIC(10,2)  NOT NULL DEFAULT 0 CHECK (fee_inr >= 0),
  description      TEXT           NOT NULL DEFAULT '',
  -- Stored lifecycle: open | full | cancelled.
  -- "closed" is derived at query time when event_date is before today IST.
  status           VARCHAR(20)    NOT NULL DEFAULT 'open'
                     CHECK (status IN ('open', 'full', 'cancelled')),
  visibility       VARCHAR(20)    NOT NULL DEFAULT 'public'
                     CHECK (visibility IN ('public', 'company_only')),
  company_domain   TEXT,
  organizer_name   TEXT,
  skill_level      TEXT,
  highlights       JSONB          NOT NULL DEFAULT '[]'::jsonb,
  rules            TEXT,
  latitude         DOUBLE PRECISION,
  longitude        DOUBLE PRECISION,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  CONSTRAINT events_company_domain_required CHECK (
    (visibility = 'public' AND company_domain IS NULL)
    OR (visibility = 'company_only' AND company_domain IS NOT NULL AND char_length(trim(company_domain)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_events_event_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_type       ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_city       ON events(city);
CREATE INDEX IF NOT EXISTS idx_events_status     ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_visibility ON events(visibility);
CREATE INDEX IF NOT EXISTS idx_events_sport      ON events(sport_id);

CREATE TABLE IF NOT EXISTS event_registrations (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      UUID        NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role          VARCHAR(20) NOT NULL DEFAULT 'player'
                  CHECK (role IN ('player', 'viewer')),
  cancelled_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_registrations_event_role
  ON event_registrations(event_id, role);

CREATE INDEX IF NOT EXISTS idx_event_registrations_user
  ON event_registrations(user_id);

-- At most one active registration per (event, user). Cancelled rows do not block re-join.
CREATE UNIQUE INDEX IF NOT EXISTS idx_event_registrations_active_unique
  ON event_registrations(event_id, user_id)
  WHERE cancelled_at IS NULL;

-- Seed demo events (idempotent by title+date). Organizer optional.
INSERT INTO events (
  title, type, sport_id, city, venue, event_date, start_time, end_time,
  capacity, fee_inr, description, status, visibility, company_domain, organizer_name,
  skill_level, highlights, rules, latitude, longitude
)
SELECT
  v.title, v.type, s.id, v.city, v.venue, v.event_date::date, v.start_time::time, v.end_time::time,
  v.capacity, v.fee_inr, v.description, v.status, v.visibility, v.company_domain, v.organizer_name,
  v.skill_level, v.highlights::jsonb, v.rules, v.latitude, v.longitude
FROM (VALUES
  (
    'PACEE Sunday Football Pickup',
    'pacee-organised-match',
    'Football',
    'Pune',
    'TurfZone Baner',
    '2026-10-18',
    '07:30',
    '09:00',
    14,
    250,
    'A PACEE-hosted mixed pickup with balanced sides, light warm-up, and a short cool-down.',
    'open',
    'public',
    NULL,
    'PACEE Pune',
    'Intermediate',
    '["Refereed kickoff","Bib kit provided","Post-match hydration"]',
    'Arrive 15 minutes early. Flat shoes or turf studs only. No slide tackles.',
    18.559,
    73.786
  ),
  (
    'Koregaon Park Community Badminton Open',
    'community-tournament',
    'Badminton',
    'Pune',
    'Smash Arena KP',
    '2026-10-25',
    '16:00',
    '21:00',
    32,
    500,
    'Single-elimination doubles tournament run by local players. Friendly but competitive.',
    'open',
    'public',
    NULL,
    'KP Shuttle Club',
    'All levels',
    '["Medals for top 4","Live bracket board","On-court refreshments"]',
    'Bring your own racquet. Plastic shuttles provided.',
    18.536,
    73.893
  ),
  (
    'Wakad Turf Open Day',
    'turf-open-day',
    'Football',
    'Pune',
    'GreenPitch Wakad',
    '2026-10-19',
    '10:00',
    '13:00',
    40,
    0,
    'Try the renovated 5v5 turf with free drop-in slots. Coaches on hand for beginner drills.',
    'open',
    'public',
    NULL,
    'GreenPitch',
    'Beginner friendly',
    '["Free entry","Gear demo booth","Kids welcome with guardian"]',
    'Register at the desk on arrival. Slots are first-come within capacity.',
    18.598,
    73.763
  ),
  (
    'Bengaluru City Challenge — Cricket 6s',
    'city-challenge',
    'Cricket',
    'Bengaluru',
    'Cubbon Nets Arena',
    '2026-11-01',
    '08:00',
    '18:00',
    48,
    800,
    'City-wide 6-a-side cricket challenge with pool play and a final.',
    'full',
    'public',
    NULL,
    'PACEE Bengaluru',
    'Intermediate+',
    '["Team trophies","Live score desk","Photo finish zone"]',
    'Teams must check in by 07:30. Standard hard-tennis ball rules apply.',
    12.976,
    77.593
  ),
  (
    'Hyderabad Corporate Badminton League — Week 3',
    'corporate-league',
    'Badminton',
    'Hyderabad',
    'Gachibowli Indoor Stadium',
    '2026-10-22',
    '18:30',
    '21:30',
    24,
    1200,
    'Midweek corporate league fixture night. Company teams compete in a rotating ladder.',
    'open',
    'company_only',
    'hydcorpsports.in',
    'Hyd Corp Sports',
    'Club / corporate',
    '["Company standings","Umpires provided","Snack counter"]',
    'Players must register under a company squad. Casual kits allowed.',
    17.44,
    78.348
  ),
  (
    'Beginner Pickleball Clinic',
    'coaching-session',
    'Pickleball',
    'Mumbai',
    'Bandra Sports Hub',
    '2026-10-20',
    '09:00',
    '11:00',
    12,
    600,
    'Two-hour intro clinic covering grip, dink, serve, and kitchen rules.',
    'open',
    'public',
    NULL,
    'Coach Meera Shah',
    'Beginner',
    '["Small group","Loaner paddles","Drill cards to take home"]',
    'Wear court shoes. No prior experience required.',
    19.059,
    72.829
  ),
  (
    'Evening Basketball Social',
    'pacee-organised-match',
    'Basketball',
    'Bengaluru',
    'Indiranagar Court 2',
    '2026-10-21',
    '19:00',
    '21:00',
    12,
    150,
    'Half-court runs with rotating teams. Bring a light and dark top.',
    'open',
    'public',
    NULL,
    'PACEE Bengaluru',
    'Intermediate',
    '["Balls provided","Water station"]',
    'No dunking on outdoor rims. Arrive by 18:45.',
    12.978,
    77.64
  ),
  (
    'Delhi Table Tennis Meetup',
    'community-tournament',
    'Table Tennis',
    'Delhi',
    'Saket Indoor Hall',
    '2026-10-26',
    '11:00',
    '16:00',
    24,
    300,
    'Casual ladder day with short sets. All ages welcome.',
    'open',
    'public',
    NULL,
    'Capital Paddles',
    'All levels',
    '["Bats to borrow","Live ladder board"]',
    'White shoes preferred. Bring your own paddles if you have them.',
    28.524,
    77.206
  )
) AS v(
  title, type, sport_name, city, venue, event_date, start_time, end_time,
  capacity, fee_inr, description, status, visibility, company_domain, organizer_name,
  skill_level, highlights, rules, latitude, longitude
)
JOIN sports s ON s.name = v.sport_name
WHERE NOT EXISTS (
  SELECT 1 FROM events e
  WHERE e.title = v.title AND e.event_date = v.event_date::date
);
