-- Additional real-world Pune places for discovery only. These are not PACEE
-- partner venues: do not add them to `venues` or attach booking prices/slots.
INSERT INTO public_venue_directory
  (slug, name, city, address, sports, source_url, verified_on, latitude, longitude)
VALUES
  (
    'pune-wise-turf-viman-nagar', 'Wise Turf', 'Pune',
    'Survey No. 203, opposite Konark Campus Society, next to Pride Super Shopee, Mahada Colony, Viman Nagar, Pune 411014',
    ARRAY['Football', 'Box Cricket'],
    'https://playo.co/venues/viman%20nagar/wise-turf-viman-nagar-pune',
    '2026-12-11', NULL, NULL
  ),
  (
    'pune-sm-square-viman-nagar', 'SM Square', 'Pune',
    'Citi Phase 1, Weikfield IT Citi Info Park, off Pune Nagar Road, Viman Nagar, Pune 411014',
    ARRAY['Football', 'Box Cricket'],
    'https://playo.co/amp/venues/viman-nagar-pune/sm-square-viman-nagar-pune',
    '2026-12-11', NULL, NULL
  ),
  (
    'pune-troofersh-turf-baner', 'Troofersh Turf', 'Pune',
    'Troofersh Turf Club, Pan Card Club Road, near Solitaire Business Hub III, Baner, Pune 411045',
    ARRAY['Football', 'Box Cricket', 'Pickleball'],
    'https://playo.co/amp/venues/baner-pune/troofersh-turf-baner-pune',
    '2026-12-11', NULL, NULL
  ),
  (
    'pune-1turf-baner-pashan', '1Turf - Fitness and Recreation', 'Pune',
    'The Capital, B-Wing, Shop No. 3, Baner-Pashan Link Road, Pune 411045',
    ARRAY['Football', 'Box Cricket', 'Bowling Machine'],
    'https://playo.co/venues/baner-pashan-link-road-pune/1turf-fitness-and-recreation-baner-pashan-link-road-pune',
    '2026-12-11', NULL, NULL
  ),
  (
    'pune-paranjape-badminton-kothrud', 'Paranjape Badminton', 'Pune',
    '129/62, Ideal Colony, Kheliya Apartment compound, Loknath Society, Kothrud, Pune 411038',
    ARRAY['Badminton'],
    'https://playo.co/venues/Kothrud/Paranjape-Badminton-Kothrud-pune',
    '2026-12-11', NULL, NULL
  ),
  (
    'pune-goplayr-fortress-viman-nagar', 'GoPlayr - The Fortress', 'Pune',
    'Survey No. 23A/7, Sopan Nagar Road, Someshwar Nagar, Vadgaon Sheri, near Viman Nagar, Pune 411014',
    ARRAY['Football'],
    'https://playo.co/venues/Viman-Nagar/GoPlayr-The-Fortress-Viman-Nagar-pune',
    '2026-12-11', NULL, NULL
  ),
  (
    'pune-ranangan-baner', 'Ranangan Sports Complex', 'Pune',
    'Baner Road, Baner Gaon, Pune 411069',
    ARRAY['Box Cricket', 'Turf Football'],
    'https://www.district.in/play/ranangan-sports-complex-baner-pune-slots-booking',
    '2026-12-11', NULL, NULL
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  city = EXCLUDED.city,
  address = EXCLUDED.address,
  sports = EXCLUDED.sports,
  source_url = EXCLUDED.source_url,
  verified_on = EXCLUDED.verified_on;
