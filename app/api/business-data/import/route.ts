import { NextResponse } from "next/server";
import { getBusinessData, saveBusinessData } from "@/lib/business/data-store";
import { importBusinessDataWorkbook } from "@/lib/business/spreadsheet";

const maxUploadBytes = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Upload an .xlsx workbook." }, { status: 400 });
  }

  if (file.size > maxUploadBytes) {
    return NextResponse.json({ error: "Spreadsheet is too large. Keep imports under 5 MB." }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const current = await getBusinessData();
  const imported = await importBusinessDataWorkbook(buffer, current);
  const saved = await saveBusinessData(imported.data);

  return NextResponse.json({ data: saved, summary: imported.summary });
}
