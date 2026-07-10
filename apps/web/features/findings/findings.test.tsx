import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Finding } from "@ttalkak/report-schema";
import Page from "../../app/page";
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
  it("shows an imported report without opening IndexedDB", async () => {
    const open = vi.fn(() => {
      throw new Error("IndexedDB must not be used for imported reports");
    });
    vi.stubGlobal("indexedDB", { open });

    try {
      const report = {
        schemaVersion: "1.0.0",
        generatedAt: "2026-07-09T00:00:00.000Z",
        project: { name: "memory-only-demo", root: "/redacted/demo", detectedStacks: ["nextjs"] },
        commandResults: [],
        findings: [],
        decision: "pass"
      };

      render(<Page />);
      const file = new File([JSON.stringify(report)], "report.json", { type: "application/json" });
      fireEvent.change(screen.getByLabelText("report.json 가져오기"), {
        target: { files: [file] }
      });

      expect(await screen.findByText("memory-only-demo")).toBeTruthy();
      expect(open).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("renders finding titles", () => {
    render(<FindingList findings={[finding]} selectedFindingId={finding.id ?? null} onSelect={() => {}} />);
    expect(screen.getByText("민감정보가 코드에 직접 들어가 있습니다")).toBeTruthy();
  });

  it("shows a useful empty state when there are no findings", () => {
    render(<FindingList findings={[]} selectedFindingId={null} onSelect={() => {}} />);
    expect(screen.getByText("발견 항목이 없습니다")).toBeTruthy();
    expect(screen.getByText("수정 후 다시 스캔해서 결과가 유지되는지 확인하세요.")).toBeTruthy();
  });

  it("uses a stable fallback identity when a legacy finding has no id", () => {
    const onSelect = vi.fn();

    render(<FindingList findings={[finding]} selectedFindingId={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /민감정보가 코드에 직접/ }));

    expect(onSelect).toHaveBeenCalledWith("legacy-finding-0");
  });

  it("shows the second duplicate-rule finding after it is selected", async () => {
    const secondFinding: Finding = {
      ...finding,
      id: "finding-second",
      files: [{ path: "src/second.ts" }],
      evidence: "SECOND_SECRET=[REDACTED]"
    };
    const report = {
      schemaVersion: "1.0.0",
      generatedAt: "2026-07-09T00:00:00.000Z",
      project: { name: "demo", root: "/redacted/demo", detectedStacks: ["nextjs"] },
      commandResults: [],
      findings: [{ ...finding, id: "finding-first" }, secondFinding],
      decision: "block"
    };

    render(<Page />);
    const file = new File([JSON.stringify(report)], "report.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("report.json 가져오기"), {
      target: { files: [file] }
    });

    await screen.findByText("src/api.ts");
    fireEvent.click(screen.getAllByRole("button", { name: /민감정보가 코드에 직접/ })[1]!);

    expect(screen.getByText("src/second.ts")).toBeTruthy();
    expect(screen.getByText("SECOND_SECRET=[REDACTED]")).toBeTruthy();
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
