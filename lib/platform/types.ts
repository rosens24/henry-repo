export type AgentSummary = {
  id: string;
  name: string;
  role: string;
  status: "online" | "working" | "paused" | "offline" | "error";
  currentTask: string;
  lastRun: string;
  successRate: number;
  failures: number;
  tools: string[];
  enabled: boolean;
};

export type WorkerSummary = {
  id: string;
  name: string;
  machine: string;
  status: "online" | "busy" | "paused" | "offline";
  queue: string;
  currentTask: string;
  completed: number;
  failed: number;
  lastHeartbeat: string;
  cpu: number | null;
  gpu: number | null;
  ram: number | null;
};

export type TaskSummary = {
  id: string;
  title: string;
  agent: string;
  status: "queued" | "running" | "waiting_approval" | "completed" | "failed";
  priority: "low" | "normal" | "high" | "critical";
  createdAt: string;
};

export type LeadSummary = {
  id: string;
  businessName: string;
  phone: string;
  city: string;
  state: string;
  industry: string;
  websiteStatus: "found" | "not_found" | "needs_review";
  websiteUrl?: string;
  stage: string;
  confidence: number;
  source: string;
  completed: boolean;
};

export type PlatformSnapshot = {
  mode: "demo" | "live";
  generatedAt: string;
  objective: string;
  metrics: Array<{ label: string; value: string; delta: string; tone: "positive" | "warning" | "neutral" }>;
  agents: AgentSummary[];
  workers: WorkerSummary[];
  tasks: TaskSummary[];
  leads: LeadSummary[];
  activity: Array<{ id: string; label: string; detail: string; time: string; tone: "success" | "warning" | "info" }>;
  connectors: Array<{ name: string; category: string; status: "demo" | "ready" | "offline"; approvalRequired: boolean }>;
};

