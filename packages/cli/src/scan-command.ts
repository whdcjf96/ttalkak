import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { CommandResult } from "@ttalkak/report-schema";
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
  const root = resolve(options.root);
  const context = await createProjectContext(root);
  const findings = [
    ...runCommonRules(context),
    ...runJavaScriptRules(context),
    ...runPythonRules(context),
    ...runDatabaseRules(context),
    ...runPaymentRules(context),
    ...runSecurityRules(context),
    ...runOpsRules(context)
  ];
  const commandResults: CommandResult[] = [];

  if (options.withVulnAudit) {
    findings.push(...(await runVulnerabilityAudit(root, context)));
  }

  if (options.runCommands) {
    for (const command of detectProjectCommands(context)) {
      commandResults.push(await runCommand(root, command));
    }
  }

  const report = buildReport(context, findings, commandResults);
  const outputDir = join(root, ".ttalkak");
  const reportPath = join(outputDir, "report.json");

  await mkdir(outputDir, { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  return {
    reportPath,
    findingCount: report.findings.length
  };
}
