import { z } from "zod";
import { callStatuses, websiteStatuses } from "@/lib/lead-engine/constants";

export const leadRoleSchema = z.enum(["owner", "admin", "caller", "viewer"]);
export type LeadRole = z.infer<typeof leadRoleSchema>;

export const leadFiltersSchema = z.object({
  state: z.string().trim().max(2).optional(),
  city: z.string().trim().max(120).optional(),
  zip: z.string().trim().max(12).optional(),
  industryId: z.string().uuid().optional(),
  websiteStatus: z.enum(websiteStatuses).optional(),
  callStatus: z.enum(callStatuses).optional(),
  source: z.string().trim().max(120).optional(),
  followUpDue: z.coerce.boolean().optional(),
  assignedToUserId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(80),
});

export const createLeadSchema = z.object({
  businessName: z.string().trim().min(2).max(180),
  phone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().email().max(180).optional().or(z.literal("")).default(""),
  websiteUrl: z.string().trim().url().max(500).optional().or(z.literal("")).default(""),
  websiteStatus: z.enum(websiteStatuses).default("unknown"),
  industryId: z.string().uuid().optional(),
  industryName: z.string().trim().max(120).optional(),
  state: z.string().trim().min(2).max(2),
  city: z.string().trim().min(1).max(120),
  zip: z.string().trim().max(12).optional().default(""),
  address: z.string().trim().max(240).optional().default(""),
  source: z.string().trim().min(2).max(120),
  sourceUrl: z.string().trim().url().max(500).optional().or(z.literal("")).default(""),
  lastVerifiedAt: z.string().datetime().optional().or(z.literal("")).default(""),
  notes: z.string().trim().max(4_000).optional().default(""),
});

export const updateLeadSchema = z.object({
  id: z.string().uuid(),
  websiteStatus: z.enum(websiteStatuses).optional(),
  callStatus: z.enum(callStatuses).optional(),
  assignedToUserId: z.string().uuid().nullable().optional(),
  called: z.boolean().optional(),
  interested: z.boolean().optional(),
  followUp: z.boolean().optional(),
  followUpAt: z.string().datetime().nullable().optional(),
  followUpReason: z.string().trim().max(500).nullable().optional(),
  doNotCall: z.boolean().optional(),
  optOutReason: z.string().trim().max(500).nullable().optional(),
  restrictedCallingNotes: z.string().trim().max(1_000).nullable().optional(),
  quotedPrice: z.number().nonnegative().nullable().optional(),
  depositPaid: z.number().nonnegative().nullable().optional(),
  monthlyHostingPrice: z.number().nonnegative().nullable().optional(),
  estimatedClientValue: z.number().nonnegative().nullable().optional(),
  convertedProjectId: z.string().trim().max(120).nullable().optional(),
});

export const addNoteSchema = z.object({
  leadId: z.string().uuid(),
  note: z.string().trim().min(1).max(4_000),
});

export const importCsvSchema = z.object({
  csv: z.string().min(1).max(1_000_000),
  state: z.string().trim().min(2).max(2),
  city: z.string().trim().max(120).optional(),
  industryId: z.string().uuid().optional(),
  source: z.string().trim().min(2).max(120),
  sourceUrl: z.string().trim().url().max(500).optional().or(z.literal("")).default(""),
  commit: z.boolean().default(false),
});

export const createBatchSchema = z.object({
  state: z.string().trim().min(2).max(2),
  city: z.string().trim().max(120).optional(),
  industryId: z.string().uuid().optional(),
  source: z.string().trim().min(2).max(120),
  sourceUrl: z.string().trim().url().max(500).optional().or(z.literal("")).default(""),
});

export const convertLeadSchema = z.object({
  leadId: z.string().uuid(),
});
