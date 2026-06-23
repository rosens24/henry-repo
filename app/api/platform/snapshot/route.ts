import { NextResponse, type NextRequest } from "next/server";
import { authorizePlatformRequest } from "@/lib/security/api-access";
import { getPlatformSnapshot } from "@/lib/platform/store";

export async function GET(request: NextRequest) {
  const access = authorizePlatformRequest(request);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  return NextResponse.json(getPlatformSnapshot(), {
    headers: {
      "Cache-Control": "no-store",
      "X-RateLimit-Remaining": String(access.rateLimit.remaining),
    },
  });
}

