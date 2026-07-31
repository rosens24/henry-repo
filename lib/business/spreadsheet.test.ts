import { describe, expect, it } from "vitest";
import { defaultBusinessData } from "./business-data";
import { exportBusinessDataWorkbook, importBusinessDataWorkbook } from "./spreadsheet";

describe("business spreadsheet imports", () => {
  it("recognizes Summary, Profile, and Weekly Goals in a LEO workbook", async () => {
    const workbook = await exportBusinessDataWorkbook(defaultBusinessData);
    const imported = await importBusinessDataWorkbook(workbook, defaultBusinessData);

    expect(imported.summary).toMatchObject({
      summary: 1,
      profile: 1,
      weeklyGoals: 3,
    });
    expect(Object.values(imported.summary).reduce((total, count) => total + count, 0)).toBe(5);
  });

  it("preserves current data while mapping imported workbook values", async () => {
    const source = {
      ...defaultBusinessData,
      revenue: 1250,
      personalProfile: { ...defaultBusinessData.personalProfile, currentWeightLb: 184 },
    };
    const workbook = await exportBusinessDataWorkbook(source);
    const imported = await importBusinessDataWorkbook(workbook, defaultBusinessData);

    expect(imported.data.revenue).toBe(1250);
    expect(imported.data.personalProfile.currentWeightLb).toBe(184);
  });
});
