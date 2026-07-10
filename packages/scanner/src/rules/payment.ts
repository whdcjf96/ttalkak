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

function hasSvixWebhookVerification(text: string): boolean {
  const importsSvix = /(?:from\s*["']svix["']|require\(\s*["']svix["']\s*\))/i.test(text);
  if (!importsSvix) {
    return false;
  }

  if (/\bnew\s+(?:[A-Za-z_$][\w$]*\s*\.\s*)?Webhook\s*\([^)]*\)\s*\.\s*verify\s*\(/.test(text)) {
    return true;
  }

  const instancePattern =
    /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*new\s+(?:[A-Za-z_$][\w$]*\s*\.\s*)?Webhook\s*\(/g;
  for (const match of text.matchAll(instancePattern)) {
    const instanceName = match[1];
    if (instanceName && new RegExp(`\\b${instanceName}\\s*\\.\\s*verify\\s*\\(`).test(text)) {
      return true;
    }
  }

  return false;
}

export function runPaymentRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    const isWebhookRoute = /webhook/i.test(file.path) && /(stripe|toss|payment|payments)/i.test(file.path);
    const mentionsPayment = /(stripe|toss|webhook)/i.test(`${file.path}\n${file.text}`);
    const verifiesSignature =
      /\bstripe\s*\.\s*webhooks\s*\.\s*constructEvent\s*\(/i.test(file.text) ||
      /\b(?:verifyWebhookSignature|verifySignature)\s*\(/i.test(file.text) ||
      hasSvixWebhookVerification(file.text);

    if (isWebhookRoute && mentionsPayment && !verifiesSignature) {
      findings.push(finding("payment.webhook.no-signature", file, file.path));
    }
  }

  return findings;
}
