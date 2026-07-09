import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import { previewEvidence } from "../redaction.js";
import type { ProjectContext, ProjectFile } from "../types.js";

const likelySecretPatterns = [
  /sk_live_[A-Za-z0-9_-]{12,}/,
  /AKIA[0-9A-Z]{16}/,
  /(?:SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY)\s*=\s*[^\s"'`]{8,}/i
];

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

    for (const pattern of likelySecretPatterns) {
      const match = file.text.match(pattern);
      if (match?.[0]) {
        findings.push(findingFromRule("common.secret.inline", file, match[0]));
        break;
      }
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
