-- Repair: clear stale requester→recipient like/superlike after declined requests.
-- Safe to re-run. Does NOT run automatically via run-migrations.js — review then apply.
--
-- Preview (how many rows would be deleted):
SELECT COUNT(*) AS stale_positive_swipes
FROM player_swipes ps
JOIN connection_requests cr
  ON cr.requester_id = ps.swiper_id
 AND cr.recipient_id = ps.swipee_id
 AND cr.status = 'declined'
WHERE ps.direction IN ('like', 'superlike');

-- Apply (run only after reviewing the preview count):
-- BEGIN;
-- DELETE FROM player_swipes ps
-- USING connection_requests cr
-- WHERE cr.requester_id = ps.swiper_id
--   AND cr.recipient_id = ps.swipee_id
--   AND cr.status = 'declined'
--   AND ps.direction IN ('like', 'superlike');
-- COMMIT;
