import type { GoalCalculationInput, GoalCalculationResult } from "@/lib/operating-system/types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function calculateGoalStatus(input: GoalCalculationInput): GoalCalculationResult {
  if (input.existingStatus === "PAUSED" || input.existingStatus === "CANCELLED") {
    return {
      expectedProgressPercent: 0,
      actualProgressPercent: calculateActualProgress(input.currentValue, input.targetValue),
      variancePercent: 0,
      status: input.existingStatus,
      reasons: [`Goal is ${input.existingStatus.toLowerCase()}.`],
    };
  }

  const now = input.now ?? new Date();
  const actualProgressPercent = calculateActualProgress(input.currentValue, input.targetValue);
  const expectedProgressPercent = calculateExpectedProgress(input.startDate, input.dueDate, now);
  const variancePercent = round(actualProgressPercent - expectedProgressPercent);
  const reasons: string[] = [];

  if (input.targetValue > 0 && input.currentValue >= input.targetValue) {
    return {
      expectedProgressPercent,
      actualProgressPercent: 100,
      variancePercent: round(100 - expectedProgressPercent),
      status: "COMPLETED",
      reasons: ["Target value has been reached."],
    };
  }

  if (now < input.startDate && input.currentValue === 0) {
    return {
      expectedProgressPercent: 0,
      actualProgressPercent,
      variancePercent: actualProgressPercent,
      status: "NOT_STARTED",
      reasons: ["Goal has not reached its start date."],
    };
  }

  if (input.overdueCriticalTaskCount > 0) {
    reasons.push(pluralize(input.overdueCriticalTaskCount, "critical task is", "critical tasks are") + " overdue.");
  }

  if (input.blockedTaskCount > 0) {
    reasons.push(pluralize(input.blockedTaskCount, "task is", "tasks are") + " blocked.");
  }

  if (input.missedTaskCount > 0) {
    reasons.push(pluralize(input.missedTaskCount, "task was", "tasks were") + " missed.");
  }

  if (variancePercent <= -30) {
    reasons.push(`Actual progress is ${Math.abs(variancePercent)} percentage points behind expected pace.`);
  } else if (variancePercent <= -12) {
    reasons.push(`Actual progress is ${Math.abs(variancePercent)} percentage points behind expected pace.`);
  }

  const deadlinePassed = now.getTime() > input.dueDate.getTime();

  if (deadlinePassed && actualProgressPercent < 100) {
    reasons.push("The due date has passed before the target was completed.");
    return { expectedProgressPercent: 100, actualProgressPercent, variancePercent: round(actualProgressPercent - 100), status: "OFF_TRACK", reasons };
  }

  if (input.overdueCriticalTaskCount > 0 || variancePercent <= -30) {
    return { expectedProgressPercent, actualProgressPercent, variancePercent, status: "OFF_TRACK", reasons };
  }

  if (input.blockedTaskCount > 0 || input.missedTaskCount > 0 || input.overdueTaskCount > 0 || variancePercent <= -12) {
    if (input.overdueTaskCount > 0 && input.overdueCriticalTaskCount === 0) {
      reasons.push(pluralize(input.overdueTaskCount, "task is", "tasks are") + " overdue.");
    }
    return { expectedProgressPercent, actualProgressPercent, variancePercent, status: "AT_RISK", reasons };
  }

  return {
    expectedProgressPercent,
    actualProgressPercent,
    variancePercent,
    status: actualProgressPercent > 0 ? "ON_TRACK" : "NOT_STARTED",
    reasons: actualProgressPercent > 0 ? ["Goal is at or ahead of expected pace."] : ["No progress has been recorded yet."],
  };
}

export function calculateActualProgress(currentValue: number, targetValue: number) {
  if (targetValue <= 0) return currentValue > 0 ? 100 : 0;
  return round(Math.max(0, Math.min(100, (currentValue / targetValue) * 100)));
}

export function calculateExpectedProgress(startDate: Date, dueDate: Date, now: Date) {
  if (now <= startDate) return 0;
  if (now >= dueDate) return 100;
  const totalMs = Math.max(DAY_MS, dueDate.getTime() - startDate.getTime());
  const elapsedMs = Math.max(0, now.getTime() - startDate.getTime());
  return round(Math.min(100, (elapsedMs / totalMs) * 100));
}

export function buildGoalBlockerExplanations(result: GoalCalculationResult) {
  return result.reasons.filter((reason) => !reason.toLowerCase().includes("at or ahead"));
}

function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}
