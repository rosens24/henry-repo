"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, DatabaseZap, FileText, Loader2, Plus, RefreshCw, ShieldAlert, Target } from "lucide-react";

type OperatingGoal = {
  id: string;
  title: string;
  description: string;
  category: string;
  goalType: string;
  startDate: string;
  dueDate: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  status: "NOT_STARTED" | "ON_TRACK" | "AT_RISK" | "OFF_TRACK" | "COMPLETED" | "PAUSED" | "CANCELLED";
  priority: string;
  progressPercent: number;
  completionCriteria: string;
};

type OperatingTask = {
  id: string;
  goalId: string | null;
  title: string;
  description: string;
  dueAt: string | null;
  priority: string;
  status: string;
  isCritical: boolean;
};

type GoalBlocker = {
  id: string;
  goalId: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  explanation: string;
  detectedAt: string;
};

type MorningReview = {
  id: string;
  reviewDate: string;
  summary: string;
  currentAssessment: string;
  strategicRecommendation: string;
  directChallenge: string;
  activeBlockers: Array<{ explanation: string; severity: string }>;
  topPriorities: Array<{ title: string; dueAt: string | null; critical: boolean }>;
};

type OperatingSummary = {
  goals: OperatingGoal[];
  tasks: OperatingTask[];
  blockers: GoalBlocker[];
  checkins: Array<{ id: string; checkinDate: string; currentRevenueDollars: number; weightLb: number | null }>;
  notifications: Array<{ id: string; title: string; body: string; severity: string }>;
  morningReviews: MorningReview[];
};

const emptySummary: OperatingSummary = {
  goals: [],
  tasks: [],
  blockers: [],
  checkins: [],
  notifications: [],
  morningReviews: [],
};

export function OperatingSystemDashboard() {
  const [summary, setSummary] = useState<OperatingSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [goalDraft, setGoalDraft] = useState({
    title: "Generate $5,000 weekly operating revenue",
    category: "Revenue",
    targetValue: 5000,
    currentValue: 0,
    unit: "dollars",
  });
  const [taskDraft, setTaskDraft] = useState({
    title: "Call 10 qualified partner or customer prospects",
    goalId: "",
    dueAt: "",
    isCritical: true,
  });
  const [checkinDraft, setCheckinDraft] = useState({
    completed: "",
    notCompleted: "",
    currentRevenueDollars: 0,
    jobsBooked: 0,
    jobsCompleted: 0,
    newCleaningPartners: 0,
    newWebsiteProspects: 0,
    websitesDelivered: 0,
    salesCalls: 0,
    weightLb: 190,
    calories: 0,
    steps: 0,
    workoutCompleted: false,
    sleepHours: 0,
    energy: 6,
    notes: "",
    newBlockers: "",
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/operating-system", {
        cache: "no-store",
        headers: devHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Operating-system load failed.");
      setSummary(data);
      const firstGoal = data.goals?.[0]?.id ?? "";
      setTaskDraft((current) => ({ ...current, goalId: current.goalId || firstGoal }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Operating-system load failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [refresh]);

  const latestReview = summary.morningReviews[0];
  const activeGoals = useMemo(() => summary.goals.filter((goal) => !["COMPLETED", "PAUSED", "CANCELLED"].includes(goal.status)), [summary.goals]);
  const redBlockers = summary.blockers.filter((blocker) => blocker.severity === "CRITICAL");

  async function runAction(action: string, body: Record<string, unknown> = {}) {
    setBusy(action);
    setError("");
    try {
      const response = await fetch("/api/operating-system", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...devHeaders() },
        body: JSON.stringify({ action, ...body }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `${action} failed.`);
      await refresh();
      return data;
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : `${action} failed.`);
      return null;
    } finally {
      setBusy(null);
    }
  }

  function createGoal() {
    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + 6);
    return runAction("createGoal", {
      goal: {
        ...goalDraft,
        description: "Owner-created LEO operating goal.",
        goalType: "weekly",
        startDate: today.toISOString().slice(0, 10),
        dueDate: due.toISOString().slice(0, 10),
        priority: goalDraft.category === "Revenue" ? "CRITICAL" : "HIGH",
        completionCriteria: "Goal is complete when the target value is verified in a daily check-in or connected source.",
      },
    });
  }

  function createTask() {
    return runAction("createTask", {
      task: {
        title: taskDraft.title,
        description: "Created from the LEO operating dashboard.",
        goalId: taskDraft.goalId || undefined,
        dueAt: taskDraft.dueAt ? new Date(taskDraft.dueAt).toISOString() : undefined,
        priority: taskDraft.isCritical ? "CRITICAL" : "HIGH",
        isCritical: taskDraft.isCritical,
      },
    });
  }

  function saveCheckin() {
    return runAction("dailyCheckin", {
      checkin: {
        checkinDate: new Date().toISOString().slice(0, 10),
        ...checkinDraft,
        weightLb: checkinDraft.weightLb || undefined,
        calories: checkinDraft.calories || undefined,
        steps: checkinDraft.steps || undefined,
        sleepHours: checkinDraft.sleepHours || undefined,
      },
    });
  }

  return (
    <main className="grid flex-1 gap-3 p-2 xl:grid-cols-[minmax(0,1fr)_410px]">
      <section className="grid gap-3">
        <div className="grid gap-3 md:grid-cols-4">
          <StatTile label="Active Goals" value={activeGoals.length} />
          <StatTile label="Red Blockers" value={redBlockers.length} tone={redBlockers.length ? "red" : "green"} />
          <StatTile label="Open Tasks" value={summary.tasks.filter((task) => !["COMPLETED", "CANCELLED"].includes(task.status)).length} />
          <StatTile label="Reviews" value={summary.morningReviews.length} />
        </div>

        {error ? (
          <div className="rounded-md border border-red-300/30 bg-red-500/10 p-3 text-sm text-red-100">
            {error}
            {error.includes("DATABASE_URL") ? (
              <p className="mt-2 text-red-50">This feature will not work in production until PostgreSQL is funded and `DATABASE_URL` is added.</p>
            ) : null}
          </div>
        ) : null}

        <section className="hud-panel rounded-md p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="hud-title">Morning Review</p>
              <p className="mt-1 text-sm text-zinc-400">Stored operating review generated from database records.</p>
            </div>
            <div className="flex gap-2">
              <CommandButton icon={<DatabaseZap className="size-4" />} label="Seed Dev" loading={busy === "seedDevelopment"} onClick={() => runAction("seedDevelopment")} />
              <CommandButton icon={<RefreshCw className="size-4" />} label="Generate" loading={busy === "generateMorningReview"} onClick={() => runAction("generateMorningReview")} />
            </div>
          </div>

          {loading ? (
            <LoadingBlock />
          ) : latestReview ? (
            <article className="mt-3 rounded-md border border-yellow-300/15 bg-black/45 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-yellow-200">{formatDate(latestReview.reviewDate)}</p>
              <h2 className="mt-2 text-xl font-semibold text-white">{latestReview.summary}</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{latestReview.currentAssessment}</p>
              <div className="mt-4 grid gap-2 md:grid-cols-2">
                <ReviewBox title="Recommendation" text={latestReview.strategicRecommendation} />
                <ReviewBox title="Direct Challenge" text={latestReview.directChallenge} />
              </div>
            </article>
          ) : (
            <EmptyState text="No morning review exists yet. Add seed data or create a goal, task, and check-in, then generate the review." />
          )}
        </section>

        <section className="hud-panel rounded-md p-3">
          <p className="hud-title">Weekly Goals</p>
          <div className="mt-3 grid gap-2">
            {summary.goals.length ? summary.goals.map((goal) => (
              <article key={goal.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={goal.status} />
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{goal.category}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-white">{goal.title}</h3>
                    <p className="mt-1 text-sm text-zinc-400">{goal.currentValue.toLocaleString()} / {goal.targetValue.toLocaleString()} {goal.unit}</p>
                  </div>
                  <strong className="text-2xl text-white">{Math.round(goal.progressPercent)}%</strong>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-900">
                  <div className={`h-full rounded-full ${goal.status === "OFF_TRACK" ? "bg-red-400" : goal.status === "AT_RISK" ? "bg-yellow-300" : "bg-emerald-300"}`} style={{ width: `${Math.min(100, goal.progressPercent)}%` }} />
                </div>
                {summary.blockers.filter((blocker) => blocker.goalId === goal.id).map((blocker) => (
                  <div key={blocker.id} className="mt-2 flex gap-2 rounded-md border border-red-300/20 bg-red-500/10 p-2 text-sm text-red-100">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    <span>{blocker.explanation}</span>
                  </div>
                ))}
              </article>
            )) : (
              <EmptyState text="No database-backed goals yet. Create one or seed development data." />
            )}
          </div>
        </section>

        <section className="hud-panel rounded-md p-3">
          <p className="hud-title">Task Board</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {summary.tasks.map((task) => (
              <article key={task.id} className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-white">{task.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">{task.dueAt ? formatDate(task.dueAt) : "No due date"} · {task.priority}</p>
                  </div>
                  {task.isCritical ? <AlertTriangle className="size-4 text-red-300" /> : <ClipboardList className="size-4 text-zinc-500" />}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <CommandButton icon={<CheckCircle2 className="size-4" />} label="Complete" loading={busy === `complete-${task.id}`} onClick={() => {
                    setBusy(`complete-${task.id}`);
                    void runAction("updateTaskStatus", { task: { taskId: task.id, status: "COMPLETED", evidenceNotes: "Marked complete from LEO dashboard." } });
                  }} />
                  <button
                    type="button"
                    onClick={() => runAction("updateTaskStatus", { task: { taskId: task.id, status: "MISSED", evidenceNotes: "Marked missed from LEO dashboard." } })}
                    className="rounded-md border border-red-300/20 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-100"
                  >
                    Missed
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      <aside className="grid content-start gap-3">
        <section className="hud-panel rounded-md p-3">
          <p className="hud-title">Create Goal</p>
          <div className="mt-3 grid gap-2">
            <TextInput label="Title" value={goalDraft.title} onChange={(title) => setGoalDraft((current) => ({ ...current, title }))} />
            <TextInput label="Category" value={goalDraft.category} onChange={(category) => setGoalDraft((current) => ({ ...current, category }))} />
            <NumberInput label="Target" value={goalDraft.targetValue} onChange={(targetValue) => setGoalDraft((current) => ({ ...current, targetValue }))} />
            <NumberInput label="Current" value={goalDraft.currentValue} onChange={(currentValue) => setGoalDraft((current) => ({ ...current, currentValue }))} />
            <TextInput label="Unit" value={goalDraft.unit} onChange={(unit) => setGoalDraft((current) => ({ ...current, unit }))} />
            <CommandButton icon={<Target className="size-4" />} label="Save Goal" loading={busy === "createGoal"} onClick={createGoal} />
          </div>
        </section>

        <section className="hud-panel rounded-md p-3">
          <p className="hud-title">Create Task</p>
          <div className="mt-3 grid gap-2">
            <TextInput label="Task" value={taskDraft.title} onChange={(title) => setTaskDraft((current) => ({ ...current, title }))} />
            <label className="grid gap-1 text-sm text-zinc-300">
              Goal
              <select value={taskDraft.goalId} onChange={(event) => setTaskDraft((current) => ({ ...current, goalId: event.target.value }))} className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none">
                <option value="">No goal</option>
                {summary.goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm text-zinc-300">
              Due
              <input type="datetime-local" value={taskDraft.dueAt} onChange={(event) => setTaskDraft((current) => ({ ...current, dueAt: event.target.value }))} className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none" />
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              <input type="checkbox" checked={taskDraft.isCritical} onChange={(event) => setTaskDraft((current) => ({ ...current, isCritical: event.target.checked }))} />
              Critical task
            </label>
            <CommandButton icon={<Plus className="size-4" />} label="Save Task" loading={busy === "createTask"} onClick={createTask} />
          </div>
        </section>

        <section className="hud-panel rounded-md p-3">
          <p className="hud-title">Daily Check-in</p>
          <div className="mt-3 grid gap-2">
            <TextArea label="Completed" value={checkinDraft.completed} onChange={(completed) => setCheckinDraft((current) => ({ ...current, completed }))} />
            <TextArea label="Missed" value={checkinDraft.notCompleted} onChange={(notCompleted) => setCheckinDraft((current) => ({ ...current, notCompleted }))} />
            <NumberInput label="Revenue $" value={checkinDraft.currentRevenueDollars} onChange={(currentRevenueDollars) => setCheckinDraft((current) => ({ ...current, currentRevenueDollars }))} />
            <NumberInput label="Jobs booked" value={checkinDraft.jobsBooked} onChange={(jobsBooked) => setCheckinDraft((current) => ({ ...current, jobsBooked }))} />
            <NumberInput label="Sales calls" value={checkinDraft.salesCalls} onChange={(salesCalls) => setCheckinDraft((current) => ({ ...current, salesCalls }))} />
            <NumberInput label="Weight" value={checkinDraft.weightLb} onChange={(weightLb) => setCheckinDraft((current) => ({ ...current, weightLb }))} />
            <NumberInput label="Steps" value={checkinDraft.steps} onChange={(steps) => setCheckinDraft((current) => ({ ...current, steps }))} />
            <TextArea label="New blockers" value={checkinDraft.newBlockers} onChange={(newBlockers) => setCheckinDraft((current) => ({ ...current, newBlockers }))} />
            <CommandButton icon={<FileText className="size-4" />} label="Submit Check-in" loading={busy === "dailyCheckin"} onClick={saveCheckin} />
          </div>
        </section>
      </aside>
    </main>
  );
}

function devHeaders(): Record<string, string> {
  return process.env.NODE_ENV === "production" ? {} : { "x-lead-engine-role": "owner" };
}

function StatTile({ label, value, tone = "default" }: { label: string; value: number; tone?: "default" | "red" | "green" }) {
  return (
    <article className="rounded-md border border-yellow-300/15 bg-black/45 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
      <strong className={`mt-2 block text-3xl ${tone === "red" ? "text-red-200" : tone === "green" ? "text-emerald-200" : "text-white"}`}>{value}</strong>
    </article>
  );
}

function StatusPill({ status }: { status: OperatingGoal["status"] }) {
  const classes = status === "OFF_TRACK"
    ? "border-red-300/30 bg-red-400/15 text-red-100"
    : status === "AT_RISK"
      ? "border-yellow-300/30 bg-yellow-300/15 text-yellow-100"
      : status === "ON_TRACK" || status === "COMPLETED"
        ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-100"
        : "border-zinc-500/30 bg-zinc-500/10 text-zinc-300";

  return <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${classes}`}>{status.replaceAll("_", " ")}</span>;
}

function CommandButton({ icon, label, loading, onClick }: { icon: React.ReactNode; label: string; loading: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={loading} onClick={onClick} className="inline-flex items-center justify-center gap-2 rounded-md border border-yellow-300/25 bg-yellow-300/12 px-3 py-2 text-sm font-semibold text-yellow-50 transition hover:border-yellow-200/45 disabled:opacity-60">
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}

function TextInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-sm text-zinc-300">
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none" />
    </label>
  );
}

function NumberInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="grid gap-1 text-sm text-zinc-300">
      {label}
      <input type="number" min="0" value={value} onChange={(event) => onChange(Number(event.target.value))} className="rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none" />
    </label>
  );
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-sm text-zinc-300">
      {label}
      <textarea value={value} onChange={(event) => onChange(event.target.value)} className="min-h-24 rounded-md border border-yellow-300/20 bg-black/60 px-3 py-2 text-white outline-none" />
    </label>
  );
}

function ReviewBox({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-md border border-yellow-300/15 bg-black/35 p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-yellow-200">{title}</p>
      <p className="mt-2 text-sm leading-6 text-zinc-300">{text}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="mt-3 rounded-md border border-dashed border-yellow-300/25 bg-black/35 p-4 text-sm text-zinc-300">{text}</div>;
}

function LoadingBlock() {
  return <div className="mt-3 rounded-md border border-yellow-300/15 bg-black/35 p-4 text-sm text-zinc-300">Loading operating records...</div>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}
