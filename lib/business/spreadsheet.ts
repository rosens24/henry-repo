import ExcelJS from "exceljs";
import { defaultBusinessData, type BusinessData, type WeeklyRevenueSystem } from "./business-data";

type Row = Record<string, unknown>;

export type ImportSummary = {
  summary: number;
  profile: number;
  cleanzCrm: number;
  cleanzCleanerLeads: number;
  cedarNeckDeals: number;
  healthCheckIns: number;
  learningMemory: number;
  weeklyGoals: number;
};

export async function exportBusinessDataWorkbook(data: BusinessData) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LEO";
  workbook.created = new Date();

  appendSheet(workbook, "Summary", [{
    revenue: data.revenue,
    newBookings: data.newBookings,
    missedCalls: data.missedCalls,
    activeCleaners: data.activeCleaners,
    upcomingJobs: data.upcomingJobs,
    newLeads: data.newLeads,
    openCustomerIssues: data.openCustomerIssues,
    updatedAt: data.updatedAt,
  }]);
  appendSheet(workbook, "Profile", [data.personalProfile]);
  appendSheet(workbook, "Weekly Goals", data.weeklyRevenuePlan.systems.map((system) => ({
    weekStart: data.weeklyRevenuePlan.weekStart,
    planWeeklyRevenueTarget: data.weeklyRevenuePlan.weeklyRevenueTarget,
    reviewNotes: data.weeklyRevenuePlan.reviewNotes,
    ...system,
  })));
  appendSheet(workbook, "Cleaning Partners", data.cleanzCrm);
  appendSheet(workbook, "Cleaner Leads", data.cleanzCleanerLeads);
  appendSheet(workbook, "Real Estate", data.cedarNeckDeals);
  appendSheet(workbook, "Health Checkins", data.healthCheckIns);
  appendSheet(workbook, "Memory", data.learningMemory);

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export async function importBusinessDataWorkbook(buffer: Buffer, existing: BusinessData) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

  return importWorkbookRows(workbook, existing);
}

function importWorkbookRows(workbook: ExcelJS.Workbook, existing: BusinessData) {
  const now = new Date().toISOString();
  const next: BusinessData = {
    ...existing,
    cleanzCrm: [...existing.cleanzCrm],
    cleanzCleanerLeads: [...existing.cleanzCleanerLeads],
    cedarNeckDeals: [...existing.cedarNeckDeals],
    healthCheckIns: [...existing.healthCheckIns],
    learningMemory: [...existing.learningMemory],
    weeklyRevenuePlan: {
      ...existing.weeklyRevenuePlan,
      systems: existing.weeklyRevenuePlan.systems.map((system) => ({ ...system })),
    },
  };
  const summary: ImportSummary = {
    summary: 0,
    profile: 0,
    cleanzCrm: 0,
    cleanzCleanerLeads: 0,
    cedarNeckDeals: 0,
    healthCheckIns: 0,
    learningMemory: 0,
    weeklyGoals: 0,
  };

  for (const row of readRows(workbook, "Profile")) {
    next.personalProfile = {
      ...next.personalProfile,
      heightInches: numberCell(row, "heightInches", next.personalProfile.heightInches),
      currentWeightLb: numberCell(row, "currentWeightLb", next.personalProfile.currentWeightLb),
      targetWeightLb: numberCell(row, "targetWeightLb", next.personalProfile.targetWeightLb),
      targetDate: textCell(row, "targetDate") || next.personalProfile.targetDate,
      dailyProteinGoalG: numberCell(row, "dailyProteinGoalG", next.personalProfile.dailyProteinGoalG),
      dailyStepGoal: numberCell(row, "dailyStepGoal", next.personalProfile.dailyStepGoal),
      notes: textCell(row, "notes") || next.personalProfile.notes,
    };
    summary.profile += 1;
  }

  for (const row of readRows(workbook, "Summary")) {
    next.revenue = numberCell(row, "revenue", next.revenue);
    next.newBookings = numberCell(row, "newBookings", next.newBookings);
    next.missedCalls = numberCell(row, "missedCalls", next.missedCalls);
    next.activeCleaners = numberCell(row, "activeCleaners", next.activeCleaners);
    next.upcomingJobs = numberCell(row, "upcomingJobs", next.upcomingJobs);
    next.newLeads = numberCell(row, "newLeads", next.newLeads);
    next.openCustomerIssues = numberCell(row, "openCustomerIssues", next.openCustomerIssues);
    summary.summary += 1;
  }

  for (const row of readRows(workbook, "Cleaning Partners")) {
    next.cleanzCrm.push({
      id: textCell(row, "id") || crypto.randomUUID(),
      companyName: textCell(row, "companyName") || textCell(row, "company") || textCell(row, "businessName"),
      contactName: textCell(row, "contactName") || textCell(row, "contact"),
      phone: textCell(row, "phone"),
      email: textCell(row, "email"),
      website: textCell(row, "website"),
      status: cleanzStatus(textCell(row, "status")),
      notes: textCell(row, "notes"),
      nextStep: textCell(row, "nextStep") || "Call and qualify cleaning needs.",
      createdAt: textCell(row, "createdAt") || now,
      updatedAt: now,
    });
    summary.cleanzCrm += 1;
  }

  for (const row of readRows(workbook, "Cleaner Leads")) {
    next.cleanzCleanerLeads.push({
      id: textCell(row, "id") || crypto.randomUUID(),
      fullName: textCell(row, "fullName") || textCell(row, "name") || textCell(row, "lead"),
      phone: textCell(row, "phone"),
      email: textCell(row, "email"),
      zipCode: textCell(row, "zipCode") || textCell(row, "zip"),
      radiusMiles: numberCell(row, "radiusMiles", 15),
      source: cleanerLeadSource(textCell(row, "source")),
      status: cleanerLeadStatus(textCell(row, "status")),
      consentNotes: textCell(row, "consentNotes"),
      notes: textCell(row, "notes"),
      nextStep: textCell(row, "nextStep") || "Confirm availability, service area, cleaning experience, and permission to contact.",
      createdAt: textCell(row, "createdAt") || now,
      updatedAt: now,
    });
    summary.cleanzCleanerLeads += 1;
  }

  for (const row of readRows(workbook, "Real Estate")) {
    next.cedarNeckDeals.push({
      id: textCell(row, "id") || crypto.randomUUID(),
      propertyName: textCell(row, "propertyName") || textCell(row, "property"),
      address: textCell(row, "address"),
      dealType: textCell(row, "dealType") === "multifamily" ? "multifamily" : "single_family",
      source: textCell(row, "source"),
      status: dealStatus(textCell(row, "status")),
      askingPrice: numberCell(row, "askingPrice", 0),
      units: numberCell(row, "units", 1),
      notes: textCell(row, "notes"),
      nextStep: textCell(row, "nextStep") || "Research owner, property condition, rent upside, and motivation.",
      createdAt: textCell(row, "createdAt") || now,
      updatedAt: now,
    });
    summary.cedarNeckDeals += 1;
  }

  for (const row of readRows(workbook, "Health Checkins")) {
    next.healthCheckIns.push({
      id: textCell(row, "id") || crypto.randomUUID(),
      date: textCell(row, "date") || now.slice(0, 10),
      weightLb: numberCell(row, "weightLb", 0),
      calories: numberCell(row, "calories", 0),
      proteinG: numberCell(row, "proteinG", 0),
      steps: numberCell(row, "steps", 0),
      workout: textCell(row, "workout"),
      sleepHours: numberCell(row, "sleepHours", 0),
      notes: textCell(row, "notes"),
      createdAt: textCell(row, "createdAt") || now,
    });
    summary.healthCheckIns += 1;
  }

  for (const row of readRows(workbook, "Memory")) {
    next.learningMemory.push({
      id: textCell(row, "id") || crypto.randomUUID(),
      question: textCell(row, "question"),
      answer: textCell(row, "answer"),
      category: learningCategory(textCell(row, "category")),
      createdAt: textCell(row, "createdAt") || now,
    });
    summary.learningMemory += 1;
  }

  const weeklyRows = readRows(workbook, "Weekly Goals");
  if (weeklyRows.length) {
    const first = weeklyRows[0];
    next.weeklyRevenuePlan = {
      ...next.weeklyRevenuePlan,
      weekStart: textCell(first, "weekStart") || next.weeklyRevenuePlan.weekStart,
      weeklyRevenueTarget: numberCell(first, "planWeeklyRevenueTarget", next.weeklyRevenuePlan.weeklyRevenueTarget),
      reviewNotes: textCell(first, "reviewNotes") || next.weeklyRevenuePlan.reviewNotes,
      systems: next.weeklyRevenuePlan.systems.map((system) => {
        const row = weeklyRows.find((candidate) => weeklySystemId(textCell(candidate, "id")) === system.id);
        return row ? mapWeeklySystem(row, system) : system;
      }),
    };
    summary.weeklyGoals = weeklyRows.length;
  }

  return { data: next, summary };
}

function appendSheet(workbook: ExcelJS.Workbook, name: string, rows: Row[]) {
  const worksheet = workbook.addWorksheet(name);
  const headers = Object.keys(rows[0] ?? {});
  worksheet.columns = headers.map((header) => ({ header, key: header, width: Math.max(14, header.length + 2) }));
  for (const row of rows) worksheet.addRow(row);
  worksheet.getRow(1).font = { bold: true };
}

function readRows(workbook: ExcelJS.Workbook, sheetName: string) {
  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) return [];
  const headers = worksheet.getRow(1).values as ExcelJS.CellValue[];
  const rows: Row[] = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const output: Row = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const header = headers[colNumber];
      if (!header) return;
      output[String(header)] = cell.value;
    });
    if (Object.values(output).some((value) => String(value ?? "").trim())) rows.push(output);
  });

  return rows;
}

function mapWeeklySystem(row: Row, fallback: WeeklyRevenueSystem): WeeklyRevenueSystem {
  return {
    id: fallback.id,
    name: textCell(row, "name") || fallback.name,
    weeklyRevenueTarget: numberCell(row, "weeklyRevenueTarget", fallback.weeklyRevenueTarget),
    completedActions: numberCell(row, "completedActions", fallback.completedActions),
    actionTarget: numberCell(row, "actionTarget", fallback.actionTarget),
    revenueBooked: numberCell(row, "revenueBooked", fallback.revenueBooked),
    nextAction: textCell(row, "nextAction") || fallback.nextAction,
  };
}

function textCell(row: Row, key: string) {
  const normalized = normalizeKey(key);
  const match = Object.entries(row).find(([candidate]) => normalizeKey(candidate) === normalized);
  const value = match?.[1];
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object" && "text" in value) return String(value.text).trim();

  return String(value).trim();
}

function numberCell(row: Row, key: string, fallback: number) {
  const parsed = Number(textCell(row, key));

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cleanzStatus(value: string) {
  return ["to_call", "called", "follow_up", "proposal", "won", "lost"].includes(value) ? value as BusinessData["cleanzCrm"][number]["status"] : "to_call";
}

function cleanerLeadSource(value: string) {
  return ["manual", "opt_in", "referral", "public_directory", "other"].includes(value) ? value as BusinessData["cleanzCleanerLeads"][number]["source"] : "manual";
}

function cleanerLeadStatus(value: string) {
  return ["new", "to_contact", "contacted", "screening", "interview", "active", "not_fit", "do_not_contact"].includes(value) ? value as BusinessData["cleanzCleanerLeads"][number]["status"] : "new";
}

function dealStatus(value: string) {
  return ["new", "researching", "contacted", "underwriting", "offer_ready", "submitted", "dead"].includes(value) ? value as BusinessData["cedarNeckDeals"][number]["status"] : "new";
}

function weeklySystemId(value: string) {
  return defaultBusinessData.weeklyRevenuePlan.systems.some((system) => system.id === value) ? value as WeeklyRevenueSystem["id"] : null;
}

function learningCategory(value: string) {
  return ["health", "business", "voice", "personal", "systems"].includes(value) ? value as BusinessData["learningMemory"][number]["category"] : "personal";
}
