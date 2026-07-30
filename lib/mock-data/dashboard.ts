import type { JarvisMessage } from "@/lib/ai/types";

export type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
};

export type AlertItem = {
  id: string;
  title: string;
  detail: string;
  severity: "low" | "medium" | "high";
};

export const initialMessages: JarvisMessage[] = [
  {
    id: "leo-boot",
    role: "assistant",
    content:
      "Leo workspace initialized. Enter your business data, then I can summarize today, inspect cleaning partners, real estate, health, and approval-gated actions.",
    createdAt: new Date().toISOString(),
    source: "system",
  },
];

export const mockActivityFeed: ActivityItem[] = [];

export const mockAlerts: AlertItem[] = [];
