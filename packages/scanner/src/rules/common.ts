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

const placeholderSecretValues = new Set(["your-api-key-here", "changeme", "example", "test"]);
const safeSecretReference =
  /^(?:process\.env|env)\.[A-Z0-9_]+$|^os\.(?:getenv\(\s*["'][A-Z0-9_]+["']\s*\)|environ(?:\s*\[\s*["'][A-Z0-9_]+["']\s*\]|\s*\.get\(\s*["'][A-Z0-9_]+["']\s*\)))$/i;

function findLikelySecretAssignment(text: string): string | undefined {
  for (const match of text.matchAll(likelySecretAssignment)) {
    const quotedValue = match[2] ?? match[3] ?? match[4];
    const value = quotedValue ?? match[5] ?? match[6] ?? "";
    if (
      value.length >= 8 &&
      !placeholderSecretValues.has(value.toLowerCase()) &&
      (quotedValue !== undefined || !safeSecretReference.test(value))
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

function gitignoreBlocksEnv(context: ProjectContext): boolean {
  const gitignore = context.files.find((file) => file.path === ".gitignore");
  if (!gitignore) {
    return false;
  }

  const lines = gitignore.text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.includes(".env") && lines.includes(".env.*") && lines.includes("!.env.example");
}

export function runCommonRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    if (file.path.endsWith(".env.example")) {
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

  const hasEnvFile = context.files.some(
    (file) => file.path === ".env" || /^\.env\.[^.]+$/.test(file.path)
  );

  if (hasEnvFile && !gitignoreBlocksEnv(context)) {
    const envFile =
      context.files.find((file) => file.path === ".env" || /^\.env\.[^.]+$/.test(file.path)) ??
      context.files[0];
    if (envFile) {
      findings.push(findingFromRule("common.env.committed", envFile, envFile.path));
    }
  }

  return findings;
}
