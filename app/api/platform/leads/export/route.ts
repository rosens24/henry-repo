import { type NextRequest, NextResponse } from "next/server";
import { authorizePlatformRequest } from "@/lib/security/api-access";
import { getPlatformSnapshot } from "@/lib/platform/store";

export async function GET(request: NextRequest) {
  const access = authorizePlatformRequest(request);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const rows = getPlatformSnapshot().leads;
  const headers = ["Business Name", "Phone", "City", "State", "Industry", "Website Status", "Website URL", "Stage", "Confidence", "Source", "Completed"];
  const csv = [headers, ...rows.map((lead) => [lead.businessName, lead.phone, lead.city, lead.state, lead.industry, lead.websiteStatus, lead.websiteUrl ?? "", lead.stage, lead.confidence, lead.source, lead.completed])]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="henry-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

function csvCell(value: unknown) {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}
