import { describe, expect, it } from "vitest";
import { calculateDecision, reportSchema, type TtalkakReport } from "../src/index.js";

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

  it("accepts optional scan metadata while legacy reports remain valid", () => {
    const report = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-10T00:00:00.000Z",
      project: { name: "demo", root: "/redacted/demo", detectedStacks: ["nextjs"] },
      commandResults: [],
      findings: [],
      decision: "pass",
      metadata: {
        toolVersion: "0.1.0",
        durationMs: 42,
        filesScanned: 7,
        checks: [
          {
            name: "static-analysis",
            status: "passed",
            summary: "Static security rules completed."
          },
          {
            name: "vulnerability-audit",
            status: "not_requested",
            summary: "Dependency audit was not requested."
          }
        ]
      }
    } as const;

    expect(reportSchema.parse(report)).toEqual(report);
  });

  it("accepts optional skipped-file metadata without changing the report schema version", () => {
    const report = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-10T00:00:00.000Z",
      project: { name: "demo", root: "/redacted/demo", detectedStacks: ["fastapi"] },
      commandResults: [],
      findings: [],
      decision: "pass",
      metadata: {
        toolVersion: "0.1.0",
        durationMs: 42,
        filesScanned: 7,
        filesSkipped: 3,
        skippedFiles: [
          { path: "routers/oversized.py", reason: "too_large" },
          { path: "api/unreadable.ts", reason: "unreadable" },
          { path: "api/binary.ts", reason: "binary" }
        ],
        checks: []
      }
    } as const;

    expect(reportSchema.parse(report)).toEqual(report);
  });

  it("accepts legacy findings without an id", () => {
    const report = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: {
        name: "demo",
        root: "/redacted/demo",
        detectedStacks: ["nextjs"]
      },
      commandResults: [],
      findings: [
        {
          ruleId: "common.secret.inline",
          severity: "blocker",
          confidence: "high",
          category: "secret",
          titleKo: "민감정보가 코드에 있습니다",
          summaryKo: "API 키로 보이는 문자열이 발견되었습니다.",
          whyItMattersKo: "키가 노출되면 외부인이 서비스를 사용할 수 있습니다.",
          possibleIncidentKo: "요금 폭탄이나 데이터 접근 사고가 날 수 있습니다.",
          files: [{ path: "src/api.ts" }],
          evidence: "[REDACTED]",
          fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
        }
      ],
      decision: "block"
    } as const;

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

  it("accepts security baseline categories and standard mappings", () => {
    const report: TtalkakReport = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: {
        name: "demo",
        root: "/redacted/demo",
        detectedStacks: ["nextjs"]
      },
      commandResults: [],
      findings: [
        {
          ruleId: "security.injection.raw-sql",
          severity: "high",
          confidence: "medium",
          category: "security",
          titleKo: "사용자 입력이 raw SQL에 들어갈 수 있습니다",
          summaryKo: "raw SQL 문자열 조합이 발견되었습니다.",
          whyItMattersKo: "SQL injection으로 데이터가 노출될 수 있습니다.",
          possibleIncidentKo: "주문이나 사용자 데이터가 조회/변경될 수 있습니다.",
          files: [{ path: "src/api.ts", line: 4 }],
          evidence: "$queryRawUnsafe",
          standards: {
            owaspTop10: ["A05:2025 Injection"],
            cwe: ["CWE-89"]
          },
          fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
        },
        {
          ruleId: "supply-chain.dependency-vulnerability",
          severity: "blocker",
          confidence: "high",
          category: "supply-chain",
          titleKo: "알려진 critical 의존성 취약점이 있습니다",
          summaryKo: "lockfile audit에서 critical 취약점이 발견되었습니다.",
          whyItMattersKo: "이미 공개된 취약점은 자동화 공격 대상이 되기 쉽습니다.",
          possibleIncidentKo: "배포 후 취약 패키지를 통해 서버 권한이나 데이터가 노출될 수 있습니다.",
          files: [{ path: "package.json" }],
          evidence: "demo-lib critical",
          standards: {
            owaspTop10: ["A03:2025 Software Supply Chain Failures"]
          },
          fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
        }
      ],
      decision: "block"
    };

    expect(reportSchema.parse(report)).toEqual(report);
  });
});

describe("calculateDecision", () => {
  it("blocks deploy when a blocker finding exists", () => {
    expect(
      calculateDecision(
        [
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
        ],
        []
      )
    ).toBe("block");
  });

  it("does not block deployment on a medium-confidence blocker pattern", () => {
    expect(
      calculateDecision(
        [
          {
            ruleId: "security.injection.command-exec",
            severity: "blocker",
            confidence: "medium",
            category: "security",
            titleKo: "명령 실행 가능성이 있습니다",
            summaryKo: "명령 실행 패턴이 발견되었습니다.",
            whyItMattersKo: "외부 입력이 연결되면 위험합니다.",
            possibleIncidentKo: "서버 명령이 실행될 수 있습니다.",
            files: [{ path: "src/task.ts" }],
            evidence: "exec(",
            fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
          }
        ],
        []
      )
    ).toBe("fix");
  });

  it("reviews medium-confidence high findings instead of requiring a fix", () => {
    expect(
      calculateDecision(
        [
          {
            ruleId: "security.injection.raw-sql",
            severity: "high",
            confidence: "medium",
            category: "security",
            titleKo: "raw SQL 검토가 필요합니다",
            summaryKo: "raw SQL 패턴이 발견되었습니다.",
            whyItMattersKo: "외부 입력이 연결되면 위험합니다.",
            possibleIncidentKo: "데이터가 노출될 수 있습니다.",
            files: [{ path: "src/query.ts" }],
            evidence: "sql.raw(",
            fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
          }
        ],
        []
      )
    ).toBe("review");
  });

  it("requires fixes when a command fails", () => {
    expect(
      calculateDecision(
        [],
        [
          {
            name: "build",
            command: "pnpm build",
            status: "failed",
            durationMs: 1200,
            summary: "Build failed",
            outputPreview: "Type error"
          }
        ]
      )
    ).toBe("fix");
  });

  it("requires review when a scan check fails without findings or command failures", () => {
    expect(
      calculateDecision([], [], [
        { name: "vulnerability-audit", status: "failed", summary: "Network lookup failed." }
      ])
    ).toBe("review");

    expect(
      calculateDecision([], [], [
        { name: "vulnerability-audit", status: "timed_out", summary: "Audit timed out." }
      ])
    ).toBe("review");
  });

  it("keeps blocker and fix priorities above failed scan checks", () => {
    const failedCheck = [
      { name: "vulnerability-audit", status: "failed" as const, summary: "Network lookup failed." }
    ];

    expect(
      calculateDecision(
        [
          {
            ruleId: "common.secret.inline",
            severity: "blocker",
            confidence: "high",
            category: "secret",
            titleKo: "민감정보가 코드에 있습니다",
            summaryKo: "API 키가 발견되었습니다.",
            whyItMattersKo: "키가 노출되면 외부인이 사용할 수 있습니다.",
            possibleIncidentKo: "데이터가 노출될 수 있습니다.",
            files: [],
            evidence: "[REDACTED]",
            fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
          }
        ],
        [],
        failedCheck
      )
    ).toBe("block");

    expect(
      calculateDecision(
        [
          {
            ruleId: "payment.webhook.no-signature",
            severity: "high",
            confidence: "high",
            category: "payment",
            titleKo: "결제 webhook 검증이 보이지 않습니다",
            summaryKo: "서명 검증 없이 webhook을 처리할 수 있습니다.",
            whyItMattersKo: "공격자가 결제 이벤트를 위조할 수 있습니다.",
            possibleIncidentKo: "유료 기능이 부정 사용될 수 있습니다.",
            files: [],
            evidence: "webhook handler",
            fixPrompt: { cursor: "fix", claude: "fix", codex: "fix" }
          }
        ],
        [],
        failedCheck
      )
    ).toBe("fix");
  });
});
