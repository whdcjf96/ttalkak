#!/usr/bin/env node
import { runScanCommand } from "./scan-command.js";
import { parseScanArgs } from "./scan-args.js";

const args = parseScanArgs(process.argv.slice(2));

if (args.command !== "scan") {
  console.error("Usage: ttalkak scan [path] [--run-commands] [--with-vuln-audit]");
  process.exit(1);
}

async function main() {
  const result = await runScanCommand({
    root: args.targetPath,
    runCommands: args.runCommands,
    withVulnAudit: args.withVulnAudit
  });

  console.log(`딸깍 리포트 생성 완료: ${result.reportPath}`);
  console.log(`발견 항목: ${result.findingCount}개`);
}

void main();
