# Lead Engine Security Review

## Scope

This branch adds the Lead Engine foundation for state/industry/city lead management, calling workflow, CSV import, notes, audit logs, and Garten-Berg project handoff.

## Security Implications

- The current Henry IV app has placeholder role helpers but no complete user authentication/session system. Lead Engine APIs must therefore use a centralized server-side guard now and be ready to attach to real auth before production.
- Every privileged route must enforce role checks on the server. UI hiding is not enough.
- Every Lead Engine query must include `organization_id`; multi-tenant isolation cannot rely on client filters.
- CSV import is a high-risk input path. It must validate headers, row count, file size, URL/email/phone shape, and block spreadsheet formula injection values beginning with `=`, `+`, `-`, or `@`.
- Notes are user-controlled content. Render them as escaped React text only; never use `dangerouslySetInnerHTML`.
- Phone numbers and emails remain searchable/callable business contact data. Do not log them. Audit logs should store counts, entity IDs, and action metadata without raw phone/email values.
- Argon2id password utilities and token hashing should exist before real user auth is enabled. Plaintext credentials and reset tokens are prohibited.
- MFA, refresh token rotation, and account lockout require real auth integration. This branch should define the schema and helpers, but production rollout must not claim those controls are active until login/session flows use them.
- Vault secrets require a separate encryption key from the database. `LEAD_ENGINE_VAULT_KEY` must never be exposed to the browser.

## Data Integrity Implications

- The canonical storage is PostgreSQL, migration-based.
- Leads are soft-deleted by `deleted_at`; hard delete should remain owner-only and out of normal workflow.
- Duplicate detection should use normalized phone plus normalized business name/address/source.
- Import batches must persist source, source URL, importer, total imported, and timestamps.
- Closed leads must preserve `converted_project_id` when moved into Garten-Berg.

## Scalability Implications

- Add indexes for `organization_id`, state, city, industry, website status, call status, follow-up date, caller assignment, and do-not-call flags.
- Search routes need rate limiting and pagination to avoid dumping large lead datasets.
- CSV imports should have row count and payload size limits. Large imports should become background jobs later.
- Today mode should query due follow-ups and high-score leads rather than loading all leads into the browser.

## Maintenance Implications

- Keep Lead Engine domain code isolated under `lib/lead-engine` and route handlers under `app/api/lead-engine`.
- Keep migrations in `db/migrations`.
- Avoid silent AI record mutation. AI summaries can draft next actions but must not overwrite CRM state without user confirmation.
- Supabase RLS is preferred for V1 production if Supabase is the database. The schema remains portable to Railway Postgres, but RLS policy enforcement must be verified per deployment.

## Tradeoffs For This Branch

- Implementing full auth, MFA enrollment, session refresh rotation, and monthly restore testing is larger than a tab feature. This branch creates the schema/helpers and guards required for those controls, but does not mark them complete until an actual auth provider is wired.
- The first CSV implementation is synchronous with strict limits. That is safer for V1 than accepting large background imports without job monitoring.
- Approved APIs are supported by source/source_url/batch structure, but no scraping or automated external directory harvesting is added.
