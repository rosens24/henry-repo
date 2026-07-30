# HENRY IV Operating System Foundation

## Current Implementation

The first production-oriented HENRY IV foundation is implemented in the existing Next.js application using the repo's established PostgreSQL pattern:

- SQL migrations in `db/migrations`.
- Lazy `pg` pool initialization in `lib/operating-system/db.ts`.
- Route handlers under `app/api`.
- Zod validation for all API writes.
- Deterministic status logic in `lib/operating-system/calculations.ts`.
- Repository methods in `lib/operating-system/repository.ts`.
- Connected UI in `components/operating-system/operating-system-dashboard.tsx`.

Prisma was not added in this phase because the repository already has a working raw SQL migration and `pg` repository layer. Adding Prisma now would create a second database abstraction before the existing auth and lead-engine schema are fully unified.

## Database Tables Added

- `operating_goals`
- `operating_tasks`
- `operating_metrics`
- `goal_blockers`
- `daily_checkins`
- `notifications`
- `morning_reviews`
- `ai_recommendations`

All records are scoped by `organization_id`. Important writes include `created_by_user_id` where the actor is known. The implementation reuses the existing `organizations`, `users`, and `audit_logs` tables from `001_lead_engine.sql`.

## API

Endpoint: `GET /api/operating-system`

Returns goals, tasks, active blockers, recent check-ins, notifications, and morning reviews for the actor's organization.

Endpoint: `POST /api/operating-system`

Supported actions:

- `createGoal`
- `createTask`
- `updateTaskStatus`
- `dailyCheckin`
- `generateMorningReview`
- `seedDevelopment`

Local development uses the existing lead-engine dev auth path:

```bash
LEAD_ENGINE_DEV_AUTH=true
```

Production must configure `LEAD_ENGINE_ACCESS_TOKEN` or replace this guard with the final app-wide session auth.

## Goal Status Logic

The language model does not decide goal status.

The backend calculates:

- Expected progress from elapsed time between `start_date` and `due_date`.
- Actual progress from `current_value / target_value`.
- Variance.
- Overdue task count.
- Missed task count.
- Blocked task count.
- Overdue critical task count.

Red/yellow/green rules:

- `OFF_TRACK`: overdue critical task, materially behind pace, or deadline passed before completion.
- `AT_RISK`: blocked task, missed task, noncritical overdue task, or moderate progress variance.
- `ON_TRACK`: actual progress is at or ahead of expected pace.
- `COMPLETED`: target value reached.

When a goal is red or yellow, exact blocker explanations are persisted in `goal_blockers`.

## Morning Review

The current morning review is deterministic and stored in `morning_reviews`. It uses real database records:

- Active goals.
- Red/yellow status.
- Open tasks.
- Active blockers.
- Recent check-ins.

AI-generated reviews can be layered on later through the same table by setting `ai_model`, `prompt_version`, token usage, and cost fields. The app remains usable when OpenAI is unavailable.

## Local Setup

1. Create a local or hosted PostgreSQL database.
2. Set:

```bash
DATABASE_URL=postgresql://...
DATABASE_SSL=false
LEAD_ENGINE_DEV_AUTH=true
```

3. Start the app:

```bash
npm run dev
```

4. Open the Goals screen and click `Seed Dev`.

The API automatically applies `001_lead_engine.sql` and `002_operating_system.sql` on first use.

## Production Notes

This feature will not work in production until PostgreSQL is funded and `DATABASE_URL` is added.

External email, SMS, durable reminders, file uploads, and AI reasoning are intentionally not faked. They require the paid services documented in `docs/PAID_SERVICES_REQUIRED.md`.

## Known Limitations

- Auth is still the existing lead-engine token/dev-bypass guard, not a full app-wide session system.
- Reminders are persisted as task metadata but no durable production queue executes them yet.
- AI recommendations table exists, but structured AI recommendation generation is not enabled in this phase.
- Health photo storage is not enabled until private S3-compatible storage and signed URLs are added.
- Cleanz and Garten-Berg repos were audited and branched, but this phase implemented the shared foundation in Henry first.
