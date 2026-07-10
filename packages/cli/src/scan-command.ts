import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { CommandResult, ScanCheck } from "@ttalkak/report-schema";
import {
  buildReport,
  createProjectContext,
  detectProjectCommands,
  runCommand,
  runCommonRules,
  runDatabaseRules,
  runJavaScriptRules,
  runOpsRules,
  runPaymentRules,
  runPythonRules,
  runSecurityRules,
  runVulnerabilityAudit
} from "@ttalkak/scanner";
import { TOOL_VERSION } from "./version.js";

export type ScanCommandOptions = {
  root: string;
  runCommands: boolean;
  withVulnAudit?: boolean;
};

export type ScanCommandResult = {
  reportPath: string;
  findingCount: number;
};

export async function runScanCommand(options: ScanCommandOptions): Promise<ScanCommandResult> {
  const startedAt = Date.now();
  const root = resolve(options.root);
  const context = await createProjectContext(root);
  const staticAnalysisStartedAt = Date.now();
  const findings = [
    ...runCommonRules(context),
    ...runJavaScriptRules(context),
    ...runPythonRules(context),
    ...runDatabaseRules(context),
    ...runPaymentRules(context),
    ...runSecurityRules(context),
    ...runOpsRules(context)
  ];
  const checks: ScanCheck[] = [
    {
      name: "static-analysis",
      status: "passed" as const,
      summary: `Static security rules completed in ${Date.now() - staticAnalysisStartedAt}ms.`
    }
  ];
  const commandResults: CommandResult[] = [];

  if (options.withVulnAudit) {
    const audit = await runVulnerabilityAudit(root, context);
    findings.push(...audit.findings);
    checks.push({
      name: "vulnerability-audit",
      status: audit.status,
      summary: audit.summary
    });
  } else {
    checks.push({
      name: "vulnerability-audit",
      status: "not_requested",
      summary: "Dependency audit was not requested."
    });
  }

  if (options.runCommands) {
    for (const command of detectProjectCommands(context)) {
      commandResults.push(await runCommand(root, command));
    }
  }

  const report = buildReport(context, findings, commandResults, {
    toolVersion: TOOL_VERSION,
    durationMs: Date.now() - startedAt,
    filesScanned: context.files.length,
    filesSkipped: context.skippedFiles?.length ?? 0,
    skippedFiles: context.skippedFiles ?? [],
    checks
  });
  const outputDir = join(root, ".ttalkak");
  const reportPath = join(outputDir, "report.json");

  await mkdir(outputDir, { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  return {
    reportPath,
    findingCount: report.findings.length
  };
}
