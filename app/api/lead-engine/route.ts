import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { ensureLeadEngineSchema } from "@/lib/lead-engine/db";
import {
  addLeadNote,
  convertLeadToProject,
  createLead,
  createLeadBatch,
  exportLeadsCsv,
  importCsv,
  listIndustries,
  listLeadBatches,
  listLeadNotes,
  listLeads,
  previewImport,
  updateLead,
} from "@/lib/lead-engine/repository";
import {
  addNoteSchema,
  convertLeadSchema,
  createBatchSchema,
  createLeadSchema,
  importCsvSchema,
  leadFiltersSchema,
  updateLeadSchema,
} from "@/lib/lead-engine/schemas";
import { getLeadActor, requireLeadRole, sanitizeNote } from "@/lib/lead-engine/security";

export async function GET(request: NextRequest) {
  return handleLeadEngine(request, async () => {
    const actor = getLeadActor(request);
    requireLeadRole(actor, "viewer");
    await ensureLeadEngineSchema();

    const action = request.nextUrl.searchParams.get("action") || "leads";
    const rate = checkRateLimit(`lead-engine:get:${actor.organizationId}`, 80, 60_000);
    if (!rate.allowed) return tooManyRequests();

    if (action === "industries") {
      return NextResponse.json({ industries: await listIndustries() });
    }

    if (action === "batches") {
      return NextResponse.json({ batches: await listLeadBatches(actor) });
    }

    if (action === "notes") {
      const leadId = request.nextUrl.searchParams.get("leadId");
      if (!leadId) return NextResponse.json({ error: "leadId is required" }, { status: 400 });
      return NextResponse.json({ notes: await listLeadNotes(actor, leadId) });
    }

    if (action === "export") {
      requireLeadRole(actor, "admin");
      const csv = await exportLeadsCsv(actor);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="lead-engine-${new Date().toISOString()}.csv"`,
        },
      });
    }

    const filters = leadFiltersSchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    return NextResponse.json(await listLeads(actor, filters));
  });
}

export async function POST(request: NextRequest) {
  return handleLeadEngine(request, async () => {
    const actor = getLeadActor(request);
    await ensureLeadEngineSchema();

    const body = await request.json();
    const action = String(body.action || "createLead");
    const rate = checkRateLimit(`lead-engine:post:${actor.organizationId}:${action}`, action.includes("import") ? 5 : 40, 60_000);
    if (!rate.allowed) return tooManyRequests();

    if (action === "createLead") {
      requireLeadRole(actor, "caller");
      return NextResponse.json({ lead: await createLead(actor, createLeadSchema.parse(body.lead)) }, { status: 201 });
    }

    if (action === "addNote") {
      requireLeadRole(actor, "caller");
      const parsed = addNoteSchema.parse(body);
      return NextResponse.json({ note: await addLeadNote(actor, parsed.leadId, sanitizeNote(parsed.note)) }, { status: 201 });
    }

    if (action === "createBatch") {
      requireLeadRole(actor, "admin");
      return NextResponse.json({ batch: await createLeadBatch(actor, createBatchSchema.parse(body.batch)) }, { status: 201 });
    }

    if (action === "previewImport") {
      requireLeadRole(actor, "admin");
      const parsed = importCsvSchema.parse({ ...body, commit: false });
      return NextResponse.json({ preview: await previewImport(parsed.csv) });
    }

    if (action === "importCsv") {
      requireLeadRole(actor, "admin");
      const parsed = importCsvSchema.parse({ ...body, commit: true });
      return NextResponse.json({ importResult: await importCsv(actor, parsed.csv) }, { status: 201 });
    }

    if (action === "convertLead") {
      requireLeadRole(actor, "admin");
      const parsed = convertLeadSchema.parse(body);
      return NextResponse.json({ project: await convertLeadToProject(actor, parsed.leadId) });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  });
}

export async function PATCH(request: NextRequest) {
  return handleLeadEngine(request, async () => {
    const actor = getLeadActor(request);
    requireLeadRole(actor, "caller");
    await ensureLeadEngineSchema();

    const rate = checkRateLimit(`lead-engine:patch:${actor.organizationId}`, 80, 60_000);
    if (!rate.allowed) return tooManyRequests();

    const body = await request.json();
    return NextResponse.json({ lead: await updateLead(actor, updateLeadSchema.parse(body)) });
  });
}

async function handleLeadEngine(_request: NextRequest, action: () => Promise<NextResponse>) {
  try {
    const response = await action();
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 500;
    const message = error instanceof Error ? error.message : "Lead Engine request failed.";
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
  return NextResponse.json({ error: "Too many Lead Engine requests. Slow down and try again." }, { status: 429 });
}
