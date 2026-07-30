import { NextRequest, NextResponse } from "next/server";
import { getLeadActor, requireLeadRole } from "@/lib/lead-engine/security";
import { ensureOperatingSchema } from "@/lib/operating-system/db";
import {
  createGoal,
  createTask,
  generateMorningReview,
  listOperatingSummary,
  saveDailyCheckin,
  seedDevelopmentOperatingData,
  updateTaskStatus,
} from "@/lib/operating-system/repository";
import { createGoalSchema, createTaskSchema, dailyCheckinSchema, updateTaskSchema } from "@/lib/operating-system/types";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET(request: NextRequest) {
  return handleOperatingSystem(request, async () => {
    const actor = getLeadActor(request);
    requireLeadRole(actor, "viewer");
    await ensureOperatingSchema();

    const rate = checkRateLimit(`ops:get:${actor.organizationId}`, 80, 60_000);
    if (!rate.allowed) return tooManyRequests();

    return NextResponse.json(await listOperatingSummary(actor));
  });
}

export async function POST(request: NextRequest) {
  return handleOperatingSystem(request, async () => {
    const actor = getLeadActor(request);
    requireLeadRole(actor, "caller");
    await ensureOperatingSchema();

    const body = await request.json();
    const action = String(body.action || "");
    const rate = checkRateLimit(`ops:post:${actor.organizationId}:${action}`, 50, 60_000);
    if (!rate.allowed) return tooManyRequests();

    if (action === "createGoal") {
      requireLeadRole(actor, "admin");
      return NextResponse.json({ goal: await createGoal(actor, createGoalSchema.parse(body.goal)) }, { status: 201 });
    }

    if (action === "createTask") {
      return NextResponse.json({ task: await createTask(actor, createTaskSchema.parse(body.task)) }, { status: 201 });
    }

    if (action === "updateTaskStatus") {
      return NextResponse.json({ task: await updateTaskStatus(actor, updateTaskSchema.parse(body.task)) });
    }

    if (action === "dailyCheckin") {
      return NextResponse.json({ checkin: await saveDailyCheckin(actor, dailyCheckinSchema.parse(body.checkin)) }, { status: 201 });
    }

    if (action === "generateMorningReview") {
      return NextResponse.json({ morningReview: await generateMorningReview(actor, body.reviewDate) }, { status: 201 });
    }

    if (action === "seedDevelopment") {
      requireLeadRole(actor, "owner");
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Development seed data is disabled in production." }, { status: 403 });
      }
      return NextResponse.json(await seedDevelopmentOperatingData(actor), { status: 201 });
    }

    return NextResponse.json({ error: "Unknown operating-system action." }, { status: 400 });
  });
}

async function handleOperatingSystem(_request: NextRequest, action: () => Promise<NextResponse>) {
  try {
    const response = await action();
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 500;
    const message = error instanceof Error ? error.message : "LEO operating-system request failed.";
    return NextResponse.json(
      { error: message },
      {
        status: Number.isFinite(status) ? status : 500,
        headers: { "Cache-Control": "no-store, max-age=0" },
      },
    );
  }
}

function tooManyRequests() {
  return NextResponse.json({ error: "Too many LEO operating-system requests. Slow down and try again." }, { status: 429 });
}
