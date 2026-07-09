import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
  standards: {
    owaspTop10: ["A03:2025 Software Supply Chain Failures"],
    cwe: ["CWE-89"]
  },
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

  it("shows a useful empty state when there are no findings", () => {
    render(<FindingList findings={[]} selectedRuleId={null} onSelect={() => {}} />);
    expect(screen.getByText("발견 항목이 없습니다")).toBeTruthy();
    expect(screen.getByText("수정 후 다시 스캔해서 결과가 유지되는지 확인하세요.")).toBeTruthy();
  });
});

describe("FindingDetail", () => {
  it("renders incident explanation and prompts", () => {
    render(<FindingDetail finding={finding} />);
    expect(screen.getByText("요금 폭탄이 날 수 있습니다.")).toBeTruthy();
    expect(screen.getByText("A03:2025 Software Supply Chain Failures")).toBeTruthy();
    expect(screen.getByText("CWE-89")).toBeTruthy();
    expect(screen.getByText("src/api.ts")).toBeTruthy();
    expect(screen.getByText("STRIPE_SECRET_KEY=[REDACTED]")).toBeTruthy();
    expect(screen.getByText("Cursor prompt")).toBeTruthy();
    expect(screen.getByText("Claude prompt")).toBeTruthy();
    expect(screen.getByText("Codex prompt")).toBeTruthy();
  });

  it("copies the selected fix prompt", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true
    });

    render(<FindingDetail finding={finding} />);
    fireEvent.click(screen.getByRole("button", { name: "Claude 프롬프트 복사" }));

    expect(writeText).toHaveBeenCalledWith("Claude prompt");
  });
});
