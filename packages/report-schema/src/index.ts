import { z } from "zod";

export const severitySchema = z.enum(["blocker", "high", "medium", "low", "info"]);
export const confidenceSchema = z.enum(["high", "medium", "low"]);
export const categorySchema = z.enum([
  "secret",
  "auth",
  "cors",
  "framework",
  "database",
  "payment",
  "ops",
  "command",
  "security",
  "supply-chain"
]);
export const decisionSchema = z.enum(["block", "fix", "review", "pass"]);

export const stackSchema = z.enum([
  "nextjs",
  "vite",
  "react",
  "astro",
  "fastapi",
  "django",
  "prisma",
  "drizzle",
  "unknown"
]);

export const fixPromptSchema = z.object({
  cursor: z.string().min(1),
  claude: z.string().min(1),
  codex: z.string().min(1)
});

export const standardsSchema = z.object({
  owaspTop10: z.array(z.string().min(1)).optional(),
  owaspApiTop10: z.array(z.string().min(1)).optional(),
  cwe: z.array(z.string().min(1)).optional(),
  asvs: z.array(z.string().min(1)).optional()
});

export const findingSchema = z.object({
  id: z.string().min(1).optional(),
  ruleId: z.string().min(1),
  severity: severitySchema,
  confidence: confidenceSchema,
  category: categorySchema,
  titleKo: z.string().min(1),
  summaryKo: z.string().min(1),
  whyItMattersKo: z.string().min(1),
  possibleIncidentKo: z.string().min(1),
  files: z.array(
    z.object({
      path: z.string().min(1),
      line: z.number().int().positive().optional()
    })
  ),
  evidence: z.string(),
  standards: standardsSchema.optional(),
  fixPrompt: fixPromptSchema
});

export const commandResultSchema = z.object({
  name: z.enum(["build", "typecheck", "lint", "test"]),
  command: z.string().min(1),
  status: z.enum(["passed", "failed", "skipped", "timed_out"]),
  durationMs: z.number().int().nonnegative(),
  summary: z.string(),
  outputPreview: z.string()
});

export const checkStatusSchema = z.enum([
  "passed",
  "failed",
  "timed_out",
  "not_requested",
  "not_supported"
]);

export const scanCheckSchema = z.object({
  name: z.string().min(1),
  status: checkStatusSchema,
  summary: z.string().min(1)
});

export const skippedFileSchema = z.object({
  path: z.string().min(1),
  reason: z.enum(["too_large", "unreadable", "binary"])
});

export const reportMetadataSchema = z.object({
  toolVersion: z.string().min(1),
  durationMs: z.number().int().nonnegative(),
  filesScanned: z.number().int().nonnegative(),
  filesSkipped: z.number().int().nonnegative().optional(),
  skippedFiles: z.array(skippedFileSchema).optional(),
  checks: z.array(scanCheckSchema)
});

export const reportSchema = z.object({
  schemaVersion: z.literal("1.0.0"),
  generatedAt: z.string().datetime(),
  project: z.object({
    name: z.string().min(1),
    root: z.string().min(1),
    detectedStacks: z.array(stackSchema)
  }),
  commandResults: z.array(commandResultSchema),
  findings: z.array(findingSchema),
  decision: decisionSchema,
  metadata: reportMetadataSchema.optional()
});

export type Severity = z.infer<typeof severitySchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type Category = z.infer<typeof categorySchema>;
export type DeploymentDecision = z.infer<typeof decisionSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type CommandResult = z.infer<typeof commandResultSchema>;
export type CheckStatus = z.infer<typeof checkStatusSchema>;
export type ScanCheck = z.infer<typeof scanCheckSchema>;
export type ReportMetadata = z.infer<typeof reportMetadataSchema>;
export type TtalkakReport = z.infer<typeof reportSchema>;

export function calculateDecision(
  findings: Finding[],
  commandResults: CommandResult[],
  checks?: ScanCheck[]
): DeploymentDecision {
  if (
    findings.some(
      (finding) => finding.severity === "blocker" && finding.confidence === "high"
    )
  ) {
    return "block";
  }

  if (
    findings.some(
      (finding) =>
        finding.severity === "blocker" ||
        (finding.severity === "high" && finding.confidence === "high")
    ) ||
    commandResults.some((result) => result.status === "failed" || result.status === "timed_out")
  ) {
    return "fix";
  }

  if (checks?.some((check) => check.status === "failed" || check.status === "timed_out")) {
    return "review";
  }

  if (findings.length > 0) {
    return "review";
  }

  return "pass";
}
