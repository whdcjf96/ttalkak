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

export function runPaymentRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    const isWebhookRoute = /webhook/i.test(file.path) && /(stripe|toss|payment|payments)/i.test(file.path);
    const mentionsPayment = /(stripe|toss|webhook)/i.test(`${file.path}\n${file.text}`);
    const verifiesSignature = /(constructEvent|signature|webhookSecret|verify|svix-id|svix-signature)/i.test(
      file.text
    );

    if (isWebhookRoute && mentionsPayment && !verifiesSignature) {
      findings.push(finding("payment.webhook.no-signature", file, file.path));
    }
  }

  return findings;
}
