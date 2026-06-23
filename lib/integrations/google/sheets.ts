import { createSign } from "node:crypto";
import { LEAD_SHEET_HEADERS, type GoogleLead } from "@/lib/leads/types";

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";

function base64url(value: string) {
  return Buffer.from(value).toString("base64url");
}

function quoteTab(tab: string) {
  return `'${tab.replaceAll("'", "''")}'`;
}

async function accessToken() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replaceAll("\\n", "\n");
  if (!email || !privateKey) throw new Error("Google Sheets service-account credentials are not configured.");
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(JSON.stringify({
    iss: email,
    scope: SHEETS_SCOPE,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(privateKey, "base64url")}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json() as { access_token?: string; error_description?: string };
  if (!response.ok || !payload.access_token) throw new Error(payload.error_description ?? "Google authentication failed.");
  return payload.access_token;
}

async function sheetsFetch(path: string, token: string, init?: RequestInit) {
  return fetch(`https://sheets.googleapis.com/v4/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(20_000),
  });
}

export async function appendLeadsToConfiguredSheet(leads: GoogleLead[]) {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const tab = process.env.GOOGLE_SHEET_TAB || "Leads";
  if (!spreadsheetId) throw new Error("GOOGLE_SHEET_ID is not configured.");
  const token = await accessToken();

  const metadataResponse = await sheetsFetch(`spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties`, token);
  const metadata = await metadataResponse.json() as { sheets?: Array<{ properties?: { title?: string } }>; error?: { message?: string } };
  if (!metadataResponse.ok) throw new Error(metadata.error?.message ?? "The configured spreadsheet is unavailable.");
  const titles = (metadata.sheets ?? []).map((sheet) => sheet.properties?.title).filter(Boolean);
  if (!titles.includes(tab)) throw new Error(`Sheet tab '${tab}' was not found. Available tabs: ${titles.join(", ")}.`);

  const range = `${quoteTab(tab)}!A1:Q5000`;
  const existingResponse = await sheetsFetch(`spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`, token);
  const existingPayload = await existingResponse.json() as { values?: string[][]; error?: { message?: string } };
  if (!existingResponse.ok) throw new Error(existingPayload.error?.message ?? "Could not read the target sheet.");
  const rows = existingPayload.values ?? [];
  const existingHeader = rows[0] ?? [];
  if (existingHeader.length > 0 && LEAD_SHEET_HEADERS.some((header, index) => existingHeader[index] !== header)) {
    throw new Error("The target tab has an incompatible header. Use an empty tab or the documented lead schema.");
  }

  if (existingHeader.length === 0) {
    const headerRange = `${quoteTab(tab)}!A1:Q1`;
    const headerResponse = await sheetsFetch(`spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`, token, {
      method: "PUT",
      body: JSON.stringify({ range: headerRange, majorDimension: "ROWS", values: [[...LEAD_SHEET_HEADERS]] }),
    });
    if (!headerResponse.ok) throw new Error("Could not initialize the lead-sheet header.");
  }

  const existingKeys = new Set(rows.slice(1).map((row) => row[15] || `${row[0]}|${row[1]}|${row[2]}`));
  const unique = leads.filter((lead) => {
    const key = lead.googlePlaceId || `${lead.businessName}|${lead.phone}|${lead.address}`;
    if (existingKeys.has(key)) return false;
    existingKeys.add(key);
    return true;
  });
  if (unique.length === 0) return { appended: 0, duplicatesSkipped: leads.length };

  const appendRange = `${quoteTab(tab)}!A:Q`;
  const appendResponse = await sheetsFetch(`spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, token, {
    method: "POST",
    body: JSON.stringify({ majorDimension: "ROWS", values: unique.map((lead) => [
      lead.businessName, lead.phone, lead.address, lead.city, lead.state, lead.industry,
      lead.websiteStatus, lead.websiteUrl, lead.notes, lead.callStatus, lead.completed,
      lead.lastContacted, lead.source, lead.timestamp, lead.confidenceScore,
      lead.googlePlaceId, lead.searchRunId,
    ]) }),
  });
  const appendPayload = await appendResponse.json() as { error?: { message?: string } };
  if (!appendResponse.ok) throw new Error(appendPayload.error?.message ?? "Could not append leads to Google Sheets.");
  return { appended: unique.length, duplicatesSkipped: leads.length - unique.length };
}
