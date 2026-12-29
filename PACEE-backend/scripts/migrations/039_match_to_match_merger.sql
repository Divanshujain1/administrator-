
-- Match-to-match merger
-- Same sport + same calendar date + same city + start times within 60 minutes.
-- Source matches and their history remain intact after a merge.

ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS venue_id INTEGER
    REFERENCES venues(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS merged_into_match_id UUID
    REFERENCES matches(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS merge_deposit_warning BOOLEAN
    NOT NULL DEFAULT FALSE;

-- Backfill city for existing matches linked to venues.
UPDATE matches m
SET city = NULLIF(BTRIM(v.city), '')
FROM venues v
WHERE m.venue_id = v.id
  AND NULLIF(BTRIM(m.city), '') IS NULL;

CREATE INDEX IF NOT EXISTS idx_matches_venue_active
  ON matches (venue_id, match_date, start_time)
  WHERE status = 'open';

CREATE INDEX IF NOT EXISTS idx_matches_merged_into
  ON matches (merged_into_match_id)
  WHERE merged_into_match_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_matches_city_date_time_active
  ON matches (LOWER(BTRIM(city)), match_date, start_time)
  WHERE status = 'open' AND merged_into_match_id IS NULL;

CREATE TABLE IF NOT EXISTS match_merge_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_a_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
  match_b_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
  initiator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  state VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (state IN (
      'pending', 'accepted_by_one', 'declined', 'expired',
      'cancelled', 'invalidated', 'completed'
    )),
  idempotency_key VARCHAR(100) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  canonical_match_id UUID REFERENCES matches(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (match_a_id < match_b_id),
  UNIQUE (initiator_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_match_merge_offers_a
  ON match_merge_offers(match_a_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_merge_offers_b
  ON match_merge_offers(match_b_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_merge_offers_expiry
  ON match_merge_offers(expires_at)
  WHERE state IN ('pending', 'accepted_by_one');

CREATE TABLE IF NOT EXISTS match_merge_offer_decisions (
  offer_id UUID NOT NULL
    REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
  organizer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  decision VARCHAR(12) NOT NULL DEFAULT 'pending'
    CHECK (decision IN ('pending', 'accepted', 'declined')),
  decided_at TIMESTAMPTZ,
  PRIMARY KEY (offer_id, match_id),
  UNIQUE (offer_id, organizer_id)
);

CREATE TABLE IF NOT EXISTS match_merge_reservations (
  match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE RESTRICT,
  offer_id UUID NOT NULL
    REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_merge_reservations_offer
  ON match_merge_reservations(offer_id);

CREATE TABLE IF NOT EXISTS match_merge_sources (
  source_match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE RESTRICT,
  canonical_match_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
  offer_id UUID NOT NULL REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
  original_creator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  original_start_date DATE NOT NULL,
  original_start_time TIME NOT NULL,
  merged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (offer_id, source_match_id)
);

CREATE TABLE IF NOT EXISTS match_merge_offer_events (
  id BIGSERIAL PRIMARY KEY,
  offer_id UUID NOT NULL
    REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
  event_type VARCHAR(32) NOT NULL,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_merge_offer_events_offer
  ON match_merge_offer_events(offer_id, created_at);

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS event_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_event_key
  ON notifications(event_key)
  WHERE event_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS notification_outbox (
  id BIGSERIAL PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  type VARCHAR(30) NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  reference_id UUID,
  reference_type VARCHAR(30),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_outbox_ready
  ON notification_outbox(available_at, id)
  WHERE processed_at IS NULL;


-- ============================================================
-- ORGANISER DECISION AND FINAL MERGE
-- ============================================================

CREATE OR REPLACE FUNCTION decide_match_merge_offer(
  p_offer_id UUID,
  p_user_id UUID,
  p_action TEXT
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  offer_row match_merge_offers%ROWTYPE;
  a matches%ROWTYPE;
  b matches%ROWTYPE;
  own_decision TEXT;
  other_decision TEXT;
  participant_ids UUID[];
  participant_count INTEGER;
  count_a INTEGER;
  count_b INTEGER;
  remaining_slots BIGINT;
  canonical_capacity BIGINT;
  canonical_id UUID := gen_random_uuid();
  primary_match matches%ROWTYPE;
  secondary_match matches%ROWTYPE;
  pending_users UUID[];
  deposit_diff BOOLEAN;
  city_a TEXT;
  city_b TEXT;
BEGIN
  IF p_action NOT IN ('accept', 'decline') THEN
    RAISE EXCEPTION 'INVALID_ACTION';
  END IF;

  SELECT *
  INTO offer_row
  FROM match_merge_offers
  WHERE id = p_offer_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'OFFER_NOT_FOUND';
  END IF;

  -- Lock source matches before locking the offer row.
  SELECT *
  INTO a
  FROM matches
  WHERE id = offer_row.match_a_id
  FOR UPDATE;

  SELECT *
  INTO b
  FROM matches
  WHERE id = offer_row.match_b_id
  FOR UPDATE;

  SELECT *
  INTO offer_row
  FROM match_merge_offers
  WHERE id = p_offer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'OFFER_NOT_FOUND';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM match_merge_offer_decisions
    WHERE offer_id = p_offer_id
      AND organizer_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'NOT_OFFER_ORGANIZER';
  END IF;

  IF offer_row.state NOT IN ('pending', 'accepted_by_one') THEN
    SELECT decision
    INTO own_decision
    FROM match_merge_offer_decisions
    WHERE offer_id = p_offer_id
      AND organizer_id = p_user_id;

    IF own_decision = p_action THEN
      RETURN jsonb_build_object(
        'id', offer_row.id,
        'state', offer_row.state,
        'canonicalMatchId', offer_row.canonical_match_id,
        'idempotent', TRUE
      );
    END IF;

    RAISE EXCEPTION 'OFFER_ALREADY_TERMINAL';
  END IF;

  IF offer_row.expires_at <= NOW() THEN
    UPDATE match_merge_offers
    SET state = 'expired', updated_at = NOW()
    WHERE id = p_offer_id;

    DELETE FROM match_merge_reservations
    WHERE offer_id = p_offer_id;

    INSERT INTO match_merge_offer_events(
      offer_id, event_type, actor_id
    )
    VALUES (p_offer_id, 'offer_expired', p_user_id);

    INSERT INTO notification_outbox(
      event_key, recipient_id, type, title, message,
      reference_id, reference_type
    )
    SELECT
      'match-merge:' || p_offer_id::text || ':expired:' ||
        d.organizer_id::text,
      d.organizer_id,
      'match_merge_offer',
      'Match merge offer expired',
      'The match merge offer expired before both organisers accepted.',
      p_offer_id,
      'match_merge_offer'
    FROM match_merge_offer_decisions d
    WHERE d.offer_id = p_offer_id
    ON CONFLICT (event_key) DO NOTHING;

    RETURN jsonb_build_object('id', p_offer_id, 'state', 'expired');
  END IF;

  SELECT decision
  INTO own_decision
  FROM match_merge_offer_decisions
  WHERE offer_id = p_offer_id
    AND organizer_id = p_user_id;

  IF own_decision = p_action THEN
    RETURN jsonb_build_object(
      'id', offer_row.id,
      'state', offer_row.state,
      'canonicalMatchId', offer_row.canonical_match_id,
      'idempotent', TRUE
    );
  ELSIF own_decision <> 'pending' THEN
    RAISE EXCEPTION 'DECISION_CONFLICT';
  END IF;

  -- Resolve each match's city. A venue city is a fallback for older
  -- matches whose own city field has not yet been populated.
  SELECT COALESCE(
    NULLIF(BTRIM(a.city), ''),
    (
      SELECT NULLIF(BTRIM(v.city), '')
      FROM venues v
      WHERE v.id = a.venue_id
        AND v.deleted_at IS NULL
    )
  )
  INTO city_a;

  SELECT COALESCE(
    NULLIF(BTRIM(b.city), ''),
    (
      SELECT NULLIF(BTRIM(v.city), '')
      FROM venues v
      WHERE v.id = b.venue_id
        AND v.deleted_at IS NULL
    )
  )
  INTO city_b;

  -- Revalidate every eligibility rule when an organiser responds.
  IF a.status IS DISTINCT FROM 'open'
     OR b.status IS DISTINCT FROM 'open'
     OR COALESCE(a.time_flexible, FALSE)
     OR COALESCE(b.time_flexible, FALSE)
     OR a.visibility IS DISTINCT FROM 'public'
     OR b.visibility IS DISTINCT FROM 'public'
     OR a.merged_into_match_id IS NOT NULL
     OR b.merged_into_match_id IS NOT NULL
     OR a.sport_id IS DISTINCT FROM b.sport_id
     OR a.creator_id = b.creator_id
     OR a.current_players >= a.max_players
     OR b.current_players >= b.max_players
     OR a.match_date IS DISTINCT FROM b.match_date
     OR ABS(
       EXTRACT(
         EPOCH FROM (
           (a.match_date + a.start_time) -
           (b.match_date + b.start_time)
         )
       ) / 60
     ) > 60
     OR LEAST(
       (a.match_date + a.start_time) AT TIME ZONE 'Asia/Kolkata',
       (b.match_date + b.start_time) AT TIME ZONE 'Asia/Kolkata'
     ) < NOW() + INTERVAL '60 minutes'
     OR city_a IS NULL
     OR city_b IS NULL
     OR LOWER(BTRIM(city_a)) <> LOWER(BTRIM(city_b))
  THEN
    UPDATE match_merge_offers
    SET state = 'invalidated', updated_at = NOW()
    WHERE id = p_offer_id;

    DELETE FROM match_merge_reservations
    WHERE offer_id = p_offer_id;

    INSERT INTO match_merge_offer_events(
      offer_id, event_type, actor_id
    )
    VALUES (p_offer_id, 'offer_invalidated', p_user_id);

    INSERT INTO notification_outbox(
      event_key, recipient_id, type, title, message,
      reference_id, reference_type
    )
    SELECT
      'match-merge:' || p_offer_id::text || ':invalidated:' ||
        d.organizer_id::text,
      d.organizer_id,
      'match_merge_offer',
      'Match merge offer unavailable',
      'A source match changed and the matches can no longer be merged.',
      p_offer_id,
      'match_merge_offer'
    FROM match_merge_offer_decisions d
    WHERE d.offer_id = p_offer_id
    ON CONFLICT (event_key) DO NOTHING;

    RETURN jsonb_build_object('id', p_offer_id, 'state', 'invalidated');
  END IF;

  UPDATE match_merge_offer_decisions
  SET decision = p_action,
      decided_at = NOW()
  WHERE offer_id = p_offer_id
    AND organizer_id = p_user_id
    AND decision = 'pending';

  IF p_action = 'decline' THEN
    UPDATE match_merge_offers
    SET state = 'declined', updated_at = NOW()
    WHERE id = p_offer_id;

    DELETE FROM match_merge_reservations
    WHERE offer_id = p_offer_id;

    INSERT INTO match_merge_offer_events(
      offer_id, event_type, actor_id
    )
    VALUES (p_offer_id, 'offer_declined', p_user_id);

    INSERT INTO notification_outbox(
      event_key, recipient_id, type, title, message,
      reference_id, reference_type, actor_id
    )
    SELECT
      'match-merge:' || p_offer_id::text || ':declined:' ||
        d.organizer_id::text,
      d.organizer_id,
      'match_merge_offer',
      'Match merge offer declined',
      'A match organiser declined the offer.',
      p_offer_id,
      'match_merge_offer',
      p_user_id
    FROM match_merge_offer_decisions d
    WHERE d.offer_id = p_offer_id
    ON CONFLICT (event_key) DO NOTHING;

    RETURN jsonb_build_object('id', p_offer_id, 'state', 'declined');
  END IF;

  SELECT decision
  INTO other_decision
  FROM match_merge_offer_decisions
  WHERE offer_id = p_offer_id
    AND organizer_id <> p_user_id;

  IF other_decision IS DISTINCT FROM 'accepted' THEN
    UPDATE match_merge_offers
    SET state = 'accepted_by_one', updated_at = NOW()
    WHERE id = p_offer_id;

    INSERT INTO match_merge_offer_events(
      offer_id, event_type, actor_id
    )
    VALUES (p_offer_id, 'organizer_accepted', p_user_id);

    INSERT INTO notification_outbox(
      event_key, recipient_id, type, title, message,
      reference_id, reference_type, actor_id
    )
    SELECT
      'match-merge:' || p_offer_id::text || ':accepted:' ||
        d.organizer_id::text,
      d.organizer_id,
      'match_merge_offer',
      'Match merge decision',
      'One organiser accepted the merge offer.',
      p_offer_id,
      'match_merge_offer',
      p_user_id
    FROM match_merge_offer_decisions d
    WHERE d.offer_id = p_offer_id
      AND d.organizer_id <> p_user_id
    ON CONFLICT (event_key) DO NOTHING;

    RETURN jsonb_build_object(
      'id', p_offer_id,
      'state', 'accepted_by_one'
    );
  END IF;

  -- Collect both organisers and all accepted participants.
  SELECT array_agg(user_id ORDER BY user_id)
  INTO participant_ids
  FROM (
    SELECT a.creator_id AS user_id
    UNION
    SELECT b.creator_id
    UNION
    SELECT requester_id
    FROM match_join_requests
    WHERE match_id IN (a.id, b.id)
      AND status = 'accepted'
  ) p;

  participant_count := COALESCE(array_length(participant_ids, 1), 0);

  SELECT COUNT(DISTINCT user_id)::int
  INTO count_a
  FROM (
    SELECT a.creator_id AS user_id
    UNION
    SELECT requester_id
    FROM match_join_requests
    WHERE match_id = a.id
      AND status = 'accepted'
  ) p;

  SELECT COUNT(DISTINCT user_id)::int
  INTO count_b
  FROM (
    SELECT b.creator_id AS user_id
    UNION
    SELECT requester_id
    FROM match_join_requests
    WHERE match_id = b.id
      AND status = 'accepted'
  ) p;

  IF count_a >= a.max_players OR count_b >= b.max_players THEN
    UPDATE match_merge_offers
    SET state = 'invalidated', updated_at = NOW()
    WHERE id = p_offer_id;

    DELETE FROM match_merge_reservations
    WHERE offer_id = p_offer_id;

    INSERT INTO match_merge_offer_events(
      offer_id, event_type, actor_id
    )
    VALUES (p_offer_id, 'offer_invalidated_capacity', p_user_id);

    INSERT INTO notification_outbox(
      event_key, recipient_id, type, title, message,
      reference_id, reference_type
    )
    SELECT
      'match-merge:' || p_offer_id::text || ':invalidated:' ||
        d.organizer_id::text,
      d.organizer_id,
      'match_merge_offer',
      'Match merge offer unavailable',
      'A source match is full and the matches can no longer be merged.',
      p_offer_id,
      'match_merge_offer'
    FROM match_merge_offer_decisions d
    WHERE d.offer_id = p_offer_id
    ON CONFLICT (event_key) DO NOTHING;

    RETURN jsonb_build_object('id', p_offer_id, 'state', 'invalidated');
  END IF;

  remaining_slots :=
    (a.max_players::bigint - count_a) +
    (b.max_players::bigint - count_b);

  canonical_capacity := participant_count::bigint + remaining_slots;

  IF canonical_capacity > a.max_players::bigint + b.max_players::bigint
     OR canonical_capacity > 2147483647
  THEN
    RAISE EXCEPTION 'CANONICAL_CAPACITY_LIMIT';
  END IF;

  IF (a.match_date, a.start_time, a.id)
       <= (b.match_date, b.start_time, b.id)
  THEN
    primary_match := a;
    secondary_match := b;
  ELSE
    primary_match := b;
    secondary_match := a;
  END IF;

  deposit_diff :=
    COALESCE(a.deposit_amount, 0) <>
    COALESCE(b.deposit_amount, 0);

  SELECT array_agg(user_id)
  INTO pending_users
  FROM (
    SELECT requester_id AS user_id
    FROM match_join_requests
    WHERE match_id IN (a.id, b.id)
      AND status = 'pending'
    UNION
    SELECT requester_id AS user_id
    FROM match_merge_requests
    WHERE match_id IN (a.id, b.id)
      AND status = 'pending'
  ) pending_recipients;

  -- Create the canonical match and preserve the primary match's city.
  INSERT INTO matches (
    id, creator_id, sport_id, title, match_type,
    match_date, start_time, end_time, time_flexible,
    max_players, current_players, skill_level, deposit_amount,
    visibility, location_text, latitude, longitude,
    venue_id, city, status, merge_deposit_warning
  )
  VALUES (
    canonical_id,
    primary_match.creator_id,
    primary_match.sport_id,
    primary_match.title || ' + ' || secondary_match.title,
    primary_match.match_type,
    primary_match.match_date,
    primary_match.start_time,
    primary_match.end_time,
    primary_match.time_flexible,
    canonical_capacity::integer,
    participant_count,
    primary_match.skill_level,
    primary_match.deposit_amount,
    'public',
    primary_match.location_text,
    primary_match.latitude,
    primary_match.longitude,
    primary_match.venue_id,
    COALESCE(
      NULLIF(BTRIM(primary_match.city), ''),
      (
        SELECT NULLIF(BTRIM(v.city), '')
        FROM venues v
        WHERE v.id = primary_match.venue_id
          AND v.deleted_at IS NULL
      )
    ),
    'open',
    deposit_diff
  );

  INSERT INTO conversations(
    type, name, avatar_color, match_id, created_by
  )
  VALUES (
    'group',
    primary_match.title || ' + ' || secondary_match.title,
    '#6366f1',
    canonical_id,
    primary_match.creator_id
  );

  INSERT INTO conversation_participants(conversation_id, user_id)
  SELECT c.id, unnest(participant_ids)
  FROM conversations c
  WHERE c.match_id = canonical_id
  ON CONFLICT DO NOTHING;

  INSERT INTO match_join_requests(match_id, requester_id, status)
  SELECT canonical_id, p.user_id, 'accepted'
  FROM unnest(participant_ids) AS p(user_id)
  WHERE p.user_id <> primary_match.creator_id
  ON CONFLICT (match_id, requester_id) DO NOTHING;

  UPDATE match_join_requests
  SET status = 'rejected', updated_at = NOW()
  WHERE match_id IN (a.id, b.id)
    AND status = 'pending';

  UPDATE match_merge_requests
  SET status = 'declined', updated_at = NOW()
  WHERE match_id IN (a.id, b.id)
    AND status = 'pending';

  UPDATE match_merge_offers
  SET state = 'completed',
      canonical_match_id = canonical_id,
      updated_at = NOW()
  WHERE id = p_offer_id;

  UPDATE matches
  SET status = 'merged',
      merged_into_match_id = canonical_id,
      updated_at = NOW()
  WHERE id IN (a.id, b.id);

  INSERT INTO match_merge_sources(
    source_match_id, canonical_match_id, offer_id,
    original_creator_id, original_start_date, original_start_time
  )
  VALUES
    (a.id, canonical_id, p_offer_id, a.creator_id,
      a.match_date, a.start_time),
    (b.id, canonical_id, p_offer_id, b.creator_id,
      b.match_date, b.start_time);

  DELETE FROM match_merge_reservations
  WHERE offer_id = p_offer_id;

  INSERT INTO match_merge_offer_events(
    offer_id, event_type, actor_id
  )
  VALUES (p_offer_id, 'both_organisers_accepted', p_user_id);

  INSERT INTO match_merge_offer_events(
    offer_id, event_type, actor_id, details
  )
  VALUES (
    p_offer_id,
    'offer_completed',
    p_user_id,
    jsonb_build_object(
      'canonicalMatchId', canonical_id,
      'participantCount', participant_count,
      'capacity', canonical_capacity,
      'depositTermsDiffer', deposit_diff
    )
  );

  INSERT INTO notification_outbox(
    event_key, recipient_id, type, title, message,
    reference_id, reference_type
  )
  SELECT
    'match-merge:' || p_offer_id::text || ':completed:' ||
      rec.recipient_id::text,
    rec.recipient_id,
    'match_merge_completed',
    'Matches merged',
    CASE
      WHEN deposit_diff THEN
        'The matches were merged. The original deposit terms differ; review the match details. No payment was changed.'
      ELSE
        'The matches were merged. Open the new match to see the combined details.'
    END,
    canonical_id,
    'match'
  FROM unnest(
    participant_ids || COALESCE(pending_users, ARRAY[]::uuid[])
  ) AS rec(recipient_id)
  ON CONFLICT (event_key) DO NOTHING;

  RETURN jsonb_build_object(
    'id', p_offer_id,
    'state', 'completed',
    'canonicalMatchId', canonical_id,
    'participantCount', participant_count,
    'capacity', canonical_capacity,
    'depositTermsDiffer', deposit_diff
  );
END;
$$;


-- ============================================================
-- INVALIDATE OFFERS WHEN A SOURCE MATCH CHANGES
-- ============================================================

CREATE OR REPLACE FUNCTION invalidate_match_merge_offers()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  offer_record RECORD;
BEGIN
  IF NEW.status IN ('full', 'cancelled', 'expired', 'completed', 'merged')
     OR NEW.visibility IS DISTINCT FROM 'public'
     OR NEW.current_players >= NEW.max_players
     OR NEW.current_players IS DISTINCT FROM OLD.current_players
     OR NEW.sport_id IS DISTINCT FROM OLD.sport_id
     OR NEW.match_date IS DISTINCT FROM OLD.match_date
     OR NEW.start_time IS DISTINCT FROM OLD.start_time
     OR NEW.time_flexible IS DISTINCT FROM OLD.time_flexible
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.skill_level IS DISTINCT FROM OLD.skill_level
     OR NEW.deposit_amount IS DISTINCT FROM OLD.deposit_amount
     OR NEW.location_text IS DISTINCT FROM OLD.location_text
     OR NEW.venue_id IS DISTINCT FROM OLD.venue_id
     OR NEW.city IS DISTINCT FROM OLD.city
     OR NEW.latitude IS DISTINCT FROM OLD.latitude
     OR NEW.longitude IS DISTINCT FROM OLD.longitude
     OR NEW.max_players IS DISTINCT FROM OLD.max_players
  THEN
    FOR offer_record IN
      UPDATE match_merge_offers o
      SET state = 'invalidated', updated_at = NOW()
      WHERE o.state IN ('pending', 'accepted_by_one')
        AND (o.match_a_id = NEW.id OR o.match_b_id = NEW.id)
      RETURNING o.id
    LOOP
      DELETE FROM match_merge_reservations
      WHERE offer_id = offer_record.id;

      INSERT INTO match_merge_offer_events(
        offer_id, event_type
      )
      VALUES (offer_record.id, 'source_changed');

      INSERT INTO notification_outbox(
        event_key, recipient_id, type, title, message,
        reference_id, reference_type
      )
      SELECT
        'match-merge:' || offer_record.id::text ||
          ':invalidated:' || d.organizer_id::text,
        d.organizer_id,
        'match_merge_offer',
        'Match merge offer unavailable',
        'A source match changed and the matches can no longer be merged.',
        offer_record.id,
        'match_merge_offer'
      FROM match_merge_offer_decisions d
      WHERE d.offer_id = offer_record.id
      ON CONFLICT (event_key) DO NOTHING;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_invalidate_match_merge_offers ON matches;

CREATE TRIGGER trg_invalidate_match_merge_offers
AFTER UPDATE ON matches
FOR EACH ROW
EXECUTE FUNCTION invalidate_match_merge_offers();


-- ============================================================
-- PREVENT NEW JOIN/MERGE REQUESTS ON MERGED SOURCE MATCHES
-- ============================================================

CREATE OR REPLACE FUNCTION reject_request_for_merged_match()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  source_status TEXT;
BEGIN
  SELECT status
  INTO source_status
  FROM matches
  WHERE id = NEW.match_id
  FOR UPDATE;

  IF source_status = 'merged' THEN
    RAISE EXCEPTION 'MATCH_ALREADY_MERGED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_join_request_merged_match
  ON match_join_requests;

CREATE TRIGGER trg_join_request_merged_match
BEFORE INSERT ON match_join_requests
FOR EACH ROW
EXECUTE FUNCTION reject_request_for_merged_match();

DROP TRIGGER IF EXISTS trg_legacy_merge_request_merged_match
  ON match_merge_requests;

CREATE TRIGGER trg_legacy_merge_request_merged_match
BEFORE INSERT ON match_merge_requests
FOR EACH ROW
EXECUTE FUNCTION reject_request_for_merged_match();



-- -- Match-to-match merger: additive schema only. Source matches and their
-- -- existing history remain intact after a merge.

-- ALTER TABLE matches
--   ADD COLUMN IF NOT EXISTS venue_id INTEGER REFERENCES venues(id) ON DELETE RESTRICT,
--   ADD COLUMN IF NOT EXISTS merged_into_match_id UUID REFERENCES matches(id) ON DELETE RESTRICT;

-- CREATE INDEX IF NOT EXISTS idx_matches_venue_active
--   ON matches (venue_id, match_date, start_time)
--   WHERE status = 'open';
-- CREATE INDEX IF NOT EXISTS idx_matches_merged_into
--   ON matches (merged_into_match_id)
--   WHERE merged_into_match_id IS NOT NULL;

-- CREATE TABLE IF NOT EXISTS match_merge_offers (
--   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--   match_a_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
--   match_b_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
--   initiator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
--   state VARCHAR(24) NOT NULL DEFAULT 'pending'
--     CHECK (state IN ('pending', 'accepted_by_one', 'declined', 'expired', 'cancelled', 'invalidated', 'completed')),
--   idempotency_key VARCHAR(100) NOT NULL,
--   expires_at TIMESTAMPTZ NOT NULL,
--   canonical_match_id UUID REFERENCES matches(id) ON DELETE RESTRICT,
--   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
--   updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
--   CHECK (match_a_id < match_b_id),
--   UNIQUE (initiator_id, idempotency_key)
-- );
-- CREATE INDEX IF NOT EXISTS idx_match_merge_offers_a ON match_merge_offers(match_a_id, created_at DESC);
-- CREATE INDEX IF NOT EXISTS idx_match_merge_offers_b ON match_merge_offers(match_b_id, created_at DESC);
-- CREATE INDEX IF NOT EXISTS idx_match_merge_offers_expiry ON match_merge_offers(expires_at)
--   WHERE state IN ('pending', 'accepted_by_one');

-- CREATE TABLE IF NOT EXISTS match_merge_offer_decisions (
--   offer_id UUID NOT NULL REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
--   match_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
--   organizer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
--   decision VARCHAR(12) NOT NULL DEFAULT 'pending'
--     CHECK (decision IN ('pending', 'accepted', 'declined')),
--   decided_at TIMESTAMPTZ,
--   PRIMARY KEY (offer_id, match_id),
--   UNIQUE (offer_id, organizer_id)
-- );

-- CREATE TABLE IF NOT EXISTS match_merge_reservations (
--   match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE RESTRICT,
--   offer_id UUID NOT NULL REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
--   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
-- );
-- CREATE INDEX IF NOT EXISTS idx_match_merge_reservations_offer
--   ON match_merge_reservations(offer_id);

-- CREATE TABLE IF NOT EXISTS match_merge_sources (
--   source_match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE RESTRICT,
--   canonical_match_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
--   offer_id UUID NOT NULL REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
--   original_creator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
--   original_start_date DATE NOT NULL,
--   original_start_time TIME NOT NULL,
--   merged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
--   UNIQUE (offer_id, source_match_id)
-- );

-- CREATE TABLE IF NOT EXISTS match_merge_offer_events (
--   id BIGSERIAL PRIMARY KEY,
--   offer_id UUID NOT NULL REFERENCES match_merge_offers(id) ON DELETE RESTRICT,
--   event_type VARCHAR(32) NOT NULL,
--   actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
--   details JSONB NOT NULL DEFAULT '{}'::jsonb,
--   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
-- );
-- CREATE INDEX IF NOT EXISTS idx_match_merge_offer_events_offer
--   ON match_merge_offer_events(offer_id, created_at);

-- ALTER TABLE notifications ADD COLUMN IF NOT EXISTS event_key TEXT;
-- CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_event_key
--   ON notifications(event_key) WHERE event_key IS NOT NULL;

-- CREATE TABLE IF NOT EXISTS notification_outbox (
--   id BIGSERIAL PRIMARY KEY,
--   event_key TEXT NOT NULL UNIQUE,
--   recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
--   type VARCHAR(30) NOT NULL,
--   title TEXT NOT NULL,
--   message TEXT NOT NULL,
--   reference_id UUID,
--   reference_type VARCHAR(30),
--   actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
--   attempts INTEGER NOT NULL DEFAULT 0,
--   available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
--   processed_at TIMESTAMPTZ,
--   last_error TEXT,
--   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
-- );
-- CREATE INDEX IF NOT EXISTS idx_notification_outbox_ready
--   ON notification_outbox(available_at, id) WHERE processed_at IS NULL;

-- -- Informational only: when deposits differ, the canonical match carries a
-- -- warning and keeps the earlier source amount. No money is moved.
-- ALTER TABLE matches
--   ADD COLUMN IF NOT EXISTS merge_deposit_warning BOOLEAN NOT NULL DEFAULT FALSE;

-- CREATE OR REPLACE FUNCTION decide_match_merge_offer(
--   p_offer_id UUID,
--   p_user_id UUID,
--   p_action TEXT
-- ) RETURNS JSONB
-- LANGUAGE plpgsql
-- AS $$
-- DECLARE
--   offer_row match_merge_offers%ROWTYPE;
--   a matches%ROWTYPE;
--   b matches%ROWTYPE;
--   own_decision TEXT;
--   other_decision TEXT;
--   participant_ids UUID[];
--   participant_count INTEGER;
--   count_a INTEGER;
--   count_b INTEGER;
--   remaining_slots BIGINT;
--   canonical_capacity BIGINT;
--   canonical_id UUID := gen_random_uuid();
--   primary_match matches%ROWTYPE;
--   secondary_match matches%ROWTYPE;
--   pending_users UUID[];
--   recipient UUID;
--   deposit_diff BOOLEAN;
-- BEGIN
--   IF p_action NOT IN ('accept', 'decline') THEN
--     RAISE EXCEPTION 'INVALID_ACTION';
--   END IF;

--   SELECT * INTO offer_row FROM match_merge_offers
--   WHERE id = p_offer_id;
--   IF NOT FOUND THEN RAISE EXCEPTION 'OFFER_NOT_FOUND'; END IF;

--   -- Lock source matches before the offer row to match the source-update
--   -- trigger's lock order and avoid an offer/source deadlock.
--   SELECT * INTO a FROM matches WHERE id = offer_row.match_a_id FOR UPDATE;
--   SELECT * INTO b FROM matches WHERE id = offer_row.match_b_id FOR UPDATE;
--   SELECT * INTO offer_row FROM match_merge_offers
--   WHERE id = p_offer_id FOR UPDATE;
--   IF NOT FOUND THEN RAISE EXCEPTION 'OFFER_NOT_FOUND'; END IF;

--   IF NOT EXISTS (
--     SELECT 1 FROM match_merge_offer_decisions
--     WHERE offer_id = p_offer_id AND organizer_id = p_user_id
--   ) THEN RAISE EXCEPTION 'NOT_OFFER_ORGANIZER'; END IF;

--   IF offer_row.state NOT IN ('pending', 'accepted_by_one') THEN
--     SELECT decision INTO own_decision FROM match_merge_offer_decisions
--       WHERE offer_id = p_offer_id AND organizer_id = p_user_id;
--     IF own_decision = p_action THEN
--       RETURN jsonb_build_object('id', offer_row.id, 'state', offer_row.state,
--         'canonicalMatchId', offer_row.canonical_match_id, 'idempotent', TRUE);
--     END IF;
--     RAISE EXCEPTION 'OFFER_ALREADY_TERMINAL';
--   END IF;

--   IF offer_row.expires_at <= NOW() THEN
--     UPDATE match_merge_offers SET state = 'expired', updated_at = NOW() WHERE id = p_offer_id;
--     DELETE FROM match_merge_reservations WHERE offer_id = p_offer_id;
--     INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
--       VALUES (p_offer_id, 'offer_expired', p_user_id);
--     INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type)
--     SELECT 'match-merge:' || p_offer_id::text || ':expired:' || d.organizer_id::text,
--       d.organizer_id, 'match_merge_offer', 'Match merge offer expired',
--       'The match merge offer expired before both organisers accepted.', p_offer_id, 'match_merge_offer'
--     FROM match_merge_offer_decisions d WHERE d.offer_id = p_offer_id
--     ON CONFLICT (event_key) DO NOTHING;
--     RETURN jsonb_build_object('id', p_offer_id, 'state', 'expired');
--   END IF;

--   SELECT decision INTO own_decision FROM match_merge_offer_decisions
--     WHERE offer_id = p_offer_id AND organizer_id = p_user_id;
--   IF own_decision = p_action THEN
--     RETURN jsonb_build_object('id', offer_row.id, 'state', offer_row.state,
--       'canonicalMatchId', offer_row.canonical_match_id, 'idempotent', TRUE);
--   ELSIF own_decision <> 'pending' THEN
--     RAISE EXCEPTION 'DECISION_CONFLICT';
--   END IF;

--   IF a.status <> 'open' OR b.status <> 'open'
--      OR a.time_flexible OR b.time_flexible
--      OR a.visibility <> 'public' OR b.visibility <> 'public'
--      OR a.merged_into_match_id IS NOT NULL OR b.merged_into_match_id IS NOT NULL
--      OR a.sport_id <> b.sport_id OR a.current_players >= a.max_players
--      OR b.current_players >= b.max_players
--      OR abs(extract(epoch FROM ((a.match_date + a.start_time) - (b.match_date + b.start_time))) / 60) > 60
--      OR LEAST(
--        (a.match_date + a.start_time) AT TIME ZONE 'Asia/Kolkata',
--        (b.match_date + b.start_time) AT TIME ZONE 'Asia/Kolkata'
--      ) < NOW() + INTERVAL '60 minutes'
--      OR NOT (
--        (a.venue_id IS NOT NULL AND a.venue_id = b.venue_id
--          AND EXISTS (SELECT 1 FROM venues v JOIN venue_sports vs ON vs.venue_id = v.id WHERE v.id = a.venue_id AND v.deleted_at IS NULL AND vs.sport_id = a.sport_id))
--        OR (
--          a.latitude IS NOT NULL AND a.longitude IS NOT NULL
--          AND b.latitude IS NOT NULL AND b.longitude IS NOT NULL
--          AND a.latitude BETWEEN -90 AND 90 AND a.longitude BETWEEN -180 AND 180
--          AND b.latitude BETWEEN -90 AND 90 AND b.longitude BETWEEN -180 AND 180
--          AND 6371 * 2 * asin(sqrt(
--            power(sin(radians(b.latitude - a.latitude) / 2), 2) +
--            cos(radians(a.latitude)) * cos(radians(b.latitude)) *
--            power(sin(radians(b.longitude - a.longitude) / 2), 2)
--          )) <= 1
--        )
--      ) THEN
--     UPDATE match_merge_offers SET state = 'invalidated', updated_at = NOW() WHERE id = p_offer_id;
--     DELETE FROM match_merge_reservations WHERE offer_id = p_offer_id;
--     INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
--       VALUES (p_offer_id, 'offer_invalidated', p_user_id);
--     INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type)
--     SELECT 'match-merge:' || p_offer_id::text || ':invalidated:' || d.organizer_id::text,
--       d.organizer_id, 'match_merge_offer', 'Match merge offer unavailable',
--       'A source match changed and the matches can no longer be merged.', p_offer_id, 'match_merge_offer'
--     FROM match_merge_offer_decisions d WHERE d.offer_id = p_offer_id
--     ON CONFLICT (event_key) DO NOTHING;
--     RETURN jsonb_build_object('id', p_offer_id, 'state', 'invalidated');
--   END IF;

--   UPDATE match_merge_offer_decisions
--   SET decision = p_action, decided_at = NOW()
--   WHERE offer_id = p_offer_id AND organizer_id = p_user_id AND decision = 'pending';

--   IF p_action = 'decline' THEN
--     UPDATE match_merge_offers SET state = 'declined', updated_at = NOW() WHERE id = p_offer_id;
--     DELETE FROM match_merge_reservations WHERE offer_id = p_offer_id;
--     INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
--       VALUES (p_offer_id, 'offer_declined', p_user_id);
--     INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type, actor_id)
--     SELECT 'match-merge:' || p_offer_id::text || ':declined:' || d.organizer_id::text,
--       d.organizer_id, 'match_merge_offer', 'Match merge offer declined',
--       'A match organiser declined the offer.', p_offer_id, 'match_merge_offer', p_user_id
--     FROM match_merge_offer_decisions d WHERE d.offer_id = p_offer_id
--     ON CONFLICT (event_key) DO NOTHING;
--     RETURN jsonb_build_object('id', p_offer_id, 'state', 'declined');
--   END IF;

--   SELECT decision INTO other_decision FROM match_merge_offer_decisions
--   WHERE offer_id = p_offer_id AND organizer_id <> p_user_id;
--   IF other_decision <> 'accepted' THEN
--     UPDATE match_merge_offers SET state = 'accepted_by_one', updated_at = NOW() WHERE id = p_offer_id;
--     INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
--       VALUES (p_offer_id, 'organizer_accepted', p_user_id);
--     INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type, actor_id)
--     SELECT 'match-merge:' || p_offer_id::text || ':accepted:' || d.organizer_id::text,
--       d.organizer_id, 'match_merge_offer', 'Match merge decision',
--       'One organiser accepted the merge offer.', p_offer_id, 'match_merge_offer', p_user_id
--     FROM match_merge_offer_decisions d
--     WHERE d.offer_id = p_offer_id AND d.organizer_id <> p_user_id
--     ON CONFLICT (event_key) DO NOTHING;
--     RETURN jsonb_build_object('id', p_offer_id, 'state', 'accepted_by_one');
--   END IF;

--   SELECT array_agg(user_id ORDER BY user_id) INTO participant_ids FROM (
--     SELECT a.creator_id AS user_id
--     UNION
--     SELECT b.creator_id
--     UNION
--     SELECT requester_id FROM match_join_requests
--       WHERE match_id IN (a.id, b.id) AND status = 'accepted'
--   ) p;
--   participant_count := COALESCE(array_length(participant_ids, 1), 0);
--   SELECT COUNT(DISTINCT user_id)::int INTO count_a FROM (
--     SELECT a.creator_id AS user_id
--     UNION SELECT requester_id FROM match_join_requests WHERE match_id = a.id AND status = 'accepted'
--   ) p;
--   SELECT COUNT(DISTINCT user_id)::int INTO count_b FROM (
--     SELECT b.creator_id AS user_id
--     UNION SELECT requester_id FROM match_join_requests WHERE match_id = b.id AND status = 'accepted'
--   ) p;
--   IF count_a >= a.max_players OR count_b >= b.max_players THEN
--     UPDATE match_merge_offers SET state = 'invalidated', updated_at = NOW() WHERE id = p_offer_id;
--     DELETE FROM match_merge_reservations WHERE offer_id = p_offer_id;
--     INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
--       VALUES (p_offer_id, 'offer_invalidated_capacity', p_user_id);
--     INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type)
--     SELECT 'match-merge:' || p_offer_id::text || ':invalidated:' || d.organizer_id::text,
--       d.organizer_id, 'match_merge_offer', 'Match merge offer unavailable',
--       'A source match is full and the matches can no longer be merged.', p_offer_id, 'match_merge_offer'
--     FROM match_merge_offer_decisions d WHERE d.offer_id = p_offer_id
--     ON CONFLICT (event_key) DO NOTHING;
--     RETURN jsonb_build_object('id', p_offer_id, 'state', 'invalidated');
--   END IF;

--   remaining_slots := (a.max_players::bigint - count_a) + (b.max_players::bigint - count_b);
--   canonical_capacity := participant_count::bigint + remaining_slots;
--   IF canonical_capacity > a.max_players::bigint + b.max_players::bigint
--      OR canonical_capacity > 2147483647 THEN
--     RAISE EXCEPTION 'CANONICAL_CAPACITY_LIMIT';
--   END IF;

--   IF (a.match_date, a.start_time, a.id) <= (b.match_date, b.start_time, b.id) THEN
--     primary_match := a; secondary_match := b;
--   ELSE
--     primary_match := b; secondary_match := a;
--   END IF;
--   deposit_diff := COALESCE(a.deposit_amount, 0) <> COALESCE(b.deposit_amount, 0);

--   SELECT array_agg(user_id) INTO pending_users FROM (
--     SELECT requester_id AS user_id FROM match_join_requests
--       WHERE match_id IN (a.id, b.id) AND status = 'pending'
--     UNION
--     SELECT requester_id AS user_id FROM match_merge_requests
--       WHERE match_id IN (a.id, b.id) AND status = 'pending'
--   ) pending_recipients;

--   INSERT INTO matches (
--     id, creator_id, sport_id, title, match_type, match_date, start_time, end_time,
--     time_flexible, max_players, current_players, skill_level, deposit_amount,
--     visibility, location_text, latitude, longitude, venue_id, status,
--     merge_deposit_warning
--   ) VALUES (
--     canonical_id, primary_match.creator_id, primary_match.sport_id,
--     primary_match.title || ' + ' || secondary_match.title,
--     primary_match.match_type, primary_match.match_date, primary_match.start_time,
--     primary_match.end_time, primary_match.time_flexible,
--     canonical_capacity::integer, participant_count, primary_match.skill_level,
--     primary_match.deposit_amount, 'public', primary_match.location_text,
--     primary_match.latitude, primary_match.longitude, primary_match.venue_id, 'open',
--     deposit_diff
--   );

--   INSERT INTO conversations(type, name, avatar_color, match_id, created_by)
--     VALUES ('group', primary_match.title || ' + ' || secondary_match.title,
--       '#6366f1', canonical_id, primary_match.creator_id);
--   INSERT INTO conversation_participants(conversation_id, user_id)
--     SELECT c.id, unnest(participant_ids) FROM conversations c WHERE c.match_id = canonical_id
--     ON CONFLICT DO NOTHING;
--   INSERT INTO match_join_requests(match_id, requester_id, status)
--     SELECT canonical_id, p.user_id, 'accepted'
--     FROM unnest(participant_ids) AS p(user_id)
--     WHERE p.user_id <> primary_match.creator_id
--     ON CONFLICT (match_id, requester_id) DO NOTHING;

--   UPDATE match_join_requests SET status = 'rejected', updated_at = NOW()
--     WHERE match_id IN (a.id, b.id) AND status = 'pending';
--   UPDATE match_merge_requests SET status = 'declined', updated_at = NOW()
--     WHERE match_id IN (a.id, b.id) AND status = 'pending';

--   UPDATE match_merge_offers SET state = 'completed', canonical_match_id = canonical_id,
--     updated_at = NOW() WHERE id = p_offer_id;
--   UPDATE matches SET status = 'merged', merged_into_match_id = canonical_id, updated_at = NOW()
--     WHERE id IN (a.id, b.id);
--   INSERT INTO match_merge_sources(source_match_id, canonical_match_id, offer_id, original_creator_id,
--       original_start_date, original_start_time)
--     VALUES (a.id, canonical_id, p_offer_id, a.creator_id, a.match_date, a.start_time),
--            (b.id, canonical_id, p_offer_id, b.creator_id, b.match_date, b.start_time);
--   DELETE FROM match_merge_reservations WHERE offer_id = p_offer_id;

--   INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
--     VALUES (p_offer_id, 'both_organisers_accepted', p_user_id);
--   INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id, details)
--     VALUES (p_offer_id, 'offer_completed', p_user_id,
--       jsonb_build_object('canonicalMatchId', canonical_id, 'participantCount', participant_count,
--         'capacity', canonical_capacity, 'depositTermsDiffer', deposit_diff));

--   INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type)
--   SELECT 'match-merge:' || p_offer_id::text || ':completed:' || rec.recipient_id::text,
--     rec.recipient_id, 'match_merge_completed', 'Matches merged',
--     CASE WHEN deposit_diff THEN
--       'The matches were merged. The original deposit terms differ; review the match details. No payment was changed.'
--     ELSE 'The matches were merged. Open the new match to see the combined details.' END,
--     canonical_id, 'match'
--   FROM unnest(participant_ids || COALESCE(pending_users, ARRAY[]::uuid[])) AS rec(recipient_id)
--   ON CONFLICT (event_key) DO NOTHING;

--   RETURN jsonb_build_object('id', p_offer_id, 'state', 'completed',
--     'canonicalMatchId', canonical_id, 'participantCount', participant_count,
--     'capacity', canonical_capacity, 'depositTermsDiffer', deposit_diff);
-- END;
-- $$;

-- CREATE OR REPLACE FUNCTION invalidate_match_merge_offers()
-- RETURNS TRIGGER
-- LANGUAGE plpgsql
-- AS $$
-- DECLARE
--   offer_record RECORD;
-- BEGIN
--   IF NEW.status IN ('full', 'cancelled', 'expired', 'completed', 'merged')
--      OR NEW.visibility <> 'public'
--      OR NEW.current_players >= NEW.max_players
--      OR NEW.current_players IS DISTINCT FROM OLD.current_players
--      OR NEW.sport_id <> OLD.sport_id
--      OR NEW.match_date <> OLD.match_date
--      OR NEW.start_time <> OLD.start_time
--      OR NEW.time_flexible IS DISTINCT FROM OLD.time_flexible
--      OR NEW.title IS DISTINCT FROM OLD.title
--      OR NEW.skill_level IS DISTINCT FROM OLD.skill_level
--      OR NEW.deposit_amount IS DISTINCT FROM OLD.deposit_amount
--      OR NEW.location_text IS DISTINCT FROM OLD.location_text
--      OR NEW.venue_id IS DISTINCT FROM OLD.venue_id
--      OR NEW.latitude IS DISTINCT FROM OLD.latitude
--      OR NEW.longitude IS DISTINCT FROM OLD.longitude
--      OR NEW.max_players <> OLD.max_players THEN
--     FOR offer_record IN
--       UPDATE match_merge_offers o SET state = 'invalidated', updated_at = NOW()
--       WHERE o.state IN ('pending', 'accepted_by_one')
--         AND (o.match_a_id = NEW.id OR o.match_b_id = NEW.id)
--       RETURNING o.id
--     LOOP
--       DELETE FROM match_merge_reservations WHERE offer_id = offer_record.id;
--       INSERT INTO match_merge_offer_events(offer_id, event_type)
--         VALUES (offer_record.id, 'source_changed');
--       INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type)
--       SELECT 'match-merge:' || offer_record.id::text || ':invalidated:' || d.organizer_id::text,
--         d.organizer_id, 'match_merge_offer', 'Match merge offer unavailable',
--         'A source match changed and the matches can no longer be merged.',
--         offer_record.id, 'match_merge_offer'
--       FROM match_merge_offer_decisions d WHERE d.offer_id = offer_record.id
--       ON CONFLICT (event_key) DO NOTHING;
--     END LOOP;
--   END IF;
--   RETURN NEW;
-- END;
-- $$;

-- DROP TRIGGER IF EXISTS trg_invalidate_match_merge_offers ON matches;
-- CREATE TRIGGER trg_invalidate_match_merge_offers
-- AFTER UPDATE ON matches
-- FOR EACH ROW EXECUTE FUNCTION invalidate_match_merge_offers();

-- -- Serialize new source requests with the merger's source-row locks. A request
-- -- started before finalization is included in the transaction's pending set;
-- -- one arriving after finalization cannot be attached to a merged source.
-- CREATE OR REPLACE FUNCTION reject_request_for_merged_match()
-- RETURNS TRIGGER
-- LANGUAGE plpgsql
-- AS $$
-- DECLARE
--   source_status TEXT;
-- BEGIN
--   SELECT status INTO source_status FROM matches
--   WHERE id = NEW.match_id FOR UPDATE;
--   IF source_status = 'merged' THEN
--     RAISE EXCEPTION 'MATCH_ALREADY_MERGED';
--   END IF;
--   RETURN NEW;
-- END;
-- $$;

-- DROP TRIGGER IF EXISTS trg_join_request_merged_match ON match_join_requests;
-- CREATE TRIGGER trg_join_request_merged_match
-- BEFORE INSERT ON match_join_requests
-- FOR EACH ROW EXECUTE FUNCTION reject_request_for_merged_match();

-- DROP TRIGGER IF EXISTS trg_legacy_merge_request_merged_match ON match_merge_requests;
-- CREATE TRIGGER trg_legacy_merge_request_merged_match
-- BEFORE INSERT ON match_merge_requests
-- FOR EACH ROW EXECUTE FUNCTION reject_request_for_merged_match();
