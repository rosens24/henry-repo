CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE lead_user_role AS ENUM ('owner', 'admin', 'caller', 'viewer');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE website_quality_status AS ENUM (
    'unknown',
    'no_website',
    'has_website',
    'broken_website',
    'outdated_website',
    'slow_website',
    'mobile_bad',
    'good_website'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE lead_call_status AS ENUM (
    'new',
    'not_called',
    'called_no_answer',
    'voicemail_left',
    'wrong_number',
    'contacted',
    'interested',
    'not_interested',
    'follow_up',
    'demo_booked',
    'proposal_sent',
    'closed_won',
    'closed_lost',
    'do_not_call'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT,
  role lead_user_role NOT NULL DEFAULT 'viewer',
  mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (organization_id, email)
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  token_type TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS industries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'service',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  state TEXT NOT NULL,
  city TEXT,
  industry_id UUID REFERENCES industries(id),
  source TEXT NOT NULL,
  source_url TEXT,
  imported_by_user_id UUID REFERENCES users(id),
  total_imported INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS business_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES lead_batches(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL,
  phone TEXT,
  normalized_phone TEXT,
  email TEXT,
  website_url TEXT,
  website_status website_quality_status NOT NULL DEFAULT 'unknown',
  has_website BOOLEAN NOT NULL DEFAULT false,
  industry_id UUID REFERENCES industries(id),
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  zip TEXT,
  address TEXT,
  source TEXT NOT NULL,
  source_url TEXT,
  last_verified_at TIMESTAMPTZ,
  lead_score INTEGER NOT NULL DEFAULT 0,
  call_status lead_call_status NOT NULL DEFAULT 'new',
  assigned_to_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  called BOOLEAN NOT NULL DEFAULT false,
  interested BOOLEAN NOT NULL DEFAULT false,
  follow_up BOOLEAN NOT NULL DEFAULT false,
  follow_up_at TIMESTAMPTZ,
  follow_up_reason TEXT,
  do_not_call BOOLEAN NOT NULL DEFAULT false,
  consent_status TEXT NOT NULL DEFAULT 'unknown',
  opt_out_reason TEXT,
  restricted_calling_notes TEXT,
  quoted_price NUMERIC(12,2),
  deposit_paid NUMERIC(12,2),
  monthly_hosting_price NUMERIC(12,2),
  estimated_client_value NUMERIC(12,2),
  converted_project_id TEXT,
  duplicate_fingerprint TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, duplicate_fingerprint)
);

CREATE TABLE IF NOT EXISTS lead_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES business_leads(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS lead_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES business_leads(id) ON DELETE CASCADE,
  quote_amount NUMERIC(12,2),
  deposit_amount NUMERIC(12,2),
  monthly_hosting_amount NUMERIC(12,2),
  estimated_client_value NUMERIC(12,2),
  proposal_status TEXT NOT NULL DEFAULT 'draft',
  proposal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vault_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  secret_type TEXT NOT NULL,
  encrypted_value TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (organization_id, name)
);

CREATE INDEX IF NOT EXISTS users_organization_id_idx ON users (organization_id);
CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);
CREATE INDEX IF NOT EXISTS lead_batches_org_state_industry_idx ON lead_batches (organization_id, state, industry_id);
CREATE INDEX IF NOT EXISTS business_leads_org_idx ON business_leads (organization_id);
CREATE INDEX IF NOT EXISTS business_leads_state_idx ON business_leads (state);
CREATE INDEX IF NOT EXISTS business_leads_city_idx ON business_leads (city);
CREATE INDEX IF NOT EXISTS business_leads_industry_idx ON business_leads (industry_id);
CREATE INDEX IF NOT EXISTS business_leads_website_status_idx ON business_leads (website_status);
CREATE INDEX IF NOT EXISTS business_leads_call_status_idx ON business_leads (call_status);
CREATE INDEX IF NOT EXISTS business_leads_called_idx ON business_leads (called);
CREATE INDEX IF NOT EXISTS business_leads_follow_up_idx ON business_leads (follow_up);
CREATE INDEX IF NOT EXISTS business_leads_follow_up_at_idx ON business_leads (follow_up_at);
CREATE INDEX IF NOT EXISTS business_leads_assigned_to_idx ON business_leads (assigned_to_user_id);
CREATE INDEX IF NOT EXISTS business_leads_do_not_call_idx ON business_leads (do_not_call);
CREATE INDEX IF NOT EXISTS business_leads_deleted_at_idx ON business_leads (deleted_at);
CREATE INDEX IF NOT EXISTS lead_notes_lead_id_idx ON lead_notes (lead_id);
CREATE INDEX IF NOT EXISTS audit_logs_org_created_idx ON audit_logs (organization_id, created_at DESC);

INSERT INTO organizations (id, name)
VALUES ('00000000-0000-0000-0000-000000000001', 'Default Lead Engine Workspace')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, organization_id, name, email, role, mfa_enabled)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'Lead Engine Owner',
  'owner@example.local',
  'owner',
  false
)
ON CONFLICT (id) DO UPDATE
SET
  organization_id = EXCLUDED.organization_id,
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  role = EXCLUDED.role,
  updated_at = now();

INSERT INTO industries (name, category)
VALUES
  ('Cleaning', 'service'),
  ('Plumbing', 'service'),
  ('HVAC', 'service'),
  ('Roofing', 'service'),
  ('Landscaping', 'service'),
  ('Electricians', 'service'),
  ('Pest Control', 'service'),
  ('Painters', 'service'),
  ('Flooring', 'service'),
  ('Moving', 'service'),
  ('Junk Removal', 'service'),
  ('Locksmiths', 'service'),
  ('Auto Repair', 'service'),
  ('Auto Detailing', 'service'),
  ('General Contractors', 'service'),
  ('Handyman', 'service'),
  ('Pool Cleaning', 'service'),
  ('Pressure Washing', 'service'),
  ('Window Cleaning', 'service'),
  ('Carpet Cleaning', 'service'),
  ('Appliance Repair', 'service'),
  ('Garage Door Repair', 'service'),
  ('Tree Services', 'service'),
  ('Snow Removal', 'service'),
  ('Lawn Care', 'service'),
  ('Security Installation', 'service'),
  ('Solar Installation', 'service'),
  ('Masonry', 'service'),
  ('Concrete', 'service'),
  ('Drywall', 'service'),
  ('Home Inspectors', 'service'),
  ('Real Estate Agents', 'service'),
  ('Property Managers', 'service'),
  ('Restaurants', 'service'),
  ('Caterers', 'service'),
  ('Salons', 'service'),
  ('Barbers', 'service'),
  ('Spas', 'service'),
  ('Gyms', 'service'),
  ('Tutors', 'service'),
  ('Daycares', 'service'),
  ('Pet Groomers', 'service'),
  ('Dog Walkers', 'service'),
  ('Veterinarians', 'service'),
  ('Dentists', 'service'),
  ('Chiropractors', 'service'),
  ('Physical Therapy', 'service'),
  ('Med Spas', 'service'),
  ('Law Firms', 'service'),
  ('Accountants', 'service'),
  ('Insurance Agencies', 'service')
ON CONFLICT (name) DO NOTHING;
