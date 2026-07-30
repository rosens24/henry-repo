import { describe, expect, it } from "vitest";
import { calculateGoalStatus } from "./calculations";

describe("calculateGoalStatus", () => {
  const startDate = new Date("2026-07-01T00:00:00.000Z");
  const dueDate = new Date("2026-07-11T00:00:00.000Z");
  const now = new Date("2026-07-06T00:00:00.000Z");

  it("keeps a goal green when actual progress is at expected pace", () => {
    const result = calculateGoalStatus({
      startDate,
      dueDate,
      targetValue: 100,
      currentValue: 55,
      overdueTaskCount: 0,
      missedTaskCount: 0,
      blockedTaskCount: 0,
      overdueCriticalTaskCount: 0,
      now,
    });

    expect(result.status).toBe("ON_TRACK");
    expect(result.expectedProgressPercent).toBe(50);
  });

  it("turns a goal yellow when progress is behind expected pace", () => {
    const result = calculateGoalStatus({
      startDate,
      dueDate,
      targetValue: 100,
      currentValue: 30,
      overdueTaskCount: 0,
      missedTaskCount: 0,
      blockedTaskCount: 0,
      overdueCriticalTaskCount: 0,
      now,
    });

    expect(result.status).toBe("AT_RISK");
    expect(result.variancePercent).toBe(-20);
    expect(result.reasons[0]).toContain("behind expected pace");
  });

  it("turns a goal red when a critical task is overdue", () => {
    const result = calculateGoalStatus({
      startDate,
      dueDate,
      targetValue: 100,
      currentValue: 60,
      overdueTaskCount: 1,
      missedTaskCount: 0,
      blockedTaskCount: 0,
      overdueCriticalTaskCount: 1,
      now,
    });

    expect(result.status).toBe("OFF_TRACK");
    expect(result.reasons).toContain("1 critical task is overdue.");
  });

  it("marks a goal completed when target value is reached", () => {
    const result = calculateGoalStatus({
      startDate,
      dueDate,
      targetValue: 5000,
      currentValue: 5000,
      overdueTaskCount: 5,
      missedTaskCount: 2,
      blockedTaskCount: 1,
      overdueCriticalTaskCount: 1,
      now,
    });

    expect(result.status).toBe("COMPLETED");
    expect(result.actualProgressPercent).toBe(100);
  });
});
