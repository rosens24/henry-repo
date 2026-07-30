# Paid Services Required

This document is explicit by design. Features listed as required will not work in production until the service is funded and the environment variables are added.

## PostgreSQL Hosting

- Service: Railway Postgres, Supabase Postgres, Neon, Render Postgres, or another managed PostgreSQL host.
- Feature: HENRY IV operating goals, tasks, blockers, check-ins, notifications, morning reviews, audit logs, and lead engine records.
- Required or optional: Required for production persistence.
- Free development option: Local PostgreSQL or a free-tier hosted Postgres database.
- Production requirement: A backed-up managed PostgreSQL database.
- Estimated pricing structure: Usually free tier to roughly $5-$30/month at low usage, then storage/compute based.
- Required environment variables: `DATABASE_URL`, `DATABASE_SSL=true` when the host requires SSL.
- Setup URL: Create a Postgres database with the chosen host, then copy the connection string into the deployment environment.
- Consequence of not configuring it: `/api/operating-system` returns `503`; goals, tasks, blockers, check-ins, and morning reviews cannot persist.

## OpenAI API

- Service: OpenAI API.
- Feature: Text reasoning, strategic recommendations, summaries, and Realtime voice.
- Required or optional: Optional for deterministic goals; required for AI reasoning and OpenAI Realtime voice.
- Free development option: None reliable; the app remains usable without AI because deterministic calculations run locally.
- Production requirement: Funded OpenAI API project with billing enabled.
- Estimated pricing structure: Usage-based by model, input tokens, output tokens, and realtime audio minutes/tokens.
- Required environment variables: `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_REASONING_MODEL`, `OPENAI_MAX_OUTPUT_TOKENS`, `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE`, `OPENAI_TRANSCRIPTION_MODEL`.
- Setup URL: https://platform.openai.com/
- Consequence of not configuring it: Strategic AI and Realtime voice do not work. Goal status, blockers, check-ins, and deterministic morning reviews still work.

## Redis Or Durable Job Provider

- Service: Redis with BullMQ, Trigger.dev, Inngest, or a reliable hosted queue/cron.
- Feature: Production reminders, escalation reminders, scheduled morning reviews, notification retries.
- Required or optional: Required before production-grade reminders.
- Free development option: Local scheduler and manual “Generate” action in the dashboard.
- Production requirement: Durable queue or hosted scheduled jobs.
- Estimated pricing structure: Free tier to roughly $10-$50/month at low usage, then job/compute based.
- Required environment variables: `REDIS_URL` for BullMQ, or provider-specific keys when Trigger.dev/Inngest is chosen.
- Setup URL: Depends on chosen provider.
- Consequence of not configuring it: Reminders are persisted but not durably executed in production.

## S3-Compatible Object Storage

- Service: AWS S3, Cloudflare R2, Supabase Storage, Backblaze B2, or equivalent.
- Feature: Health progress photos, uploaded documents, partner insurance files, Garten-Berg assets.
- Required or optional: Required before production file uploads.
- Free development option: Manual local uploads are not a production-safe substitute; local-only development can use provider free tiers.
- Production requirement: Private bucket, signed URLs, MIME validation, size limits, lifecycle policy.
- Estimated pricing structure: Usually storage + request based; low usage often under $5/month.
- Required environment variables: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
- Setup URL: Create a private bucket with the chosen provider.
- Consequence of not configuring it: Progress photos and uploaded files must remain disabled.

## Email Provider

- Service: Resend or Postmark.
- Feature: Morning-review email delivery and external reminder email.
- Required or optional: Optional; in-app notifications work without email.
- Free development option: In-app notifications only.
- Production requirement: Verified domain/sender and provider API key.
- Estimated pricing structure: Free tier or roughly $10+/month depending on volume.
- Required environment variables: `EMAIL_PROVIDER`, `RESEND_API_KEY` or `POSTMARK_SERVER_TOKEN`.
- Setup URL: https://resend.com/ or https://postmarkapp.com/
- Consequence of not configuring it: No outbound email is sent.

## SMS Provider

- Service: Twilio.
- Feature: SMS reminders and escalation messages.
- Required or optional: Optional and intentionally disabled until explicitly configured.
- Free development option: In-app notifications only.
- Production requirement: Twilio account, purchased phone number, compliant messaging setup.
- Estimated pricing structure: Per phone number and per message.
- Required environment variables: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`.
- Setup URL: https://www.twilio.com/
- Consequence of not configuring it: No SMS reminders are sent.

## Stripe And Stripe Connect

- Service: Stripe.
- Feature: Cleanz customer payments, refunds, disputes, deposits, and partner payouts later.
- Required or optional: Optional for the current HENRY IV foundation; required before real Cleanz payments.
- Free development option: Stripe test mode.
- Production requirement: Stripe account, webhook secret, Connect onboarding decision.
- Estimated pricing structure: Processing fees per transaction; Connect may add payout/account fees depending on model.
- Required environment variables: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` when webhooks are active.
- Setup URL: https://dashboard.stripe.com/
- Consequence of not configuring it: No real charges, refunds, or partner payouts should be attempted.

## Higgsfield Or Media Generation Provider

- Service: Higgsfield or alternate media generation provider.
- Feature: Garten-Berg generated hero/media assets.
- Required or optional: Optional; manual upload workflow must remain available.
- Free development option: Manual uploads and static placeholders.
- Production requirement: Provider API access, usage budget, and asset metadata storage.
- Estimated pricing structure: Provider-specific usage or credit based.
- Required environment variables: Provider-specific API key after vendor is selected.
- Setup URL: Vendor account page.
- Consequence of not configuring it: Generated media is disabled; manually uploaded media can still be used once S3-compatible storage is configured.
