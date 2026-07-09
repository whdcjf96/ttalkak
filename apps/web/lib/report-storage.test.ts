import { describe, expect, it } from "vitest";
import type { TtalkakReport } from "@ttalkak/report-schema";
import { toStoredReport } from "./report-storage";

describe("toStoredReport", () => {
  it("creates a compact stored report record", () => {
    const report: TtalkakReport = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: { name: "demo", root: "/redacted/demo", detectedStacks: ["nextjs"] },
      commandResults: [],
      findings: [],
      decision: "pass"
    };

    expect(toStoredReport(report)).toEqual({
      id: "demo-2026-07-09T00:00:00.000Z",
      projectName: "demo",
      generatedAt: "2026-07-09T00:00:00.000Z",
      decision: "pass",
      findingCount: 0,
      report
    });
  });
});
