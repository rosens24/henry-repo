import type { z } from "zod";
import type { createLeadSchema } from "@/lib/lead-engine/schemas";

const highValueIndustries = new Set([
  "Plumbing",
  "HVAC",
  "Roofing",
  "Electricians",
  "Pest Control",
  "Garage Door Repair",
  "Tree Services",
  "Law Firms",
  "Dentists",
  "Med Spas",
  "General Contractors",
]);

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function scoreLead(lead: z.infer<typeof createLeadSchema>) {
  let score = 20;

  if (lead.websiteStatus === "no_website") score += 35;
  if (["broken_website", "outdated_website", "slow_website", "mobile_bad"].includes(lead.websiteStatus)) score += 25;
  if (lead.phone && normalizePhone(lead.phone).length >= 10) score += 15;
  if (lead.industryName && highValueIndustries.has(lead.industryName)) score += 15;
  if (lead.city && lead.state) score += 5;
  if (lead.lastVerifiedAt) score += 10;
  if (lead.websiteStatus === "good_website") score -= 20;

  return Math.max(0, Math.min(100, score));
}
