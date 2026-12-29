
-- Invalidate active merge offers when a source match changes organiser.
-- Keep migration 039 unchanged because it may already be deployed.

CREATE OR REPLACE FUNCTION invalidate_match_merge_offers()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  offer_record RECORD;
BEGIN
  IF NEW.status IN ('full', 'cancelled', 'expired', 'completed', 'merged')
     OR NEW.visibility <> 'public'
     OR NEW.current_players >= NEW.max_players
     OR NEW.current_players IS DISTINCT FROM OLD.current_players
     OR NEW.sport_id <> OLD.sport_id
     OR NEW.match_date <> OLD.match_date
     OR NEW.start_time <> OLD.start_time
     OR NEW.time_flexible IS DISTINCT FROM OLD.time_flexible
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.skill_level IS DISTINCT FROM OLD.skill_level
     OR NEW.deposit_amount IS DISTINCT FROM OLD.deposit_amount
     OR NEW.location_text IS DISTINCT FROM OLD.location_text
     OR NEW.venue_id IS DISTINCT FROM OLD.venue_id
     OR NEW.latitude IS DISTINCT FROM OLD.latitude
     OR NEW.longitude IS DISTINCT FROM OLD.longitude
     OR NEW.max_players <> OLD.max_players
     OR NEW.creator_id IS DISTINCT FROM OLD.creator_id THEN

    FOR offer_record IN
      UPDATE match_merge_offers o
      SET state = 'invalidated', updated_at = NOW()
      WHERE o.state IN ('pending', 'accepted_by_one')
        AND (o.match_a_id = NEW.id OR o.match_b_id = NEW.id)
      RETURNING o.id
    LOOP
      DELETE FROM match_merge_reservations
      WHERE offer_id = offer_record.id;

      INSERT INTO match_merge_offer_events(offer_id, event_type)
      VALUES (offer_record.id, 'source_changed');

      INSERT INTO notification_outbox(
        event_key, recipient_id, type, title, message,
        reference_id, reference_type
      )
      SELECT
        'match-merge:' || offer_record.id::text
          || ':invalidated:' || d.organizer_id::text,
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

-- The existing trigger already calls this function, so it does not
-- need to be recreated.

-- -- Invalidate active merge offers when a source match changes organiser.
-- -- Keep migration 039 unchanged because it may already be deployed.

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
--      OR NEW.max_players <> OLD.max_players
--      OR NEW.creator_id IS DISTINCT FROM OLD.creator_id THEN

--     FOR offer_record IN
--       UPDATE match_merge_offers o
--       SET state = 'invalidated', updated_at = NOW()
--       WHERE o.state IN ('pending', 'accepted_by_one')
--         AND (o.match_a_id = NEW.id OR o.match_b_id = NEW.id)
--       RETURNING o.id
--     LOOP
--       DELETE FROM match_merge_reservations
--       WHERE offer_id = offer_record.id;

--       INSERT INTO match_merge_offer_events(offer_id, event_type)
--       VALUES (offer_record.id, 'source_changed');

--       INSERT INTO notification_outbox(
--         event_key, recipient_id, type, title, message,
--         reference_id, reference_type
--       )
--       SELECT
--         'match-merge:' || offer_record.id::text
--           || ':invalidated:' || d.organizer_id::text,
--         d.organizer_id,
--         'match_merge_offer',
--         'Match merge offer unavailable',
--         'A source match changed and the matches can no longer be merged.',
--         offer_record.id,
--         'match_merge_offer'
--       FROM match_merge_offer_decisions d
--       WHERE d.offer_id = offer_record.id
--       ON CONFLICT (event_key) DO NOTHING;
--     END LOOP;
--   END IF;

--   RETURN NEW;
-- END;
-- $$;

-- -- The existing trigger already calls this function, so it does not
-- -- need to be recreated.
