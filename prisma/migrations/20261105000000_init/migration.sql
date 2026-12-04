-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE slot_category AS ENUM ('TRANSPORT', 'ACCOMMODATION', 'FOOD', 'ACTIVITIES');
CREATE TYPE food_subcategory AS ENUM ('BREAKFAST', 'LUNCH', 'DINNER', 'OTHERS');
CREATE TYPE option_status AS ENUM ('CANDIDATE', 'FINALIZED', 'ARCHIVED');

-- 0. Users & Auth Tables (Self-contained for Docker portability)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(150) NULL,
  password_hash TEXT NULL, -- NULL for Google OAuth-only users
  email_verified_at TIMESTAMPTZ NULL,
  google_sub VARCHAR(255) UNIQUE NULL,
  avatar_url TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE email_verification_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Trips Table
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  destination VARCHAR(255) NOT NULL,
  normalized_destination VARCHAR(255) GENERATED ALWAYS AS (LOWER(TRIM(destination))) STORED,
  is_open_period BOOLEAN NOT NULL DEFAULT FALSE,
  start_date DATE NULL,
  end_date DATE NULL,
  duration_days INT NOT NULL DEFAULT 1 CHECK (duration_days >= 1),
  open_period_label VARCHAR(100) NOT NULL DEFAULT 'OPEN',
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Enforce date consistency
  CONSTRAINT valid_trip_dates CHECK (
    (is_open_period = TRUE AND start_date IS NULL AND end_date IS NULL) OR
    (is_open_period = FALSE AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date >= start_date)
  )
);

-- Uniqueness indexes per user based on destination + period
CREATE UNIQUE INDEX idx_trips_unique_fixed_period
  ON trips (user_id, normalized_destination, start_date, end_date)
  WHERE is_open_period = FALSE;

CREATE UNIQUE INDEX idx_trips_unique_open_period
  ON trips (user_id, normalized_destination, duration_days, LOWER(TRIM(open_period_label)))
  WHERE is_open_period = TRUE;

-- 2. Trip Plans (Multiple versions per trip)
CREATE TABLE trip_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL, -- e.g., "Plan A - Family Pace", "Plan B - Adventure"
  description TEXT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Plan Days (Day 1, Day 2, ... within a Plan)
CREATE TABLE plan_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES trip_plans(id) ON DELETE CASCADE,
  day_number INT NOT NULL CHECK (day_number >= 1),
  title VARCHAR(150) NULL, -- Optional theme, e.g., "Arrival & Kyoto East"
  notes TEXT NULL,
  UNIQUE (plan_id, day_number)
);

-- 4. Itinerary Slots (A logical container for brainstorming options)
CREATE TABLE itinerary_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_day_id UUID NOT NULL REFERENCES plan_days(id) ON DELETE CASCADE,
  category slot_category NOT NULL,
  food_type food_subcategory NULL,
  slot_title VARCHAR(150) NULL, -- e.g., "Morning Transfer", "Hotel Check-in", or auto-named for Food
  sort_order INT NOT NULL DEFAULT 0,
  start_time TIME NULL,
  end_time TIME NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Enforce that FOOD slots MUST have a food_type, and non-FOOD slots MUST NOT
  CONSTRAINT valid_food_subcategory CHECK (
    (category = 'FOOD' AND food_type IS NOT NULL) OR
    (category <> 'FOOD' AND food_type IS NULL)
  )
);

-- 5. Slot Options (Brainstormed candidates inside a slot)
CREATE TABLE slot_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id UUID NOT NULL REFERENCES itinerary_slots(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL, -- Plain text notes
  google_maps_url TEXT NULL,
  booking_text TEXT NULL, -- Free-text booking confirmation / reference details
  status option_status NOT NULL DEFAULT 'CANDIDATE',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure at most ONE option per slot can be FINALIZED at any time
CREATE UNIQUE INDEX idx_one_finalized_option_per_slot
  ON slot_options (slot_id)
  WHERE status = 'FINALIZED';

-- 6. Booking File Attachments (Extensible for future travel app integrations)
CREATE TABLE booking_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  option_id UUID NOT NULL REFERENCES slot_options(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL, -- S3/MinIO object key or URL
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes INT NOT NULL,
  external_provider VARCHAR(100) NULL, -- Reserved for future booking integrations
  external_metadata JSONB NULL,        -- Reserved for future structured booking data
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
