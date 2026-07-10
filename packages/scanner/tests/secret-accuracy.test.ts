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

  it("detects credential-bearing database URLs without exposing credentials", () => {
    const databaseUrl = "postgres://admin:super-secret-password@db.example.com/app";
    const findings = runCommonRules(
      context([{ path: "src/config.ts", text: `const DATABASE_URL = "${databaseUrl}";` }])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("common.secret.inline");
    expect(findings.map((finding) => finding.evidence).join(" ")).not.toContain(
      "super-secret-password"
    );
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

  it("excludes environment templates with deployment qualifiers", () => {
    const findings = runCommonRules(
      context([
        {
          path: ".env.production.example",
          text: "DB_PASSWORD=REPLACE_WITH_STRONG_DB_PASSWORD"
        },
        {
          path: ".env.staging.example",
          text: "JWT_SECRET=<staging_32_plus_character_random_secret>"
        }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("does not treat security metadata, URLs, regexes, or local aliases as secrets", () => {
    const findings = runCommonRules(
      context([
        { path: "src/api.py", text: '_AGENT_FILE_TOKEN_SALT = "agent-job-file-download"' },
        { path: "src/fake.py", text: 'API_KEY_ALIAS = "earth-erp-local-qa-fake"' },
        { path: "src/oauth.py", text: 'GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"' },
        { path: "src/privacy.py", text: "SECRET_RE = /secret\\s*=/i" },
        { path: "src/guard.ts", text: "const PASSWORD_CHANGE_REQUIRED_CODE = 'PASSWORD_CHANGE_REQUIRED';" },
        { path: "src/markup.ts", text: "const INLINE_TOKEN = /<strong>(.*?)<\\/strong>/g;" },
        { path: "src/llm.py", text: 'LLM_SYNTHESIS_MAX_TOKENS = int(os.getenv("LLM_SYNTHESIS_MAX_TOKENS", "1500"))' },
        { path: "settings.py", text: 'PASSWORD_HASHERS = PRODUCTION_PASSWORD_HASHERS' }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("does not detect credential examples inside comments", () => {
    const findings = runCommonRules(
      context([
        { path: "src/node.ts", text: '// API_KEY = "realistic-long-secret-value"' },
        { path: "src/python.py", text: '# TOKEN = "realistic-long-token-value"' },
        {
          path: "src/block.ts",
          text: '/* setup example\nAPI_KEY = "realistic-long-secret-value"\n*/'
        }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("does not confuse URL slashes before an assignment with a line comment", () => {
    const findings = runCommonRules(
      context([
        {
          path: "src/config.ts",
          text: 'const issuer = "https://issuer.example"; const API_KEY = "realistic-live-secret-value";'
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("common.secret.inline");
  });

  it("accepts development-only fallback secrets that production guards reject", () => {
    const findings = runCommonRules(
      context([
        {
          path: "src/jwt.ts",
          text: "const DEV_JWT_SECRET = 'dev-secret-change-in-production'; const secret = process.env.JWT_SECRET || DEV_JWT_SECRET; if (process.env.NODE_ENV === 'production' && secret === DEV_JWT_SECRET) throw new Error('JWT_SECRET required');"
        },
        {
          path: "settings.py",
          text: '_DEV_SECRET_KEY_DEFAULT = "local-development-secret"\nSECRET_KEY = os.getenv("DJANGO_SECRET_KEY", _DEV_SECRET_KEY_DEFAULT)\nif IS_PRODUCTION and SECRET_KEY == _DEV_SECRET_KEY_DEFAULT:\n    raise ImproperlyConfigured("DJANGO_SECRET_KEY required")'
        }
      ])
    );

    expect(findings).toEqual([]);
  });

  it("keeps unguarded development-named secrets visible", () => {
    const findings = runCommonRules(
      context([
        {
          path: "src/jwt.ts",
          text: "const DEV_JWT_SECRET = 'dev-secret-used-everywhere'; export const secret = process.env.JWT_SECRET || DEV_JWT_SECRET;"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("common.secret.inline");
  });

  it("does not classify a tracked frontend env file with only a public URL as committed secret data", () => {
    const findings = runCommonRules(
      context([
        {
          path: "desktop/.env.production",
          text: "VITE_EARTH_API_BASE_URL=https://api.example.com"
        }
      ])
    );

    expect(findings).toEqual([]);
  });
});
