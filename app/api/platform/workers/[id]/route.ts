import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authorizePlatformRequest } from "@/lib/security/api-access";
import { heartbeatDemoWorker, updateDemoWorker } from "@/lib/platform/store";

const workerActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["start", "pause", "stop"]) }),
  z.object({
    action: z.literal("heartbeat"),
    currentTask: z.string().trim().max(200).optional(),
    cpu: z.number().min(0).max(100).nullable().optional(),
    gpu: z.number().min(0).max(100).nullable().optional(),
    ram: z.number().min(0).max(100).nullable().optional(),
  }),
]);

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const access = authorizePlatformRequest(request, { write: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const parsed = workerActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid worker action." }, { status: 400 });
  const worker = parsed.data.action === "heartbeat"
    ? heartbeatDemoWorker((await context.params).id, parsed.data)
    : updateDemoWorker((await context.params).id, parsed.data.action);
  if (!worker) return NextResponse.json({ error: "Worker not found." }, { status: 404 });
  return NextResponse.json({ worker, mode: access.actor.demo ? "demo" : "live" });
}
