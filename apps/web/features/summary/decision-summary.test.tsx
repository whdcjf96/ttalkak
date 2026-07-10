import { render, screen } from "@testing-library/react";
import type { Finding } from "@ttalkak/report-schema";
import { describe, expect, it, vi } from "vitest";
import { DecisionSummary } from "./DecisionSummary";

const highFinding: Finding = {
  ruleId: "payment.webhook.no-signature",
  severity: "high",
  confidence: "high",
  category: "payment",
  titleKo: "결제 webhook 검증이 보이지 않습니다",
  summaryKo: "서명 검증 없이 webhook을 처리할 수 있습니다.",
  whyItMattersKo: "공격자가 결제 완료 이벤트를 위조할 수 있습니다.",
  possibleIncidentKo: "결제하지 않은 사용자가 유료 기능을 사용할 수 있습니다.",
  files: [{ path: "src/webhook.ts" }],
  evidence: "webhook handler",
  fixPrompt: {
    cursor: "Cursor prompt",
    claude: "Claude prompt",
    codex: "Codex prompt"
  }
};

describe("DecisionSummary", () => {
  it("renders Korean deployment decision text", () => {
    render(
      <DecisionSummary
        decision="block"
        findingCount={3}
        projectName="demo"
        detectedStacks={["nextjs", "react"]}
        generatedAt="2026-07-09T00:00:00.000Z"
        commandCount={2}
        topFindings={[highFinding]}
      />
    );
    expect(screen.getByText("배포 막기")).toBeTruthy();
    expect(screen.getByText("지금 배포 판단")).toBeTruthy();
    expect(screen.getByText("발견 항목 3개")).toBeTruthy();
    expect(screen.getByText("demo")).toBeTruthy();
    expect(screen.getByText("nextjs · react")).toBeTruthy();
    expect(screen.getByText("실행된 명령 2개")).toBeTruthy();
    expect(screen.getByText("Blocker/High부터 수정하고 다시 스캔하세요.")).toBeTruthy();
    expect(screen.getByText("먼저 고칠 Top 3")).toBeTruthy();
    expect(screen.getByText("결제 webhook 검증이 보이지 않습니다")).toBeTruthy();
    expect(screen.getByText("공격자가 결제 완료 이벤트를 위조할 수 있습니다.")).toBeTruthy();
  });

  it("guides the next step when the report has no findings", () => {
    render(
      <DecisionSummary
        decision="pass"
        findingCount={0}
        projectName="demo"
        detectedStacks={["nextjs"]}
        generatedAt="2026-07-09T00:00:00.000Z"
        commandCount={0}
        topFindings={[]}
      />
    );

    expect(screen.getByText("통과")).toBeTruthy();
    expect(screen.getByText("발견 항목 0개")).toBeTruthy();
    expect(screen.getByText("배포 전 마지막으로 실제 환경변수와 결제/로그인 플로우를 수동 확인하세요.")).toBeTruthy();
  });

  it("guides review decisions to inspect findings and incomplete checks", () => {
    render(
      <DecisionSummary
        decision="review"
        findingCount={0}
        projectName="demo"
        detectedStacks={["nextjs"]}
        generatedAt="2026-07-10T00:00:00.000Z"
        commandCount={0}
        topFindings={[]}
      />
    );

    expect(
      screen.getByText("확인이 필요한 항목과 실행하지 못한 점검을 확인한 뒤 배포하세요.")
    ).toBeTruthy();
  });

  it("shows failed and timed out checks in the execution failure area", () => {
    render(
      <DecisionSummary
        decision="fix"
        findingCount={0}
        projectName="demo"
        detectedStacks={["nextjs"]}
        generatedAt="2026-07-10T00:00:00.000Z"
        commandCount={0}
        checks={[
          { name: "static-analysis", status: "passed", summary: "Static security rules completed." },
          {
            name: "vulnerability-audit",
            status: "failed",
            summary: "audit executable unavailable"
          },
          {
            name: "dependency-audit",
            status: "timed_out",
            summary: "Dependency audit timed out."
          }
        ]}
        topFindings={[]}
      />
    );

    expect(screen.getByText("실행하지 못한 점검")).toBeTruthy();
    expect(screen.getByText("vulnerability-audit: 실행 실패")).toBeTruthy();
    expect(screen.getByText("dependency-audit: 시간 초과")).toBeTruthy();
    expect(screen.getByText("audit executable unavailable")).toBeTruthy();
    expect(screen.queryByText("선택 점검 상태")).toBeNull();
  });

  it("shows unrequested and unsupported checks in a neutral optional-check area", () => {
    render(
      <DecisionSummary
        decision="pass"
        findingCount={0}
        projectName="demo"
        detectedStacks={["nextjs"]}
        generatedAt="2026-07-10T00:00:00.000Z"
        commandCount={0}
        checks={[
          {
            name: "vulnerability-audit",
            status: "not_requested",
            summary: "Dependency audit was not requested."
          },
          {
            name: "license-check",
            status: "not_supported",
            summary: "No supported lockfile was found."
          }
        ]}
        topFindings={[]}
      />
    );

    expect(screen.getByText("선택 점검 상태")).toBeTruthy();
    expect(screen.getByText("vulnerability-audit: 요청하지 않아 실행하지 않음")).toBeTruthy();
    expect(screen.getByText("license-check: 지원되는 lockfile이 없어 실행하지 않음")).toBeTruthy();
    expect(screen.queryByText("실행하지 못한 점검")).toBeNull();
  });

  it("shows scanned and skipped file counts from report metadata", () => {
    render(
      <DecisionSummary
        decision="review"
        findingCount={0}
        projectName="demo"
        detectedStacks={["fastapi"]}
        generatedAt="2026-07-10T00:00:00.000Z"
        commandCount={0}
        filesScanned={12}
        filesSkipped={2}
        topFindings={[]}
      />
    );

    expect(screen.getByText("Scan files")).toBeTruthy();
    expect(screen.getByText("분석 12개 · 제외 2개")).toBeTruthy();
  });

  it("uses finding IDs and legacy indexes for unique Top 3 keys", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const identifiedFinding = { ...highFinding, id: "finding-1" };

    render(
      <DecisionSummary
        decision="review"
        findingCount={2}
        projectName="demo"
        detectedStacks={["nextjs"]}
        generatedAt="2026-07-10T00:00:00.000Z"
        commandCount={0}
        topFindings={[
          identifiedFinding,
          { ...identifiedFinding, id: "finding-2" },
          { ...highFinding }
        ]}
      />
    );

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
