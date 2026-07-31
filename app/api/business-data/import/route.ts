import { NextResponse } from "next/server";
import { getBusinessData, saveBusinessData } from "@/lib/business/data-store";
import { importBusinessDataWorkbook } from "@/lib/business/spreadsheet";

const maxUploadBytes = 10 * 1024 * 1024;
const googleSheetsPattern = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const googleSheetsUrl = String(formData.get("googleSheetsUrl") ?? "").trim();
    const mode = formData.get("mode") === "preview" ? "preview" : "import";

    let buffer: Buffer;
    let source: "excel" | "google_sheets";

    if (file instanceof File && file.size > 0) {
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        return NextResponse.json({ error: "Use an Excel .xlsx workbook." }, { status: 400 });
      }
      if (file.size > maxUploadBytes) {
        return NextResponse.json({ error: "Spreadsheet is too large. Keep imports under 10 MB." }, { status: 413 });
      }
      buffer = Buffer.from(await file.arrayBuffer());
      source = "excel";
    } else if (googleSheetsUrl) {
      const match = googleSheetsUrl.match(googleSheetsPattern);
      if (!match) {
        return NextResponse.json({ error: "Paste a valid Google Sheets URL." }, { status: 400 });
      }
      const exportResponse = await fetch(`https://docs.google.com/spreadsheets/d/${match[1]}/export?format=xlsx`, {
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      if (!exportResponse.ok) {
        return NextResponse.json({ error: "Google Sheet could not be read. Set General access to Anyone with the link, then try again." }, { status: 400 });
      }
      const contentLength = Number(exportResponse.headers.get("content-length") ?? 0);
      if (contentLength > maxUploadBytes) {
        return NextResponse.json({ error: "Google Sheet is too large. Keep imports under 10 MB." }, { status: 413 });
      }
      buffer = Buffer.from(await exportResponse.arrayBuffer());
      if (buffer.byteLength > maxUploadBytes) {
        return NextResponse.json({ error: "Google Sheet is too large. Keep imports under 10 MB." }, { status: 413 });
      }
      source = "google_sheets";
    } else {
      return NextResponse.json({ error: "Upload an Excel workbook or paste a Google Sheets URL." }, { status: 400 });
    }

    const current = await getBusinessData();
    const imported = await importBusinessDataWorkbook(buffer, current);
    const totalRows = Object.values(imported.summary).reduce((total, value) => total + value, 0);

    if (totalRows === 0) {
      return NextResponse.json({ error: "No recognized rows were found. Use LEO's sheet names and headers shown on the Data Input screen." }, { status: 400 });
    }

    if (mode === "preview") {
      return NextResponse.json({ summary: imported.summary, totalRows, source, preview: true });
    }

    const saved = await saveBusinessData(imported.data);
    return NextResponse.json({ data: saved, summary: imported.summary, totalRows, source, preview: false });
  } catch (error) {
    const detail = error instanceof Error && error.name === "TimeoutError"
      ? "Google Sheets timed out. Try again in a moment."
      : "The spreadsheet could not be parsed. Export it as .xlsx and keep LEO's expected sheet names and headers.";
    return NextResponse.json({ error: detail }, { status: 400 });
  }
}
