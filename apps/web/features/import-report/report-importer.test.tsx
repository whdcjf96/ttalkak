import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReportImporter } from "./ReportImporter";

describe("ReportImporter", () => {
  it("shows local scan instructions before importing", () => {
    render(<ReportImporter onImport={() => {}} />);

    expect(screen.getByRole("heading", { name: "딸깍" })).toBeTruthy();
    expect(screen.getByText("README.md")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Quick Start" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "AI에게 시켜서 스캔" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Usage" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Why not just ask AI?" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Security Model" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "What 딸깍 checks" })).toBeTruthy();
    expect(screen.getByText("AI에게 막연히 묻지 않고, 고정된 출시 전 체크리스트를 매번 같은 기준으로 돌립니다.")).toBeTruthy();
    expect(screen.getByText("질문을 몰라도 됨")).toBeTruthy();
    expect(screen.getByText("결과가 남음")).toBeTruthy();
    expect(screen.getByText("먼저 로컬에서 스캔하세요")).toBeTruthy();
    expect(screen.getAllByText("npx ttalkak@latest scan .").length).toBeGreaterThan(0);
    expect(screen.getByText(".ttalkak/report.json")).toBeTruthy();
    expect(screen.getByText("코드는 업로드하지 않고 결과 JSON만 읽습니다.")).toBeTruthy();
    expect(screen.getByText("빌드/테스트까지 같이 확인")).toBeTruthy();
    expect(screen.getByText("의존성 취약점까지 확인")).toBeTruthy();
  });

  it("generates an AI execution prompt from a GitHub repository link", () => {
    render(<ReportImporter onImport={() => {}} />);

    fireEvent.change(screen.getByLabelText("GitHub 저장소 링크"), {
      target: { value: "https://github.com/example/demo" }
    });

    const prompt = screen.getByLabelText("AI 실행 프롬프트") as HTMLTextAreaElement;

    expect(prompt.value).toContain("https://github.com/example/demo");
    expect(prompt.value).toContain("npx ttalkak@latest scan . --run-commands");
    expect(prompt.value).toContain(".ttalkak/report.json");
    expect(prompt.value).toContain("코드를 임의로 수정하지 말고");
    expect(screen.getByText("터미널이 익숙하지 않아도 됩니다")).toBeTruthy();
    expect(screen.getByText("프롬프트 복사")).toBeTruthy();
  });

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
