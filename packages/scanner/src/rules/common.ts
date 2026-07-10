import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import { previewEvidence } from "../redaction.js";
import type { ProjectContext, ProjectFile } from "../types.js";

const likelySecretPatterns = [
  /sk_live_[A-Za-z0-9_-]{12,}/,
  /AKIA[0-9A-Z]{16}/
];

const likelySecretAssignment =
  /\b([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY)[A-Z0-9_]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`|(os\.(?:getenv\(\s*["'][^"']+["']\s*\)|environ(?:\s*\[\s*["'][^"']+["']\s*\]|\s*\.get\(\s*["'][^"']+["']\s*\))))|([^\s"'`]+))/g;
const credentialUrlAssignment =
  /\b([A-Z0-9_]*(?:DATABASE_URL|DB_URL|REDIS_URL|MONGODB_URI|POSTGRES_URL)[A-Z0-9_]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`|([^\s"'`]+))/g;

const placeholderSecretValues = new Set(["your-api-key-here", "changeme", "example", "test"]);
const safeSecretReference =
  /^(?:process\.env|env)\.[A-Z0-9_]+$|^os\.(?:getenv\(\s*["'][A-Z0-9_]+["']\s*\)|environ(?:\s*\[\s*["'][A-Z0-9_]+["']\s*\]|\s*\.get\(\s*["'][A-Z0-9_]+["']\s*\)))$/i;
const safeSecretCallPrefix = /^os\.(?:getenv|environ\.get)\($/i;

const nonSecretNamePattern =
  /(?:_SALT|_URL|_URI|_ALIAS|_ALLOWLIST|_PATTERN|_REGEX|_RE|_CODE|_NAME|_HASHERS|_VALIDATORS|_TOKENS|_TOKEN_COUNT|_TOKEN_LIMIT|_TOKEN_TTL(?:_SECONDS)?)$/;

function isEnvTemplate(path: string): boolean {
  return /(^|\/)\.env(?:\.[^/]+)*\.example$/i.test(path);
}

function isEnvFile(path: string): boolean {
  return /(^|\/)\.env(?:\.[^/]+)*$/i.test(path) && !isEnvTemplate(path);
}

function hasLineCommentOutsideString(prefix: string): boolean {
  let quote: "'" | '"' | "`" | undefined;
  let escaped = false;

  for (let index = 0; index < prefix.length; index += 1) {
    const character = prefix[index];
    const next = prefix[index + 1];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (character === "\\") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (character === quote) {
        quote = undefined;
      }
      continue;
    }
    if (character === "'" || character === '"' || character === "`") {
      quote = character;
      continue;
    }
    if ((character === "/" && next === "/") || character === "#") {
      return true;
    }
  }

  return false;
}

function isCommentMatch(text: string, index: number): boolean {
  const before = text.slice(0, index);
  if (before.lastIndexOf("/*") > before.lastIndexOf("*/")) {
    return true;
  }

  const lineStart = text.lastIndexOf("\n", index - 1) + 1;
  const prefix = text.slice(lineStart, index);
  const trimmedPrefix = prefix.trimStart();

  return (
    hasLineCommentOutsideString(prefix) ||
    trimmedPrefix.startsWith("#") ||
    trimmedPrefix.startsWith("*")
  );
}

function isPlaceholderSecret(value: string): boolean {
  const normalized = value.toLowerCase();

  return (
    placeholderSecretValues.has(normalized) ||
    /^(?:replace[_-]?with|insert[_-]?your|dummy|sample|placeholder)/i.test(value) ||
    /^<[^>]+>$/.test(value)
  );
}

function isGuardedDevelopmentFallback(text: string, match: RegExpExecArray): boolean {
  const name = match[1] ?? "";
  if (!/(^|_)DEV(?:_|$)/.test(name)) {
    return false;
  }

  const occurrences = text.match(new RegExp(`\\b${name}\\b`, "g"))?.length ?? 0;
  return (
    occurrences >= 2 &&
    /production/i.test(text) &&
    /(?:\bthrow\s+new\b|\braise\s+[A-Za-z_])/i.test(text)
  );
}

function envContainsSensitiveConfig(text: string): boolean {
  if (likelySecretPatterns.some((pattern) => pattern.test(text))) {
    return true;
  }

  return text.split(/\r?\n/).some((line) => {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (!match) {
      return false;
    }

    const name = match[1] ?? "";
    const value = match[2] ?? "";
    if (/^(?:NEXT_PUBLIC|VITE|PUBLIC)_/.test(name)) {
      return false;
    }

    return (
      /(?:SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY|DATABASE_URL|DB_URL|REDIS_URL|ENCRYPTION_KEY)/.test(
        name
      ) ||
      /:\/\/[^\s:@]+:[^\s@]+@/.test(value)
    );
  });
}

function findLikelySecretAssignment(text: string): string | undefined {
  for (const match of text.matchAll(credentialUrlAssignment)) {
    if (match.index === undefined || isCommentMatch(text, match.index)) {
      continue;
    }

    const value = match[2] ?? match[3] ?? match[4] ?? match[5] ?? "";
    if (/:\/\/[^\s:@/]+:[^\s@/]+@/.test(value)) {
      return `${match[1] ?? "DATABASE_URL"}=[REDACTED]`;
    }
  }

  for (const match of text.matchAll(likelySecretAssignment)) {
    if (match.index === undefined || isCommentMatch(text, match.index)) {
      continue;
    }

    const name = match[1] ?? "";
    const quotedValue = match[2] ?? match[3] ?? match[4];
    const value = quotedValue ?? match[5] ?? match[6] ?? "";
    if (
      value.length >= 8 &&
      !nonSecretNamePattern.test(name) &&
      !/^IS_.+_KEY$/.test(name) &&
      !isPlaceholderSecret(value) &&
      !value.startsWith("/") &&
      !isGuardedDevelopmentFallback(text, match) &&
      (quotedValue !== undefined ||
        (!safeSecretReference.test(value) && !safeSecretCallPrefix.test(value)))
    ) {
      return match[0];
    }
  }
}

function findingFromRule(ruleId: string, file: ProjectFile, evidence: string): Finding {
  const meta = getRuleMeta(ruleId);

  return {
    ruleId,
    severity: meta.defaultSeverity,
    confidence: meta.defaultConfidence,
    category: meta.category,
    titleKo: meta.titleKo,
    summaryKo: meta.summaryKo,
    whyItMattersKo: meta.whyItMattersKo,
    possibleIncidentKo: meta.possibleIncidentKo,
    files: [{ path: file.path }],
    evidence: previewEvidence(evidence),
    fixPrompt: meta.fixPrompt
  };
}

export function runCommonRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    if (isEnvTemplate(file.path)) {
      continue;
    }

    let evidence: string | undefined;
    for (const pattern of likelySecretPatterns) {
      const match = file.text.match(pattern);
      if (match?.[0]) {
        evidence = match[0];
        break;
      }
    }

    evidence ??= findLikelySecretAssignment(file.text);
    if (evidence) {
      findings.push(findingFromRule("common.secret.inline", file, evidence));
    }
  }

  const envFile = context.files.find(
    (file) => isEnvFile(file.path) && envContainsSensitiveConfig(file.text)
  );
  if (envFile) {
    findings.push(findingFromRule("common.env.committed", envFile, envFile.path));
  }

  return findings;
}
