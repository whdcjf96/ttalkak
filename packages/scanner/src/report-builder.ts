import {
  calculateDecision,
  reportSchema,
  type CommandResult,
  type Finding,
  type TtalkakReport
} from "@ttalkak/report-schema";
import type { ProjectContext } from "./types.js";

export function buildReport(
  context: ProjectContext,
  findings: Finding[],
  commandResults: CommandResult[]
): TtalkakReport {
  const report: TtalkakReport = {
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    project: {
      name: context.projectName,
      root: "[LOCAL_PROJECT_ROOT]",
      detectedStacks: context.detectedStacks
    },
    commandResults,
    findings,
    decision: calculateDecision(findings, commandResults)
  };

  return reportSchema.parse(report);
}
