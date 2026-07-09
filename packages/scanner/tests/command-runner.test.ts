import { describe, expect, it } from "vitest";
import { detectProjectCommands, summarizeOutput } from "../src/command-runner.js";
import type { ProjectContext } from "../src/types.js";

const baseContext: ProjectContext = {
  root: "/redacted/project",
  projectName: "project",
  detectedStacks: ["nextjs"],
  files: [{ path: "pnpm-lock.yaml", absolutePath: "/redacted/project/pnpm-lock.yaml", text: "" }],
  packageJson: {
    scripts: {
      build: "next build",
      lint: "next lint",
      test: "vitest --run"
    }
  }
};

describe("detectProjectCommands", () => {
  it("maps package scripts to pnpm commands when pnpm lockfile exists", () => {
    expect(detectProjectCommands(baseContext)).toEqual([
      { name: "build", command: "pnpm build" },
      { name: "lint", command: "pnpm lint" },
      { name: "test", command: "pnpm test" }
    ]);
  });

  it("falls back to npm run commands when no package-manager lockfile exists", () => {
    expect(detectProjectCommands({ ...baseContext, files: [] })[0]).toEqual({
      name: "build",
      command: "npm run build"
    });
  });
});

describe("summarizeOutput", () => {
  it("redacts and truncates command output", () => {
    const output = summarizeOutput("STRIPE_SECRET_KEY=sk_live_1234567890abcdef\nType error", 80);
    expect(output).toContain("STRIPE_SECRET_KEY=[REDACTED]");
    expect(output).not.toContain("sk_live_1234567890abcdef");
  });
});
