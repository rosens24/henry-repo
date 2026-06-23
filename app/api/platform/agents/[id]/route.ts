import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authorizePlatformRequest } from "@/lib/security/api-access";
import { runDemoAgent, updateDemoAgent } from "@/lib/platform/store";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("toggle"), enabled: z.boolean() }),
  z.object({ action: z.literal("run") }),
]);

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const access = authorizePlatformRequest(request, { write: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid agent action." }, { status: 400 });

  const { id } = await context.params;
  const agent = parsed.data.action === "run" ? runDemoAgent(id) : updateDemoAgent(id, parsed.data.enabled);
  if (!agent) return NextResponse.json({ error: "Agent not found, disabled, or protected." }, { status: 409 });
  return NextResponse.json({ agent, mode: access.actor.demo ? "demo" : "live" });
}

