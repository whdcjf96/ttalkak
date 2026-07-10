import { describe, expect, it } from "vitest";
import { runCommonRules } from "../src/rules/common.js";
import type { ProjectContext } from "../src/types.js";

function context(files: Array<{ path: string; text: string }>): ProjectContext {
  return {
    root: "/redacted/project",
    projectName: "project",
    detectedStacks: ["unknown"],
    files: files.map((file) => ({
      path: file.path,
      absolutePath: `/redacted/project/${file.path}`,
      text: file.text
    })),
    packageJson: undefined
  };
}

describe("inline secret accuracy", () => {
  it("detects quoted API key and token assignments without exposing their values", () => {
    const apiKey = "realistic-long-secret-value";
    const token = "realistic-long-token-value";
    const findings = runCommonRules(
      context([
        { path: "src/api.ts", text: `const API_KEY = \"${apiKey}\";` },
        { path: "src/auth.ts", text: `TOKEN='${token}'` }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toEqual([
      "common.secret.inline",
      "common.secret.inline"
    ]);
    expect(findings.map((finding) => finding.evidence).join(" ")).not.toContain(apiKey);
    expect(findings.map((finding) => finding.evidence).join(" ")).not.toContain(token);
  });

  it("does not detect obvious placeholder values", () => {
    const findings = runCommonRules(
      context([
        { path: "src/a.ts", text: 'const API_KEY = "your-api-key-here";' },
        { path: "src/b.ts", text: "TOKEN='changeme'" },
        { path: "src/c.ts", text: 'const API_KEY = "example";' },
        { path: "src/d.ts", text: "TOKEN='test'" }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("does not detect environment variable references as inline secrets", () => {
    const findings = runCommonRules(
      context([
        { path: "src/node.ts", text: "TOKEN = process.env.TOKEN" },
        { path: "src/env.ts", text: "API_KEY = env.API_KEY" },
        { path: "src/python-environ.py", text: 'SECRET_KEY = os.environ["SECRET_KEY"]' },
        { path: "src/python-get.py", text: 'TOKEN = os.environ.get("TOKEN")' },
        { path: "src/python-getenv.py", text: 'API_KEY = os.getenv("API_KEY")' }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("does not detect camelCase definitions whose names mention secrets", () => {
    const findings = runCommonRules(
      context([
        {
          path: "packages/rule-catalog/src/catalog.ts",
          text: 'const secretPrompt = "remove hardcoded credentials from source code";'
        },
        {
          path: "packages/scanner/src/rules/common.ts",
          text: "const likelySecretAssignment = /SECRET_KEY/gi;"
        },
        {
          path: "packages/scanner/src/rules/javascript.ts",
          text: "const publicEnvSecretName = /API_KEY/;"
        }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("keeps .env.example excluded from inline secret findings", () => {
    const findings = runCommonRules(
      context([{ path: ".env.example", text: 'API_KEY="realistic-long-secret-value"' }])
    );

    expect(findings.map((finding) => finding.ruleId)).not.toContain("common.secret.inline");
  });
});
