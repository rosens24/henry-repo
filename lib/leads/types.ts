export const LEAD_SHEET_HEADERS = [
  "Business Name",
  "Phone",
  "Address",
  "City",
  "State",
  "Industry",
  "Website Status",
  "Website URL",
  "Notes",
  "Call Status",
  "Completed",
  "Last Contacted",
  "Source",
  "Timestamp",
  "Confidence Score",
  "Google Place ID",
  "Search Run ID",
] as const;

export type WebsiteStatus = "found" | "not_found" | "needs_review";

export type GoogleLead = {
  businessName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  industry: string;
  websiteStatus: WebsiteStatus;
  websiteUrl: string;
  notes: string;
  callStatus: string;
  completed: boolean;
  lastContacted: string;
  source: string;
  timestamp: string;
  confidenceScore: number;
  googlePlaceId: string;
  searchRunId: string;
};

export type LeadPipelineResult = {
  mode: "live" | "configuration_required";
  runId: string;
  leads: GoogleLead[];
  discovered: number;
  eligibleForSheet: number;
  appended: number;
  duplicatesSkipped: number;
  sheetUrl?: string;
  message: string;
};
