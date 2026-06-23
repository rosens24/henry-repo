import { searchGooglePlaces } from "@/lib/integrations/google/places";
import { appendLeadsToConfiguredSheet } from "@/lib/integrations/google/sheets";
import type { LeadPipelineResult } from "@/lib/leads/types";

export function googleLeadPipelineConfigured() {
  return Boolean(
    process.env.GOOGLE_PLACES_API_KEY &&
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY &&
    process.env.GOOGLE_SHEET_ID,
  );
}

export async function runGoogleLeadPipeline(input: {
  city: string;
  state: string;
  industry: string;
  limit: number;
  writeToSheet: boolean;
}): Promise<LeadPipelineResult> {
  const runId = `lead_${crypto.randomUUID()}`;
  if (!googleLeadPipelineConfigured()) {
    return {
      mode: "configuration_required", runId, leads: [], discovered: 0,
      eligibleForSheet: 0, appended: 0, duplicatesSkipped: 0,
      message: "Configure Google Places and Google Sheets credentials locally before running a live search.",
    };
  }

  const leads = await searchGooglePlaces({ ...input, runId });
  const eligible = leads.filter((lead) => lead.websiteStatus !== "found");
  const sync = input.writeToSheet
    ? await appendLeadsToConfiguredSheet(eligible)
    : { appended: 0, duplicatesSkipped: 0 };

  return {
    mode: "live", runId, leads, discovered: leads.length,
    eligibleForSheet: eligible.length, ...sync,
    sheetUrl: process.env.GOOGLE_SHEET_ID ? `https://docs.google.com/spreadsheets/d/${process.env.GOOGLE_SHEET_ID}` : undefined,
    message: input.writeToSheet
      ? `${sync.appended} verified candidate leads appended; ${sync.duplicatesSkipped} duplicates skipped.`
      : `${eligible.length} candidate leads found. Sheet write was disabled for this run.`,
  };
}
