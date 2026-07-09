export type ParsedScanArgs = {
  command: string | undefined;
  targetPath: string;
  runCommands: boolean;
  withVulnAudit: boolean;
};

export function parseScanArgs(args: string[]): ParsedScanArgs {
  const [command, ...rest] = args;
  const runCommands = rest.includes("--run-commands");
  const withVulnAudit = rest.includes("--with-vuln-audit");
  const targetPath = rest.find((arg) => !arg.startsWith("--")) ?? ".";

  return {
    command,
    targetPath,
    runCommands,
    withVulnAudit
  };
}
