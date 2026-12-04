# Tripganizer — Travel Itinerary Builder

An interactive, structured travel itinerary builder that replaces brittle spreadsheets with a day-by-day planning workspace. Users can create multiple plan versions per trip, brainstorm multiple candidate options for transport, accommodation, food (broken down by meal: `BREAKFAST`, `LUNCH`, `DINNER`, `OTHERS`), and activities, attach booking vouchers, finalize selections with a single tap while keeping backup options archived, and export polished PDF itineraries.

## Quick Start (Docker Compose)

Run the entire stack (Next.js standalone web app, PostgreSQL 16, MinIO S3-compatible storage, and Mailpit SMTP inbox) with one command:

```bash
docker compose up --build
```

### Service Endpoints

| Service | URL | Credentials / Details |
| --- | --- | --- |
| **Web Application** | [http://localhost:3000](http://localhost:3000) | Email/Password + SMTP Verification or Google OAuth |
| **Healthcheck API** | [http://localhost:3000/api/health](http://localhost:3000/api/health) | Returns `{"status":"ok","db":"connected"}` |
| **Mailpit Web Inbox** | [http://localhost:8025](http://localhost:8025) | Captures all verification emails sent in dev |
| **MinIO S3 Console** | [http://localhost:9001](http://localhost:9001) | `minioadmin` / `minioadmin_secret` (bucket: `bookings`) |
| **PostgreSQL 16** | `localhost:5432` | `itinerary` / `itinerary_secret` (db: `itinerary_db`) |

## Core Features Implemented

1. **Authentication & Route Protection**:
   - Email & password registration with token-based email verification via Nodemailer + Mailpit (`http://localhost:8025`).
   - One-click Google OAuth (`/api/auth/google`).
   - Route protection middleware (`src/middleware.ts`) enforcing authenticated + verified sessions on `/trips` workspaces.
2. **Multi-Trip Management & Uniqueness Constraints**:
   - Supports **Fixed Calendar Dates** (`start_date` to `end_date`) and **Open Period** (`Day 1..N` with custom period label).
   - Enforces per-user `(destination, period)` uniqueness on both Fixed Date and Open Period trips.
   - Seamless conversion from **Open Period** to **Fixed Dates** without losing any daily slots or options.
3. **Multiple Plan Versions & Deep Cloning**:
   - Automatically initializes `Plan 1` and `Day 1..N` on trip creation.
   - Create new plans or **Duplicate Plan** (deep-copying all days, slots, options, statuses, and booking attachments).
4. **Day-by-Day Timeline & 4 Core Categories**:
   - `TRANSPORT`, `ACCOMMODATION`, `FOOD` (`BREAKFAST`, `LUNCH`, `DINNER`, `OTHERS`), and `ACTIVITIES`.
   - Daily Food Scaffolding (`Scaffold 4 Meals`) ensures `Breakfast`, `Lunch`, `Dinner`, and `Others` slots are always available.
5. **Multi-Option Brainstorming & Booking Attachments**:
   - Each slot holds multiple brainstormed `CANDIDATE` options with Title, Notes, validated Google Maps links, free-text booking references, and file attachments (`.pdf`, `.png`, `.jpg`, `.webp` up to 10 MB stored in MinIO/S3).
6. **One-Tap Finalization & Archive Drawer**:
   - Atomic `finalizeSlotOption` transaction marks the chosen option `FINALIZED` and transitions sibling options in that slot to `ARCHIVED`.
   - Collapses finalized slots into a clean view with `"View X archived backup(s)"` drawer and one-tap `"Swap / Make Final"` or `"Reopen Brainstorming"` (`unfinalizeSlot`).
7. **Polished PDF Itinerary Export**:
   - Built with `@react-pdf/renderer` (`/api/trips/[tripId]/plans/[planId]/pdf`).
   - Exports day-by-day finalized items (with optional toggle to include candidate options) while excluding archived backups, preserving clickable Google Maps links, category/meal badges, and booking notes.
