import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runScanCommand } from "../src/scan-command.js";

describe("runScanCommand", () => {
  it("writes .ttalkak/report.json without running commands by default", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-cli-"));
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "demo", scripts: { build: "echo build" } })
    );
    await writeFile(join(root, ".env"), "STRIPE_SECRET_KEY=sk_live_1234567890abcdef");

    const result = await runScanCommand({ root, runCommands: false });
    const reportText = await readFile(join(root, ".ttalkak", "report.json"), "utf8");
    const report = JSON.parse(reportText);

    expect(result.reportPath).toBe(join(root, ".ttalkak", "report.json"));
    expect(report.findings.length).toBeGreaterThan(0);
    expect(reportText).not.toContain("sk_live_1234567890abcdef");
    expect(report.metadata).toMatchObject({
      toolVersion: "0.1.0",
      filesScanned: expect.any(Number),
      durationMs: expect.any(Number)
    });
    expect(report.metadata.checks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "static-analysis", status: "passed" }),
        expect.objectContaining({ name: "vulnerability-audit", status: "not_requested" })
      ])
    );
  });

  it("records an unsupported dependency audit instead of treating it as an empty result", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-cli-"));
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "demo" }));

    await runScanCommand({ root, runCommands: false, withVulnAudit: true });

    const report = JSON.parse(await readFile(join(root, ".ttalkak", "report.json"), "utf8"));
    expect(report.metadata.checks).toContainEqual({
      name: "vulnerability-audit",
      status: "not_supported",
      summary: "No supported lockfile was found."
    });
  });

  it("records skipped-file counts and details in the report metadata", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-cli-"));
    await mkdir(join(root, "api"), { recursive: true });
    await mkdir(join(root, "routers"), { recursive: true });
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "demo" }));
    await writeFile(join(root, "api", "binary.ts"), Buffer.from([0, 1, 2, 3]));
    await writeFile(join(root, "routers", "oversized.py"), "x".repeat(1_048_577));

    await runScanCommand({ root, runCommands: false });

    const report = JSON.parse(await readFile(join(root, ".ttalkak", "report.json"), "utf8"));
    expect(report.metadata.filesScanned).toBe(1);
    expect(report.metadata.filesSkipped).toBe(2);
    expect(report.metadata.skippedFiles).toEqual([
      { path: "api/binary.ts", reason: "binary" },
      { path: "routers/oversized.py", reason: "too_large" }
    ]);
  });

  it("scans the next risky fixture", async () => {
    const root = fileURLToPath(new URL("../../../fixtures/next-risky-app", import.meta.url));
    const result = await runScanCommand({ root, runCommands: false });
    const reportText = await readFile(join(root, ".ttalkak", "report.json"), "utf8");
    const report = JSON.parse(reportText);

    expect(result.findingCount).toBeGreaterThan(0);
    expect(report.project.detectedStacks).toContain("nextjs");
    expect(reportText).not.toContain("sk_live_fixture_value_for_detection");
  });

  it("finds risky FastAPI and Django signals in ordinary route modules", async () => {
    const fastApiRoot = fileURLToPath(new URL("../../../fixtures/fastapi-risky-app", import.meta.url));
    const djangoRoot = fileURLToPath(new URL("../../../fixtures/django-risky-app", import.meta.url));

    await runScanCommand({ root: fastApiRoot, runCommands: false });
    await runScanCommand({ root: djangoRoot, runCommands: false });

    const fastApiReport = JSON.parse(
      await readFile(join(fastApiRoot, ".ttalkak", "report.json"), "utf8")
    );
    const djangoReport = JSON.parse(
      await readFile(join(djangoRoot, ".ttalkak", "report.json"), "utf8")
    );

    expect(fastApiReport.findings).toContainEqual(
      expect.objectContaining({
        ruleId: "python.fastapi.cors-wildcard",
        files: [expect.objectContaining({ path: "routers/payment.py" })]
      })
    );
    expect(djangoReport.findings).toContainEqual(
      expect.objectContaining({
        ruleId: "python.django.debug-enabled",
        files: [expect.objectContaining({ path: "users/views.py" })]
      })
    );
  });
});
