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

function finding(
  ruleId: string,
  file: ProjectFile,
  evidence: string,
  line?: number
): Finding {
  const meta = getRuleMeta(ruleId);
  const fileReference = line === undefined ? { path: file.path } : { path: file.path, line };
  return {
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
}

export function runPythonRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files.filter((item) => item.path.endsWith(".py"))) {
    const debugPattern = /DEBUG\s*=\s*True/;
    if (debugPattern.test(file.text)) {
      findings.push(
        finding(
          "python.django.debug-enabled",
          file,
          "DEBUG = True",
          lineNumberFor(file.text, debugPattern)
        )
      );
    }

    const allowedHostsPattern = /ALLOWED_HOSTS\s*=\s*\[[^\]]*["']\*["']/;
    if (allowedHostsPattern.test(file.text)) {
      findings.push(
        finding(
          "python.django.allowed-hosts-wildcard",
          file,
          'ALLOWED_HOSTS = ["*"]',
          lineNumberFor(file.text, allowedHostsPattern)
        )
      );
    }

    const corsPattern = /allow_origins\s*=\s*\[[^\]]*["']\*["']/;
    if (
      /CORSMiddleware/.test(file.text) &&
      corsPattern.test(file.text) &&
      /allow_credentials\s*=\s*True/.test(file.text)
    ) {
      findings.push(
        finding(
          "python.fastapi.cors-wildcard",
          file,
          "CORSMiddleware allow_origins=['*'] allow_credentials=True",
          lineNumberFor(file.text, corsPattern)
        )
      );
    }
  }

  return findings;
}
