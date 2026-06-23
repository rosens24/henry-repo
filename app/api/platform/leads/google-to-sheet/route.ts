import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { runGoogleLeadPipeline } from "@/lib/leads/google-lead-pipeline";
import { authorizePlatformRequest } from "@/lib/security/api-access";

export const runtime = "nodejs";

const requestSchema = z.object({
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(40),
  industry: z.string().trim().min(2).max(100),
  limit: z.number().int().min(1).max(20).default(20),
  writeToSheet: z.boolean().default(true),
});

export async function POST(request: NextRequest) {
  const access = authorizePlatformRequest(request, { write: true });
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  try {
    const input = requestSchema.parse(await request.json());
    const result = await runGoogleLeadPipeline(input);
    return NextResponse.json(result, { status: result.mode === "configuration_required" ? 503 : 200 });
  } catch (error) {
    const message = error instanceof z.ZodError
      ? "Invalid search request. Check city, state, industry, and result limit."
      : error instanceof Error ? error.message : "The lead pipeline failed safely.";
    console.error("google-lead-pipeline", { actor: access.actor.id, outcome: "failed", message });
    return NextResponse.json({ error: message }, { status: error instanceof z.ZodError ? 400 : 502 });
  }
}
