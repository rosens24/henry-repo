import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authorizePlatformRequest } from "@/lib/security/api-access";
import { createDemoTask, getPlatformSnapshot } from "@/lib/platform/store";
import { requiresApproval } from "@/lib/platform/task-policy";

const createTaskSchema = z.object({
  title: z.string().trim().min(3).max(500),
  agent: z.string().trim().min(2).max(80).default("HENRY IV"),
  priority: z.enum(["low", "normal", "high", "critical"]).default("normal"),
});

export async function GET(request: NextRequest) {
  const access = authorizePlatformRequest(request);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  return NextResponse.json({ tasks: getPlatformSnapshot().tasks });
}

export async function POST(request: NextRequest) {
  const access = authorizePlatformRequest(request, { write: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const parsed = createTaskSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task request.", issues: parsed.error.flatten() }, { status: 400 });
  }

  const approvalRequired = requiresApproval(parsed.data.title);
  const task = createDemoTask({ ...parsed.data, requiresApproval: approvalRequired });
  return NextResponse.json({ task, approvalRequired, mode: access.actor.demo ? "demo" : "live" }, { status: 201 });
}

