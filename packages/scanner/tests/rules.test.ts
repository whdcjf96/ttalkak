import { describe, expect, it } from "vitest";
import { runCommonRules } from "../src/rules/common.js";
import { runDatabaseRules } from "../src/rules/database.js";
import { runJavaScriptRules } from "../src/rules/javascript.js";
import { runOpsRules } from "../src/rules/ops.js";
import { runPaymentRules } from "../src/rules/payment.js";
import { runPythonRules } from "../src/rules/python.js";
import { runSecurityRules } from "../src/rules/security.js";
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

describe("runCommonRules", () => {
  it("flags inline secrets with redacted evidence", () => {
    const findings = runCommonRules(
      context([{ path: "src/api.ts", text: "const key = 'sk_live_1234567890abcdef';" }])
    );

    expect(findings.some((finding) => finding.ruleId === "common.secret.inline")).toBe(true);
    expect(findings[0]?.evidence).not.toContain("sk_live_1234567890abcdef");
  });

  it("flags env files when gitignore does not ignore them", () => {
    const findings = runCommonRules(
      context([
        { path: ".env", text: "DATABASE_URL=postgres://user:password@localhost/db" },
        { path: ".gitignore", text: "node_modules\n" }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("common.env.committed");
  });
});

describe("runJavaScriptRules", () => {
  it("flags public env names that look secret", () => {
    const findings = runJavaScriptRules(
      context([{ path: ".env", text: "NEXT_PUBLIC_STRIPE_SECRET_KEY=sk_test_value" }])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "javascript.public-env.secret-name"
    );
  });

  it("groups repeated public env names into one issue with all affected files", () => {
    const findings = runJavaScriptRules(
      context([
        { path: ".env.production.example", text: "NEXT_PUBLIC_EVENT_TOKEN=example" },
        {
          path: "src/tracker.ts",
          text: "const token = process.env.NEXT_PUBLIC_EVENT_TOKEN;"
        }
      ])
    ).filter((finding) => finding.ruleId === "javascript.public-env.secret-name");

    expect(findings).toHaveLength(1);
    expect(findings[0]?.files).toEqual([
      { path: ".env.production.example" },
      { path: "src/tracker.ts" }
    ]);
  });

  it("detects Astro PUBLIC env names that look secret", () => {
    const findings = runJavaScriptRules(
      context([{ path: "src/env.d.ts", text: "PUBLIC_API_KEY: string" }])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "javascript.public-env.secret-name"
    );
  });

  it("flags unguarded admin route handlers", () => {
    const findings = runJavaScriptRules(
      context([
        {
          path: "src/app/api/admin/route.ts",
          text: "export async function GET() { return Response.json({ ok: true }) }"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "javascript.admin-route.unguarded"
    );
  });
});

describe("runPythonRules", () => {
  it("flags Django DEBUG=True and wildcard ALLOWED_HOSTS", () => {
    const findings = runPythonRules(
      context([
        {
          path: "project/settings.py",
          text: 'DEBUG = True\nALLOWED_HOSTS = ["*"]\nSESSION_COOKIE_SECURE = False'
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toEqual(
      expect.arrayContaining(["python.django.debug-enabled", "python.django.allowed-hosts-wildcard"])
    );
  });

  it("adds line numbers to Python framework findings", () => {
    const findings = runPythonRules(
      context([
        {
          path: "project/settings.py",
          text: 'SECRET_KEY = "demo"\nDEBUG = True\nALLOWED_HOSTS = ["*"]\n'
        }
      ])
    );

    expect(
      findings.find((finding) => finding.ruleId === "python.django.debug-enabled")?.files[0]?.line
    ).toBe(2);
    expect(
      findings.find((finding) => finding.ruleId === "python.django.allowed-hosts-wildcard")
        ?.files[0]?.line
    ).toBe(3);
  });

  it("flags FastAPI CORS wildcard with credentials", () => {
    const findings = runPythonRules(
      context([
        {
          path: "main.py",
          text: 'app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True)'
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("python.fastapi.cors-wildcard");
  });
});

describe("runDatabaseRules", () => {
  it("flags user email without unique in Prisma schema", () => {
    const findings = runDatabaseRules(
      context([
        {
          path: "prisma/schema.prisma",
          text: "model User {\n  id String @id\n  email String\n}"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("database.prisma.email-not-unique");
  });

  it("flags user email without unique in Drizzle schema", () => {
    const findings = runDatabaseRules(
      context([
        {
          path: "src/db/schema.ts",
          text: "export const users = pgTable('users', { id: serial('id').primaryKey(), email: text('email').notNull() });"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("database.drizzle.email-not-unique");
  });
});

describe("runPaymentRules", () => {
  it("flags Stripe webhook without signature verification", () => {
    const findings = runPaymentRules(
      context([
        {
          path: "src/app/api/stripe/webhook/route.ts",
          text: "export async function POST(req: Request) { const body = await req.json(); return Response.json(body); }"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("payment.webhook.no-signature");
  });
});

describe("runSecurityRules", () => {
  it("flags raw SQL and command execution injection patterns", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/search/route.ts",
          text: "await prisma.$queryRawUnsafe(`SELECT * FROM users WHERE email = '${email}'`);"
        },
        {
          path: "server/tasks.ts",
          text: "import { exec } from 'node:child_process'; exec(`convert ${req.query.file}`);"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toEqual(
      expect.arrayContaining(["security.injection.raw-sql", "security.injection.command-exec"])
    );
  });

  it("flags dangerous HTML rendering", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/components/Article.tsx",
          text: "return <div dangerouslySetInnerHTML={{ __html: post.html }} />;"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("security.xss.dangerous-html");
  });

  it("flags user-controlled server-side fetch targets", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/proxy/route.ts",
          text: "const url = request.nextUrl.searchParams.get('url'); return fetch(url!);"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("security.ssrf.user-controlled-url");
  });

  it("flags insecure session cookies and sensitive routes without rate limits", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/login/route.ts",
          text: "export async function POST() { cookies().set('session', token); return Response.json({ ok: true }); }"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toEqual(
      expect.arrayContaining([
        "security.cookie.insecure-session",
        "security.rate-limit.missing-sensitive-route"
      ])
    );
  });

  it("flags missing baseline security headers in Next config", () => {
    const findings = runSecurityRules(
      context([{ path: "next.config.mjs", text: "export default {};" }])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "security.headers.missing-baseline"
    );
  });

  it("flags GitHub Actions that are not pinned to a commit SHA", () => {
    const findings = runSecurityRules(
      context([
        {
          path: ".github/workflows/ci.yml",
          text: "steps:\n  - uses: actions/checkout@v4\n  - uses: pnpm/action-setup@4f4d4f4d4f4d4f4d4f4d4f4d4f4d4f4d4f4d4f4d\n"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "supply-chain.github-action-unpinned"
    );
  });

  it("does not flag scanner rule definitions or prompt strings as vulnerabilities", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "packages/scanner/src/rules/security.ts",
          text: 'const rawSqlPattern = /\\$queryRawUnsafe\\b/;\nconst xssPattern = /dangerouslySetInnerHTML/;\nfunction lineNumberFor(text: string, pattern: RegExp) { return pattern.exec(text); }'
        },
        {
          path: "packages/rule-catalog/src/catalog.ts",
          text: 'const xssPrompt =\n  "dangerouslySetInnerHTML 또는 innerHTML 사용을 제거해줘.";\nsummaryKo: "dangerouslySetInnerHTML 또는 innerHTML 사용이 발견되었습니다.",\n'
        }
      ])
    );

    expect(findings).toEqual([]);
  });
});

describe("runOpsRules", () => {
  it("adds manual review finding when privacy policy is missing", () => {
    const findings = runOpsRules(context([{ path: "package.json", text: "{}" }]));
    expect(findings.map((finding) => finding.ruleId)).toContain("ops.privacy-policy.missing");
  });

  it("does not flag privacy policy when a privacy document exists", () => {
    const findings = runOpsRules(
      context([
        { path: "package.json", text: "{}" },
        { path: "docs/privacy.md", text: "# Privacy" }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).not.toContain(
      "ops.privacy-policy.missing"
    );
  });
});
