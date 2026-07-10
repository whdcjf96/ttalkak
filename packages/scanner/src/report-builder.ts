import { createHash } from "node:crypto";
import {
  calculateDecision,
  reportSchema,
  type CommandResult,
  type Finding,
  type ReportMetadata,
  type TtalkakReport
} from "@ttalkak/report-schema";
import type { ProjectContext } from "./types.js";

function findingFingerprint(finding: Finding): string {
  return JSON.stringify({
    ruleId: finding.ruleId,
    files: finding.files.map((file) => ({ path: file.path, line: file.line ?? null })),
    evidence: finding.evidence
  });
}

function stableHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function assignFindingIds(findings: Finding[]): Finding[] {
  const occurrences = new Map<string, number>();

  return findings.map((finding) => {
    const fingerprint = findingFingerprint(finding);
    const occurrence = (occurrences.get(fingerprint) ?? 0) + 1;
    occurrences.set(fingerprint, occurrence);

    return {
      ...finding,
      id: `finding-${stableHash(fingerprint)}-${occurrence}`
    };
  });
}

export function buildReport(
  context: ProjectContext,
  findings: Finding[],
  commandResults: CommandResult[],
  metadata?: ReportMetadata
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
    findings: assignFindingIds(findings),
    decision: calculateDecision(findings, commandResults, metadata?.checks)
  };

  if (metadata) {
    report.metadata = metadata;
  }

  return reportSchema.parse(report);
}
