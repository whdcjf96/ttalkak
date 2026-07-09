import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import { previewEvidence } from "../redaction.js";
import type { ProjectContext, ProjectFile } from "../types.js";

function finding(ruleId: string, file: ProjectFile, evidence: string): Finding {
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

const publicEnvSecretName =
  /\b(?:NEXT_PUBLIC|VITE)_[A-Z0-9_]*(?:SECRET|TOKEN|PRIVATE|PASSWORD|SERVICE_ROLE|API_KEY)[A-Z0-9_]*\b/;
const authGuardPattern =
  /\b(auth|session|getServerSession|currentUser|requireAuth|isAdmin|role|permission|authorize)\b/i;

export function runJavaScriptRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    const publicEnvMatch = file.text.match(publicEnvSecretName);
    if (publicEnvMatch?.[0]) {
      findings.push(finding("javascript.public-env.secret-name", file, publicEnvMatch[0]));
    }

    const isAdminRoute =
      /(?:^|\/)(admin|dashboard|manage)(?:\/|$)/i.test(file.path) &&
      /route\.(ts|tsx|js|jsx)$/.test(file.path);

    if (isAdminRoute && !authGuardPattern.test(file.text)) {
      findings.push(finding("javascript.admin-route.unguarded", file, file.path));
    }
  }

  return findings;
}
