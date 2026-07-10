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
  /\b(?:NEXT_PUBLIC|VITE|PUBLIC)_[A-Z0-9_]*(?:SECRET|TOKEN|PRIVATE|PASSWORD|SERVICE_ROLE|API_KEY)[A-Z0-9_]*\b/g;
const authGuardPattern =
  /\b(?:auth|session|getServerSession|currentUser|requireAuth|isAdmin|authorize)\s*\(/i;

function withoutCommentsAndStrings(text: string): string {
  let result = "";
  let quote: "'" | '"' | "`" | undefined;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index] ?? "";
    const next = text[index + 1] ?? "";

    if (quote) {
      if (character === "\\" && next) {
        index += 1;
      } else if (character === quote) {
        quote = undefined;
      }
      continue;
    }

    if (character === "'" || character === '"' || character === "`") {
      quote = character;
      continue;
    }

    if (character === "/" && next === "/") {
      while (index < text.length && text[index] !== "\n") {
        index += 1;
      }
      if (index < text.length) {
        result += "\n";
      }
      continue;
    }

    if (character === "/" && next === "*") {
      index += 2;
      while (index < text.length) {
        if (text[index] === "*" && text[index + 1] === "/") {
          index += 1;
          break;
        }
        if (text[index] === "\n") {
          result += "\n";
        }
        index += 1;
      }
      continue;
    }

    result += character;
  }

  return result;
}

export function runJavaScriptRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];
  const publicEnvFindings = new Map<string, Finding>();

  for (const file of context.files) {
    for (const publicEnvMatch of file.text.matchAll(publicEnvSecretName)) {
      const name = publicEnvMatch[0];
      const existing = publicEnvFindings.get(name);
      if (existing) {
        if (!existing.files.some((reference) => reference.path === file.path)) {
          existing.files.push({ path: file.path });
        }
      } else {
        const publicEnvFinding = finding("javascript.public-env.secret-name", file, name);
        publicEnvFindings.set(name, publicEnvFinding);
        findings.push(publicEnvFinding);
      }
    }

    const isAdminRoute =
      /(?:^|\/)(admin|dashboard|manage)(?:\/|$)/i.test(file.path) &&
      /route\.(ts|tsx|js|jsx)$/.test(file.path);

    if (isAdminRoute && !authGuardPattern.test(withoutCommentsAndStrings(file.text))) {
      findings.push(finding("javascript.admin-route.unguarded", file, file.path));
    }
  }

  return findings;
}
