CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS operating_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  owner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  goal_type TEXT NOT NULL DEFAULT 'weekly',
  start_date DATE NOT NULL,
  due_date DATE NOT NULL,
  target_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  current_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'count',
  status TEXT NOT NULL DEFAULT 'NOT_STARTED',
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  confidence_level INTEGER NOT NULL DEFAULT 70 CHECK (confidence_level >= 0 AND confidence_level <= 100),
  related_project_id TEXT,
  progress_percent NUMERIC(6,2) NOT NULL DEFAULT 0,
  completion_criteria TEXT NOT NULL DEFAULT '',
  ai_commentary TEXT,
  user_approved_strategy TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (due_date >= start_date),
  CHECK (target_value >= 0),
  CHECK (current_value >= 0),
  CHECK (status IN ('NOT_STARTED','ON_TRACK','AT_RISK','OFF_TRACK','COMPLETED','PAUSED','CANCELLED')),
  CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL'))
);

CREATE TABLE IF NOT EXISTS operating_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES operating_goals(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  owner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  dependency_task_id UUID REFERENCES operating_tasks(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  due_at TIMESTAMPTZ,
  estimated_effort_minutes INTEGER CHECK (estimated_effort_minutes IS NULL OR estimated_effort_minutes >= 0),
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'TODO',
  completed_at TIMESTAMPTZ,
  evidence_notes TEXT,
  reminder_schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  recurrence_rule TEXT,
  is_critical BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  CHECK (status IN ('TODO','IN_PROGRESS','BLOCKED','COMPLETED','MISSED','CANCELLED')),
  CHECK ((status = 'COMPLETED' AND completed_at IS NOT NULL) OR (status <> 'COMPLETED' AND completed_at IS NULL))
);

CREATE TABLE IF NOT EXISTS operating_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  goal_id UUID REFERENCES operating_goals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  metric_date DATE NOT NULL DEFAULT CURRENT_DATE,
  value NUMERIC(14,2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'count',
  source TEXT NOT NULL DEFAULT 'manual',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS goal_blockers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES operating_goals(id) ON DELETE CASCADE,
  related_task_id UUID REFERENCES operating_tasks(id) ON DELETE SET NULL,
  related_metric_id UUID REFERENCES operating_metrics(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  severity TEXT NOT NULL,
  explanation TEXT NOT NULL,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (severity IN ('INFO','WARNING','CRITICAL'))
);

CREATE TABLE IF NOT EXISTS daily_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  completed TEXT NOT NULL DEFAULT '',
  not_completed TEXT NOT NULL DEFAULT '',
  current_revenue_cents INTEGER NOT NULL DEFAULT 0 CHECK (current_revenue_cents >= 0),
  jobs_booked INTEGER NOT NULL DEFAULT 0 CHECK (jobs_booked >= 0),
  jobs_completed INTEGER NOT NULL DEFAULT 0 CHECK (jobs_completed >= 0),
  new_cleaning_partners INTEGER NOT NULL DEFAULT 0 CHECK (new_cleaning_partners >= 0),
  new_website_prospects INTEGER NOT NULL DEFAULT 0 CHECK (new_website_prospects >= 0),
  websites_delivered INTEGER NOT NULL DEFAULT 0 CHECK (websites_delivered >= 0),
  sales_calls INTEGER NOT NULL DEFAULT 0 CHECK (sales_calls >= 0),
  weight_lb NUMERIC(6,2),
  calories INTEGER CHECK (calories IS NULL OR calories >= 0),
  steps INTEGER CHECK (steps IS NULL OR steps >= 0),
  workout_completed BOOLEAN NOT NULL DEFAULT false,
  sleep_hours NUMERIC(4,2),
  energy INTEGER CHECK (energy IS NULL OR (energy >= 1 AND energy <= 10)),
  notes TEXT NOT NULL DEFAULT '',
  new_blockers TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, checkin_date)
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'in_app',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  delivery_status TEXT NOT NULL DEFAULT 'queued',
  read_at TIMESTAMPTZ,
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (channel IN ('in_app','email','sms','push')),
  CHECK (severity IN ('info','warning','critical')),
  CHECK (delivery_status IN ('queued','delivered','failed','cancelled'))
);

CREATE TABLE IF NOT EXISTS morning_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  review_date DATE NOT NULL DEFAULT CURRENT_DATE,
  summary TEXT NOT NULL,
  current_assessment TEXT NOT NULL,
  top_priorities JSONB NOT NULL DEFAULT '[]'::jsonb,
  active_blockers JSONB NOT NULL DEFAULT '[]'::jsonb,
  projected_outcomes JSONB NOT NULL DEFAULT '[]'::jsonb,
  strategic_recommendation TEXT NOT NULL,
  direct_challenge TEXT NOT NULL,
  missing_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_goal_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  source_checkin_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  ai_model TEXT,
  prompt_version TEXT,
  token_usage JSONB,
  cost_estimate_usd NUMERIC(10,4),
  generation_time_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, review_date)
);

CREATE TABLE IF NOT EXISTS ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  goal_id UUID REFERENCES operating_goals(id) ON DELETE SET NULL,
  recommendation TEXT NOT NULL,
  supporting_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  assumptions JSONB NOT NULL DEFAULT '[]'::jsonb,
  risks JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_upside TEXT NOT NULL DEFAULT '',
  expected_downside TEXT NOT NULL DEFAULT '',
  confidence INTEGER NOT NULL DEFAULT 60 CHECK (confidence >= 0 AND confidence <= 100),
  approval_required BOOLEAN NOT NULL DEFAULT true,
  user_decision TEXT,
  follow_up_result TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS operating_goals_org_status_due_idx ON operating_goals (organization_id, status, due_date);
CREATE INDEX IF NOT EXISTS operating_goals_org_category_idx ON operating_goals (organization_id, category);
CREATE INDEX IF NOT EXISTS operating_tasks_org_goal_status_due_idx ON operating_tasks (organization_id, goal_id, status, due_at);
CREATE INDEX IF NOT EXISTS operating_tasks_owner_idx ON operating_tasks (owner_user_id);
CREATE INDEX IF NOT EXISTS operating_metrics_org_goal_date_idx ON operating_metrics (organization_id, goal_id, metric_date DESC);
CREATE INDEX IF NOT EXISTS goal_blockers_org_goal_resolved_idx ON goal_blockers (organization_id, goal_id, resolved_at);
CREATE INDEX IF NOT EXISTS daily_checkins_org_date_idx ON daily_checkins (organization_id, checkin_date DESC);
CREATE INDEX IF NOT EXISTS notifications_org_user_status_idx ON notifications (organization_id, user_id, delivery_status, created_at DESC);
CREATE INDEX IF NOT EXISTS morning_reviews_org_date_idx ON morning_reviews (organization_id, review_date DESC);

UPDATE organizations
SET name = 'Shalom Rosengarten Operating Workspace'
WHERE id = '00000000-0000-0000-0000-000000000001';

UPDATE users
SET name = 'Shalom Rosengarten', email = 'shalom@example.local'
WHERE id = '00000000-0000-0000-0000-000000000001';
