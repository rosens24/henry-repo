# Henry IV Builder OS

## Product Direction

Henry IV is the operational command layer for the Garten-Berg Builder OS. It should coordinate lead finding, UGC brand deals, AI site generation, visual editing, deployment, follow-ups, notes, risk review, and performance improvement.

The target system combines the useful parts of:

- instant AI website builders
- prompt-to-app builders
- visual editors
- local business CRMs
- UGC brand-deal platforms
- deployment dashboards
- secure vault systems

It should be better because it is focused on Shalom and Nate's actual revenue workflow, not generic website generation.

## Henry IV Responsibilities

- prioritize the day
- surface highest-value leads and brand deals
- draft scripts and pitches
- summarize notes
- prepare builder briefs
- send closed deals into Garten-Berg build flow
- track follow-ups
- warn about security, legal, and data risks
- require human approval before outreach, deletion, deployment, pricing changes, or financial actions

## Core Views

- Dashboard
- Lead Engine
- Brand Engine
- Builder OS
- Projects
- Deployments
- Scripts
- Vault
- Security Review

## Builder OS Workflow

Lead or brand opportunity -> research -> preview brief -> generated page/app -> visual edits -> security review -> deployment -> sale/retainer -> analytics feedback.

## Security Rules

- Never expose lead/contact/brand data without auth.
- Do not trust browser-supplied role, user, or organization IDs in production.
- Keep private API responses no-store.
- Store secrets in the vault.
- Audit privileged actions.
- No automated outreach without explicit approval.
- No scraping private/restricted sources.
- No silent AI edits to deal records, financials, contracts, or deployments.

## Immediate V1

Add a Builder OS tab that shows:

- opportunity sources
- generation pipeline
- visual editing controls planned
- deployment checklist
- security gate
- data feedback loop

