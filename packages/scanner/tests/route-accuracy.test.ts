import { describe, expect, it } from "vitest";
import { runJavaScriptRules } from "../src/rules/javascript.js";
import { runPaymentRules } from "../src/rules/payment.js";
import { runPythonRules } from "../src/rules/python.js";
import { runSecurityRules } from "../src/rules/security.js";
import type { Finding } from "@ttalkak/report-schema";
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

function ruleIds(findings: Finding[]): string[] {
  return findings.map((finding) => finding.ruleId);
}

describe("route accuracy", () => {
  it("keeps an admin-route finding when auth appears only in a comment", () => {
    const findings = runJavaScriptRules(
      context([
        {
          path: "src/app/api/admin/route.ts",
          text: "export async function GET() {\n  // TODO: add auth before release\n  return Response.json({ ok: true });\n}"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("javascript.admin-route.unguarded");
  });

  it("accepts actual admin guard calls", () => {
    const findings = runJavaScriptRules(
      context([
        {
          path: "src/app/api/admin/route.ts",
          text: "export async function GET() { await requireAuth(); return Response.json({ ok: true }); }"
        },
        {
          path: "src/app/api/dashboard/route.ts",
          text: "export async function GET() { await auth(); return Response.json({ ok: true }); }"
        },
        {
          path: "src/app/api/manage/route.ts",
          text: "export async function GET() { await session(); return Response.json({ ok: true }); }"
        },
        {
          path: "src/app/api/admin/reports/route.ts",
          text: "export async function GET() { isAdmin(); return Response.json({ ok: true }); }"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("javascript.admin-route.unguarded");
  });

  it("keeps an admin-route finding when auth appears only in response or string text", () => {
    const findings = runJavaScriptRules(
      context([
        {
          path: "src/app/api/admin/route.ts",
          text: 'export async function GET() { return Response.json({ error: "auth required" }); }'
        },
        {
          path: "src/app/api/manage/route.ts",
          text: 'export async function GET() { const marker = "requireAuth()"; return Response.json({ ok: true }); }'
        }
      ])
    );

    expect(ruleIds(findings)).toEqual([
      "javascript.admin-route.unguarded",
      "javascript.admin-route.unguarded"
    ]);
  });

  it("preserves URLs in strings while checking admin guard calls", () => {
    const findings = runJavaScriptRules(
      context([
        {
          path: "src/app/api/admin/route.ts",
          text: 'export async function GET() { const callback = "https://example.com"; await requireAuth(); return Response.json({ ok: true }); }'
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("javascript.admin-route.unguarded");
  });

  it("keeps a webhook finding for unrelated verification calls", () => {
    const findings = runPaymentRules(
      context([
        {
          path: "src/app/api/stripe/webhook/route.ts",
          text: "export async function POST() { await verifyUser(); await verifyAccount(); return Response.json({ ok: true }); }"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("payment.webhook.no-signature");
  });

  it("keeps a webhook finding when signature headers are only read", () => {
    const findings = runPaymentRules(
      context([
        {
          path: "src/app/api/payment/webhook/route.ts",
          text: "export async function POST(req: Request) { const signature = req.headers.get('stripe-signature'); const body = await req.json(); return Response.json({ signature, body }); }"
        },
        {
          path: "src/app/api/payment/webhook/svix/route.ts",
          text: "export async function POST(req: Request) { const signature = req.headers.get('svix-signature'); const body = await req.json(); return Response.json({ signature, body }); }"
        }
      ])
    );

    expect(ruleIds(findings)).toEqual([
      "payment.webhook.no-signature",
      "payment.webhook.no-signature"
    ]);
  });

  it("accepts executed Stripe, explicit, and Svix signature verification", () => {
    const findings = runPaymentRules(
      context([
        {
          path: "src/app/api/stripe/webhook/route.ts",
          text: "export async function POST() { return stripe.webhooks.constructEvent(body, signature, secret); }"
        },
        {
          path: "src/app/api/payment/webhook/route.ts",
          text: "export async function POST(req: Request) { return verifyWebhookSignature(await req.text(), req.headers); }"
        },
        {
          path: "src/app/api/payment/webhook/svix/route.ts",
          text: "export async function POST(req: Request) { return verifySignature(await req.text(), req.headers); }"
        },
        {
          path: "src/app/api/payment/webhook/svix/route.ts",
          text: "import { Webhook } from 'svix'; export async function POST(req: Request) { const webhook = new Webhook(secret); return webhook.verify(await req.text(), req.headers); }"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("payment.webhook.no-signature");
  });

  it("accepts httpOnly session cookies", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/session/route.ts",
          text: "cookies().set('session', token, { httpOnly: true });"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.cookie.insecure-session");
  });

  it("keeps insecure session cookie findings", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/session/route.ts",
          text: "cookies().set('session', token);"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.cookie.insecure-session");
  });

  it("accepts known rate limiters on sensitive routes", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/login/route.ts",
          text: "export async function POST(request: Request) { await rateLimit(request); return Response.json({ ok: true }); }"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.rate-limit.missing-sensitive-route");
  });

  it("keeps sensitive-route findings without a rate limiter", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/login/route.ts",
          text: "export async function POST() { return Response.json({ ok: true }); }"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.rate-limit.missing-sensitive-route");
  });

  it("accepts a specific FastAPI CORS origin", () => {
    const findings = runPythonRules(
      context([
        {
          path: "main.py",
          text: "app.add_middleware(CORSMiddleware, allow_origins=['https://app.example.com'], allow_credentials=True)"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("python.fastapi.cors-wildcard");
  });

  it("keeps FastAPI wildcard CORS findings", () => {
    const findings = runPythonRules(
      context([
        {
          path: "main.py",
          text: "app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_credentials=True)"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("python.fastapi.cors-wildcard");
  });
});
