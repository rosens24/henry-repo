import { parse } from "csv-parse/sync";
import { csvTemplateHeaders, leadEngineLimits, websiteStatuses } from "@/lib/lead-engine/constants";
import { createLeadSchema } from "@/lib/lead-engine/schemas";
import { normalizePhone, scoreLead } from "@/lib/lead-engine/scoring";

export type CsvPreviewResult = {
  validRows: Array<ReturnType<typeof createLeadSchema.parse>>;
  errors: Array<{ row: number; message: string }>;
  duplicates: Array<{ row: number; fingerprint: string }>;
};

export function parseLeadCsv(csv: string): CsvPreviewResult {
  if (Buffer.byteLength(csv, "utf8") > leadEngineLimits.csvMaxBytes) {
    return { validRows: [], errors: [{ row: 0, message: "CSV exceeds 1 MB limit." }], duplicates: [] };
  }

  const records = parse(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  const headers = Object.keys(records[0] ?? {});
  const missing = csvTemplateHeaders.filter((header) => !headers.includes(header));
  if (missing.length > 0) {
    return { validRows: [], errors: [{ row: 0, message: `Missing headers: ${missing.join(", ")}` }], duplicates: [] };
  }

  if (records.length > leadEngineLimits.csvMaxRows) {
    return { validRows: [], errors: [{ row: 0, message: "CSV exceeds 1,000 row limit." }], duplicates: [] };
  }

  const seen = new Set<string>();
  const validRows: CsvPreviewResult["validRows"] = [];
  const errors: CsvPreviewResult["errors"] = [];
  const duplicates: CsvPreviewResult["duplicates"] = [];

  records.forEach((record, index) => {
    const row = index + 2;
    const dangerous = Object.values(record).find((value) => /^[=+\-@]/.test(value.trim()));
    if (dangerous) {
      errors.push({ row, message: "Potential CSV formula injection blocked." });
      return;
    }

    const parsed = createLeadSchema.safeParse({
      businessName: record.business_name,
      phone: record.phone,
      email: record.email,
      websiteUrl: record.website_url,
      websiteStatus: websiteStatuses.includes(record.website_status as never) ? record.website_status : "unknown",
      industryName: record.industry,
      state: record.state,
      city: record.city,
      zip: record.zip,
      address: record.address,
      source: record.source,
      sourceUrl: record.source_url,
      lastVerifiedAt: record.last_verified_at,
    });

    if (!parsed.success) {
      errors.push({ row, message: "Invalid row values." });
      return;
    }

    const fingerprint = duplicateFingerprint(parsed.data.businessName, parsed.data.phone, parsed.data.address, parsed.data.source);
    if (seen.has(fingerprint)) {
      duplicates.push({ row, fingerprint });
      return;
    }

    seen.add(fingerprint);
    validRows.push(parsed.data);
  });

  return { validRows, errors, duplicates };
}

export function duplicateFingerprint(businessName: string, phone: string, address: string, source: string) {
  return [
    businessName.toLowerCase().replace(/[^a-z0-9]/g, ""),
    normalizePhone(phone),
    address.toLowerCase().replace(/[^a-z0-9]/g, ""),
    source.toLowerCase().replace(/[^a-z0-9]/g, ""),
  ].join(":");
}

export function toCsvRow(values: Array<string | number | boolean | null | undefined>) {
  return values
    .map((value) => {
      const text = String(value ?? "");
      return `"${text.replaceAll('"', '""')}"`;
    })
    .join(",");
}

export { scoreLead };
