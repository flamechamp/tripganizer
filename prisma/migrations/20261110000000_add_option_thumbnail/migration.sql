-- Add auto-populated Google Maps place metadata & thumbnail fields to slot_options
ALTER TABLE slot_options
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT NULL,
  ADD COLUMN IF NOT EXISTS place_address TEXT NULL,
  ADD COLUMN IF NOT EXISTS place_meta TEXT NULL;
