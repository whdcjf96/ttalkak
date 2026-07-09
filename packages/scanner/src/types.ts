import type { CommandResult, Finding } from "@ttalkak/report-schema";

export type DetectedStack =
  | "nextjs"
  | "vite"
  | "react"
  | "fastapi"
  | "django"
  | "prisma"
  | "drizzle"
  | "unknown";

export type ProjectFile = {
  path: string;
  absolutePath: string;
  text: string;
};

export type ProjectContext = {
  root: string;
  projectName: string;
  detectedStacks: DetectedStack[];
  files: ProjectFile[];
  packageJson?: {
    name?: string;
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
};

export type Rule = {
  ruleId: string;
  run(context: ProjectContext): Finding[];
};

export type ScanResult = {
  findings: Finding[];
  commandResults: CommandResult[];
};
