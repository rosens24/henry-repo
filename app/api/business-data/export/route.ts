import { NextResponse } from "next/server";
import { getBusinessData } from "@/lib/business/data-store";
import { exportBusinessDataWorkbook } from "@/lib/business/spreadsheet";

export async function GET() {
  const data = await getBusinessData();
  const workbook = await exportBusinessDataWorkbook(data);
  const filename = `henry-data-${new Date().toISOString().slice(0, 10)}.xlsx`;

  const body = new Uint8Array(workbook);

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
