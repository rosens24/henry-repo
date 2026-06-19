import argon2 from "argon2";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import type { LeadRole } from "@/lib/lead-engine/schemas";

const roleRank: Record<LeadRole, number> = {
  viewer: 0,
  caller: 1,
  admin: 2,
  owner: 3,
};

export type LeadActor = {
  userId: string;
  organizationId: string;
  role: LeadRole;
};

export async function hashPassword(password: string) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19_456,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password);
}

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export function sanitizeNote(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export function canUseRole(actorRole: LeadRole, minimumRole: LeadRole) {
  return roleRank[actorRole] >= roleRank[minimumRole];
}

export function requireLeadRole(actor: LeadActor, minimumRole: LeadRole) {
  if (!canUseRole(actor.role, minimumRole)) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
}

export function getLeadActor(request: NextRequest): LeadActor {
  const configuredToken = process.env.LEAD_ENGINE_ACCESS_TOKEN;
  const providedToken = request.headers.get("x-lead-engine-token") ?? "";
  const isDevBypass = process.env.NODE_ENV !== "production" && process.env.LEAD_ENGINE_DEV_AUTH !== "false";

  if (configuredToken && providedToken !== configuredToken && !isDevBypass) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  if (!configuredToken && process.env.NODE_ENV === "production") {
    throw Object.assign(new Error("Lead Engine auth token is not configured."), { status: 503 });
  }

  return {
    userId: request.headers.get("x-lead-engine-user-id") || "00000000-0000-0000-0000-000000000001",
    organizationId:
      request.headers.get("x-lead-engine-organization-id") ||
      process.env.LEAD_ENGINE_DEFAULT_ORG_ID ||
      "00000000-0000-0000-0000-000000000001",
    role: (request.headers.get("x-lead-engine-role") as LeadRole | null) || "owner",
  };
}

export function maskForAudit(value: string | null | undefined) {
  if (!value) return "";
  if (value.length <= 4) return "****";
  return `${value.slice(0, 2)}****${value.slice(-2)}`;
}
