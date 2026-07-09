import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import { previewEvidence } from "../redaction.js";
import type { ProjectContext, ProjectFile } from "../types.js";

function lineNumberFor(text: string, pattern: RegExp): number | undefined {
  const match = pattern.exec(text);
  if (!match || match.index < 0) {
    return undefined;
  }
  return text.slice(0, match.index).split("\n").length;
}

function lineForIndex(text: string, index: number): string {
  const start = text.lastIndexOf("\n", index - 1) + 1;
  const end = text.indexOf("\n", index);
  return text.slice(start, end === -1 ? text.length : end);
}

function previousNonEmptyLine(text: string, index: number): string {
  const before = text.slice(0, index).split("\n").slice(0, -1).reverse();
  return before.find((line) => line.trim().length > 0) ?? "";
}

function isDefinitionOrPromptLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    /\b(?:const|let|var)\s+\w*(Pattern|Prompt)\b/.test(trimmed) ||
    /^["'`]/.test(trimmed) ||
    /^(titleKo|summaryKo|whyItMattersKo|possibleIncidentKo|cursor|claude|codex):\s*["'`]/.test(
      trimmed
    )
  );
}

function firstRelevantMatch(text: string, pattern: RegExp): RegExpExecArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const globalPattern = new RegExp(pattern.source, flags);

  for (const match of text.matchAll(globalPattern)) {
    if (match.index === undefined) {
      continue;
    }

    if (
      isDefinitionOrPromptLine(lineForIndex(text, match.index)) ||
      isDefinitionOrPromptLine(previousNonEmptyLine(text, match.index))
    ) {
      continue;
    }

    return match;
  }

  return null;
}

function finding(
  ruleId: string,
  file: ProjectFile,
  evidence: string,
  line?: number
): Finding {
  const meta = getRuleMeta(ruleId);
  const fileReference = line === undefined ? { path: file.path } : { path: file.path, line };
  const result: Finding = {
    ruleId,
    severity: meta.defaultSeverity,
    confidence: meta.defaultConfidence,
    category: meta.category,
    titleKo: meta.titleKo,
    summaryKo: meta.summaryKo,
    whyItMattersKo: meta.whyItMattersKo,
    possibleIncidentKo: meta.possibleIncidentKo,
    files: [fileReference],
    evidence: previewEvidence(evidence),
    fixPrompt: meta.fixPrompt
  };

  if (meta.standards) {
    result.standards = meta.standards;
  }

  return result;
}

function hasRateLimit(text: string): boolean {
  return /rateLimit|ratelimit|limiter|throttle|slowapi|django-ratelimit|express-rate-limit|@upstash\/ratelimit/i.test(
    text
  );
}

function isSensitiveRoute(path: string): boolean {
  return /(^|\/)(login|signin|sign-in|signup|sign-up|register|password|reset|checkout|payment|billing|webhook|contact)(\/|\.|-|$)/i.test(
    path
  );
}

function isPinnedActionVersion(version: string): boolean {
  return /^[a-f0-9]{40}$/i.test(version);
}

export function runSecurityRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    const rawSqlPattern =
      /\$queryRawUnsafe\b|executeRawUnsafe\b|(?:^|[^\w])raw\s*\(|\.raw\s*\(|\.extra\s*\(|\bquery\s*\(\s*`/m;
    const rawSqlMatch = firstRelevantMatch(file.text, rawSqlPattern);
    if (rawSqlMatch) {
      findings.push(
        finding(
          "security.injection.raw-sql",
          file,
          rawSqlMatch[0] ?? "raw SQL execution",
          lineNumberFor(file.text, rawSqlPattern)
        )
      );
    }

    const commandExecPattern =
      /(?<!\.)\bexec(?:Sync)?\s*\(|\bspawn(?:Sync)?\s*\([^)]*\$\{|\bsubprocess\.[\w.]+\([^)]*shell\s*=\s*True/m;
    const commandExecMatch = firstRelevantMatch(file.text, commandExecPattern);
    if (commandExecMatch) {
      findings.push(
        finding(
          "security.injection.command-exec",
          file,
          commandExecMatch[0] ?? "command execution",
          lineNumberFor(file.text, commandExecPattern)
        )
      );
    }

    const xssPattern = /dangerouslySetInnerHTML|\.innerHTML\s*=/m;
    const xssMatch = firstRelevantMatch(file.text, xssPattern);
    if (xssMatch) {
      findings.push(
        finding(
          "security.xss.dangerous-html",
          file,
          xssMatch[0] ?? "dangerous HTML rendering",
          lineNumberFor(file.text, xssPattern)
        )
      );
    }

    const serverRequestPattern = /\b(fetch|axios\.(?:get|post|request)|requests\.get|httpx\.get)\s*\(/m;
    const userUrlPattern =
      /searchParams\.get\(['"`](?:url|uri|target|redirect|callbackUrl|webhookUrl|imageUrl)['"`]\)|req\.query\.(?:url|uri|target|redirect|callbackUrl|webhookUrl|imageUrl)|request\.query_params\.get\(['"`](?:url|uri|target|redirect|callbackUrl|webhookUrl|imageUrl)['"`]\)/i;
    const serverRequestMatch = firstRelevantMatch(file.text, serverRequestPattern);
    const userUrlMatch = firstRelevantMatch(file.text, userUrlPattern);
    if (serverRequestMatch && userUrlMatch) {
      findings.push(
        finding(
          "security.ssrf.user-controlled-url",
          file,
          userUrlMatch[0] ?? "user controlled URL request",
          lineNumberFor(file.text, userUrlPattern)
        )
      );
    }

    const cookiePattern = /(?:cookies\(\)\.set|response\.cookies\.set|res\.cookie|set_cookie)\s*\(/m;
    const authCookiePattern = /['"`][^'"`]*(session|auth|token|jwt)[^'"`]*['"`]/i;
    if (
      cookiePattern.test(file.text) &&
      authCookiePattern.test(file.text) &&
      !/httpOnly\s*:\s*true|httponly\s*=\s*True/i.test(file.text)
    ) {
      findings.push(
        finding(
          "security.cookie.insecure-session",
          file,
          file.text.match(cookiePattern)?.[0] ?? "session cookie without httpOnly",
          lineNumberFor(file.text, cookiePattern)
        )
      );
    }

    if (isSensitiveRoute(file.path) && /\bPOST\b|def\s+post|async\s+def\s+\w+/i.test(file.text) && !hasRateLimit(file.text)) {
      findings.push(
        finding(
          "security.rate-limit.missing-sensitive-route",
          file,
          file.path,
          undefined
        )
      );
    }

    if (/^(.+\/)?next\.config\.(js|mjs|ts)$/.test(file.path)) {
      const hasSecurityHeaders =
        /Content-Security-Policy|Strict-Transport-Security|X-Frame-Options|frame-ancestors|X-Content-Type-Options|Referrer-Policy|Permissions-Policy/i.test(
          file.text
        );
      if (!hasSecurityHeaders) {
        findings.push(
          finding(
            "security.headers.missing-baseline",
            file,
            "security headers not found in Next config",
            undefined
          )
        );
      }
    }

    if (/\.github\/workflows\/.+\.ya?ml$/.test(file.path)) {
      const actionPattern = /uses:\s*([^@\s]+)@([^\s#]+)/g;
      for (const match of file.text.matchAll(actionPattern)) {
        const version = match[2] ?? "";
        if (!isPinnedActionVersion(version)) {
          findings.push(
            finding(
              "supply-chain.github-action-unpinned",
              file,
              match[0] ?? "unpinned GitHub Action",
              lineNumberFor(file.text, new RegExp(match[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
            )
          );
        }
      }
    }
  }

  return findings;
}
