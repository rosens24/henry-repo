import type { LeadActor } from "@/lib/lead-engine/security";
import { calculateGoalStatus } from "@/lib/operating-system/calculations";
import { getOperatingDb } from "@/lib/operating-system/db";
import type { CreateGoalInput, CreateTaskInput, DailyCheckinInput, GoalStatus, UpdateTaskInput } from "@/lib/operating-system/types";

type GoalRow = {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  category: string;
  goal_type: string;
  start_date: Date;
  due_date: Date;
  target_value: string;
  current_value: string;
  unit: string;
  status: GoalStatus;
  priority: string;
  confidence_level: number;
  progress_percent: string;
  completion_criteria: string;
  user_approved_strategy: string | null;
  created_at: Date;
  updated_at: Date;
};

type TaskStatsRow = {
  overdue_task_count: string;
  missed_task_count: string;
  blocked_task_count: string;
  overdue_critical_task_count: string;
};

export async function createGoal(actor: LeadActor, input: CreateGoalInput) {
  const db = getOperatingDb();
  const result = await db.query(
    `INSERT INTO operating_goals (
      organization_id, created_by_user_id, owner_user_id, title, description, category, goal_type,
      start_date, due_date, target_value, current_value, unit, priority, confidence_level,
      completion_criteria, user_approved_strategy
    )
    VALUES ($1,$2,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
    RETURNING *`,
    [
      actor.organizationId,
      actor.userId,
      input.title,
      input.description,
      input.category,
      input.goalType,
      input.startDate,
      input.dueDate,
      input.targetValue,
      input.currentValue,
      input.unit,
      input.priority,
      input.confidenceLevel,
      input.completionCriteria,
      input.userApprovedStrategy ?? null,
    ],
  );

  const goal = await recalculateGoal(actor, result.rows[0].id);
  await createAudit(actor, "operating_goal.create", "operating_goal", goal.id, { title: goal.title });
  return goal;
}

export async function createTask(actor: LeadActor, input: CreateTaskInput) {
  const db = getOperatingDb();
  const result = await db.query(
    `INSERT INTO operating_tasks (
      organization_id, goal_id, created_by_user_id, owner_user_id, title, description, due_at,
      estimated_effort_minutes, priority, is_critical
    )
    VALUES ($1,$2,$3,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *`,
    [
      actor.organizationId,
      input.goalId ?? null,
      actor.userId,
      input.title,
      input.description,
      input.dueAt ?? null,
      input.estimatedEffortMinutes ?? null,
      input.priority,
      input.isCritical,
    ],
  );

  if (input.goalId) {
    await recalculateGoal(actor, input.goalId);
  }

  await createAudit(actor, "operating_task.create", "operating_task", result.rows[0].id, { title: input.title, goalId: input.goalId });
  return mapTask(result.rows[0]);
}

export async function updateTaskStatus(actor: LeadActor, input: UpdateTaskInput) {
  const db = getOperatingDb();
  const completedAt = input.status === "COMPLETED" ? new Date() : null;
  const result = await db.query(
    `UPDATE operating_tasks
     SET status = $3, completed_at = $4, evidence_notes = COALESCE($5, evidence_notes), updated_at = now()
     WHERE organization_id = $1 AND id = $2 AND deleted_at IS NULL
     RETURNING *`,
    [actor.organizationId, input.taskId, input.status, completedAt, input.evidenceNotes ?? null],
  );

  if (!result.rowCount) {
    throw Object.assign(new Error("Task not found."), { status: 404 });
  }

  const task = result.rows[0];
  if (task.goal_id) {
    await resolveTaskBlockers(actor, task.id, input.status, input.evidenceNotes);
    await recalculateGoal(actor, task.goal_id);
  }

  await createAudit(actor, "operating_task.status", "operating_task", task.id, { status: input.status });
  return mapTask(task);
}

export async function saveDailyCheckin(actor: LeadActor, input: DailyCheckinInput) {
  const db = getOperatingDb();
  const revenueCents = Math.round(input.currentRevenueDollars * 100);
  const result = await db.query(
    `INSERT INTO daily_checkins (
      organization_id, created_by_user_id, checkin_date, completed, not_completed, current_revenue_cents,
      jobs_booked, jobs_completed, new_cleaning_partners, new_website_prospects, websites_delivered,
      sales_calls, weight_lb, calories, steps, workout_completed, sleep_hours, energy, notes, new_blockers
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
    ON CONFLICT (organization_id, checkin_date)
    DO UPDATE SET
      completed = EXCLUDED.completed,
      not_completed = EXCLUDED.not_completed,
      current_revenue_cents = EXCLUDED.current_revenue_cents,
      jobs_booked = EXCLUDED.jobs_booked,
      jobs_completed = EXCLUDED.jobs_completed,
      new_cleaning_partners = EXCLUDED.new_cleaning_partners,
      new_website_prospects = EXCLUDED.new_website_prospects,
      websites_delivered = EXCLUDED.websites_delivered,
      sales_calls = EXCLUDED.sales_calls,
      weight_lb = EXCLUDED.weight_lb,
      calories = EXCLUDED.calories,
      steps = EXCLUDED.steps,
      workout_completed = EXCLUDED.workout_completed,
      sleep_hours = EXCLUDED.sleep_hours,
      energy = EXCLUDED.energy,
      notes = EXCLUDED.notes,
      new_blockers = EXCLUDED.new_blockers,
      updated_at = now()
    RETURNING *`,
    [
      actor.organizationId,
      actor.userId,
      input.checkinDate,
      input.completed,
      input.notCompleted,
      revenueCents,
      input.jobsBooked,
      input.jobsCompleted,
      input.newCleaningPartners,
      input.newWebsiteProspects,
      input.websitesDelivered,
      input.salesCalls,
      input.weightLb ?? null,
      input.calories ?? null,
      input.steps ?? null,
      input.workoutCompleted,
      input.sleepHours ?? null,
      input.energy ?? null,
      input.notes,
      input.newBlockers,
    ],
  );

  await applyCheckinMetrics(actor, result.rows[0]);
  await recalculateOpenGoals(actor);
  await createAudit(actor, "daily_checkin.upsert", "daily_checkin", result.rows[0].id, { checkinDate: input.checkinDate });
  return mapCheckin(result.rows[0]);
}

export async function listOperatingSummary(actor: LeadActor) {
  const db = getOperatingDb();
  await recalculateOpenGoals(actor);

  const [goals, tasks, blockers, checkins, notifications, reviews] = await Promise.all([
    db.query(`SELECT * FROM operating_goals WHERE organization_id = $1 AND deleted_at IS NULL ORDER BY due_date ASC, created_at DESC LIMIT 40`, [actor.organizationId]),
    db.query(`SELECT * FROM operating_tasks WHERE organization_id = $1 AND deleted_at IS NULL ORDER BY COALESCE(due_at, created_at) ASC LIMIT 80`, [actor.organizationId]),
    db.query(`SELECT * FROM goal_blockers WHERE organization_id = $1 AND resolved_at IS NULL ORDER BY severity DESC, detected_at DESC LIMIT 40`, [actor.organizationId]),
    db.query(`SELECT * FROM daily_checkins WHERE organization_id = $1 ORDER BY checkin_date DESC LIMIT 14`, [actor.organizationId]),
    db.query(`SELECT * FROM notifications WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 20`, [actor.organizationId]),
    db.query(`SELECT * FROM morning_reviews WHERE organization_id = $1 ORDER BY review_date DESC LIMIT 5`, [actor.organizationId]),
  ]);

  return {
    goals: goals.rows.map(mapGoal),
    tasks: tasks.rows.map(mapTask),
    blockers: blockers.rows.map(mapBlocker),
    checkins: checkins.rows.map(mapCheckin),
    notifications: notifications.rows.map(mapNotification),
    morningReviews: reviews.rows.map(mapMorningReview),
  };
}

export async function generateMorningReview(actor: LeadActor, reviewDate = new Date().toISOString().slice(0, 10)) {
  const db = getOperatingDb();
  const summary = await listOperatingSummary(actor);
  const activeGoals = summary.goals.filter((goal) => !["COMPLETED", "PAUSED", "CANCELLED"].includes(goal.status));
  const redGoals = activeGoals.filter((goal) => goal.status === "OFF_TRACK");
  const yellowGoals = activeGoals.filter((goal) => goal.status === "AT_RISK");
  const topPriorities = summary.tasks
    .filter((task) => task.status !== "COMPLETED" && task.status !== "CANCELLED")
    .slice(0, 3)
    .map((task) => ({ id: task.id, title: task.title, dueAt: task.dueAt, critical: task.isCritical }));
  const yesterday = summary.checkins[0];
  const missingData = [];

  if (!yesterday) missingData.push("No daily check-in has been submitted yet.");
  if (!activeGoals.length) missingData.push("No active weekly or monthly goals exist.");

  const review = {
    summary:
      activeGoals.length === 0
        ? "No active goals are configured. LEO needs real weekly targets before it can judge execution."
        : `${activeGoals.length} active goals are being tracked. ${redGoals.length} are red and ${yellowGoals.length} are yellow.`,
    currentAssessment:
      redGoals.length > 0
        ? `Execution is off track because ${redGoals[0].title} is blocked or materially behind pace.`
        : yellowGoals.length > 0
          ? `Execution is at risk because ${yellowGoals[0].title} needs attention before it turns red.`
          : "Current execution is stable based on deterministic goal progress and task status.",
    strategicRecommendation:
      redGoals[0]
        ? `Stop adding new work until the red blocker on "${redGoals[0].title}" is cleared or the target is formally reduced.`
        : "Keep the day focused on the top three tasks with the closest due dates and highest revenue impact.",
    directChallenge:
      "If a goal has no owner, no task due dates, or no measurable target, it is not an operating goal. Tighten the next goal before adding another initiative.",
    topPriorities,
    activeBlockers: summary.blockers.map((blocker) => ({ id: blocker.id, goalId: blocker.goalId, severity: blocker.severity, explanation: blocker.explanation })),
    projectedOutcomes: activeGoals.map((goal) => ({
      id: goal.id,
      title: goal.title,
      status: goal.status,
      progressPercent: goal.progressPercent,
      dueDate: goal.dueDate,
    })),
    missingData,
    sourceGoalIds: activeGoals.map((goal) => goal.id),
    sourceCheckinIds: summary.checkins.slice(0, 3).map((checkin) => checkin.id),
  };

  const result = await db.query(
    `INSERT INTO morning_reviews (
      organization_id, created_by_user_id, review_date, summary, current_assessment, top_priorities,
      active_blockers, projected_outcomes, strategic_recommendation, direct_challenge, missing_data,
      source_goal_ids, source_checkin_ids, ai_model, prompt_version
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NULL,'deterministic-v1')
    ON CONFLICT (organization_id, review_date)
    DO UPDATE SET
      summary = EXCLUDED.summary,
      current_assessment = EXCLUDED.current_assessment,
      top_priorities = EXCLUDED.top_priorities,
      active_blockers = EXCLUDED.active_blockers,
      projected_outcomes = EXCLUDED.projected_outcomes,
      strategic_recommendation = EXCLUDED.strategic_recommendation,
      direct_challenge = EXCLUDED.direct_challenge,
      missing_data = EXCLUDED.missing_data,
      source_goal_ids = EXCLUDED.source_goal_ids,
      source_checkin_ids = EXCLUDED.source_checkin_ids
    RETURNING *`,
    [
      actor.organizationId,
      actor.userId,
      reviewDate,
      review.summary,
      review.currentAssessment,
      JSON.stringify(review.topPriorities),
      JSON.stringify(review.activeBlockers),
      JSON.stringify(review.projectedOutcomes),
      review.strategicRecommendation,
      review.directChallenge,
      JSON.stringify(review.missingData),
      review.sourceGoalIds,
      review.sourceCheckinIds,
    ],
  );

  await createNotification(actor, {
    title: "Morning operating review ready",
    body: review.summary,
    severity: redGoals.length > 0 ? "critical" : yellowGoals.length > 0 ? "warning" : "info",
    metadata: { reviewDate },
  });

  return mapMorningReview(result.rows[0]);
}

export async function seedDevelopmentOperatingData(actor: LeadActor) {
  const existing = await getOperatingDb().query(`SELECT id FROM operating_goals WHERE organization_id = $1 LIMIT 1`, [actor.organizationId]);
  if (existing.rowCount) return listOperatingSummary(actor);

  const weekStart = new Date();
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 6);
  const iso = (date: Date) => date.toISOString().slice(0, 10);

  const revenue = await createGoal(actor, {
    title: "Generate $5,000 weekly operating revenue",
    description: "Combined weekly target across Cleanz fulfillment, Garten-Berg websites, and owner-led sales.",
    category: "Revenue",
    goalType: "weekly",
    startDate: iso(weekStart),
    dueDate: iso(weekEnd),
    targetValue: 5000,
    currentValue: 950,
    unit: "dollars",
    priority: "CRITICAL",
    confidenceLevel: 58,
    completionCriteria: "Revenue collected or contractually committed by Sunday night.",
    userApprovedStrategy: "Prioritize jobs booked, partner onboarding, and website delivery before speculative projects.",
  });

  const partners = await createGoal(actor, {
    title: "Approve 3 Cleanz partner companies",
    description: "Build enough fulfillment capacity before increasing booked cleaning demand.",
    category: "Operations",
    goalType: "weekly",
    startDate: iso(weekStart),
    dueDate: iso(weekEnd),
    targetValue: 3,
    currentValue: 0,
    unit: "partners",
    priority: "HIGH",
    confidenceLevel: 50,
    completionCriteria: "Partner has contact, coverage area, pricing agreement, insurance status, and acceptance process recorded.",
  });

  await createTask(actor, {
    goalId: revenue.id,
    title: "Call 12 qualified cleaning partners",
    description: "Use only manually provided or approved lead lists. No scraping.",
    dueAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    priority: "CRITICAL",
    isCritical: true,
  });

  await createTask(actor, {
    goalId: partners.id,
    title: "Verify insurance status for two partner prospects",
    description: "Collect insurance status, expiration date, and contract notes before marking partner approved.",
    dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    priority: "HIGH",
    isCritical: true,
  });

  await saveDailyCheckin(actor, {
    checkinDate: iso(weekStart),
    completed: "Closed one small cleaning job and updated LEO command UI.",
    notCompleted: "Did not finish partner insurance verification.",
    currentRevenueDollars: 950,
    jobsBooked: 1,
    jobsCompleted: 0,
    newCleaningPartners: 0,
    newWebsiteProspects: 2,
    websitesDelivered: 0,
    salesCalls: 4,
    weightLb: 190,
    calories: 2300,
    steps: 6500,
    workoutCompleted: false,
    sleepHours: 6.5,
    energy: 6,
    notes: "Development seed data only.",
    newBlockers: "Need approved partner capacity before accepting too many cleaning jobs.",
  });

  await generateMorningReview(actor);
  return listOperatingSummary(actor);
}

async function recalculateOpenGoals(actor: LeadActor) {
  const goals = await getOperatingDb().query(
    `SELECT id FROM operating_goals
     WHERE organization_id = $1 AND deleted_at IS NULL AND status NOT IN ('COMPLETED','PAUSED','CANCELLED')`,
    [actor.organizationId],
  );

  await Promise.all(goals.rows.map((row) => recalculateGoal(actor, row.id)));
}

async function recalculateGoal(actor: LeadActor, goalId: string) {
  const db = getOperatingDb();
  const goalResult = await db.query(`SELECT * FROM operating_goals WHERE organization_id = $1 AND id = $2 AND deleted_at IS NULL`, [actor.organizationId, goalId]);
  if (!goalResult.rowCount) throw Object.assign(new Error("Goal not found."), { status: 404 });

  const goal = goalResult.rows[0] as GoalRow;
  const stats = await getTaskStats(actor, goalId);
  const calculation = calculateGoalStatus({
    startDate: new Date(goal.start_date),
    dueDate: new Date(goal.due_date),
    targetValue: Number(goal.target_value),
    currentValue: Number(goal.current_value),
    existingStatus: goal.status,
    overdueTaskCount: Number(stats.overdue_task_count),
    missedTaskCount: Number(stats.missed_task_count),
    blockedTaskCount: Number(stats.blocked_task_count),
    overdueCriticalTaskCount: Number(stats.overdue_critical_task_count),
  });

  await db.query(
    `UPDATE operating_goals
     SET status = $3, progress_percent = $4, updated_at = now()
     WHERE organization_id = $1 AND id = $2`,
    [actor.organizationId, goalId, calculation.status, calculation.actualProgressPercent],
  );

  await syncGoalBlockers(actor, goalId, calculation.status, calculation.reasons, stats);
  const updated = await db.query(`SELECT * FROM operating_goals WHERE organization_id = $1 AND id = $2`, [actor.organizationId, goalId]);
  return mapGoal(updated.rows[0]);
}

async function getTaskStats(actor: LeadActor, goalId: string) {
  const result = await getOperatingDb().query<TaskStatsRow>(
    `SELECT
      COUNT(*) FILTER (WHERE due_at < now() AND status NOT IN ('COMPLETED','CANCELLED')) AS overdue_task_count,
      COUNT(*) FILTER (WHERE status = 'MISSED') AS missed_task_count,
      COUNT(*) FILTER (WHERE status = 'BLOCKED') AS blocked_task_count,
      COUNT(*) FILTER (WHERE due_at < now() AND is_critical = true AND status NOT IN ('COMPLETED','CANCELLED')) AS overdue_critical_task_count
     FROM operating_tasks
     WHERE organization_id = $1 AND goal_id = $2 AND deleted_at IS NULL`,
    [actor.organizationId, goalId],
  );

  return result.rows[0];
}

async function syncGoalBlockers(actor: LeadActor, goalId: string, status: GoalStatus, reasons: string[], stats: TaskStatsRow) {
  const db = getOperatingDb();
  if (status !== "AT_RISK" && status !== "OFF_TRACK") {
    await db.query(
      `UPDATE goal_blockers
       SET resolved_at = now(), resolution_notes = 'Resolved automatically after deterministic recalculation.'
       WHERE organization_id = $1 AND goal_id = $2 AND resolved_at IS NULL`,
      [actor.organizationId, goalId],
    );
    return;
  }

  const severity = status === "OFF_TRACK" ? "CRITICAL" : "WARNING";
  const explanations = reasons.length ? reasons : [`Goal is ${status === "OFF_TRACK" ? "materially behind" : "at risk"} based on current progress and task status.`];
  const relatedTaskId = await findMostUrgentBlockingTask(actor, goalId);

  for (const explanation of explanations) {
    await db.query(
      `INSERT INTO goal_blockers (organization_id, goal_id, related_task_id, type, severity, explanation)
       SELECT $1,$2,$3,$4,$5,$6
       WHERE NOT EXISTS (
         SELECT 1 FROM goal_blockers
         WHERE organization_id = $1 AND goal_id = $2 AND explanation = $6 AND resolved_at IS NULL
       )`,
      [
        actor.organizationId,
        goalId,
        relatedTaskId,
        Number(stats.overdue_critical_task_count) > 0 ? "OVERDUE_CRITICAL_TASK" : "PROGRESS_VARIANCE",
        severity,
        explanation,
      ],
    );
  }
}

async function findMostUrgentBlockingTask(actor: LeadActor, goalId: string) {
  const result = await getOperatingDb().query(
    `SELECT id FROM operating_tasks
     WHERE organization_id = $1 AND goal_id = $2 AND deleted_at IS NULL
       AND (status = 'BLOCKED' OR (due_at < now() AND status NOT IN ('COMPLETED','CANCELLED')))
     ORDER BY is_critical DESC, due_at ASC NULLS LAST
     LIMIT 1`,
    [actor.organizationId, goalId],
  );
  return result.rows[0]?.id ?? null;
}

async function resolveTaskBlockers(actor: LeadActor, taskId: string, status: string, notes?: string) {
  if (status !== "COMPLETED" && status !== "CANCELLED") return;
  await getOperatingDb().query(
    `UPDATE goal_blockers
     SET resolved_at = now(), resolution_notes = COALESCE($3, 'Related task was completed or cancelled.')
     WHERE organization_id = $1 AND related_task_id = $2 AND resolved_at IS NULL`,
    [actor.organizationId, taskId, notes ?? null],
  );
}

async function applyCheckinMetrics(actor: LeadActor, checkin: Record<string, unknown>) {
  const db = getOperatingDb();
  const metrics = [
    ["current_revenue", Number(checkin.current_revenue_cents ?? 0) / 100, "dollars"],
    ["jobs_booked", Number(checkin.jobs_booked ?? 0), "jobs"],
    ["jobs_completed", Number(checkin.jobs_completed ?? 0), "jobs"],
    ["new_cleaning_partners", Number(checkin.new_cleaning_partners ?? 0), "partners"],
    ["new_website_prospects", Number(checkin.new_website_prospects ?? 0), "prospects"],
    ["websites_delivered", Number(checkin.websites_delivered ?? 0), "websites"],
    ["sales_calls", Number(checkin.sales_calls ?? 0), "calls"],
    ["weight", Number(checkin.weight_lb ?? 0), "lb"],
    ["steps", Number(checkin.steps ?? 0), "steps"],
  ].filter(([, value]) => Number(value) > 0);

  for (const [name, value, unit] of metrics) {
    await db.query(
      `INSERT INTO operating_metrics (organization_id, created_by_user_id, name, metric_date, value, unit, source, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,'daily_checkin',$7)`,
      [actor.organizationId, actor.userId, name, checkin.checkin_date, value, unit, JSON.stringify({ checkinId: checkin.id })],
    );
  }

  await updateGoalsFromCheckin(actor, checkin);
}

async function updateGoalsFromCheckin(actor: LeadActor, checkin: Record<string, unknown>) {
  const mappings = [
    { category: "Revenue", value: Number(checkin.current_revenue_cents ?? 0) / 100 },
    { category: "Operations", value: Number(checkin.new_cleaning_partners ?? 0) },
    { category: "Sales", value: Number(checkin.sales_calls ?? 0) },
    { category: "Garten-Berg", value: Number(checkin.websites_delivered ?? 0) },
    { category: "Health", value: Number(checkin.weight_lb ?? 0), mode: "latest" },
  ];

  for (const mapping of mappings) {
    if (mapping.value <= 0) continue;
    await getOperatingDb().query(
      `UPDATE operating_goals
       SET current_value = CASE WHEN $4 = 'latest' THEN $3 ELSE GREATEST(current_value, $3) END,
           updated_at = now()
       WHERE organization_id = $1 AND category = $2 AND deleted_at IS NULL
         AND status NOT IN ('COMPLETED','PAUSED','CANCELLED')`,
      [actor.organizationId, mapping.category, mapping.value, mapping.mode ?? "max"],
    );
  }
}

async function createNotification(
  actor: LeadActor,
  input: { title: string; body: string; severity: "info" | "warning" | "critical"; metadata?: Record<string, unknown> },
) {
  await getOperatingDb().query(
    `INSERT INTO notifications (organization_id, user_id, channel, title, body, severity, delivery_status, delivered_at, metadata)
     VALUES ($1,$2,'in_app',$3,$4,$5,'delivered',now(),$6)`,
    [actor.organizationId, actor.userId, input.title, input.body, input.severity, JSON.stringify(input.metadata ?? {})],
  );
}

async function createAudit(actor: LeadActor, action: string, entityType: string, entityId: string, metadata: Record<string, unknown>) {
  await getOperatingDb().query(
    `INSERT INTO audit_logs (organization_id, user_id, action, entity_type, entity_id, metadata)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [actor.organizationId, actor.userId, action, entityType, entityId, JSON.stringify(metadata)],
  );
}

function mapGoal(row: GoalRow) {
  return {
    id: row.id,
    organizationId: row.organization_id,
    title: row.title,
    description: row.description,
    category: row.category,
    goalType: row.goal_type,
    startDate: row.start_date?.toISOString?.().slice(0, 10) ?? row.start_date,
    dueDate: row.due_date?.toISOString?.().slice(0, 10) ?? row.due_date,
    targetValue: Number(row.target_value),
    currentValue: Number(row.current_value),
    unit: row.unit,
    status: row.status,
    priority: row.priority,
    confidenceLevel: row.confidence_level,
    progressPercent: Number(row.progress_percent),
    completionCriteria: row.completion_criteria,
    userApprovedStrategy: row.user_approved_strategy,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTask(row: Record<string, unknown>) {
  return {
    id: row.id,
    goalId: row.goal_id,
    title: row.title,
    description: row.description,
    dueAt: row.due_at,
    estimatedEffortMinutes: row.estimated_effort_minutes,
    priority: row.priority,
    status: row.status,
    completedAt: row.completed_at,
    evidenceNotes: row.evidence_notes,
    isCritical: row.is_critical,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBlocker(row: Record<string, unknown>) {
  return {
    id: row.id,
    goalId: row.goal_id,
    type: row.type,
    severity: row.severity,
    explanation: row.explanation,
    relatedTaskId: row.related_task_id,
    detectedAt: row.detected_at,
    resolvedAt: row.resolved_at,
    resolutionNotes: row.resolution_notes,
  };
}

function mapCheckin(row: Record<string, unknown>) {
  return {
    id: row.id,
    checkinDate: row.checkin_date,
    completed: row.completed,
    notCompleted: row.not_completed,
    currentRevenueDollars: Number(row.current_revenue_cents ?? 0) / 100,
    jobsBooked: row.jobs_booked,
    jobsCompleted: row.jobs_completed,
    newCleaningPartners: row.new_cleaning_partners,
    newWebsiteProspects: row.new_website_prospects,
    websitesDelivered: row.websites_delivered,
    salesCalls: row.sales_calls,
    weightLb: row.weight_lb === null ? null : Number(row.weight_lb),
    calories: row.calories,
    steps: row.steps,
    workoutCompleted: row.workout_completed,
    sleepHours: row.sleep_hours === null ? null : Number(row.sleep_hours),
    energy: row.energy,
    notes: row.notes,
    newBlockers: row.new_blockers,
    createdAt: row.created_at,
  };
}

function mapNotification(row: Record<string, unknown>) {
  return {
    id: row.id,
    channel: row.channel,
    title: row.title,
    body: row.body,
    severity: row.severity,
    deliveryStatus: row.delivery_status,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

function mapMorningReview(row: Record<string, unknown>) {
  return {
    id: row.id,
    reviewDate: row.review_date,
    summary: row.summary,
    currentAssessment: row.current_assessment,
    topPriorities: row.top_priorities,
    activeBlockers: row.active_blockers,
    projectedOutcomes: row.projected_outcomes,
    strategicRecommendation: row.strategic_recommendation,
    directChallenge: row.direct_challenge,
    missingData: row.missing_data,
    promptVersion: row.prompt_version,
    createdAt: row.created_at,
  };
}
