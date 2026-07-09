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

export function runDatabaseRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files.filter((item) => item.path.endsWith("schema.prisma"))) {
    const userModel = file.text.match(/model\s+User\s+\{[\s\S]*?\n\}/);
    if (
      userModel?.[0] &&
      /email\s+String/.test(userModel[0]) &&
      !/email\s+String[^\n]*@unique/.test(userModel[0])
    ) {
      findings.push(finding("database.prisma.email-not-unique", file, "User.email String without @unique"));
    }
  }

  for (const file of context.files.filter((item) => /\.(ts|js)$/.test(item.path))) {
    const hasDrizzleUsersTable =
      /(pgTable|mysqlTable|sqliteTable)\(["'`]users["'`]/.test(file.text) ||
      /export\s+const\s+users\s*=/.test(file.text);
    const hasEmailColumn = /email:\s*\w+\(["'`]email["'`]\)/.test(file.text);
    const hasEmailUnique =
      /email:\s*\w+\(["'`]email["'`]\)[^,\n}]*\.unique\(/.test(file.text) ||
      /uniqueIndex\([^)]*email/i.test(file.text);

    if (hasDrizzleUsersTable && hasEmailColumn && !hasEmailUnique) {
      findings.push(
        finding("database.drizzle.email-not-unique", file, "Drizzle users.email without unique constraint")
      );
    }
  }

  return findings;
}
