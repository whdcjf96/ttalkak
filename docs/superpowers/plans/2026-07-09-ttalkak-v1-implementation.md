# 딸깍 V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build 딸깍 V1: a Korean pre-release QA service with a local scanner CLI, redacted JSON report, and browser-only web dashboard import flow.

**Architecture:** Use a pnpm monorepo. The scanner and CLI run locally and never upload source code. The web app validates and renders generated reports in the browser, with no V1 backend or database.

**Tech Stack:** pnpm workspaces, TypeScript, Node.js, Zod, Vitest, Next.js App Router, React, Tailwind CSS, Playwright.

---

## Source Spec

Use this spec as the source of truth:

- `docs/superpowers/specs/2026-07-09-ttalkak-v1-design.md`

## Execution Rules

- Work in task order.
- Start each task by writing or updating tests.
- Do not add GitHub App, OAuth, billing, team, server report storage, desktop app, or PR comments in V1.
- Keep report payloads redacted. Never store full env values, private keys, token values, or full source files in reports.
- At the end of each task, run the listed commands and commit only that task's files.
- This directory is currently not a git repository. Before Task 1, initialize git if the user wants commits:

```bash
git init
```

Expected: `Initialized empty Git repository`.

## Planned File Structure

```text
.
├── apps/
│   └── web/
│       ├── app/
│       │   ├── globals.css
│       │   ├── layout.tsx
│       │   └── page.tsx
│       ├── features/
│       │   ├── findings/
│       │   │   ├── FindingDetail.tsx
│       │   │   ├── FindingList.tsx
│       │   │   └── findings.test.tsx
│       │   ├── import-report/
│       │   │   ├── ReportImporter.tsx
│       │   │   └── report-importer.test.tsx
│       │   └── summary/
│       │       ├── DecisionSummary.tsx
│       │       └── decision-summary.test.tsx
│       ├── lib/
│       │   ├── report-storage.test.ts
│       │   ├── report-storage.ts
│       │   └── report-view-model.ts
│       ├── e2e/
│       │   ├── fixtures/
│       │   │   └── pass-report.json
│       │   └── report-import.spec.ts
│       ├── next.config.mjs
│       ├── playwright.config.ts
│       ├── package.json
│       ├── postcss.config.mjs
│       ├── tailwind.config.ts
│       ├── tsconfig.json
│       └── vitest.config.ts
├── packages/
│   ├── cli/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   └── scan-command.ts
│   │   ├── tests/
│   │   │   └── scan-command.test.ts
│   │   └── tsconfig.json
│   ├── report-schema/
│   │   ├── package.json
│   │   ├── src/
│   │   │   └── index.ts
│   │   ├── tests/
│   │   │   └── report-schema.test.ts
│   │   └── tsconfig.json
│   ├── rule-catalog/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── catalog.ts
│   │   │   └── index.ts
│   │   ├── tests/
│   │   │   └── catalog.test.ts
│   │   └── tsconfig.json
│   └── scanner/
│       ├── package.json
│       ├── src/
│       │   ├── command-runner.ts
│       │   ├── index.ts
│       │   ├── project-context.ts
│       │   ├── project-detector.ts
│       │   ├── report-builder.ts
│       │   ├── redaction.ts
│       │   ├── rules/
│       │   │   ├── common.ts
│       │   │   ├── database.ts
│       │   │   ├── javascript.ts
│       │   │   ├── ops.ts
│       │   │   ├── payment.ts
│       │   │   └── python.ts
│       │   └── types.ts
│       ├── tests/
│       │   ├── command-runner.test.ts
│       │   ├── project-detector.test.ts
│       │   ├── redaction.test.ts
│       │   └── rules.test.ts
│       └── tsconfig.json
├── fixtures/
│   ├── django-risky-app/
│   ├── fastapi-risky-app/
│   ├── next-risky-app/
│   └── vite-risky-app/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── vitest.workspace.ts
```

## Task 1: Initialize Monorepo Tooling

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `vitest.workspace.ts`
- Create: `.gitignore`
- Create: `README.md`

- [ ] **Step 1: Create workspace files**

Create `package.json`:

```json
{
  "name": "ttalkak-monorepo",
  "private": true,
  "version": "0.0.0",
  "description": "딸깍: local-first pre-release QA for vibe-coded apps.",
  "packageManager": "pnpm@10.0.0",
  "scripts": {
    "build": "pnpm -r build",
    "test": "vitest --run --passWithNoTests",
    "typecheck": "pnpm -r typecheck",
    "lint": "pnpm -r lint"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

Create `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

Create `vitest.workspace.ts`:

```ts
import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "packages/*/vitest.config.ts",
  "apps/*/vitest.config.ts"
]);
```

Create `.gitignore`:

```gitignore
node_modules
.next
dist
coverage
.ttalkak
.env
.env.*
!.env.example
```

Create `README.md`:

```md
# 딸깍

딸깍은 바이브코딩으로 만든 프로젝트를 배포하기 전에 로컬에서 자동 QA하는 도구입니다.

V1 원칙:

- 코드는 로컬에서 스캔합니다.
- 전체 소스코드는 서버에 업로드하지 않습니다.
- 웹 대시보드는 redacted JSON 리포트만 읽습니다.
```

- [ ] **Step 2: Install dependencies**

Run:

```bash
pnpm install
```

Expected: lockfile is created and dependencies install successfully.

- [ ] **Step 3: Verify workspace scripts**

Run:

```bash
pnpm test
```

Expected: `No projects matched` or no test files yet. This is acceptable for Task 1.

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json vitest.workspace.ts .gitignore README.md pnpm-lock.yaml
git commit -m "chore: initialize ttalkak workspace"
```

Expected: commit succeeds.

## Task 2: Define Report Schema Package

**Files:**
- Create: `packages/report-schema/package.json`
- Create: `packages/report-schema/tsconfig.json`
- Create: `packages/report-schema/vitest.config.ts`
- Create: `packages/report-schema/src/index.ts`
- Create: `packages/report-schema/tests/report-schema.test.ts`

- [ ] **Step 1: Create package config**

Create `packages/report-schema/package.json`:

```json
{
  "name": "@ttalkak/report-schema",
  "version": "0.0.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run"
  },
  "dependencies": {
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Create `packages/report-schema/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts"]
}
```

Create `packages/report-schema/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});
```

- [ ] **Step 2: Write schema tests first**

Run after creating `packages/report-schema/package.json`:

```bash
pnpm install
```

Expected: `zod` is installed and `pnpm-lock.yaml` is updated.

Create `packages/report-schema/tests/report-schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  calculateDecision,
  reportSchema,
  type TtalkakReport
} from "../src/index.js";

describe("reportSchema", () => {
  it("accepts a minimal valid report", () => {
    const report: TtalkakReport = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: {
        name: "demo",
        root: "/redacted/demo",
        detectedStacks: ["nextjs"]
      },
      commandResults: [],
      findings: [],
      decision: "pass"
    };

    expect(reportSchema.parse(report)).toEqual(report);
  });

  it("rejects unknown severity values", () => {
    const result = reportSchema.safeParse({
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: { name: "demo", root: "/redacted/demo", detectedStacks: [] },
      commandResults: [],
      findings: [
        {
          ruleId: "common.secret.inline",
          severity: "urgent",
          confidence: "high",
          category: "secret",
          titleKo: "민감정보가 코드에 있습니다",
          summaryKo: "API 키로 보이는 문자열이 발견되었습니다.",
          whyItMattersKo: "키가 노출되면 외부인이 서비스를 사용할 수 있습니다.",
          possibleIncidentKo: "요금 폭탄이나 데이터 접근 사고가 날 수 있습니다.",
          files: [],
          evidence: "[REDACTED]",
          fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
        }
      ],
      decision: "block"
    });

    expect(result.success).toBe(false);
  });
});

describe("calculateDecision", () => {
  it("blocks deploy when a blocker finding exists", () => {
    expect(
      calculateDecision([
        {
          ruleId: "common.secret.inline",
          severity: "blocker",
          confidence: "high",
          category: "secret",
          titleKo: "민감정보가 코드에 있습니다",
          summaryKo: "API 키로 보이는 문자열이 발견되었습니다.",
          whyItMattersKo: "키가 노출되면 외부인이 서비스를 사용할 수 있습니다.",
          possibleIncidentKo: "요금 폭탄이나 데이터 접근 사고가 날 수 있습니다.",
          files: [],
          evidence: "[REDACTED]",
          fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
        }
      ], [])
    ).toBe("block");
  });

  it("requires fixes when a command fails", () => {
    expect(
      calculateDecision([], [
        {
          name: "build",
          command: "pnpm build",
          status: "failed",
          durationMs: 1200,
          summary: "Build failed",
          outputPreview: "Type error"
        }
      ])
    ).toBe("fix");
  });
});
```

- [ ] **Step 3: Run tests and verify failure**

Run:

```bash
pnpm --filter @ttalkak/report-schema test
```

Expected: FAIL because `../src/index.js` does not exist.

- [ ] **Step 4: Implement schema**

Create `packages/report-schema/src/index.ts`:

```ts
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
  "command"
]);
export const decisionSchema = z.enum(["block", "fix", "review", "pass"]);

export const stackSchema = z.enum([
  "nextjs",
  "vite",
  "react",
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

export const findingSchema = z.object({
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
  decision: decisionSchema
});

export type Severity = z.infer<typeof severitySchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type Category = z.infer<typeof categorySchema>;
export type DeploymentDecision = z.infer<typeof decisionSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type CommandResult = z.infer<typeof commandResultSchema>;
export type TtalkakReport = z.infer<typeof reportSchema>;

export function calculateDecision(
  findings: Finding[],
  commandResults: CommandResult[]
): DeploymentDecision {
  if (findings.some((finding) => finding.severity === "blocker")) {
    return "block";
  }

  if (
    findings.some((finding) => finding.severity === "high") ||
    commandResults.some((result) => result.status === "failed" || result.status === "timed_out")
  ) {
    return "fix";
  }

  if (findings.some((finding) => finding.severity === "medium" || finding.severity === "low")) {
    return "review";
  }

  return "pass";
}
```

- [ ] **Step 5: Verify package**

Run:

```bash
pnpm --filter @ttalkak/report-schema test
pnpm --filter @ttalkak/report-schema typecheck
```

Expected: both commands PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/report-schema package.json pnpm-lock.yaml
git commit -m "feat: add report schema"
```

Expected: commit succeeds.

## Task 3: Define Rule Catalog Package

**Files:**
- Create: `packages/rule-catalog/package.json`
- Create: `packages/rule-catalog/tsconfig.json`
- Create: `packages/rule-catalog/vitest.config.ts`
- Create: `packages/rule-catalog/src/catalog.ts`
- Create: `packages/rule-catalog/src/index.ts`
- Create: `packages/rule-catalog/tests/catalog.test.ts`

- [ ] **Step 1: Create package config**

Create `packages/rule-catalog/package.json`:

```json
{
  "name": "@ttalkak/rule-catalog",
  "version": "0.0.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run"
  },
  "dependencies": {
    "@ttalkak/report-schema": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Create `packages/rule-catalog/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts"]
}
```

Create `packages/rule-catalog/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});
```

- [ ] **Step 2: Write catalog tests first**

Run after creating `packages/rule-catalog/package.json`:

```bash
pnpm install
```

Expected: workspace dependency links are updated.

Create `packages/rule-catalog/tests/catalog.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getRuleMeta, ruleCatalog } from "../src/index.js";

describe("ruleCatalog", () => {
  it("contains unique rule ids", () => {
    const ids = ruleCatalog.map((rule) => rule.ruleId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("provides Korean explanation and all agent prompts", () => {
    const rule = getRuleMeta("common.secret.inline");
    expect(rule.titleKo).toContain("민감");
    expect(rule.fixPrompt.cursor).toContain("민감정보");
    expect(rule.fixPrompt.claude).toContain("민감정보");
    expect(rule.fixPrompt.codex).toContain("민감정보");
  });
});
```

- [ ] **Step 3: Run tests and verify failure**

Run:

```bash
pnpm --filter @ttalkak/rule-catalog test
```

Expected: FAIL because `../src/index.js` does not exist.

- [ ] **Step 4: Implement catalog**

Create `packages/rule-catalog/src/catalog.ts`:

```ts
import type { Category, Confidence, Severity } from "@ttalkak/report-schema";

export type RuleMeta = {
  ruleId: string;
  category: Category;
  defaultSeverity: Severity;
  defaultConfidence: Confidence;
  titleKo: string;
  summaryKo: string;
  whyItMattersKo: string;
  possibleIncidentKo: string;
  fixPrompt: {
    cursor: string;
    claude: string;
    codex: string;
  };
};

const secretPrompt =
  "이 프로젝트에서 코드나 env 파일에 직접 들어간 민감정보를 제거해줘. 실제 값은 새 환경변수로 옮기고, 커밋된 secret은 폐기/재발급이 필요하다는 안내도 남겨줘. 변경 후 build와 test가 통과하는지 확인해줘.";

export const ruleCatalog: RuleMeta[] = [
  {
    ruleId: "common.secret.inline",
    category: "secret",
    defaultSeverity: "blocker",
    defaultConfidence: "high",
    titleKo: "민감정보가 코드에 직접 들어가 있습니다",
    summaryKo: "API 키, 토큰, 비밀번호로 보이는 문자열이 코드나 설정 파일에서 발견되었습니다.",
    whyItMattersKo:
      "민감정보가 저장소에 들어가면 외부인이 서비스를 사용하거나 데이터에 접근할 수 있습니다.",
    possibleIncidentKo:
      "배포 후 저장소, 빌드 로그, 클라이언트 번들을 통해 키가 노출되어 요금 폭탄이나 개인정보 접근 사고가 날 수 있습니다.",
    fixPrompt: {
      cursor: secretPrompt,
      claude: secretPrompt,
      codex: secretPrompt
    }
  },
  {
    ruleId: "common.env.committed",
    category: "secret",
    defaultSeverity: "high",
    defaultConfidence: "high",
    titleKo: ".env 파일이 커밋될 수 있는 상태입니다",
    summaryKo: ".env 계열 파일이 `.gitignore`에 충분히 막혀 있지 않습니다.",
    whyItMattersKo:
      ".env 파일에는 데이터베이스 주소, 인증 토큰, 결제 키가 들어가는 경우가 많습니다.",
    possibleIncidentKo:
      "실수로 저장소에 올리면 서비스를 비공개로 운영하더라도 민감정보가 퍼질 수 있습니다.",
    fixPrompt: {
      cursor:
        ".gitignore에 .env, .env.*, !.env.example 규칙을 안전하게 정리하고 실제 secret 값이 있는 파일은 커밋 대상에서 제거해줘.",
      claude:
        ".gitignore에 .env, .env.*, !.env.example 규칙을 안전하게 정리하고 실제 secret 값이 있는 파일은 커밋 대상에서 제거해줘.",
      codex:
        ".gitignore에 .env, .env.*, !.env.example 규칙을 안전하게 정리하고 실제 secret 값이 있는 파일은 커밋 대상에서 제거해줘."
    }
  },
  {
    ruleId: "javascript.public-env.secret-name",
    category: "secret",
    defaultSeverity: "high",
    defaultConfidence: "medium",
    titleKo: "브라우저에 공개되는 환경변수 이름이 민감해 보입니다",
    summaryKo: "NEXT_PUBLIC_ 또는 VITE_ 환경변수에 secret, token, private, password 같은 단어가 포함되어 있습니다.",
    whyItMattersKo:
      "Next.js와 Vite의 public env prefix는 값이 브라우저 번들에 포함될 수 있습니다.",
    possibleIncidentKo:
      "서비스 키가 클라이언트로 전달되면 누구나 개발자도구에서 값을 확인할 수 있습니다.",
    fixPrompt: {
      cursor:
        "NEXT_PUBLIC_ 또는 VITE_로 시작하는 민감 환경변수를 서버 전용 환경변수로 바꾸고, 클라이언트에서 직접 secret을 읽지 않도록 API route나 server action으로 분리해줘.",
      claude:
        "NEXT_PUBLIC_ 또는 VITE_로 시작하는 민감 환경변수를 서버 전용 환경변수로 바꾸고, 클라이언트에서 직접 secret을 읽지 않도록 API route나 server action으로 분리해줘.",
      codex:
        "NEXT_PUBLIC_ 또는 VITE_로 시작하는 민감 환경변수를 서버 전용 환경변수로 바꾸고, 클라이언트에서 직접 secret을 읽지 않도록 API route나 server action으로 분리해줘."
    }
  }
];
```

Create `packages/rule-catalog/src/index.ts`:

```ts
export { ruleCatalog, type RuleMeta } from "./catalog.js";

import { ruleCatalog, type RuleMeta } from "./catalog.js";

export function getRuleMeta(ruleId: string): RuleMeta {
  const rule = ruleCatalog.find((item) => item.ruleId === ruleId);

  if (!rule) {
    throw new Error(`Unknown rule id: ${ruleId}`);
  }

  return rule;
}
```

- [ ] **Step 5: Verify package**

Run:

```bash
pnpm --filter @ttalkak/rule-catalog test
pnpm --filter @ttalkak/rule-catalog typecheck
```

Expected: both commands PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/rule-catalog package.json pnpm-lock.yaml
git commit -m "feat: add rule catalog"
```

Expected: commit succeeds.

## Task 4: Build Scanner Context, Redaction, and Report Builder

**Files:**
- Create: `packages/scanner/package.json`
- Create: `packages/scanner/tsconfig.json`
- Create: `packages/scanner/vitest.config.ts`
- Create: `packages/scanner/src/types.ts`
- Create: `packages/scanner/src/project-context.ts`
- Create: `packages/scanner/src/project-detector.ts`
- Create: `packages/scanner/src/redaction.ts`
- Create: `packages/scanner/src/report-builder.ts`
- Create: `packages/scanner/src/index.ts`
- Create: `packages/scanner/tests/project-detector.test.ts`
- Create: `packages/scanner/tests/redaction.test.ts`

- [ ] **Step 1: Create package config**

Create `packages/scanner/package.json`:

```json
{
  "name": "@ttalkak/scanner",
  "version": "0.0.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run"
  },
  "dependencies": {
    "@ttalkak/report-schema": "workspace:*",
    "@ttalkak/rule-catalog": "workspace:*",
    "fast-glob": "^3.3.2",
    "ignore": "^6.0.2"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Create `packages/scanner/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts"]
}
```

Create `packages/scanner/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});
```

- [ ] **Step 2: Write tests first**

Run after creating `packages/scanner/package.json`:

```bash
pnpm install
```

Expected: `fast-glob`, `ignore`, and workspace dependencies are installed.

Create `packages/scanner/tests/project-detector.test.ts`:

```ts
import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createProjectContext } from "../src/project-context.js";

describe("createProjectContext", () => {
  it("detects Next.js and Prisma from package and schema files", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-next-"));
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        name: "demo-next",
        dependencies: {
          next: "16.0.0",
          react: "19.0.0",
          prisma: "6.0.0"
        }
      })
    );
    await writeFile(join(root, "schema.prisma"), "model User { id String @id }");

    const context = await createProjectContext(root);

    expect(context.projectName).toBe("demo-next");
    expect(context.detectedStacks).toEqual(expect.arrayContaining(["nextjs", "react", "prisma"]));
  });

  it("does not classify every Python project as FastAPI", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-django-"));
    await writeFile(join(root, "manage.py"), "");
    await writeFile(join(root, "settings.py"), "DEBUG = False");

    const context = await createProjectContext(root);

    expect(context.detectedStacks).toContain("django");
    expect(context.detectedStacks).not.toContain("fastapi");
  });
});
```

Create `packages/scanner/tests/redaction.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { redactSensitiveText } from "../src/redaction.js";

describe("redactSensitiveText", () => {
  it("redacts likely secret assignments but keeps key names", () => {
    expect(redactSensitiveText("STRIPE_SECRET_KEY=sk_live_1234567890abcdef")).toBe(
      "STRIPE_SECRET_KEY=[REDACTED]"
    );
  });

  it("redacts bearer tokens", () => {
    expect(redactSensitiveText("Authorization: Bearer abcdef1234567890")).toBe(
      "Authorization: Bearer [REDACTED]"
    );
  });

  it("redacts standalone provider secret values", () => {
    expect(redactSensitiveText("const key = 'sk_live_1234567890abcdef';")).toBe(
      "const key = '[REDACTED]';"
    );
  });
});
```

- [ ] **Step 3: Run tests and verify failure**

Run:

```bash
pnpm --filter @ttalkak/scanner test
```

Expected: FAIL because scanner source files do not exist.

- [ ] **Step 4: Implement scanner context and redaction**

Create `packages/scanner/src/types.ts`:

```ts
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
```

Create `packages/scanner/src/redaction.ts`:

```ts
const assignmentPattern =
  /\b([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY|DATABASE_URL|STRIPE|TOSS)[A-Z0-9_]*)\s*=\s*([^\s"'`]+)/gi;

const bearerPattern = /(Authorization:\s*Bearer\s+)([A-Za-z0-9._~+/=-]{12,})/gi;

const standaloneSecretPatterns = [
  /sk_live_[A-Za-z0-9_-]{12,}/gi,
  /AKIA[0-9A-Z]{16}/g,
  /xox[baprs]-[A-Za-z0-9-]{20,}/gi
];

export function redactSensitiveText(input: string): string {
  let output = input
    .replace(assignmentPattern, (_match, key: string) => `${key}=[REDACTED]`)
    .replace(bearerPattern, (_match, prefix: string) => `${prefix}[REDACTED]`);

  for (const pattern of standaloneSecretPatterns) {
    output = output.replace(pattern, "[REDACTED]");
  }

  return output;
}

export function previewEvidence(input: string, maxLength = 240): string {
  const redacted = redactSensitiveText(input).replace(/\s+/g, " ").trim();
  return redacted.length > maxLength ? `${redacted.slice(0, maxLength)}...` : redacted;
}
```

Create `packages/scanner/src/project-detector.ts`:

```ts
import type { DetectedStack } from "./types.js";

type PackageLike = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

export function detectStacks(packageJson: PackageLike | undefined, filePaths: string[]): DetectedStack[] {
  const deps = {
    ...packageJson?.dependencies,
    ...packageJson?.devDependencies
  };

  const stacks = new Set<DetectedStack>();

  if (deps.next || filePaths.some((path) => path === "next.config.js" || path === "next.config.mjs")) {
    stacks.add("nextjs");
  }
  if (deps.vite || filePaths.some((path) => path.startsWith("vite.config."))) {
    stacks.add("vite");
  }
  if (deps.react || deps["react-dom"]) {
    stacks.add("react");
  }
  if (deps.prisma || filePaths.some((path) => path.endsWith("schema.prisma"))) {
    stacks.add("prisma");
  }
  if (deps["drizzle-orm"] || filePaths.some((path) => path.startsWith("drizzle.config."))) {
    stacks.add("drizzle");
  }
  if (filePaths.some((path) => path.includes("settings.py") || path.endsWith("manage.py"))) {
    stacks.add("django");
  }
  if (
    filePaths.some(
      (path) =>
        path.endsWith("main.py") ||
        path.endsWith("app.py") ||
        path.endsWith("api.py") ||
        path.toLowerCase().includes("fastapi")
    )
  ) {
    stacks.add("fastapi");
  }

  if (stacks.size === 0) {
    stacks.add("unknown");
  }

  return [...stacks];
}
```

Create `packages/scanner/src/project-context.ts`:

```ts
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import fg from "fast-glob";
import { detectStacks } from "./project-detector.js";
import type { ProjectContext, ProjectFile } from "./types.js";

const includeGlobs = [
  "package.json",
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "next.config.*",
  "vite.config.*",
  "src/**/*.{ts,tsx,js,jsx,py}",
  "app/**/*.{ts,tsx,js,jsx,py}",
  "api/**/*.{ts,tsx,js,jsx,py}",
  "backend/**/*.{ts,tsx,js,jsx,py}",
  "server/**/*.{ts,tsx,js,jsx,py}",
  "pages/**/*.{ts,tsx,js,jsx}",
  "prisma/**/*",
  "schema.prisma",
  "drizzle/**/*",
  "drizzle.config.*",
  "**/settings.py",
  "manage.py",
  "main.py",
  ".gitignore",
  ".env",
  ".env.*"
];

const ignoreGlobs = [
  "node_modules/**",
  ".next/**",
  "dist/**",
  "build/**",
  ".git/**",
  ".venv/**",
  "venv/**",
  "__pycache__/**"
];

export async function createProjectContext(root: string): Promise<ProjectContext> {
  const paths = await fg(includeGlobs, {
    cwd: root,
    dot: true,
    onlyFiles: true,
    ignore: ignoreGlobs
  });

  const files: ProjectFile[] = [];

  for (const path of paths) {
    const absolutePath = join(root, path);
    const text = await readFile(absolutePath, "utf8").catch(() => "");
    files.push({ path, absolutePath, text });
  }

  const packageFile = files.find((file) => file.path === "package.json");
  const packageJson = packageFile ? JSON.parse(packageFile.text) : undefined;
  const projectName = packageJson?.name ?? basename(root);
  const detectedStacks = detectStacks(packageJson, paths);

  return {
    root,
    projectName,
    detectedStacks,
    files,
    packageJson
  };
}
```

Create `packages/scanner/src/report-builder.ts`:

```ts
import {
  calculateDecision,
  reportSchema,
  type CommandResult,
  type Finding,
  type TtalkakReport
} from "@ttalkak/report-schema";
import type { ProjectContext } from "./types.js";

export function buildReport(
  context: ProjectContext,
  findings: Finding[],
  commandResults: CommandResult[]
): TtalkakReport {
  const report: TtalkakReport = {
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    project: {
      name: context.projectName,
      root: "[LOCAL_PROJECT_ROOT]",
      detectedStacks: context.detectedStacks
    },
    commandResults,
    findings,
    decision: calculateDecision(findings, commandResults)
  };

  return reportSchema.parse(report);
}
```

Create `packages/scanner/src/index.ts`:

```ts
export { createProjectContext } from "./project-context.js";
export { buildReport } from "./report-builder.js";
export { previewEvidence, redactSensitiveText } from "./redaction.js";
export type { ProjectContext, ProjectFile, Rule, ScanResult } from "./types.js";
```

- [ ] **Step 5: Verify package**

Run:

```bash
pnpm --filter @ttalkak/scanner test
pnpm --filter @ttalkak/scanner typecheck
```

Expected: both commands PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/scanner package.json pnpm-lock.yaml
git commit -m "feat: add scanner project context"
```

Expected: commit succeeds.

## Task 5: Implement Common Secret and Env Rules

**Files:**
- Create: `packages/scanner/src/rules/common.ts`
- Modify: `packages/scanner/src/index.ts`
- Modify: `packages/rule-catalog/src/catalog.ts`
- Create: `packages/scanner/tests/rules.test.ts`

- [ ] **Step 1: Add failing tests for common rules**

Create `packages/scanner/tests/rules.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { runCommonRules } from "../src/rules/common.js";
import type { ProjectContext } from "../src/types.js";

function context(files: Array<{ path: string; text: string }>): ProjectContext {
  return {
    root: "/redacted/project",
    projectName: "project",
    detectedStacks: ["unknown"],
    files: files.map((file) => ({
      path: file.path,
      absolutePath: `/redacted/project/${file.path}`,
      text: file.text
    })),
    packageJson: undefined
  };
}

describe("runCommonRules", () => {
  it("flags inline secrets with redacted evidence", () => {
    const findings = runCommonRules(
      context([{ path: "src/api.ts", text: "const key = 'sk_live_1234567890abcdef';" }])
    );

    expect(findings.some((finding) => finding.ruleId === "common.secret.inline")).toBe(true);
    expect(findings[0]?.evidence).not.toContain("sk_live_1234567890abcdef");
  });

  it("flags env files when gitignore does not ignore them", () => {
    const findings = runCommonRules(
      context([
        { path: ".env", text: "DATABASE_URL=postgres://user:password@localhost/db" },
        { path: ".gitignore", text: "node_modules\n" }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("common.env.committed");
  });
});
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```bash
pnpm --filter @ttalkak/scanner test -- tests/rules.test.ts
```

Expected: FAIL because `runCommonRules` does not exist.

- [ ] **Step 3: Implement common rules**

Create `packages/scanner/src/rules/common.ts`:

```ts
import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import { previewEvidence } from "../redaction.js";
import type { ProjectContext, ProjectFile } from "../types.js";

const likelySecretPatterns = [
  /sk_live_[A-Za-z0-9]{12,}/,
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
```

Modify `packages/scanner/src/index.ts`:

```ts
export { createProjectContext } from "./project-context.js";
export { buildReport } from "./report-builder.js";
export { previewEvidence, redactSensitiveText } from "./redaction.js";
export { runCommonRules } from "./rules/common.js";
export type { ProjectContext, ProjectFile, Rule, ScanResult } from "./types.js";
```

- [ ] **Step 4: Verify rules**

Run:

```bash
pnpm --filter @ttalkak/scanner test -- tests/rules.test.ts
pnpm --filter @ttalkak/scanner typecheck
```

Expected: both commands PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/scanner/src/rules/common.ts packages/scanner/src/index.ts packages/scanner/tests/rules.test.ts
git commit -m "feat: detect common secret risks"
```

Expected: commit succeeds.

## Task 6: Add Command Detection and Safe Runner

**Files:**
- Create: `packages/scanner/src/command-runner.ts`
- Create: `packages/scanner/tests/command-runner.test.ts`
- Modify: `packages/scanner/src/index.ts`

- [ ] **Step 1: Write command runner tests first**

Create `packages/scanner/tests/command-runner.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { detectProjectCommands, summarizeOutput } from "../src/command-runner.js";
import type { ProjectContext } from "../src/types.js";

const baseContext: ProjectContext = {
  root: "/redacted/project",
  projectName: "project",
  detectedStacks: ["nextjs"],
  files: [{ path: "pnpm-lock.yaml", absolutePath: "/redacted/project/pnpm-lock.yaml", text: "" }],
  packageJson: {
    scripts: {
      build: "next build",
      lint: "next lint",
      test: "vitest --run"
    }
  }
};

describe("detectProjectCommands", () => {
  it("maps package scripts to pnpm commands when pnpm lockfile exists", () => {
    expect(detectProjectCommands(baseContext)).toEqual([
      { name: "build", command: "pnpm build" },
      { name: "lint", command: "pnpm lint" },
      { name: "test", command: "pnpm test" }
    ]);
  });

  it("falls back to npm run commands when no package-manager lockfile exists", () => {
    expect(detectProjectCommands({ ...baseContext, files: [] })[0]).toEqual({
      name: "build",
      command: "npm run build"
    });
  });
});

describe("summarizeOutput", () => {
  it("redacts and truncates command output", () => {
    const output = summarizeOutput("STRIPE_SECRET_KEY=sk_live_1234567890abcdef\nType error", 80);
    expect(output).toContain("STRIPE_SECRET_KEY=[REDACTED]");
    expect(output).not.toContain("sk_live_1234567890abcdef");
  });
});
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```bash
pnpm --filter @ttalkak/scanner test -- tests/command-runner.test.ts
```

Expected: FAIL because `command-runner.ts` does not exist.

- [ ] **Step 3: Implement command detection and runner**

Create `packages/scanner/src/command-runner.ts`:

```ts
import { spawn } from "node:child_process";
import type { CommandResult } from "@ttalkak/report-schema";
import { redactSensitiveText } from "./redaction.js";
import type { ProjectContext } from "./types.js";

export type RunnableCommand = {
  name: CommandResult["name"];
  command: string;
};

function detectPackageManager(context: ProjectContext): "pnpm" | "npm" | "yarn" | "bun" {
  const filePaths = new Set(context.files.map((file) => file.path));

  if (filePaths.has("pnpm-lock.yaml")) {
    return "pnpm";
  }
  if (filePaths.has("yarn.lock")) {
    return "yarn";
  }
  if (filePaths.has("bun.lock") || filePaths.has("bun.lockb")) {
    return "bun";
  }
  return "npm";
}

function scriptCommand(packageManager: "pnpm" | "npm" | "yarn" | "bun", script: string): string {
  if (packageManager === "npm") {
    return `npm run ${script}`;
  }
  return `${packageManager} ${script}`;
}

export function detectProjectCommands(context: ProjectContext): RunnableCommand[] {
  const scripts = context.packageJson?.scripts ?? {};
  const packageManager = detectPackageManager(context);
  const candidates: Array<[CommandResult["name"], string]> = [
    ["build", "build"],
    ["typecheck", "typecheck"],
    ["lint", "lint"],
    ["test", "test"]
  ];

  return candidates
    .filter(([, script]) => Boolean(scripts[script]))
    .map(([name, script]) => ({
      name,
      command: scriptCommand(packageManager, script)
    }));
}

export function summarizeOutput(output: string, maxLength = 1200): string {
  const clean = redactSensitiveText(output).replace(/\u001b\[[0-9;]*m/g, "");
  return clean.length > maxLength ? `${clean.slice(0, maxLength)}...` : clean;
}

export async function runCommand(
  root: string,
  runnable: RunnableCommand,
  timeoutMs = 120_000
): Promise<CommandResult> {
  const startedAt = Date.now();

  return await new Promise<CommandResult>((resolve) => {
    const [bin, ...args] = runnable.command.split(" ");
    const child = spawn(bin ?? "pnpm", args, {
      cwd: root,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"]
    });

    let output = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      resolve({
        name: runnable.name,
        command: runnable.command,
        status: "timed_out",
        durationMs: Date.now() - startedAt,
        summary: `${runnable.name} timed out`,
        outputPreview: summarizeOutput(output)
      });
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      output += chunk.toString();
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        name: runnable.name,
        command: runnable.command,
        status: code === 0 ? "passed" : "failed",
        durationMs: Date.now() - startedAt,
        summary: code === 0 ? `${runnable.name} passed` : `${runnable.name} failed`,
        outputPreview: summarizeOutput(output)
      });
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({
        name: runnable.name,
        command: runnable.command,
        status: "failed",
        durationMs: Date.now() - startedAt,
        summary: error.message,
        outputPreview: summarizeOutput(output)
      });
    });
  });
}
```

Modify `packages/scanner/src/index.ts`:

```ts
export { detectProjectCommands, runCommand, summarizeOutput } from "./command-runner.js";
export { createProjectContext } from "./project-context.js";
export { buildReport } from "./report-builder.js";
export { previewEvidence, redactSensitiveText } from "./redaction.js";
export { runCommonRules } from "./rules/common.js";
export type { ProjectContext, ProjectFile, Rule, ScanResult } from "./types.js";
```

- [ ] **Step 4: Verify runner**

Run:

```bash
pnpm --filter @ttalkak/scanner test -- tests/command-runner.test.ts
pnpm --filter @ttalkak/scanner typecheck
```

Expected: both commands PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/scanner/src/command-runner.ts packages/scanner/src/index.ts packages/scanner/tests/command-runner.test.ts
git commit -m "feat: add local QA command runner"
```

Expected: commit succeeds.

## Task 7: Add CLI Scan Command

**Files:**
- Create: `packages/cli/package.json`
- Create: `packages/cli/tsconfig.json`
- Create: `packages/cli/vitest.config.ts`
- Create: `packages/cli/src/scan-command.ts`
- Create: `packages/cli/src/index.ts`
- Create: `packages/cli/tests/scan-command.test.ts`

- [ ] **Step 1: Create CLI package config**

Create `packages/cli/package.json`:

```json
{
  "name": "ttalkak",
  "version": "0.0.0",
  "type": "module",
  "bin": {
    "ttalkak": "dist/index.js"
  },
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run"
  },
  "dependencies": {
    "@ttalkak/report-schema": "workspace:*",
    "@ttalkak/scanner": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Create `packages/cli/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts"]
}
```

Create `packages/cli/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});
```

- [ ] **Step 2: Write scan command test first**

Run after creating `packages/cli/package.json`:

```bash
pnpm install
```

Expected: CLI workspace dependencies are linked.

Create `packages/cli/tests/scan-command.test.ts`:

```ts
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { runScanCommand } from "../src/scan-command.js";

describe("runScanCommand", () => {
  it("writes .ttalkak/report.json without running commands by default", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-cli-"));
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "demo", scripts: { build: "echo build" } })
    );
    await writeFile(join(root, ".env"), "STRIPE_SECRET_KEY=sk_live_1234567890abcdef");

    const result = await runScanCommand({ root, runCommands: false });
    const reportText = await readFile(join(root, ".ttalkak", "report.json"), "utf8");
    const report = JSON.parse(reportText);

    expect(result.reportPath).toBe(join(root, ".ttalkak", "report.json"));
    expect(report.findings.length).toBeGreaterThan(0);
    expect(reportText).not.toContain("sk_live_1234567890abcdef");
  });
});
```

- [ ] **Step 3: Run tests and verify failure**

Run:

```bash
pnpm --filter ttalkak test
```

Expected: FAIL because `scan-command.ts` does not exist.

- [ ] **Step 4: Implement scan command**

Create `packages/cli/src/scan-command.ts`:

```ts
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  buildReport,
  createProjectContext,
  detectProjectCommands,
  runCommand,
  runCommonRules
} from "@ttalkak/scanner";

export type ScanCommandOptions = {
  root: string;
  runCommands: boolean;
};

export type ScanCommandResult = {
  reportPath: string;
  findingCount: number;
};

export async function runScanCommand(options: ScanCommandOptions): Promise<ScanCommandResult> {
  const root = resolve(options.root);
  const context = await createProjectContext(root);
  const findings = [...runCommonRules(context)];
  const commandResults = [];

  if (options.runCommands) {
    for (const command of detectProjectCommands(context)) {
      commandResults.push(await runCommand(root, command));
    }
  }

  const report = buildReport(context, findings, commandResults);
  const outputDir = join(root, ".ttalkak");
  const reportPath = join(outputDir, "report.json");

  await mkdir(outputDir, { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  return {
    reportPath,
    findingCount: report.findings.length
  };
}
```

Create `packages/cli/src/index.ts`:

```ts
#!/usr/bin/env node
import { runScanCommand } from "./scan-command.js";

const args = process.argv.slice(2);
const command = args[0];
const runCommands = args.includes("--run-commands");

if (command !== "scan") {
  console.error("Usage: ttalkak scan [--run-commands]");
  process.exit(1);
}

const result = await runScanCommand({
  root: process.cwd(),
  runCommands
});

console.log(`딸깍 리포트 생성 완료: ${result.reportPath}`);
console.log(`발견 항목: ${result.findingCount}개`);
```

- [ ] **Step 5: Verify CLI**

Run:

```bash
pnpm --filter ttalkak test
pnpm --filter ttalkak typecheck
pnpm --filter ttalkak build
```

Expected: all commands PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/cli package.json pnpm-lock.yaml
git commit -m "feat: add ttalkak scan cli"
```

Expected: commit succeeds.

## Task 8: Add Risky Fixtures and CLI Integration Test

**Files:**
- Create: `fixtures/next-risky-app/package.json`
- Create: `fixtures/next-risky-app/.env`
- Create: `fixtures/next-risky-app/src/app/api/admin/route.ts`
- Create: `fixtures/vite-risky-app/package.json`
- Create: `fixtures/vite-risky-app/.env`
- Create: `fixtures/django-risky-app/manage.py`
- Create: `fixtures/django-risky-app/project/settings.py`
- Create: `fixtures/fastapi-risky-app/main.py`
- Modify: `packages/cli/tests/scan-command.test.ts`

- [ ] **Step 1: Add fixture files**

Create `fixtures/next-risky-app/package.json`:

```json
{
  "name": "next-risky-app",
  "scripts": {
    "build": "next build"
  },
  "dependencies": {
    "next": "16.0.0",
    "react": "19.0.0",
    "react-dom": "19.0.0",
    "prisma": "6.0.0"
  }
}
```

Create `fixtures/next-risky-app/.env`:

```dotenv
STRIPE_SECRET_KEY=sk_live_fixture_value_for_detection
NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY=service_role_fixture
```

Create `fixtures/next-risky-app/src/app/api/admin/route.ts`:

```ts
export async function GET() {
  return Response.json({ users: [] });
}
```

Create `fixtures/vite-risky-app/package.json`:

```json
{
  "name": "vite-risky-app",
  "scripts": {
    "build": "vite build"
  },
  "dependencies": {
    "@vitejs/plugin-react": "latest",
    "vite": "latest",
    "react": "latest",
    "react-dom": "latest"
  }
}
```

Create `fixtures/vite-risky-app/.env`:

```dotenv
VITE_STRIPE_SECRET_KEY=sk_live_fixture_value_for_detection
```

Create `fixtures/django-risky-app/manage.py`:

```py
def main():
    print("django fixture")
```

Create `fixtures/django-risky-app/project/settings.py`:

```py
SECRET_KEY = "django-insecure-fixture"
DEBUG = True
ALLOWED_HOSTS = ["*"]
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
```

Create `fixtures/fastapi-risky-app/main.py`:

```py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/admin/users")
def admin_users():
    return []
```

- [ ] **Step 2: Extend CLI test**

Append this test to `packages/cli/tests/scan-command.test.ts`:

```ts
it("scans the next risky fixture", async () => {
  const root = fileURLToPath(new URL("../../../fixtures/next-risky-app", import.meta.url));
  const result = await runScanCommand({ root, runCommands: false });
  const reportText = await readFile(join(root, ".ttalkak", "report.json"), "utf8");
  const report = JSON.parse(reportText);

  expect(result.findingCount).toBeGreaterThan(0);
  expect(report.project.detectedStacks).toContain("nextjs");
  expect(reportText).not.toContain("sk_live_fixture_value_for_detection");
});
```

Add this import at the top of `packages/cli/tests/scan-command.test.ts`:

```ts
import { fileURLToPath } from "node:url";
```

- [ ] **Step 3: Run integration test**

Run:

```bash
pnpm --filter ttalkak test
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add fixtures packages/cli/tests/scan-command.test.ts
git commit -m "test: add risky scan fixtures"
```

Expected: commit succeeds.

## Task 9: Add Next.js and Vite Rules

**Files:**
- Create: `packages/scanner/src/rules/javascript.ts`
- Modify: `packages/scanner/src/index.ts`
- Modify: `packages/cli/src/scan-command.ts`
- Modify: `packages/rule-catalog/src/catalog.ts`
- Modify: `packages/scanner/tests/rules.test.ts`

- [ ] **Step 1: Add tests for JavaScript framework rules**

Append to `packages/scanner/tests/rules.test.ts`:

```ts
import { runJavaScriptRules } from "../src/rules/javascript.js";

describe("runJavaScriptRules", () => {
  it("flags public env names that look secret", () => {
    const findings = runJavaScriptRules(
      context([{ path: ".env", text: "NEXT_PUBLIC_STRIPE_SECRET_KEY=sk_test_value" }])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "javascript.public-env.secret-name"
    );
  });

  it("flags unguarded admin route handlers", () => {
    const findings = runJavaScriptRules(
      context([
        {
          path: "src/app/api/admin/route.ts",
          text: "export async function GET() { return Response.json({ ok: true }) }"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain(
      "javascript.admin-route.unguarded"
    );
  });
});
```

- [ ] **Step 2: Add catalog entries**

Append these entries to the `ruleCatalog` array in `packages/rule-catalog/src/catalog.ts`:

```ts
{
  ruleId: "javascript.admin-route.unguarded",
  category: "auth",
  defaultSeverity: "high",
  defaultConfidence: "medium",
  titleKo: "관리자 API가 인증 확인 없이 열려 있을 수 있습니다",
  summaryKo: "admin 경로의 route handler에서 로그인이나 권한 확인 코드가 보이지 않습니다.",
  whyItMattersKo: "관리자 API는 사용자 목록, 결제 정보, 운영 데이터에 접근하는 경우가 많습니다.",
  possibleIncidentKo: "배포 후 누구나 관리자 API를 호출해 민감 데이터를 조회하거나 변경할 수 있습니다.",
  fixPrompt: {
    cursor: "admin API route에 현재 사용자 인증과 관리자 권한 확인을 추가해줘. 인증 실패는 401, 권한 부족은 403으로 응답하고, 기존 테스트나 build가 통과하는지 확인해줘.",
    claude: "admin API route에 현재 사용자 인증과 관리자 권한 확인을 추가해줘. 인증 실패는 401, 권한 부족은 403으로 응답하고, 기존 테스트나 build가 통과하는지 확인해줘.",
    codex: "admin API route에 현재 사용자 인증과 관리자 권한 확인을 추가해줘. 인증 실패는 401, 권한 부족은 403으로 응답하고, 기존 테스트나 build가 통과하는지 확인해줘."
  }
}
```

- [ ] **Step 3: Implement JavaScript rules**

Create `packages/scanner/src/rules/javascript.ts`:

```ts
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

const publicEnvSecretName = /\b(?:NEXT_PUBLIC|VITE)_[A-Z0-9_]*(?:SECRET|TOKEN|PRIVATE|PASSWORD|SERVICE_ROLE|API_KEY)[A-Z0-9_]*\b/;
const authGuardPattern = /\b(auth|session|getServerSession|currentUser|requireAuth|isAdmin|role|permission|authorize)\b/i;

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
```

Modify `packages/scanner/src/index.ts` to export it:

```ts
export { detectProjectCommands, runCommand, summarizeOutput } from "./command-runner.js";
export { createProjectContext } from "./project-context.js";
export { buildReport } from "./report-builder.js";
export { previewEvidence, redactSensitiveText } from "./redaction.js";
export { runCommonRules } from "./rules/common.js";
export { runJavaScriptRules } from "./rules/javascript.js";
export type { ProjectContext, ProjectFile, Rule, ScanResult } from "./types.js";
```

Modify `packages/cli/src/scan-command.ts` to include `runJavaScriptRules`:

```ts
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  buildReport,
  createProjectContext,
  detectProjectCommands,
  runCommand,
  runCommonRules,
  runJavaScriptRules
} from "@ttalkak/scanner";

export type ScanCommandOptions = {
  root: string;
  runCommands: boolean;
};

export type ScanCommandResult = {
  reportPath: string;
  findingCount: number;
};

export async function runScanCommand(options: ScanCommandOptions): Promise<ScanCommandResult> {
  const root = resolve(options.root);
  const context = await createProjectContext(root);
  const findings = [...runCommonRules(context), ...runJavaScriptRules(context)];
  const commandResults = [];

  if (options.runCommands) {
    for (const command of detectProjectCommands(context)) {
      commandResults.push(await runCommand(root, command));
    }
  }

  const report = buildReport(context, findings, commandResults);
  const outputDir = join(root, ".ttalkak");
  const reportPath = join(outputDir, "report.json");

  await mkdir(outputDir, { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  return {
    reportPath,
    findingCount: report.findings.length
  };
}
```

- [ ] **Step 4: Verify JavaScript rules**

Run:

```bash
pnpm --filter @ttalkak/rule-catalog test
pnpm --filter @ttalkak/scanner test
pnpm --filter ttalkak test
pnpm typecheck
```

Expected: all commands PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rule-catalog packages/scanner packages/cli
git commit -m "feat: add next and vite QA rules"
```

Expected: commit succeeds.

## Task 10: Add Django and FastAPI Rules

**Files:**
- Create: `packages/scanner/src/rules/python.ts`
- Modify: `packages/scanner/src/index.ts`
- Modify: `packages/cli/src/scan-command.ts`
- Modify: `packages/rule-catalog/src/catalog.ts`
- Modify: `packages/scanner/tests/rules.test.ts`

- [ ] **Step 1: Add Python rule tests**

Append to `packages/scanner/tests/rules.test.ts`:

```ts
import { runPythonRules } from "../src/rules/python.js";

describe("runPythonRules", () => {
  it("flags Django DEBUG=True and wildcard ALLOWED_HOSTS", () => {
    const findings = runPythonRules(
      context([
        {
          path: "project/settings.py",
          text: 'DEBUG = True\nALLOWED_HOSTS = ["*"]\nSESSION_COOKIE_SECURE = False'
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toEqual(
      expect.arrayContaining(["python.django.debug-enabled", "python.django.allowed-hosts-wildcard"])
    );
  });

  it("flags FastAPI CORS wildcard with credentials", () => {
    const findings = runPythonRules(
      context([
        {
          path: "main.py",
          text: 'app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True)'
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("python.fastapi.cors-wildcard");
  });
});
```

- [ ] **Step 2: Add catalog entries**

Add entries for these rule ids in `packages/rule-catalog/src/catalog.ts`:

```ts
{
  ruleId: "python.django.debug-enabled",
  category: "framework",
  defaultSeverity: "blocker",
  defaultConfidence: "high",
  titleKo: "Django DEBUG가 켜져 있습니다",
  summaryKo: "Django 설정에서 DEBUG = True가 발견되었습니다.",
  whyItMattersKo: "운영 환경에서 DEBUG가 켜져 있으면 에러 화면에 설정, 경로, 내부 코드 정보가 노출될 수 있습니다.",
  possibleIncidentKo: "장애가 발생했을 때 사용자에게 내부 설정과 코드 일부가 그대로 노출될 수 있습니다.",
  fixPrompt: {
    cursor: "Django 운영 설정에서 DEBUG=False가 되도록 환경변수 기반 설정으로 바꾸고, 로컬 개발에서는 DEBUG=True를 쓸 수 있게 분리해줘.",
    claude: "Django 운영 설정에서 DEBUG=False가 되도록 환경변수 기반 설정으로 바꾸고, 로컬 개발에서는 DEBUG=True를 쓸 수 있게 분리해줘.",
    codex: "Django 운영 설정에서 DEBUG=False가 되도록 환경변수 기반 설정으로 바꾸고, 로컬 개발에서는 DEBUG=True를 쓸 수 있게 분리해줘."
  }
},
{
  ruleId: "python.django.allowed-hosts-wildcard",
  category: "framework",
  defaultSeverity: "high",
  defaultConfidence: "high",
  titleKo: "Django ALLOWED_HOSTS가 와일드카드입니다",
  summaryKo: "ALLOWED_HOSTS에 '*'가 들어 있습니다.",
  whyItMattersKo: "허용할 host를 제한하지 않으면 host header 기반 공격과 잘못된 도메인 접근을 막기 어렵습니다.",
  possibleIncidentKo: "운영 도메인이 아닌 요청이 애플리케이션까지 전달되어 보안 설정이 우회될 수 있습니다.",
  fixPrompt: {
    cursor: "Django ALLOWED_HOSTS를 운영 도메인 목록 기반으로 제한하고, 환경변수에서 쉼표로 받은 도메인을 파싱하도록 바꿔줘.",
    claude: "Django ALLOWED_HOSTS를 운영 도메인 목록 기반으로 제한하고, 환경변수에서 쉼표로 받은 도메인을 파싱하도록 바꿔줘.",
    codex: "Django ALLOWED_HOSTS를 운영 도메인 목록 기반으로 제한하고, 환경변수에서 쉼표로 받은 도메인을 파싱하도록 바꿔줘."
  }
},
{
  ruleId: "python.fastapi.cors-wildcard",
  category: "cors",
  defaultSeverity: "high",
  defaultConfidence: "high",
  titleKo: "FastAPI CORS가 너무 넓게 열려 있습니다",
  summaryKo: "allow_origins=['*']와 allow_credentials=True 조합이 발견되었습니다.",
  whyItMattersKo: "인증 쿠키나 Authorization 헤더를 쓰는 API에서 origin을 넓게 열면 외부 사이트에서 API 호출을 시도할 수 있습니다.",
  possibleIncidentKo: "사용자가 로그인한 상태에서 악성 사이트를 열었을 때 API가 의도치 않게 호출될 수 있습니다.",
  fixPrompt: {
    cursor: "FastAPI CORSMiddleware 설정에서 allow_origins를 운영 프론트엔드 도메인 목록으로 제한하고 credentials 사용 여부를 실제 인증 방식에 맞게 조정해줘.",
    claude: "FastAPI CORSMiddleware 설정에서 allow_origins를 운영 프론트엔드 도메인 목록으로 제한하고 credentials 사용 여부를 실제 인증 방식에 맞게 조정해줘.",
    codex: "FastAPI CORSMiddleware 설정에서 allow_origins를 운영 프론트엔드 도메인 목록으로 제한하고 credentials 사용 여부를 실제 인증 방식에 맞게 조정해줘."
  }
}
```

- [ ] **Step 3: Implement Python rules**

Create `packages/scanner/src/rules/python.ts`:

```ts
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

export function runPythonRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files.filter((item) => item.path.endsWith(".py"))) {
    if (/DEBUG\s*=\s*True/.test(file.text)) {
      findings.push(finding("python.django.debug-enabled", file, "DEBUG = True"));
    }

    if (/ALLOWED_HOSTS\s*=\s*\[[^\]]*["']\*["']/.test(file.text)) {
      findings.push(
        finding("python.django.allowed-hosts-wildcard", file, 'ALLOWED_HOSTS = ["*"]')
      );
    }

    if (
      /CORSMiddleware/.test(file.text) &&
      /allow_origins\s*=\s*\[[^\]]*["']\*["']/.test(file.text) &&
      /allow_credentials\s*=\s*True/.test(file.text)
    ) {
      findings.push(
        finding(
          "python.fastapi.cors-wildcard",
          file,
          "CORSMiddleware allow_origins=['*'] allow_credentials=True"
        )
      );
    }
  }

  return findings;
}
```

Replace `packages/scanner/src/index.ts` with:

```ts
export { detectProjectCommands, runCommand, summarizeOutput } from "./command-runner.js";
export { createProjectContext } from "./project-context.js";
export { buildReport } from "./report-builder.js";
export { previewEvidence, redactSensitiveText } from "./redaction.js";
export { runCommonRules } from "./rules/common.js";
export { runJavaScriptRules } from "./rules/javascript.js";
export { runPythonRules } from "./rules/python.js";
export type { ProjectContext, ProjectFile, Rule, ScanResult } from "./types.js";
```

Modify `packages/cli/src/scan-command.ts` so findings include:

```ts
const findings = [
  ...runCommonRules(context),
  ...runJavaScriptRules(context),
  ...runPythonRules(context)
];
```

- [ ] **Step 4: Verify Python rules**

Run:

```bash
pnpm --filter @ttalkak/rule-catalog test
pnpm --filter @ttalkak/scanner test
pnpm --filter ttalkak test
pnpm typecheck
```

Expected: all commands PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/rule-catalog packages/scanner packages/cli
git commit -m "feat: add django and fastapi QA rules"
```

Expected: commit succeeds.

## Task 11: Add Database, Payment, and Ops Checklist Rules

**Files:**
- Create: `packages/scanner/src/rules/database.ts`
- Create: `packages/scanner/src/rules/payment.ts`
- Create: `packages/scanner/src/rules/ops.ts`
- Modify: `packages/scanner/src/index.ts`
- Modify: `packages/cli/src/scan-command.ts`
- Modify: `packages/rule-catalog/src/catalog.ts`
- Modify: `packages/scanner/tests/rules.test.ts`

- [ ] **Step 1: Add rule tests**

Append to `packages/scanner/tests/rules.test.ts`:

```ts
import { runDatabaseRules } from "../src/rules/database.js";
import { runPaymentRules } from "../src/rules/payment.js";
import { runOpsRules } from "../src/rules/ops.js";

describe("runDatabaseRules", () => {
  it("flags user email without unique in Prisma schema", () => {
    const findings = runDatabaseRules(
      context([
        {
          path: "prisma/schema.prisma",
          text: "model User {\n  id String @id\n  email String\n}"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("database.prisma.email-not-unique");
  });

  it("flags user email without unique in Drizzle schema", () => {
    const findings = runDatabaseRules(
      context([
        {
          path: "src/db/schema.ts",
          text: "export const users = pgTable('users', { id: serial('id').primaryKey(), email: text('email').notNull() });"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("database.drizzle.email-not-unique");
  });
});

describe("runPaymentRules", () => {
  it("flags Stripe webhook without signature verification", () => {
    const findings = runPaymentRules(
      context([
        {
          path: "src/app/api/stripe/webhook/route.ts",
          text: "export async function POST(req: Request) { const body = await req.json(); return Response.json(body); }"
        }
      ])
    );

    expect(findings.map((finding) => finding.ruleId)).toContain("payment.webhook.no-signature");
  });
});

describe("runOpsRules", () => {
  it("adds manual review finding when privacy policy is missing", () => {
    const findings = runOpsRules(context([{ path: "package.json", text: "{}" }]));
    expect(findings.map((finding) => finding.ruleId)).toContain("ops.privacy-policy.missing");
  });
});
```

- [ ] **Step 2: Add catalog entries**

Add these entries to `packages/rule-catalog/src/catalog.ts`:

```ts
{
  ruleId: "database.prisma.email-not-unique",
  category: "database",
  defaultSeverity: "medium",
  defaultConfidence: "medium",
  titleKo: "사용자 이메일이 중복될 수 있습니다",
  summaryKo: "Prisma User 모델의 email 필드에 @unique가 없습니다.",
  whyItMattersKo: "로그인, 초대, 결제 고객 연결에서 이메일 중복은 계정 혼선과 권한 문제로 이어질 수 있습니다.",
  possibleIncidentKo: "같은 이메일을 가진 계정이 여러 개 생겨 로그인이나 결제 데이터가 잘못 연결될 수 있습니다.",
  fixPrompt: {
    cursor: "Prisma User 모델의 email 필드가 로그인 식별자로 쓰이는지 확인하고, 맞다면 @unique를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터가 있을 때의 처리 방법도 함께 제안해줘.",
    claude: "Prisma User 모델의 email 필드가 로그인 식별자로 쓰이는지 확인하고, 맞다면 @unique를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터가 있을 때의 처리 방법도 함께 제안해줘.",
    codex: "Prisma User 모델의 email 필드가 로그인 식별자로 쓰이는지 확인하고, 맞다면 @unique를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터가 있을 때의 처리 방법도 함께 제안해줘."
  }
},
{
  ruleId: "database.drizzle.email-not-unique",
  category: "database",
  defaultSeverity: "medium",
  defaultConfidence: "low",
  titleKo: "Drizzle 사용자 이메일 unique 확인이 필요합니다",
  summaryKo: "Drizzle users 테이블의 email 컬럼에서 unique 제약이나 uniqueIndex를 찾지 못했습니다.",
  whyItMattersKo: "이메일이 로그인 식별자나 결제 고객 연결에 쓰이면 중복 계정과 권한 혼선이 생길 수 있습니다.",
  possibleIncidentKo: "같은 이메일로 여러 사용자가 만들어져 주문, 구독, 관리자 권한이 잘못 연결될 수 있습니다.",
  fixPrompt: {
    cursor: "Drizzle schema에서 users.email이 로그인 식별자로 쓰이는지 확인하고, 맞다면 email 컬럼에 .unique() 또는 uniqueIndex를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터 처리 방법도 함께 제안해줘.",
    claude: "Drizzle schema에서 users.email이 로그인 식별자로 쓰이는지 확인하고, 맞다면 email 컬럼에 .unique() 또는 uniqueIndex를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터 처리 방법도 함께 제안해줘.",
    codex: "Drizzle schema에서 users.email이 로그인 식별자로 쓰이는지 확인하고, 맞다면 email 컬럼에 .unique() 또는 uniqueIndex를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터 처리 방법도 함께 제안해줘."
  }
},
{
  ruleId: "payment.webhook.no-signature",
  category: "payment",
  defaultSeverity: "blocker",
  defaultConfidence: "medium",
  titleKo: "결제 webhook 검증이 보이지 않습니다",
  summaryKo: "결제 webhook route에서 signature 검증 코드가 발견되지 않았습니다.",
  whyItMattersKo: "Webhook은 결제 완료, 환불, 구독 변경 같은 중요한 상태를 바꾸기 때문에 발신자 검증이 필요합니다.",
  possibleIncidentKo: "외부인이 가짜 결제 완료 요청을 보내 유료 기능을 열거나 주문 상태를 조작할 수 있습니다.",
  fixPrompt: {
    cursor: "결제 webhook route에서 Stripe/Toss가 제공하는 signature 검증을 추가해줘. raw body를 사용해야 하는지 확인하고, 검증 실패 시 400을 반환하게 만들어줘. 결제 상태 변경은 signature 검증 이후에만 실행되도록 정리해줘.",
    claude: "결제 webhook route에서 Stripe/Toss가 제공하는 signature 검증을 추가해줘. raw body를 사용해야 하는지 확인하고, 검증 실패 시 400을 반환하게 만들어줘. 결제 상태 변경은 signature 검증 이후에만 실행되도록 정리해줘.",
    codex: "결제 webhook route에서 Stripe/Toss가 제공하는 signature 검증을 추가해줘. raw body를 사용해야 하는지 확인하고, 검증 실패 시 400을 반환하게 만들어줘. 결제 상태 변경은 signature 검증 이후에만 실행되도록 정리해줘."
  }
},
{
  ruleId: "ops.privacy-policy.missing",
  category: "ops",
  defaultSeverity: "low",
  defaultConfidence: "low",
  titleKo: "개인정보 처리방침 확인이 필요합니다",
  summaryKo: "프로젝트에서 개인정보 처리방침 파일이나 페이지를 찾지 못했습니다.",
  whyItMattersKo: "회원가입, 이메일 수집, 결제, 분석 도구를 쓰는 서비스는 개인정보 처리 안내가 필요할 수 있습니다.",
  possibleIncidentKo: "서비스 공개 후 사용자 문의, 앱 심사, 광고 심사, 결제 심사에서 운영 준비 부족으로 막힐 수 있습니다.",
  fixPrompt: {
    cursor: "이 프로젝트가 수집하는 개인정보 항목을 코드에서 확인하고, 한국어 개인정보 처리방침 초안을 작성해줘. 이메일, 결제, 분석 도구, 쿠키 사용 여부를 반영해줘.",
    claude: "이 프로젝트가 수집하는 개인정보 항목을 코드에서 확인하고, 한국어 개인정보 처리방침 초안을 작성해줘. 이메일, 결제, 분석 도구, 쿠키 사용 여부를 반영해줘.",
    codex: "이 프로젝트가 수집하는 개인정보 항목을 코드에서 확인하고, 한국어 개인정보 처리방침 초안을 작성해줘. 이메일, 결제, 분석 도구, 쿠키 사용 여부를 반영해줘."
  }
}
```

- [ ] **Step 3: Implement database rules**

Create `packages/scanner/src/rules/database.ts`:

```ts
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
    if (userModel?.[0] && /email\s+String/.test(userModel[0]) && !/email\s+String[^\n]*@unique/.test(userModel[0])) {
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
```

- [ ] **Step 4: Implement payment rules**

Create `packages/scanner/src/rules/payment.ts`:

```ts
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
    const verifiesSignature = /(constructEvent|signature|webhookSecret|verify|svix-id|svix-signature)/i.test(file.text);

    if (isWebhookRoute && mentionsPayment && !verifiesSignature) {
      findings.push(finding("payment.webhook.no-signature", file, file.path));
    }
  }

  return findings;
}
```

- [ ] **Step 5: Implement ops checklist rules**

Create `packages/scanner/src/rules/ops.ts`:

```ts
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
```

Replace `packages/scanner/src/index.ts` with:

```ts
export { detectProjectCommands, runCommand, summarizeOutput } from "./command-runner.js";
export { createProjectContext } from "./project-context.js";
export { buildReport } from "./report-builder.js";
export { previewEvidence, redactSensitiveText } from "./redaction.js";
export { runCommonRules } from "./rules/common.js";
export { runDatabaseRules } from "./rules/database.js";
export { runJavaScriptRules } from "./rules/javascript.js";
export { runOpsRules } from "./rules/ops.js";
export { runPaymentRules } from "./rules/payment.js";
export { runPythonRules } from "./rules/python.js";
export type { ProjectContext, ProjectFile, Rule, ScanResult } from "./types.js";
```

Replace the imports and findings construction in `packages/cli/src/scan-command.ts` with:

```ts
import {
  buildReport,
  createProjectContext,
  detectProjectCommands,
  runCommand,
  runCommonRules,
  runDatabaseRules,
  runJavaScriptRules,
  runOpsRules,
  runPaymentRules,
  runPythonRules
} from "@ttalkak/scanner";

const findings = [
  ...runCommonRules(context),
  ...runJavaScriptRules(context),
  ...runPythonRules(context),
  ...runDatabaseRules(context),
  ...runPaymentRules(context),
  ...runOpsRules(context)
];
```

- [ ] **Step 6: Verify combined scanner**

Run:

```bash
pnpm --filter @ttalkak/rule-catalog test
pnpm --filter @ttalkak/scanner test
pnpm --filter ttalkak test
pnpm typecheck
```

Expected: all commands PASS.

- [ ] **Step 7: Commit**

```bash
git add packages/rule-catalog packages/scanner packages/cli
git commit -m "feat: add database payment and ops QA rules"
```

Expected: commit succeeds.

## Task 12: Scaffold Web Dashboard

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/next.config.mjs`
- Create: `apps/web/postcss.config.mjs`
- Create: `apps/web/tailwind.config.ts`
- Create: `apps/web/app/globals.css`
- Create: `apps/web/app/layout.tsx`
- Create: `apps/web/app/page.tsx`
- Create: `apps/web/lib/report-view-model.ts`
- Create: `apps/web/features/summary/DecisionSummary.tsx`
- Create: `apps/web/features/summary/decision-summary.test.tsx`

- [ ] **Step 1: Create web package config**

Create `apps/web/package.json`:

```json
{
  "name": "@ttalkak/web",
  "version": "0.0.0",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run"
  },
  "dependencies": {
    "@ttalkak/report-schema": "workspace:*",
    "next": "^16.2.10",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@testing-library/react": "^16.1.0",
    "@types/react": "^19.0.2",
    "@types/react-dom": "^19.0.2",
    "jsdom": "^25.0.1",
    "tailwindcss": "^3.4.17",
    "postcss": "^8.5.1",
    "autoprefixer": "^10.4.20",
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Create `apps/web/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "preserve",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowJs": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "incremental": true,
    "noEmit": true,
    "plugins": [{ "name": "next" }]
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Create `apps/web/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["features/**/*.test.tsx", "lib/**/*.test.ts"]
  }
});
```

Create `apps/web/next.config.mjs`:

```js
/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;
```

Create `apps/web/postcss.config.mjs`:

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
};
```

Create `apps/web/tailwind.config.ts`:

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {}
  },
  plugins: []
};

export default config;
```

- [ ] **Step 2: Write summary component test first**

Run after creating `apps/web/package.json`:

```bash
pnpm install
```

Expected: Next.js, React, Tailwind, Testing Library, and jsdom are installed.

Create `apps/web/features/summary/decision-summary.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DecisionSummary } from "./DecisionSummary";

describe("DecisionSummary", () => {
  it("renders Korean deployment decision text", () => {
    render(<DecisionSummary decision="block" findingCount={3} />);
    expect(screen.getByText("배포 막기")).toBeTruthy();
    expect(screen.getByText("발견 항목 3개")).toBeTruthy();
  });
});
```

- [ ] **Step 3: Implement dashboard shell**

Create `apps/web/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  background: #f8fafc;
  color: #111827;
}
```

Create `apps/web/app/layout.tsx`:

```tsx
import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "딸깍",
  description: "출시 전 자동 QA"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
```

Create `apps/web/lib/report-view-model.ts`:

```ts
import type { DeploymentDecision } from "@ttalkak/report-schema";

export function decisionLabel(decision: DeploymentDecision): string {
  switch (decision) {
    case "block":
      return "배포 막기";
    case "fix":
      return "고치고 배포";
    case "review":
      return "확인 필요";
    case "pass":
      return "통과";
  }
}
```

Create `apps/web/features/summary/DecisionSummary.tsx`:

```tsx
import type { DeploymentDecision } from "@ttalkak/report-schema";
import { decisionLabel } from "../../lib/report-view-model";

export function DecisionSummary({
  decision,
  findingCount
}: {
  decision: DeploymentDecision;
  findingCount: number;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <p className="text-sm font-medium text-slate-500">딸깍 QA 결과</p>
      <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
        {decisionLabel(decision)}
      </h1>
      <p className="mt-2 text-sm text-slate-600">발견 항목 {findingCount}개</p>
    </section>
  );
}
```

Create `apps/web/app/page.tsx`:

```tsx
import { DecisionSummary } from "../features/summary/DecisionSummary";

export default function Page() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-6 py-8">
      <header>
        <p className="text-sm font-semibold text-slate-500">딸깍</p>
        <h1 className="mt-2 text-2xl font-bold tracking-normal text-slate-950">
          출시 전 자동 QA
        </h1>
      </header>
      <DecisionSummary decision="pass" findingCount={0} />
    </main>
  );
}
```

- [ ] **Step 4: Verify web shell**

Run:

```bash
pnpm --filter @ttalkak/web test
pnpm --filter @ttalkak/web typecheck
pnpm --filter @ttalkak/web build
```

Expected: all commands PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web package.json pnpm-lock.yaml
git commit -m "feat: scaffold web dashboard"
```

Expected: commit succeeds.

## Task 13: Add Report Import, Finding List, Detail, and Prompt Copy

**Files:**
- Create: `apps/web/features/import-report/ReportImporter.tsx`
- Create: `apps/web/features/import-report/report-importer.test.tsx`
- Create: `apps/web/features/findings/FindingList.tsx`
- Create: `apps/web/features/findings/FindingDetail.tsx`
- Create: `apps/web/features/findings/findings.test.tsx`
- Modify: `apps/web/app/page.tsx`

- [ ] **Step 1: Add component tests**

Create `apps/web/features/import-report/report-importer.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReportImporter } from "./ReportImporter";

describe("ReportImporter", () => {
  it("parses a selected report file", async () => {
    const onImport = vi.fn();
    render(<ReportImporter onImport={onImport} />);

    const input = screen.getByLabelText("report.json 가져오기");
    const file = new File(
      [
        JSON.stringify({
          schemaVersion: "1.0.0",
          generatedAt: "2026-07-09T00:00:00.000Z",
          project: { name: "demo", root: "/redacted/demo", detectedStacks: ["nextjs"] },
          commandResults: [],
          findings: [],
          decision: "pass"
        })
      ],
      "report.json",
      { type: "application/json" }
    );

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(onImport).toHaveBeenCalledWith(
        expect.objectContaining({ project: expect.objectContaining({ name: "demo" }) })
      );
    });
  });

  it("shows a Korean error when the selected file is not a valid report", async () => {
    const onImport = vi.fn();
    render(<ReportImporter onImport={onImport} />);

    const input = screen.getByLabelText("report.json 가져오기");
    const file = new File(["not-json"], "report.json", { type: "application/json" });

    fireEvent.change(input, { target: { files: [file] } });

    expect((await screen.findByRole("alert")).textContent).toBe("리포트 파일을 읽을 수 없습니다.");
    expect(onImport).not.toHaveBeenCalled();
  });
});
```

Create `apps/web/features/findings/findings.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Finding } from "@ttalkak/report-schema";
import { FindingDetail } from "./FindingDetail";
import { FindingList } from "./FindingList";

const finding: Finding = {
  ruleId: "common.secret.inline",
  severity: "blocker",
  confidence: "high",
  category: "secret",
  titleKo: "민감정보가 코드에 직접 들어가 있습니다",
  summaryKo: "API 키가 발견되었습니다.",
  whyItMattersKo: "키가 노출되면 외부인이 사용할 수 있습니다.",
  possibleIncidentKo: "요금 폭탄이 날 수 있습니다.",
  files: [{ path: "src/api.ts" }],
  evidence: "STRIPE_SECRET_KEY=[REDACTED]",
  fixPrompt: {
    cursor: "Cursor prompt",
    claude: "Claude prompt",
    codex: "Codex prompt"
  }
};

describe("FindingList", () => {
  it("renders finding titles", () => {
    render(<FindingList findings={[finding]} selectedRuleId={finding.ruleId} onSelect={() => {}} />);
    expect(screen.getByText("민감정보가 코드에 직접 들어가 있습니다")).toBeTruthy();
  });
});

describe("FindingDetail", () => {
  it("renders incident explanation and prompts", () => {
    render(<FindingDetail finding={finding} />);
    expect(screen.getByText("요금 폭탄이 날 수 있습니다.")).toBeTruthy();
    expect(screen.getByText("Cursor prompt")).toBeTruthy();
  });

  it("copies the fix prompt", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true
    });

    render(<FindingDetail finding={finding} />);
    fireEvent.click(screen.getByRole("button", { name: "수정 프롬프트 복사" }));

    expect(writeText).toHaveBeenCalledWith("Cursor prompt");
  });
});
```

- [ ] **Step 2: Implement finding components**

Create `apps/web/features/findings/FindingList.tsx`:

```tsx
"use client";

import type { Finding } from "@ttalkak/report-schema";

export function FindingList({
  findings,
  selectedRuleId,
  onSelect
}: {
  findings: Finding[];
  selectedRuleId: string | null;
  onSelect: (ruleId: string) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-950">발견 항목</h2>
      </div>
      <div className="divide-y divide-slate-100">
        {findings.map((finding) => (
          <button
            key={`${finding.ruleId}-${finding.files[0]?.path ?? "project"}`}
            type="button"
            onClick={() => onSelect(finding.ruleId)}
            className={`w-full px-4 py-3 text-left ${
              selectedRuleId === finding.ruleId ? "bg-slate-100" : "bg-white"
            }`}
          >
            <p className="text-sm font-semibold text-slate-950">{finding.titleKo}</p>
            <p className="mt-1 text-xs text-slate-500">
              {finding.severity} · {finding.confidence}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
```

Create `apps/web/features/findings/FindingDetail.tsx`:

```tsx
"use client";

import type { Finding } from "@ttalkak/report-schema";

export function FindingDetail({ finding }: { finding: Finding | null }) {
  if (!finding) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
        항목을 선택하세요.
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-bold tracking-normal text-slate-950">{finding.titleKo}</h2>
      <p className="mt-3 text-sm text-slate-700">{finding.summaryKo}</p>
      <div className="mt-5 grid gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-950">왜 위험한가요?</h3>
          <p className="mt-1 text-sm text-slate-700">{finding.whyItMattersKo}</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-950">어떤 사고가 날 수 있나요?</h3>
          <p className="mt-1 text-sm text-slate-700">{finding.possibleIncidentKo}</p>
        </div>
        <div>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-950">수정 프롬프트</h3>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(finding.fixPrompt.cursor);
              }}
              className="rounded-md bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
            >
              수정 프롬프트 복사
            </button>
          </div>
          <pre className="mt-2 whitespace-pre-wrap rounded-md bg-slate-950 p-4 text-sm text-white">
            {finding.fixPrompt.cursor}
          </pre>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Implement report importer**

Create `apps/web/features/import-report/ReportImporter.tsx`:

```tsx
"use client";

import { useState } from "react";
import { reportSchema, type TtalkakReport } from "@ttalkak/report-schema";

export function ReportImporter({ onImport }: { onImport: (report: TtalkakReport) => void }) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid gap-3">
      <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm font-medium text-slate-700">
        report.json 가져오기
        <input
          aria-label="report.json 가져오기"
          className="sr-only"
          type="file"
          accept="application/json,.json"
          onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) {
              return;
            }

            try {
              const text = await file.text();
              const report = reportSchema.parse(JSON.parse(text));
              setError(null);
              onImport(report);
            } catch {
              setError("리포트 파일을 읽을 수 없습니다.");
            }
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 4: Wire page state**

Replace `apps/web/app/page.tsx` with:

```tsx
"use client";

import { useMemo, useState } from "react";
import type { TtalkakReport } from "@ttalkak/report-schema";
import { FindingDetail } from "../features/findings/FindingDetail";
import { FindingList } from "../features/findings/FindingList";
import { ReportImporter } from "../features/import-report/ReportImporter";
import { DecisionSummary } from "../features/summary/DecisionSummary";

export default function Page() {
  const [report, setReport] = useState<TtalkakReport | null>(null);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);

  const selectedFinding = useMemo(() => {
    if (!report || !selectedRuleId) {
      return report?.findings[0] ?? null;
    }
    return report.findings.find((finding) => finding.ruleId === selectedRuleId) ?? null;
  }, [report, selectedRuleId]);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-6 py-8">
      <header>
        <p className="text-sm font-semibold text-slate-500">딸깍</p>
        <h1 className="mt-2 text-2xl font-bold tracking-normal text-slate-950">
          출시 전 자동 QA
        </h1>
      </header>

      {report ? (
        <>
          <DecisionSummary decision={report.decision} findingCount={report.findings.length} />
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <FindingList
              findings={report.findings}
              selectedRuleId={selectedFinding?.ruleId ?? null}
              onSelect={setSelectedRuleId}
            />
            <FindingDetail finding={selectedFinding} />
          </div>
        </>
      ) : (
        <ReportImporter onImport={setReport} />
      )}
    </main>
  );
}
```

- [ ] **Step 5: Verify web interactions**

Run:

```bash
pnpm --filter @ttalkak/web test
pnpm --filter @ttalkak/web typecheck
pnpm --filter @ttalkak/web build
```

Expected: all commands PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web
git commit -m "feat: render imported QA reports"
```

Expected: commit succeeds.

## Task 14: Add Browser IndexedDB Report Storage

**Files:**
- Create: `apps/web/lib/report-storage.ts`
- Create: `apps/web/lib/report-storage.test.ts`
- Modify: `apps/web/app/page.tsx`

- [ ] **Step 1: Write storage tests**

Create `apps/web/lib/report-storage.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import type { TtalkakReport } from "@ttalkak/report-schema";
import { toStoredReport } from "./report-storage";

describe("toStoredReport", () => {
  it("creates a compact stored report record", () => {
    const report: TtalkakReport = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: { name: "demo", root: "/redacted/demo", detectedStacks: ["nextjs"] },
      commandResults: [],
      findings: [],
      decision: "pass"
    };

    expect(toStoredReport(report)).toEqual({
      id: "demo-2026-07-09T00:00:00.000Z",
      projectName: "demo",
      generatedAt: "2026-07-09T00:00:00.000Z",
      decision: "pass",
      findingCount: 0,
      report
    });
  });
});
```

- [ ] **Step 2: Implement storage helpers**

Create `apps/web/lib/report-storage.ts`:

```ts
import type { DeploymentDecision, TtalkakReport } from "@ttalkak/report-schema";

export type StoredReport = {
  id: string;
  projectName: string;
  generatedAt: string;
  decision: DeploymentDecision;
  findingCount: number;
  report: TtalkakReport;
};

const databaseName = "ttalkak-v1";
const storeName = "reports";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(databaseName, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function toStoredReport(report: TtalkakReport): StoredReport {
  return {
    id: `${report.project.name}-${report.generatedAt}`,
    projectName: report.project.name,
    generatedAt: report.generatedAt,
    decision: report.decision,
    findingCount: report.findings.length,
    report
  };
}

export async function loadStoredReports(): Promise<StoredReport[]> {
  if (typeof window === "undefined") {
    return [];
  }

  const database = await openDatabase();

  return await new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => {
      resolve(
        (request.result as StoredReport[]).sort((a, b) =>
          b.generatedAt.localeCompare(a.generatedAt)
        )
      );
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveStoredReport(report: TtalkakReport): Promise<StoredReport[]> {
  const database = await openDatabase();
  const storedReport = toStoredReport(report);

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    store.put(storedReport);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });

  return loadStoredReports();
}
```

- [ ] **Step 3: Save imported report**

Modify `apps/web/app/page.tsx` so `ReportImporter` receives this handler:

```tsx
onImport={async (nextReport) => {
  await saveStoredReport(nextReport);
  setReport(nextReport);
}}
```

Add import:

```tsx
import { saveStoredReport } from "../lib/report-storage";
```

- [ ] **Step 4: Verify storage**

Run:

```bash
pnpm --filter @ttalkak/web test
pnpm --filter @ttalkak/web typecheck
pnpm --filter @ttalkak/web build
```

Expected: all commands PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/report-storage.ts apps/web/lib/report-storage.test.ts apps/web/app/page.tsx
git commit -m "feat: store imported reports in indexeddb"
```

Expected: commit succeeds.

## Task 15: Add End-to-End Verification and Usage Docs

**Files:**
- Create: `apps/web/playwright.config.ts`
- Create: `apps/web/e2e/fixtures/pass-report.json`
- Create: `apps/web/e2e/report-import.spec.ts`
- Modify: `apps/web/package.json`
- Create: `docs/usage/v1-local-scan.md`
- Create: `docs/verification/v1-dogfood-checklist.md`
- Modify: `README.md`
- Modify: `package.json`

- [ ] **Step 1: Add Playwright dependency and script**

Modify `apps/web/package.json`:

```json
{
  "name": "@ttalkak/web",
  "version": "0.0.0",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "@ttalkak/report-schema": "workspace:*",
    "next": "^16.2.10",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@testing-library/react": "^16.1.0",
    "@playwright/test": "^1.49.1",
    "@types/react": "^19.0.2",
    "@types/react-dom": "^19.0.2",
    "jsdom": "^25.0.1",
    "tailwindcss": "^3.4.17",
    "postcss": "^8.5.1",
    "autoprefixer": "^10.4.20",
    "typescript": "^5.7.2",
    "vitest": "^2.1.8"
  }
}
```

Run:

```bash
pnpm install
```

Expected: Playwright test package is installed and lockfile is updated.

- [ ] **Step 2: Add Playwright config and fixture**

Create `apps/web/playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: true
  },
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry"
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
});
```

Create `apps/web/e2e/fixtures/pass-report.json`:

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-07-09T00:00:00.000Z",
  "project": {
    "name": "demo",
    "root": "/redacted/demo",
    "detectedStacks": ["nextjs"]
  },
  "commandResults": [],
  "findings": [],
  "decision": "pass"
}
```

Create `apps/web/e2e/report-import.spec.ts`:

```ts
import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

test("imports a 딸깍 report and renders the decision", async ({ page }) => {
  await page.goto("/");

  const fileInput = page.getByLabel("report.json 가져오기");
  await fileInput.setInputFiles(
    fileURLToPath(new URL("./fixtures/pass-report.json", import.meta.url))
  );

  await expect(page.getByText("통과")).toBeVisible();
  await expect(page.getByText("발견 항목 0개")).toBeVisible();
});
```

- [ ] **Step 3: Verify browser import flow**

Run:

```bash
pnpm --filter @ttalkak/web test:e2e
```

Expected: Playwright opens the web app and PASSes the report import test.

- [ ] **Step 4: Add usage guide**

Create `docs/usage/v1-local-scan.md`:

````md
# 딸깍 V1 로컬 스캔 사용법

1. 검사할 프로젝트 루트로 이동합니다.

```bash
cd /path/to/project
```

2. 딸깍 스캔을 실행합니다.

```bash
npx ttalkak scan
```

3. 생성된 파일을 확인합니다.

```bash
ls .ttalkak/report.json
```

4. 딸깍 웹 대시보드에서 `report.json`을 가져옵니다.

5. 결과가 `배포 막기` 또는 `고치고 배포`이면 상세 항목의 수정 프롬프트를 Cursor, Claude, Codex에 붙여넣고 수정합니다.
````

Create `docs/verification/v1-dogfood-checklist.md`:

```md
# 딸깍 V1 Dogfood Checklist

실제 운영 프로젝트에서 확인할 항목:

- `npx ttalkak scan`이 30초 안에 report를 생성한다.
- report에 원본 secret 값이 포함되지 않는다.
- build, lint, test 실패가 command result로 기록된다.
- Next.js 또는 Vite public env 위험을 찾는다.
- Django 또는 FastAPI debug/CORS 위험을 찾는다.
- webhook signature 누락 의심을 찾는다.
- finding 설명을 비전공자가 읽어도 다음 행동을 이해할 수 있다.
```

- [ ] **Step 5: Update README**

Replace `README.md` with:

````md
# 딸깍

딸깍은 바이브코딩으로 만든 프로젝트를 배포하기 전에 로컬에서 자동 QA하는 도구입니다.

## V1 구조

- `ttalkak scan`: 로컬 프로젝트를 검사하고 `.ttalkak/report.json`을 생성합니다.
- 웹 대시보드: 생성된 report JSON을 브라우저에서 가져와 결과를 보여줍니다.
- 서버 저장소: V1에서는 사용하지 않습니다.

## 개발

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

## 사용

```bash
npx ttalkak scan
```

생성된 `.ttalkak/report.json`을 딸깍 웹 대시보드에서 가져옵니다.
````

- [ ] **Step 6: Add root verification script**

Modify root `package.json` scripts:

```json
{
  "scripts": {
    "build": "pnpm -r build",
    "test": "vitest --run --passWithNoTests",
    "typecheck": "pnpm -r typecheck",
    "lint": "pnpm -r lint",
    "verify": "pnpm test && pnpm typecheck && pnpm build"
  }
}
```

- [ ] **Step 7: Run full verification**

Run:

```bash
pnpm verify
pnpm --filter @ttalkak/web test:e2e
```

Expected: PASS for tests, typecheck, build, and browser report import.

- [ ] **Step 8: Commit**

```bash
git add README.md package.json apps/web/package.json apps/web/playwright.config.ts apps/web/e2e docs/usage/v1-local-scan.md docs/verification/v1-dogfood-checklist.md pnpm-lock.yaml
git commit -m "test: add v1 browser verification"
```

Expected: commit succeeds.

## Final Acceptance Checklist

Run these commands from the repository root:

```bash
pnpm install
pnpm verify
pnpm --filter ttalkak build
node packages/cli/dist/index.js scan
```

Expected:

- `pnpm verify` passes.
- CLI writes `.ttalkak/report.json`.
- Report validates against `@ttalkak/report-schema`.
- Generated report does not contain raw secret values from fixtures.
- Web dashboard builds successfully.
- Web dashboard can import a sample report.

## Implementation Notes

- The first version intentionally uses rule-based detection. Do not introduce LLM API calls in V1.
- The first version intentionally uses browser IndexedDB for imported reports. Do not add Supabase, Postgres, or server persistence in V1.
- Command execution must remain opt-in through `--run-commands`.
- If any test fixture writes `.ttalkak/report.json`, keep `.ttalkak` ignored by git.
