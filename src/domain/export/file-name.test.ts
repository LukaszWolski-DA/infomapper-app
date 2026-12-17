import { describe, expect, it } from "vitest";
import { modelExportName } from "./file-name";

describe("the model export's file name (D-S7)", () => {
  it("names the workspace, the state and the day", () => {
    expect(modelExportName("Retail Co – DWH", null, "2026-12-17", "yaml")).toBe("retail-co-dwh-model-live-2026-12-17.yaml");
    expect(modelExportName("Example – Bike rental", "Stage 1 sign-off", "2026-12-08", "json")).toBe("example-bike-rental-model-stage-1-sign-off-2026-12-08.json");
    expect(modelExportName("Zażółć", "Übergabe", "2026-12-17", "yaml")).toBe("zazolc-model-ubergabe-2026-12-17.yaml");
  });
});
