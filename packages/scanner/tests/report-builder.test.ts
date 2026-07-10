import { describe, expect, it } from "vitest";
import type { Finding } from "@ttalkak/report-schema";
import { buildReport } from "../src/report-builder.js";
import type { ProjectContext } from "../src/types.js";

const context: ProjectContext = {
  root: "/redacted/project",
  projectName: "project",
  detectedStacks: ["nextjs"],
  files: []
};

function finding(path: string): Finding {
  return {
    ruleId: "common.secret.inline",
    severity: "blocker",
    confidence: "high",
    category: "secret",
    titleKo: "민감정보가 코드에 있습니다",
    summaryKo: "API 키가 발견되었습니다.",
    whyItMattersKo: "키가 노출되면 외부인이 사용할 수 있습니다.",
    possibleIncidentKo: "데이터가 노출될 수 있습니다.",
    files: [{ path, line: 12 }],
    evidence: "SECRET_KEY=[REDACTED]",
    fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
  };
}

describe("buildReport", () => {
  it("assigns deterministic distinct IDs to repeated findings", () => {
    const findings = [finding("src/a.ts"), finding("src/a.ts"), finding("src/b.ts")];

    const firstReport = buildReport(context, findings, []);
    const secondReport = buildReport(context, findings, []);
    const firstIds = firstReport.findings.map((item) => item.id);

    expect(firstIds).toEqual(secondReport.findings.map((item) => item.id));
    expect(firstIds.every((id): id is string => id !== undefined)).toBe(true);
    expect(new Set(firstIds).size).toBe(findings.length);
  });

  it("includes supplied scan metadata in a report", () => {
    const report = buildReport(context, [], [], {
      toolVersion: "0.1.0",
      durationMs: 42,
      filesScanned: 3,
      checks: [
        { name: "static-analysis", status: "passed", summary: "Static security rules completed." },
        {
          name: "vulnerability-audit",
          status: "not_requested",
          summary: "Dependency audit was not requested."
        }
      ]
    });

    expect(report.metadata).toEqual({
      toolVersion: "0.1.0",
      durationMs: 42,
      filesScanned: 3,
      checks: [
        { name: "static-analysis", status: "passed", summary: "Static security rules completed." },
        {
          name: "vulnerability-audit",
          status: "not_requested",
          summary: "Dependency audit was not requested."
        }
      ]
    });
  });
});
