# Travel Itinerary Builder — AI Agent Product & Technical Specification

## 1. Project Overview & Vision

### 1.1 Problem Statement

Travel planners (solo travelers, families, and travel agencies) currently rely on sprawling, brittle spreadsheets to organize trips, compare alternatives, and track bookings. Spreadsheets make it difficult to brainstorm multiple choices for a single meal or activity, attach booking vouchers, or hand off a clean daily schedule without manual reformatting.

### 1.2 Solution

An interactive, structured travel itinerary builder that replaces spreadsheets with a day-by-day planning workspace. Users can create multiple plan versions per trip, brainstorm multiple candidate options for transport, accommodation, food (broken down by meal), and activities, and finalize selections with a single tap while keeping backup options archived and accessible when plans change on the ground.

### 1.3 Target Users

* **Solo & Family Travel Planners**: Travelers who want an organized space to collect ideas, compare options, store booking confirmations, and switch to backup options if a venue is closed or unavailable.

* **Travel Agencies**: Agents who build multiple itinerary proposals (versions) for a client's trip and export polished PDF itineraries for client review and travel use.

### 1.4 Platform & Roadmap Scope

| Scope Tier | Capabilities Included |
| ----- | ----- |
| **MVP (Current Build)** | Fully Dockerized Responsive Web Application (`docker compose up` ready from Day 1), Email (with verification) + Google OAuth login, Multi-trip management, Multiple plan versions per trip, Day-by-day timeline (Fixed Dates or Open "Day 1, Day 2..." mode), 4 core categories with 4 Food sub-categories, Multi-option brainstorming per slot, One-tap finalization with Archive fallback view, Plain text + Google Maps URL + File/Free-text booking attachments, Polished PDF itinerary export. |
| **Future Phase (Post-MVP)** | Native/Cross-platform Mobile App (iOS & Android), Real-time multi-user collaboration and option voting, Structured booking schemas and direct API integrations with airlines/OTAs/travel apps. |

## 2. Recommended Tech Stack for AI Agents (Docker-First)

To ensure the application is 100% Docker-compatible from the very beginning—with zero dependency on proprietary cloud-only services—AI agents should use a self-contained, portable stack that runs identically in local Docker Compose and production container orchestrators:

| Layer | Technology Choice | Rationale |
| ----- | ----- | ----- |
| **Container Runtime** | Docker & Docker Compose (Multi-stage `Dockerfile`) | Guarantees one-command startup (`docker compose up --build`) and portable deployment anywhere. |
| **Frontend & API Framework** | Next.js (App Router, TypeScript, `output: 'standalone'`) | Produces a minimal standalone Node.js server image and exposes clean REST/API endpoints for the future mobile app. |
| **Styling & UI Components** | Tailwind CSS + shadcn/ui + Lucide Icons | Accessible, responsive UI primitives (drawers, tabs, dialogs, badges) out of the box. |
| **Database & ORM** | PostgreSQL 16 (`postgres:16-alpine`) + Prisma ORM | Portable relational database with automated container startup migrations (`prisma migrate deploy`). |
| **Authentication** | BetterAuth or Auth.js (NextAuth v5) | Runs natively inside the app container against PostgreSQL; supports Email/Password + SMTP verification + Google OAuth. |
| **Object / File Storage** | S3-Compatible Storage (MinIO container locally / AWS S3 or R2 in prod) | Uses standard AWS S3 SDK (`@aws-sdk/client-s3`) so booking uploads work inside Docker via MinIO without cloud lock-in. |
| **Email Verification (SMTP)** | Nodemailer + Mailpit container (`axllent/mailpit` in dev) | Captures verification emails in a local Docker web inbox (`localhost:8025`) during development and uses standard SMTP in production. |
| **PDF Generation** | `@react-pdf/renderer` | Generates clean, printable client-ready itinerary PDFs in Node/React without requiring a heavy headless browser binary in the container. |

## 3. Core Domain Rules & Functional Requirements

### 3.1 Authentication & User Accounts

1. **Email & Password Registration**: Users sign up with an email address and password. Accounts require email verification via a confirmation link/token sent over SMTP before accessing trip workspaces.

2. **Google OAuth**: One-click sign-in and account linking via Google Account (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`).

3. **Data Isolation**: In the MVP, every trip, plan, and attachment is private to the authenticated `user_id` (enforced via server-side session checks on every query/mutation).

### 3.2 Trip Management & Uniqueness Constraint

1. **Multi-Trip Support**: A user can create and manage any number of trips.

2. **Period Modes**:

   * **Fixed Date Period**: User specifies `start_date` and `end_date` (e.g., `2026-12-10` to `2026-12-14`). Days in plans display both the relative day number and the calendar date (`Day 1 — Thu, Dec 10, 2026`).

   * **Open Period**: User toggles "Open Dates" (`is_open_period = true`) and sets a target number of days (`duration_days`, e.g., `5 Days`). Days in plans display relative labels (`Day 1`, `Day 2`, `Day 3`...).

3. **Uniqueness Rule**:

   * A trip is unique per user based on **Destination + Period**.

   * Normalization: Trim and lowercase `destination` for uniqueness checks.

   * For fixed-date trips: `(user_id, normalized_destination, start_date, end_date)` must be unique.

   * For open-period trips: `(user_id, normalized_destination, is_open_period = true, open_period_label)` must be unique (where `open_period_label` defaults to `"Open"` or an optional season/duration tag like `"Open - 5 Days"`).

### 3.3 Multiple Plans (Versions) per Trip

1. **Plan Versioning**: A single Trip can have multiple Plans (e.g., *"Plan A: Family Relaxed"*, *"Plan B: Rainy Season Backup"*, *"Agency Proposal v2"*).

2. **Default Plan**: Creating a trip automatically initializes `"Plan 1"` populated with `Day 1..N` based on the trip's date range or `duration_days`.

3. **Clone / Duplicate Plan**: Users can duplicate an existing Plan (deep-copying all days, slots, options, and booking references) to experiment with a variation without altering the original version.

### 3.4 Day-by-Day Structure & Information Categories

1. **Daily Timeline**: Each Plan is organized chronologically by Day (`day_number`: 1, 2, 3...). Users can add, reorder, or remove days in Open Period mode, or adjust trip dates in Fixed Date mode.

2. **Information Categories**: Inside any Day, users create **Itinerary Slots** categorized into 4 primary types:

   * `TRANSPORT`: Flights, trains, buses, ferries, car rentals, airport transfers.

   * `ACCOMMODATION`: Hotels, resorts, vacation rentals, hostels, check-in/check-out records.

   * `FOOD`: Strictly divided into 4 required sub-categories:

     * `BREAKFAST`

     * `LUNCH`

     * `DINNER`

     * `OTHERS` (coffee stops, street food, desserts, night markets, bars)

   * `ACTIVITIES`: Attractions, guided tours, museums, hikes, shopping, free time blocks.

3. **Daily Food Scaffolding**: When a Day is initialized or viewed under the Food filter, display dedicated slots/sections for **Breakfast**, **Lunch**, **Dinner**, and **Others** so planners never forget a meal slot.

### 3.5 Brainstorming Options & Content Fields

1. **Slot vs. Option Architecture**:

   * An **Itinerary Slot** represents a logical need in the schedule (e.g., *"Day 2 — Lunch"*, *"Day 1 — Airport to Hotel Transport"*, or *"Day 3 — Morning Activity"*).

   * Inside each Slot, the user can input **multiple Options** to brainstorm and compare (e.g., 3 different restaurant candidates for Day 2 Lunch).

2. **Option Data Fields**: Every brainstormed Option supports:

   * **Title** (required, plain text, e.g., *"Ichiran Ramen Shibuya"*).

   * **Details / Notes** (optional free-text plain text for hours, prices, pros/cons, menu notes).

   * **Time Window** (optional start/end time, e.g., `12:30 - 14:00`).

   * **Google Maps Link** (optional URL field; validate standard `google.com/maps`, `maps.app.goo.gl`, or `goo.gl/maps` formats and render a clickable "Open in Google Maps" chip).

   * **Booking Information** (optional, supports both):

     * **Free-Text Booking Note**: Confirmation code, booking status, cancellation policy, or contact details.

     * **File Attachment(s)**: Upload PDF vouchers, e-tickets, or confirmation screenshots (`.pdf`, `.png`, `.jpg`, `.webp`, up to 10 MB per file).

### 3.6 One-Tap Finalization & Archive Workflow

1. **Brainstorming State (`CANDIDATE`)**: By default, newly added options in a slot have status `CANDIDATE`. All candidates are visible side-by-side or in a stacked list inside the slot during planning.

2. **One-Tap Finalize Action**:

   * Each option card has a primary **"Finalize"** button.

   * When the user taps **"Finalize"** on Option X:

     * Option X transitions to `FINALIZED`.

     * All other options in the same Slot automatically transition to `ARCHIVED`.

     * The Slot collapses into a clean **Finalized View** showing only Option X on the main day timeline.

3. **Viewing & Restoring Archived Options (Fallback Workflow)**:

   * When a Slot has `ARCHIVED` options, display a subtle secondary control on the finalized card: `"View X archived backup(s)"`.

   * Clicking this control opens an **Archived Options Drawer / Accordion** showing the unselected options along with their notes, Google Maps links, and attachments.

   * If the finalized place is closed or unavailable during the trip, the user can tap **"Swap / Make Final"** on any archived option (which promotes that backup to `FINALIZED` and moves the previous selection to `ARCHIVED`) or **"Reopen Brainstorming"** (which resets all options in the slot back to `CANDIDATE`).

### 3.7 PDF Itinerary Export (MVP Sharing)

1. **Export Trigger**: Any Plan version can be exported to PDF via an **"Export PDF"** button in the plan header.

2. **PDF Content Rules**:

   * **Header**: Trip Destination, Period (Date range or Total Days), Plan Name, and optional Agency/Planner subtitle.

   * **Day-by-Day Breakdown**: Ordered sequentially from Day 1 to Day N.

   * **Selection Filtering**: By default, the PDF includes **only `FINALIZED` options** (with an optional checkbox before export: *"Include unfinalized candidate options"* for draft reviews). `ARCHIVED` options are excluded from the PDF to keep the document clean.

   * **Category & Meal Badges**: Clearly label Transport, Accommodation, Activity, and Food (`Breakfast`, `Lunch`, `Dinner`, `Others`), preserving clickable Google Maps links and listing booking reference notes/attachment filenames.

## 4. Database Schema Specification (Self-Contained PostgreSQL)

AI agents should implement the following standalone PostgreSQL schema (no cloud-specific `auth.users` dependency, so it initializes cleanly inside any PostgreSQL Docker container):

```sql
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
```

## 5. Docker & Containerization Specification (From Day 1)

The project repository must include `Dockerfile`, `.dockerignore`, `docker-compose.yml`, and `.env.example` in the root directory from the initial commit.

### 5.1 Multi-Stage `Dockerfile`

Configure Next.js with `output: 'standalone'` in `next.config.mjs` and use the following multi-stage build:

```dockerfile
# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* ./
RUN corepack enable && npm ci

# Stage 2: Builder
FROM node:20-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Stage 3: Production Runner
FROM node:20-alpine AS runner
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Run pending migrations then start server
CMD ["sh", "-c", "npx prisma migrate deploy && node server.js"]
```

### 5.2 Full-Stack `docker-compose.yml`

Running `docker compose up --build` spins up the web app, PostgreSQL database, MinIO S3-compatible file storage for booking attachments, and Mailpit for local email verification testing:

```yaml
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: itinerary_app
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://itinerary:itinerary_secret@db:5432/itinerary_db?schema=public
      NEXTAUTH_URL: http://localhost:3000
      AUTH_SECRET: dev_super_secret_key_change_in_prod
      SMTP_HOST: mailpit
      SMTP_PORT: 1025
      SMTP_FROM: noreply@itinerary.local
      S3_ENDPOINT: http://minio:9000
      S3_PUBLIC_URL: http://localhost:9000/bookings
      S3_REGION: us-east-1
      S3_ACCESS_KEY: minioadmin
      S3_SECRET_KEY: minioadmin_secret
      S3_BUCKET: bookings
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET:-}
    depends_on:
      db:
        condition: service_healthy
      minio:
        condition: service_started
      mailpit:
        condition: service_started

  db:
    image: postgres:16-alpine
    container_name: itinerary_db
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: itinerary
      POSTGRES_PASSWORD: itinerary_secret
      POSTGRES_DB: itinerary_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U itinerary -d itinerary_db"]
      interval: 5s
      timeout: 5s
      retries: 10

  minio:
    image: minio/minio:latest
    container_name: itinerary_storage
    restart: unless-stopped
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin_secret
    volumes:
      - minio_data:/data

  mailpit:
    image: axllent/mailpit:latest
    container_name: itinerary_mailpit
    restart: unless-stopped
    ports:
      - "1025:1025" # SMTP port
      - "8025:8025" # Web UI to view verification emails at http://localhost:8025

volumes:
  postgres_data:
  minio_data:
```

### 5.3 Container Healthcheck Endpoint

AI agents must implement a lightweight `GET /api/health` route that verifies PostgreSQL connectivity (`SELECT 1`) and returns HTTP `200 OK` with `{ "status": "ok", "db": "connected" }` for Docker and container orchestrator health probes.

## 6. Key API / Business Logic Specifications

### 6.1 Atomic Finalization Mutation (`finalizeSlotOption`)

When a user clicks **"Finalize"** on `option_id` inside `slot_id`, execute inside a single database transaction:

1. Verify `slot_id` belongs to a trip owned by the authenticated user.

2. Update all options where `slot_id = :slot_id` and `id <> :option_id` -> set `status = 'ARCHIVED'`, `updated_at = NOW()`.

3. Update the target option where `id = :option_id` -> set `status = 'FINALIZED'`, `updated_at = NOW()`.

4. Return the updated slot with its finalized option and count of archived options.

### 6.2 Reopen Brainstorming Mutation (`unfinalizeSlot`)

When a user clicks **"Reopen Brainstorming"** on a finalized slot:

1. Update all options where `slot_id = :slot_id` -> set `status = 'CANDIDATE'`, `updated_at = NOW()`.

### 6.3 Day Date Calculation Helper

Rather than hardcoding dates on `plan_days`, compute each day's display label dynamically from the parent `trip`:

* If `trip.is_open_period === true`: Render `"Day ${day.day_number}"`.

* If `trip.is_open_period === false`: Render `"Day ${day.day_number} • ${format(addDays(trip.start_date, day.day_number - 1), 'EEE, MMM d, yyyy')}"`.

* This allows a user to turn an Open Period trip into a Fixed Date trip later without losing or rebuilding any daily slots.

## 7. UI/UX Architecture & Component Hierarchy

### 7.1 Navigation & Layout Structure

1. **Auth Screens (`/login`, `/signup`, `/verify-email`)**:

   * Clean card layout with Email/Password form, verification status banner, and "Continue with Google" button.

2. **Trips Dashboard (`/trips`)**:

   * Grid of Trip cards filtered by Upcoming, Open Period, and Past trips.

   * **"New Trip" Modal**: Input Destination, toggle between **Fixed Dates** (date range picker) and **Open Period** (number of days stepper + optional period label), validate uniqueness, and create.

3. **Trip Workspace (`/trips/[tripId]`)**:

   * **Top Bar**: Destination header, Period badge (click to convert Open Period to Fixed Dates), **Plan Version Switcher Tabs** (`Plan A`, `Plan B`, `+ New / Duplicate Plan`), and **"Export PDF"** button.

   * **Day Navigation Rail / Tabs**: Quick jump between `Day 1`, `Day 2`, ..., `Day N`, plus an `"All Days"` continuous scroll view.

   * **Day Timeline Canvas**:

     * Displays chronological slots for the selected day.

     * Quick-add toolbar at the top/bottom of each day: `+ Transport`, `+ Accommodation`, `+ Food (Breakfast / Lunch / Dinner / Others)`, `+ Activity`.

4. **Slot & Option Card Component**:

   * **Brainstorming Mode (No option finalized yet)**:

     * Header showing category icon, badge (e.g., `FOOD • LUNCH`), and time window.

     * Horizontal or stacked cards for each candidate Option showing Title, plain-text notes, Google Maps link pill, booking note/attachment chip, and a prominent **"Finalize Choice"** button.

     * `"+ Add Another Option"` inline button to keep brainstorming.

   * **Finalized Mode (One option finalized)**:

     * Renders a highlighted card with a green `Finalized` badge, full details, clickable Google Maps button, and expandable booking confirmation files/notes.

     * Footer bar on the card: `"X backup options archived"` button -> opens a slide-over drawer or expandable section listing all `ARCHIVED` options with a one-tap **"Switch to this Option"** button.

## 8. Phased Implementation Plan for AI Agents

AI agents working on this repository should execute the build in the following verifiable phases:

### Phase 1: Docker Scaffolding, Database & Authentication

* [ ] Initialize Next.js (TypeScript, Tailwind CSS, shadcn/ui) with `output: 'standalone'` and create `Dockerfile`, `.dockerignore`, `docker-compose.yml`, and `.env.example`.

* [ ] Implement `/api/health` endpoint and verify `docker compose up -d db minio mailpit` starts all backing containers cleanly.

* [ ] Implement `/login`, `/signup`, and `/verify-email` flows supporting Email + SMTP verification (testable via Mailpit at `http://localhost:8025`) and Google OAuth.

* [ ] Add route protection middleware redirecting unauthenticated users to `/login`.

### Phase 2: Database Migrations & Trip / Plan CRUD

* [ ] Apply database schema (`users`, `email_verification_tokens`, `trips`, `trip_plans`, `plan_days`, `itinerary_slots`, `slot_options`, `booking_attachments`).

* [ ] Implement Trip creation with Fixed Date vs. Open Period validation and `(destination, period)` uniqueness check.

* [ ] Automatically generate a default `Plan 1` and `Day 1..N` records upon trip creation.

* [ ] Implement Plan version creation and deep-clone ("Duplicate Plan") server actions.

### Phase 3: Day-by-Day Timeline & Multi-Option Brainstorming

* [ ] Build the Trip Workspace UI with Plan version tabs and Day selector (`Day 1`, `Day 2`... with dynamic date labels).

* [ ] Implement CRUD for `itinerary_slots` across `TRANSPORT`, `ACCOMMODATION`, `FOOD` (`BREAKFAST`, `LUNCH`, `DINNER`, `OTHERS`), and `ACTIVITIES`.

* [ ] Build the Option brainstorming form inside each slot: plain text title/notes, Google Maps URL validation & external link chip, free-text booking field, and S3/MinIO file attachment upload.

### Phase 4: One-Tap Finalization & Archive Drawer

* [ ] Implement the transactional `finalizeSlotOption`, `swapArchivedOption`, and `unfinalizeSlot` mutations.

* [ ] Build the UI state transition between Brainstorming Mode (multiple candidate cards) and Finalized Mode (single locked card + archived count badge).

* [ ] Build the Archived Options drawer/accordion allowing users to inspect backup options and swap them in with one tap.

### Phase 5: PDF Itinerary Export & Full Container Verification

* [ ] Build the PDF generation view/service formatting the active Plan version into a clean, print-ready document grouped by Day and Category/Meal.

* [ ] Ensure archived options are excluded from the default PDF export while preserving clickable Google Maps links and booking reference notes for finalized items.

* [ ] Verify full production build via `docker compose up --build` and confirm end-to-end flows inside the containerized environment.

## 9. Acceptance Criteria Checklist

| Feature Area | Verification Criterion |
| ----- | ----- |
| **Docker Compatibility** | Running `docker compose up --build` from a clean clone starts the app (`:3000`), PostgreSQL (`:5432`), MinIO (`:9000`), and Mailpit (`:8025`), runs database migrations automatically, and passes `/api/health`. |
| **Trip Uniqueness** | Attempting to create a second trip with the same destination and same date range (or same open period) returns a clear validation message. |
| **Open vs. Fixed Dates** | Open trips display `Day 1, Day 2...`; Fixed trips display `Day 1 (Date), Day 2 (Date)...`. Updating an open trip to fixed dates maps all existing days to calendar dates without data loss. |
| **Multiple Plan Versions** | User can create multiple plans under one trip, switch between them instantly, and duplicate an existing plan with all its days and options intact. |
| **Food Sub-Categories** | Every Food entry belongs to `BREAKFAST`, `LUNCH`, `DINNER`, or `OTHERS` and renders with its specific meal badge. |
| **Option Inputs & Bookings** | Every option accepts plain text, a validated Google Maps link, free-text booking notes, and file uploads (PDF/image stored in MinIO/S3). |
| **One-Tap Finalize & Archive** | Clicking "Finalize" on one option immediately marks it `FINALIZED`, moves sibling options in that slot to `ARCHIVED`, hides archived options from the main view, and exposes them via the "View archived options" action. |
| **PDF Export** | Clicking "Export PDF" downloads a formatted multi-day itinerary for the selected Plan containing only finalized items, their Google Maps links, and booking reference notes. |
