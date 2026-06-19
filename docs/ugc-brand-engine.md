# UGC Brand Engine

## Purpose

Henry IV should become the operating layer for UGC brand acquisition. The goal is to help Shalom and Nate find brands that can pay hundreds or thousands per month, prepare stronger pitches, track follow-ups, manage deal stages, and keep the human in control of every outreach decision.

This is not a spam bot. It is an organized brand-deal CRM and pitch assistant.

## Core Workflow

Brand discovery -> research -> pitch -> reply -> negotiate -> contract -> deliverables -> approval -> invoice -> renewal.

## Henry IV Responsibilities

- daily brand pitch queue
- follow-up reminders
- notes and call summaries
- brand risk warnings
- pitch draft generation
- objection handling scripts
- deal stage tracking
- deliverable reminders
- invoice/payment status tracking
- human approval before any outbound message

## Main Views

- Today
- Find Brands
- Pitch Queue
- Deal Pipeline
- Deliverables
- Invoices
- Brand Intel
- Scripts
- Risk Review

## Brand Lead Fields

- id
- organization_id
- brand_name
- website_url
- contact_name
- contact_role
- contact_email
- contact_phone
- platform
- niche
- monthly_budget_estimate
- deal_type
- content_needed
- source
- source_url
- last_verified_at
- brand_status
- pitch_status
- deal_stage
- priority_score
- risk_score
- assigned_to_user_id
- notes
- created_at
- updated_at
- deleted_at

## Deal Stages

- sourced
- researched
- pitch_ready
- pitched
- replied
- negotiating
- contract_sent
- active
- content_submitted
- revision_requested
- approved
- invoiced
- paid
- renewed
- lost
- scam_risk
- do_not_contact

## Security Rules

- Auth required for every brand/contact route.
- Organization scoping on every query.
- No production trust in browser-supplied roles or organization IDs.
- No caching for brand/contact API responses.
- Audit logs for import, export, edits, deletes, invoice actions, contract actions, and vault access.
- Mask phone/email in logs.
- Store contracts, invoices, API keys, OAuth tokens, and platform credentials in the secure vault.
- Never expose secrets or platform tokens to the frontend.
- Rate limit imports, exports, pitch generation, and search.
- No automated outbound messages without explicit user approval.

## Data Rules

Allowed inputs:

- approved APIs
- manual entries
- user-provided CSVs
- opted-in brand directories
- public brand websites and press pages, used lawfully
- platform/ad-library data only where terms allow it

Not allowed:

- private scraping
- bypassing rate limits
- extracting hidden/private data
- credential stuffing
- buying or dumping private contact lists
- spam automation

Every brand lead must have:

- source
- source_url where available
- last_verified_at
- contact/consent status
- risk notes if applicable

## Pitch Positioning

The best angle is not "please hire me." It is:

"I made a useful content angle for your brand. You can see it free. If it matches what you are trying to sell this month, I can produce the videos/assets as a paid package."

## Script: First Call

Hey, this is {operator}. I work with brands on short-form UGC content.

I put together a quick content angle for {brand_name}. You do not have to buy anything. I just wanted to show it to you because I think it fits what your product is trying to sell.

If I send it over, can you take a quick look?

## Script: Email

Subject: UGC idea for {brand_name}

Hey {contact_name},

I am {operator}. I put together a quick UGC angle for {brand_name} because your product looks like it could do well with short-form content built around {content_angle}.

No pressure and no commitment. I can send the idea over for free so you can see the direction.

If you like it, I can produce a small batch of videos for {platform} and keep it simple: hook, demo, proof, and CTA.

Worth sending over?

{operator}

## Script: DM

Hey, I made a quick UGC concept for {brand_name}. It is free to look at. If the angle fits what you are promoting this month, I can create the content package for you.

Should I send it?

## Script: Follow-Up

Quick follow-up. The idea was built around {content_angle}, mainly to help {brand_name} get more attention from {target_customer}.

If useful, I can send the concept and a simple content package. If not, no worries.

## Package Ladder

Starter:

- 2 short-form videos
- 2 hooks per video
- raw footage included
- basic usage rights

Growth:

- 4 short-form videos
- 3 hooks per video
- edited versions plus raw footage
- platform-specific captions
- monthly retainer option

Performance:

- 8+ short-form videos
- ad variants
- creator posting option
- analytics review
- monthly retainer

## AI Guardrails

Henry IV may:

- summarize brand research
- draft pitches
- suggest content angles
- identify follow-up actions
- score opportunities

Henry IV must not:

- send messages without approval
- impersonate a person
- scrape private sources
- edit deal financials silently
- delete contacts or contracts without confirmation
- bypass rate limits or platform terms

## Next Build Step

Add a `Brand Engine` tab beside `Lead Engine` with:

- brand lead dashboard
- pitch queue
- deal pipeline
- deliverable tracker
- script panel
- risk flags
- secure API scaffold

