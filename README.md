# LEO Dashboard

## LEO Operating System

The Goals screen is backed by PostgreSQL through `/api/operating-system`.

Implemented foundation:

- Database-backed goals, tasks, blockers, metrics, daily check-ins, notifications, and morning reviews.
- Deterministic goal status calculation. The model does not decide whether a goal is green, yellow, or red.
- Exact red/yellow blocker explanations stored in `goal_blockers`.
- Daily check-in form for revenue, jobs, sales calls, partners, website delivery, weight, steps, sleep, notes, and blockers.
- Stored deterministic morning operating review generated from actual database records.
- Development seed data action from the Goals screen.

This feature will not work in production until PostgreSQL is funded and `DATABASE_URL` is added.

Local development:

```bash
npm install
npm run dev
```

Required local environment for the database-backed operating system:

```bash
DATABASE_URL=postgresql://...
DATABASE_SSL=false
LEAD_ENGINE_DEV_AUTH=true
LEAD_ENGINE_DEFAULT_ORG_ID=00000000-0000-0000-0000-000000000001
```

The API applies `db/migrations/001_lead_engine.sql` and `db/migrations/002_operating_system.sql` automatically on first request.

Useful commands:

```bash
npm test
npm run build
curl http://localhost:3000/api/operating-system
```

See:

- `docs/architecture/leo-operating-system-foundation.md`
- `docs/PAID_SERVICES_REQUIRED.md`

## Voice and Codex Feed

LEO has two voice paths:

- Browser voice uses local speech recognition, sends the transcript to `/api/jarvis`, uses Grok when `XAI_API_KEY` is configured, and speaks the answer with browser TTS.
- Gemini remains available as a backup provider when `GEMINI_API_KEY` is configured.
- OpenAI Live Realtime voice uses `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE=cedar`, and server-side `OPENAI_API_KEY`; it requires OpenAI API quota.

Stored LEO turns are available for Codex at:

```bash
curl http://localhost:3000/api/codex/feed
```

On Railway, set `DATABASE_URL` to persist the feed in Postgres. Without `DATABASE_URL`, local development uses the legacy-compatible `data/henry-conversation-feed.json` storage path.

## Testing

Use the Voice + Settings screen to run the AI Provider status check and the live LEO agent test.

The Voice panel separates browser mic/STT, browser TTS, and live AI provider status. OpenAI is the paid live provider when `OPENAI_API_KEY` is configured.

The same checks are available through:

```bash
curl https://henryiv.up.railway.app/api/system/status
curl https://henryiv.up.railway.app/api/codex/feed
```

## Push And Deploy

Final changes are committed and pushed to:

```bash
git push origin main
```

Railway deploy verification uses:

```bash
curl https://henryiv.up.railway.app/api/system/status
```

See `docs/runbooks/push-and-deploy.md` for the full workflow.
