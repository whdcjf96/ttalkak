import { describe, expect, it } from "vitest";
import { parseScanArgs } from "../src/scan-args.js";

describe("parseScanArgs", () => {
  it("accepts an explicit scan target path", () => {
    expect(parseScanArgs(["scan", "fixtures/next-risky-app"])).toEqual({
      command: "scan",
      targetPath: "fixtures/next-risky-app",
      runCommands: false,
      withVulnAudit: false
    });
  });

  it("accepts --run-commands before or after the target path", () => {
    expect(parseScanArgs(["scan", "--run-commands", "apps/web"])).toEqual({
      command: "scan",
      targetPath: "apps/web",
      runCommands: true,
      withVulnAudit: false
    });

    expect(parseScanArgs(["scan", "apps/web", "--run-commands"])).toEqual({
      command: "scan",
      targetPath: "apps/web",
      runCommands: true,
      withVulnAudit: false
    });
  });

  it("accepts --with-vuln-audit as an explicit networked dependency audit option", () => {
    expect(parseScanArgs(["scan", "apps/web", "--with-vuln-audit"])).toEqual({
      command: "scan",
      targetPath: "apps/web",
      runCommands: false,
      withVulnAudit: true
    });
  });
});
