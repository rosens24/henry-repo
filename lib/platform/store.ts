import { demoSnapshot } from "@/lib/platform/demo-data";
import type { AgentSummary, PlatformSnapshot, TaskSummary, WorkerSummary } from "@/lib/platform/types";

const state: PlatformSnapshot = structuredClone(demoSnapshot);

export function getPlatformSnapshot(): PlatformSnapshot {
  return { ...structuredClone(state), generatedAt: new Date().toISOString() };
}

export function createDemoTask(input: Pick<TaskSummary, "title" | "agent" | "priority"> & { requiresApproval: boolean }) {
  const task: TaskSummary = {
    id: `tsk_${crypto.randomUUID().slice(0, 8)}`,
    title: input.title,
    agent: input.agent,
    priority: input.priority,
    status: input.requiresApproval ? "waiting_approval" : "queued",
    createdAt: new Date().toISOString(),
  };
  state.tasks.unshift(task);
  state.activity.unshift({
    id: crypto.randomUUID(),
    label: input.requiresApproval ? "Approval requested" : "Task queued",
    detail: input.title,
    time: "Now",
    tone: input.requiresApproval ? "warning" : "info",
  });
  return task;
}

export function updateDemoAgent(id: string, enabled: boolean): AgentSummary | null {
  const agent = state.agents.find((candidate) => candidate.id === id);
  if (!agent || id === "henry") return null;
  agent.enabled = enabled;
  agent.status = enabled ? "online" : "paused";
  agent.currentTask = enabled ? "Standing by" : "Disabled by operator";
  return structuredClone(agent);
}

export function runDemoAgent(id: string): AgentSummary | null {
  const agent = state.agents.find((candidate) => candidate.id === id);
  if (!agent || !agent.enabled) return null;
  agent.status = "working";
  agent.currentTask = "Manual health run queued";
  agent.lastRun = "Now";
  createDemoTask({ title: `Manual run: ${agent.name}`, agent: agent.name, priority: "normal", requiresApproval: false });
  return structuredClone(agent);
}

export function updateDemoWorker(id: string, action: "start" | "pause" | "stop"): WorkerSummary | null {
  const worker = state.workers.find((candidate) => candidate.id === id);
  if (!worker) return null;
  worker.status = action === "start" ? "online" : action === "pause" ? "paused" : "offline";
  worker.currentTask = action === "start" ? "Standing by" : action === "pause" ? "Paused by operator" : "Stopped by operator";
  return structuredClone(worker);
}

export function heartbeatDemoWorker(id: string, input: { currentTask?: string; cpu?: number | null; gpu?: number | null; ram?: number | null }): WorkerSummary | null {
  const worker = state.workers.find((candidate) => candidate.id === id);
  if (!worker) return null;
  worker.lastHeartbeat = "Now";
  worker.status = input.currentTask ? "busy" : "online";
  worker.currentTask = input.currentTask || "Standing by";
  worker.cpu = input.cpu ?? worker.cpu;
  worker.gpu = input.gpu ?? worker.gpu;
  worker.ram = input.ram ?? worker.ram;
  return structuredClone(worker);
}
