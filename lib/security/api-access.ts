import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";

export type ApiActor = {
  id: string;
  role: "owner" | "admin" | "operator" | "viewer";
  demo: boolean;
};

export function authorizePlatformRequest(request: NextRequest, options: { write?: boolean } = {}) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rateLimit = checkRateLimit(`platform:${forwardedFor}`, options.write ? 30 : 120, 60_000);

  if (!rateLimit.allowed) {
    return { ok: false as const, status: 429, error: "Rate limit exceeded. Retry after the current window." };
  }

  const demoMode = process.env.HENRY_DEMO_MODE !== "false";
  if (demoMode) {
    return { ok: true as const, actor: { id: "demo-owner", role: "owner", demo: true } satisfies ApiActor, rateLimit };
  }

  const configuredToken = process.env.HENRY_INTERNAL_API_TOKEN;
  const suppliedToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!configuredToken || !suppliedToken || !safeEqual(configuredToken, suppliedToken)) {
    return { ok: false as const, status: 401, error: "Authentication required." };
  }

  return { ok: true as const, actor: { id: "internal-owner", role: "owner", demo: false } satisfies ApiActor, rateLimit };
}

function safeEqual(left: string, right: string) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

