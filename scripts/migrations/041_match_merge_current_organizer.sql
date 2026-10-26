-- Prevent completing a merge if either source match has a new organiser.
-- Keep migrations 039 and 040 unchanged.

CREATE OR REPLACE FUNCTION enforce_current_match_merge_organizers()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.state = 'completed'
     AND OLD.state IS DISTINCT FROM 'completed'
     AND EXISTS (
       SELECT 1
       FROM match_merge_offer_decisions d
       JOIN matches m ON m.id = d.match_id
       WHERE d.offer_id = NEW.id
         AND m.id IN (NEW.match_a_id, NEW.match_b_id)
         AND m.creator_id IS DISTINCT FROM d.organizer_id
     )
  THEN
    RAISE EXCEPTION 'MATCH_ORGANIZER_CHANGED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_current_match_merge_organizers
  ON match_merge_offers;

CREATE TRIGGER trg_enforce_current_match_merge_organizers
BEFORE UPDATE OF state ON match_merge_offers
FOR EACH ROW
EXECUTE FUNCTION enforce_current_match_merge_organizers();
