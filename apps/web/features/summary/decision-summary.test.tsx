import { render, screen } from "@testing-library/react";
import type { Finding } from "@ttalkak/report-schema";
import { describe, expect, it } from "vitest";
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
});
