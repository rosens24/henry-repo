# HENRY IV deployment and operations

## Local setup

1. Copy `.env.local.example` to `.env.local`.
2. Leave `HENRY_DEMO_MODE=true` to run without live connectors.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Run `npm run dev` and open `http://localhost:3000`.

Production-style local verification:

```bash
npm run build
npm start
```

The start wrapper copies Next.js static assets into the standalone bundle before launching it, matching the Docker image layout.

## Database

Set `DATABASE_URL` to a Railway or Supabase Postgres connection string, then run:

```bash
npm run db:migrate
```

Use a pooled runtime URL where the provider recommends it and a direct migration URL when required by that provider. Never commit either URL.

## Required production variables

```env
DATABASE_URL=postgresql://...
HENRY_DEMO_MODE=false
HENRY_INTERNAL_API_TOKEN=<at-least-32-random-bytes>
HENRY_CONTROL_PLANE_URL=https://your-henry-domain.example
HENRY_WORKER_ID=worker-a
HENRY_WORKER_HEARTBEAT_MS=15000
```

Generate tokens locally with a cryptographically secure tool. Do not paste them into chat or source control.

## Railway

1. Create a web service from this directory and attach Railway Postgres.
2. Use `npm run build` as the build command and `npm start` as the start command, or deploy the Dockerfile.
3. Add the required production variables and run `npm run db:migrate` once as a release step.
4. Create separate worker services from the same image with start command `npm run worker` and unique worker IDs.
5. Confirm `/api/system/status`, worker heartbeats, and the audit stream before enabling connectors.

## Vercel

1. Set this directory as the project root.
2. Add the database and HENRY variables in encrypted project settings.
3. Deploy the Next.js application normally.
4. Run workers on Railway or authorized always-on machines; Vercel functions are not persistent workers.

## Always-on machines

- Disable automatic sleep while plugged in; keep display sleep enabled if desired.
- Use a process supervisor such as systemd, launchd, or PM2 for restart-on-failure.
- Keep OS and browser patches current.
- Do not expose worker ports to the public internet.
- Use unique machine tokens, least privilege, disk encryption, and remote revocation.
- Review logs and failed jobs daily. A CAPTCHA must pause the job for manual intervention.

## Verification

```bash
npm run lint
npm run build
npx prisma validate
```

Then verify desktop and mobile navigation, queue a harmless task, queue a sensitive test task and confirm it remains `WAITING_APPROVAL`, toggle a non-CEO agent, export leads, and test worker heartbeat recovery.

## Current limitations

- The command center uses an in-memory demo repository; Prisma persistence adapters are the next implementation slice.
- The database has RBAC/session models, but the operator login UI and session issuance are not yet wired. Production platform APIs use the fail-closed internal bearer token.
- Connectors, browser execution, Garten-Berg generation, outbound communications, ads, and billing actions are contracts/placeholders only.
- Rate limiting is process-local. Distributed deployments should use Redis or a database-backed limiter.
- CPU and RAM worker values are estimates; GPU telemetry remains unavailable without a machine-specific collector.
