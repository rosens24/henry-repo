# HENRY IV production foundation

## Architecture

HENRY IV is split into five explicit layers:

1. The Next.js command center renders operator views and submits bounded commands.
2. Route handlers validate requests, rate-limit clients, enforce production authentication, and classify sensitive actions.
3. The task control plane owns queues, approvals, retries, workers, task logs, and audit events.
4. Prisma maps durable business state to PostgreSQL. Railway Postgres and Supabase Postgres are both supported through `DATABASE_URL`.
5. Connectors remain read-only or demo-only until configured and explicitly approved. Browser tasks pause at CAPTCHA or verification boundaries.

Hermes Agent is the primary agent harness and native voice runtime. HENRY IV is the operating identity, and its restrained JARVIS-inspired presence is defined in the Hermes `SOUL.md`. Hermes Desktop owns microphone capture, local Whisper transcription, TTS, memory, skills, and browser tools. The Next.js application remains the visual command center and approval surface.

The first implementation uses an in-process demo store so the full UI is usable without credentials. This is intentionally labeled `DEMO DATA`. The Prisma schema and initial migration are ready; the next persistence slice should replace the demo store with repository implementations against Prisma.

## Data model

The initial migration creates:

- RBAC users and opaque sessions
- agents, worker nodes, tasks, task logs, retries, and approvals
- companies/leads, contacts, pipeline stages, and website projects
- support tickets, knowledge entries, briefings, connectors, metric snapshots, and audit events

All high-impact tasks can enter `WAITING_APPROVAL`. Idempotency keys are unique and task attempts are bounded.

## API boundaries

- `GET /api/platform/snapshot` — command-center read model
- `GET|POST /api/platform/tasks` — queue inspection and validated task creation
- `PATCH /api/platform/agents/:id` — enable/disable and manual run
- `PATCH /api/platform/workers/:id` — lifecycle actions and heartbeats
- `GET /api/platform/leads/export` — CSV export

When `HENRY_DEMO_MODE=false`, these routes fail closed unless `Authorization: Bearer <HENRY_INTERNAL_API_TOKEN>` is present. The bearer token is a service-to-service foundation, not the final operator login.

## Approval policy

The command classifier stops communication sends, publishing, financial actions, ad spend changes, deletion, cancellation, deployment, pricing, and cleaner-pay changes. A matching task is recorded as waiting for approval and does not execute.

Approvals must remain action-specific. Broad or historical approval must never be interpreted as permission for a later action.

## Worker topology

Worker Node A is intended for lead processing, authorized browser jobs, and batch queues. Worker Node B is intended for reports, monitoring, and backup execution. `npm run worker` sends bounded heartbeats and supports graceful termination. Run one process per machine with a unique `HENRY_WORKER_ID`.
