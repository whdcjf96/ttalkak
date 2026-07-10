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

  it("accepts httpOnly cookie options imported from another project file", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/auth/auth.controller.ts",
          text: "import { accessCookieOptions } from './auth.constants'; res.cookie('access_token', token, accessCookieOptions);"
        },
        {
          path: "src/auth/auth.constants.ts",
          text: "export const accessCookieOptions = { httpOnly: true, secure: true, sameSite: 'lax' };"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.cookie.insecure-session");
  });

  it("does not trust a same-named cookie option object from an unrelated file", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/auth/auth.controller.ts",
          text: "res.cookie('session', token, cookieOptions);"
        },
        {
          path: "src/unrelated/constants.ts",
          text: "export const cookieOptions = { httpOnly: true };"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.cookie.insecure-session");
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

  it("does not classify client pages that call sensitive APIs as route handlers", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/auth/reset-password/page.tsx",
          text: "'use client'; await fetch('/api/auth/reset-password', { method: 'POST' });"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.rate-limit.missing-sensitive-route");
  });

  it("only uses declared route paths, not sensitive words elsewhere in a server file", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "backend/apps/operations/api.py",
          text: '@router.post("/contacts")\ndef create_contact(request):\n    payment_method = request.payment_method\n    return payment_method'
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.rate-limit.missing-sensitive-route");
  });

  it("keeps rate-limit review for sensitive declared route paths", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "backend/apps/operations/api.py",
          text: '@router.post("/payment/retry")\ndef retry_payment(request):\n    return retry(request)'
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.rate-limit.missing-sensitive-route");
  });

  it("recognizes Express POST handlers on sensitive routes", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/api/login.ts",
          text: "router.post('/login', async (req, res) => res.json({ ok: true }));"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.rate-limit.missing-sensitive-route");
  });

  it("does not confuse translation raw access or database exec methods with injection sinks", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/components/Hero.tsx",
          text: "return <h1>{renderInlineMarkup(t.raw('title'))}</h1>;"
        },
        {
          path: "src/lib/sqlite-parser.ts",
          text: "import { execSync } from 'node:child_process'; const rows = db.exec('SELECT name FROM sqlite_master');"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.injection.raw-sql");
    expect(ruleIds(findings)).not.toContain("security.injection.command-exec");
  });

  it("does not flag fixed build and system commands without external input", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "next.config.mjs",
          text: "import { execSync } from 'node:child_process'; execSync('git rev-parse --short HEAD');"
        },
        {
          path: "src/admin/system.controller.ts",
          text: "import { execSync } from 'child_process'; execSync('df -k /', { encoding: 'utf8' });"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.injection.command-exec");
  });

  it("detects dynamic command execution through a child_process namespace", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/task.ts",
          text: "import * as childProcess from 'node:child_process'; childProcess.exec(req.query.command);"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.injection.command-exec");
  });

  it("accepts integer-validated values passed to Drizzle sql.raw", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/cleanup.service.ts",
          text: "const days = Number(process.env.RETENTION_DAYS) || 365; if (!Number.isInteger(days) || days < 1) return; await db.execute(sql`DELETE FROM logs WHERE created_at < NOW() - (${sql.raw(String(days))} || ' days')::interval`);"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.injection.raw-sql");
  });

  it("keeps direct values passed to Drizzle sql.raw visible", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/search.service.ts",
          text: "await db.execute(sql`SELECT * FROM users ORDER BY ${sql.raw(req.query.orderBy)}`);"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.injection.raw-sql");
  });

  it("checks auth cookies set through the async Next.js cookie store", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/app/api/session/route.ts",
          text: "(await cookies()).set('session', token);"
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.cookie.insecure-session");
  });

  it("accepts controlled translation HTML and the standard GTM bootstrap", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/components/Heading.tsx",
          text: '<Heading dangerouslySetInnerHTML={{ __html: t.raw("title") }} />'
        },
        {
          path: "src/components/GoogleTagManager.tsx",
          text: "const GTM_ID = 'GTM-ABC'; <Script dangerouslySetInnerHTML={{ __html: `(function(){document.createElement('script').src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}'})()` }} />"
        }
      ])
    );

    expect(ruleIds(findings)).not.toContain("security.xss.dangerous-html");
  });

  it("still finds unrelated unsafe HTML in a Google Tag Manager component", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/components/GoogleTagManager.tsx",
          text: [
            "<Script dangerouslySetInnerHTML={{ __html: `https://www.googletagmanager.com/gtm.js` }} />",
            "x".repeat(1_200),
            "<div dangerouslySetInnerHTML={{ __html: user.html }} />"
          ].join("\n")
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.xss.dangerous-html");
  });

  it("does not let a nearby controlled translation hide a separate unsafe HTML sink", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/components/Article.tsx",
          text: '<h1 dangerouslySetInnerHTML={{ __html: t.raw("title") }} /><div dangerouslySetInnerHTML={{ __html: user.html }} />'
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.xss.dangerous-html");
  });

  it("does not let a following controlled translation hide an earlier unsafe HTML sink", () => {
    const findings = runSecurityRules(
      context([
        {
          path: "src/components/Article.tsx",
          text: '<div dangerouslySetInnerHTML={{ __html: user.html }} /><h1 dangerouslySetInnerHTML={{ __html: t.raw("title") }} />'
        }
      ])
    );

    expect(ruleIds(findings)).toContain("security.xss.dangerous-html");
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
