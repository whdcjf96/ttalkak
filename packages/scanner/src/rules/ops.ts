import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import type { ProjectContext } from "../types.js";

export function runOpsRules(context: ProjectContext): Finding[] {
  const hasPrivacyPolicy = context.files.some((file) =>
    /(privacy|개인정보|privacy-policy)/i.test(file.path)
  );

  if (hasPrivacyPolicy) {
    return [];
  }

  const meta = getRuleMeta("ops.privacy-policy.missing");
  return [
    {
      ruleId: meta.ruleId,
      severity: meta.defaultSeverity,
      confidence: meta.defaultConfidence,
      category: meta.category,
      titleKo: meta.titleKo,
      summaryKo: meta.summaryKo,
      whyItMattersKo: meta.whyItMattersKo,
      possibleIncidentKo: meta.possibleIncidentKo,
      files: [],
      evidence: "privacy policy file not found",
      fixPrompt: meta.fixPrompt
    }
  ];
}
