-- Publicly documented places to play. These are informational listings only:
-- they are never inserted into venues and cannot be booked through PACEE.
CREATE TABLE IF NOT EXISTS public_venue_directory (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  sports TEXT[] NOT NULL,
  source_url TEXT NOT NULL,
  verified_on DATE NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  CHECK (source_url LIKE 'https://%')
);

-- Pune Municipal Corporation's sports complex list and each operator's site
-- are the sources. These rows are editable data, not PACEE partner inventory.
INSERT INTO public_venue_directory
  (slug, name, city, address, sports, source_url, verified_on, latitude, longitude)
VALUES
  (
    'pune-nehru-stadium', 'Pandit Jawaharlal Nehru Stadium', 'Pune',
    'Swargate, Pune 411030', ARRAY['Cricket'],
    'https://adc-ecos.enlightcloud.com/1133pmcwebsitev2/s3fs-public/2025-08/Sports-Complex-List.pdf?VersionId=5c9c5fb5-5896-4629-88c0-4e241328ae78',
    '2026-11-29', 18.502344, 73.855580
  ),
  (
    'pune-sunny-sports-complex', 'Sunny Sports Complex', 'Pune',
    'Someshwar Wadi, Pashan, Pune 411008', ARRAY['Badminton', 'Table Tennis', 'Tennis'],
    'https://adc-ecos.enlightcloud.com/1133pmcwebsitev2/s3fs-public/2025-08/Sports-Complex-List.pdf?VersionId=5c9c5fb5-5896-4629-88c0-4e241328ae78',
    '2026-11-29', 18.546137, 73.802261
  ),
  (
    'pune-metro-sports-arena', 'Metro Sports Arena', 'Pune',
    'Tathawade High Street, Tathawade, Pune 411033', ARRAY['Badminton', 'Table Tennis'],
    'https://www.metrosportsarena.com/booking',
    '2026-11-29', NULL, NULL
  )
ON CONFLICT (slug) DO NOTHING;
