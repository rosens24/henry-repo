import { getLeadEngineDb } from "@/lib/lead-engine/db";
import { duplicateFingerprint, parseLeadCsv, toCsvRow } from "@/lib/lead-engine/csv";
import { normalizePhone, scoreLead } from "@/lib/lead-engine/scoring";
import type { LeadActor } from "@/lib/lead-engine/security";
import type { createBatchSchema, createLeadSchema, leadFiltersSchema, updateLeadSchema } from "@/lib/lead-engine/schemas";
import type { z } from "zod";

type CreateLeadInput = z.infer<typeof createLeadSchema>;
type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
type LeadFilters = z.infer<typeof leadFiltersSchema>;
type CreateBatchInput = z.infer<typeof createBatchSchema>;

export async function listIndustries() {
  const db = getLeadEngineDb();
  const result = await db.query("SELECT id, name, category FROM industries ORDER BY name ASC");
  return result.rows;
}

export async function listLeadBatches(actor: LeadActor) {
  const db = getLeadEngineDb();
  const result = await db.query(
    `
      SELECT lb.id, lb.state, lb.city, lb.source, lb.source_url, lb.total_imported, lb.created_at, i.name AS industry
      FROM lead_batches lb
      LEFT JOIN industries i ON i.id = lb.industry_id
      WHERE lb.organization_id = $1
      ORDER BY lb.created_at DESC
      LIMIT 100
    `,
    [actor.organizationId],
  );
  return result.rows;
}

export async function createLeadBatch(actor: LeadActor, input: CreateBatchInput) {
  const db = getLeadEngineDb();
  const result = await db.query(
    `
      INSERT INTO lead_batches (organization_id, state, city, industry_id, source, source_url, imported_by_user_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `,
    [actor.organizationId, input.state.toUpperCase(), input.city || null, input.industryId || null, input.source, input.sourceUrl || null, actor.userId],
  );
  await audit(actor, "lead_batch.create", "lead_batch", result.rows[0].id, { source: input.source });
  return result.rows[0];
}

export async function listLeads(actor: LeadActor, filters: LeadFilters) {
  const db = getLeadEngineDb();
  const clauses = ["bl.organization_id = $1", "bl.deleted_at IS NULL"];
  const values: unknown[] = [actor.organizationId];

  addClause(clauses, values, "bl.state = $", filters.state?.toUpperCase());
  addClause(clauses, values, "bl.city ILIKE $", filters.city ? `%${filters.city}%` : undefined);
  addClause(clauses, values, "bl.zip = $", filters.zip);
  addClause(clauses, values, "bl.industry_id = $", filters.industryId);
  addClause(clauses, values, "bl.website_status = $", filters.websiteStatus);
  addClause(clauses, values, "bl.call_status = $", filters.callStatus);
  addClause(clauses, values, "bl.source ILIKE $", filters.source ? `%${filters.source}%` : undefined);
  addClause(clauses, values, "bl.assigned_to_user_id = $", filters.assignedToUserId);

  if (filters.followUpDue) {
    clauses.push("bl.follow_up_at IS NOT NULL AND bl.follow_up_at <= now()");
  }

  values.push(filters.limit);

  const result = await db.query(
    `
      SELECT
        bl.*,
        i.name AS industry_name,
        u.name AS assigned_to_name
      FROM business_leads bl
      LEFT JOIN industries i ON i.id = bl.industry_id
      LEFT JOIN users u ON u.id = bl.assigned_to_user_id
      WHERE ${clauses.join(" AND ")}
      ORDER BY bl.follow_up_at ASC NULLS LAST, bl.lead_score DESC, bl.created_at DESC
      LIMIT $${values.length}
    `,
    values,
  );

  const counters = await getCounters(actor);
  return { leads: result.rows.map(mapLeadRow), counters };
}

export async function createLead(actor: LeadActor, input: CreateLeadInput) {
  const db = getLeadEngineDb();
  const industryId = input.industryId || (input.industryName ? await findIndustryId(input.industryName) : null);
  const normalizedPhone = normalizePhone(input.phone);
  const fingerprint = duplicateFingerprint(input.businessName, input.phone, input.address, input.source);
  const leadScore = scoreLead(input);

  const result = await db.query(
    `
      INSERT INTO business_leads (
        organization_id, business_name, phone, normalized_phone, email, website_url, website_status,
        has_website, industry_id, state, city, zip, address, source, source_url, last_verified_at,
        lead_score, duplicate_fingerprint
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      ON CONFLICT (organization_id, duplicate_fingerprint)
      DO UPDATE SET updated_at = now()
      RETURNING *
    `,
    [
      actor.organizationId,
      input.businessName,
      input.phone || null,
      normalizedPhone || null,
      input.email || null,
      input.websiteUrl || null,
      input.websiteStatus,
      input.websiteStatus !== "no_website" && Boolean(input.websiteUrl),
      industryId,
      input.state.toUpperCase(),
      input.city,
      input.zip || null,
      input.address || null,
      input.source,
      input.sourceUrl || null,
      input.lastVerifiedAt || null,
      leadScore,
      fingerprint,
    ],
  );

  if (input.notes) {
    await addLeadNote(actor, result.rows[0].id, input.notes);
  }

  await audit(actor, "lead.create", "business_lead", result.rows[0].id, { source: input.source });
  return result.rows[0];
}

export async function updateLead(actor: LeadActor, input: UpdateLeadInput) {
  const db = getLeadEngineDb();
  const allowed = [
    ["website_status", input.websiteStatus],
    ["call_status", input.callStatus],
    ["assigned_to_user_id", input.assignedToUserId],
    ["called", input.called],
    ["interested", input.interested],
    ["follow_up", input.followUp],
    ["follow_up_at", input.followUpAt],
    ["follow_up_reason", input.followUpReason],
    ["do_not_call", input.doNotCall],
    ["opt_out_reason", input.optOutReason],
    ["restricted_calling_notes", input.restrictedCallingNotes],
    ["quoted_price", input.quotedPrice],
    ["deposit_paid", input.depositPaid],
    ["monthly_hosting_price", input.monthlyHostingPrice],
    ["estimated_client_value", input.estimatedClientValue],
    ["converted_project_id", input.convertedProjectId],
  ].filter(([, value]) => value !== undefined);

  if (allowed.length === 0) {
    throw Object.assign(new Error("No update fields supplied."), { status: 400 });
  }

  const assignments = allowed.map(([field], index) => `${field} = $${index + 3}`);
  const values = [actor.organizationId, input.id, ...allowed.map(([, value]) => value)];
  const result = await db.query(
    `
      UPDATE business_leads
      SET ${assignments.join(", ")}, updated_at = now()
      WHERE organization_id = $1 AND id = $2 AND deleted_at IS NULL
      RETURNING *
    `,
    values,
  );

  await audit(actor, "lead.update", "business_lead", input.id, { fields: allowed.map(([field]) => field) });
  return result.rows[0];
}

export async function addLeadNote(actor: LeadActor, leadId: string, note: string) {
  const db = getLeadEngineDb();
  const result = await db.query(
    `
      INSERT INTO lead_notes (organization_id, lead_id, user_id, note)
      SELECT $1, bl.id, $2, $3
      FROM business_leads bl
      WHERE bl.organization_id = $1 AND bl.id = $4 AND bl.deleted_at IS NULL
      RETURNING *
    `,
    [actor.organizationId, actor.userId, note, leadId],
  );
  await audit(actor, "lead_note.create", "lead_note", result.rows[0]?.id, { leadId });
  return result.rows[0];
}

export async function listLeadNotes(actor: LeadActor, leadId: string) {
  const db = getLeadEngineDb();
  const result = await db.query(
    `
      SELECT ln.id, ln.note, ln.created_at, u.name AS user_name
      FROM lead_notes ln
      LEFT JOIN users u ON u.id = ln.user_id
      WHERE ln.organization_id = $1 AND ln.lead_id = $2 AND ln.deleted_at IS NULL
      ORDER BY ln.created_at DESC
      LIMIT 100
    `,
    [actor.organizationId, leadId],
  );
  return result.rows;
}

export async function previewImport(csv: string) {
  const parsed = parseLeadCsv(csv);
  return {
    validCount: parsed.validRows.length,
    errorCount: parsed.errors.length,
    duplicateCount: parsed.duplicates.length,
    errors: parsed.errors.slice(0, 50),
    duplicates: parsed.duplicates.slice(0, 50),
  };
}

export async function importCsv(actor: LeadActor, csv: string) {
  const parsed = parseLeadCsv(csv);
  if (parsed.errors.length > 0) {
    throw Object.assign(new Error("CSV has validation errors."), { status: 400, details: parsed.errors });
  }

  let imported = 0;
  for (const row of parsed.validRows) {
    await createLead(actor, row);
    imported += 1;
  }

  await audit(actor, "lead_import.create", "business_lead", null, { imported, duplicates: parsed.duplicates.length });
  return { imported, duplicates: parsed.duplicates.length };
}

export async function exportLeadsCsv(actor: LeadActor) {
  const { leads } = await listLeads(actor, { limit: 2_500 });
  await audit(actor, "lead_export.create", "business_lead", null, { count: leads.length });
  const header = [
    "exported_by",
    "exported_at",
    "business_name",
    "phone",
    "email",
    "website_url",
    "website_status",
    "industry",
    "state",
    "city",
    "zip",
    "address",
    "source",
    "source_url",
    "call_status",
    "do_not_call",
  ].join(",");
  const stamped = leads.map((lead) =>
    toCsvRow([
      actor.userId,
      new Date().toISOString(),
      String(lead.businessName ?? ""),
      String(lead.phone ?? ""),
      String(lead.email ?? ""),
      String(lead.websiteUrl ?? ""),
      String(lead.websiteStatus ?? ""),
      String(lead.industryName ?? ""),
      String(lead.state ?? ""),
      String(lead.city ?? ""),
      String(lead.zip ?? ""),
      String(lead.address ?? ""),
      String(lead.source ?? ""),
      String(lead.sourceUrl ?? ""),
      String(lead.callStatus ?? ""),
      Boolean(lead.doNotCall),
    ]),
  );
  return [header, ...stamped].join("\n");
}

export async function convertLeadToProject(actor: LeadActor, leadId: string) {
  const projectId = `gb-${leadId.slice(0, 8)}-${Date.now()}`;
  await updateLead(actor, { id: leadId, callStatus: "closed_won", convertedProjectId: projectId } as UpdateLeadInput);
  await audit(actor, "lead.convert_to_project", "business_lead", leadId, { projectId });
  return { projectId };
}

async function getCounters(actor: LeadActor) {
  const db = getLeadEngineDb();
  const result = await db.query(
    `
      SELECT
        COUNT(*)::int AS total_leads,
        COUNT(*) FILTER (WHERE website_status = 'no_website')::int AS no_website,
        COUNT(*) FILTER (WHERE website_status IN ('broken_website', 'outdated_website', 'slow_website', 'mobile_bad'))::int AS weak_website,
        COUNT(*) FILTER (WHERE called = true)::int AS called,
        COUNT(*) FILTER (WHERE interested = true)::int AS interested,
        COUNT(*) FILTER (WHERE follow_up = true AND (follow_up_at IS NULL OR follow_up_at <= now()))::int AS follow_ups_due,
        COUNT(*) FILTER (WHERE call_status = 'closed_won')::int AS closed_won,
        COUNT(*) FILTER (WHERE do_not_call = true)::int AS do_not_call
      FROM business_leads
      WHERE organization_id = $1 AND deleted_at IS NULL
    `,
    [actor.organizationId],
  );
  return result.rows[0];
}

async function findIndustryId(name: string) {
  const db = getLeadEngineDb();
  const result = await db.query("SELECT id FROM industries WHERE lower(name) = lower($1) LIMIT 1", [name]);
  return result.rows[0]?.id ?? null;
}

async function audit(actor: LeadActor, action: string, entityType: string, entityId: string | null, metadata: Record<string, unknown>) {
  const db = getLeadEngineDb();
  await db.query(
    `
      INSERT INTO audit_logs (organization_id, user_id, action, entity_type, entity_id, metadata)
      VALUES ($1, $2, $3, $4, $5, $6)
    `,
    [actor.organizationId, actor.userId, action, entityType, entityId, metadata],
  );
}

function addClause(clauses: string[], values: unknown[], sqlPrefix: string, value: unknown) {
  if (value === undefined || value === null || value === "") return;
  values.push(value);
  clauses.push(`${sqlPrefix}${values.length}`);
}

function mapLeadRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    businessName: row.business_name,
    phone: row.phone,
    email: row.email,
    websiteUrl: row.website_url,
    websiteStatus: row.website_status,
    industryId: row.industry_id,
    industryName: row.industry_name,
    state: row.state,
    city: row.city,
    zip: row.zip,
    address: row.address,
    source: row.source,
    sourceUrl: row.source_url,
    lastVerifiedAt: row.last_verified_at,
    leadScore: row.lead_score,
    callStatus: row.call_status,
    assignedToUserId: row.assigned_to_user_id,
    assignedToName: row.assigned_to_name,
    called: row.called,
    interested: row.interested,
    followUp: row.follow_up,
    followUpAt: row.follow_up_at,
    followUpReason: row.follow_up_reason,
    doNotCall: row.do_not_call,
    consentStatus: row.consent_status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
