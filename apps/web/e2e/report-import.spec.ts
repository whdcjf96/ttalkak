import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

test("imports a 딸깍 report and renders the decision", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("README.md")).toBeVisible();
  await expect(page.getByRole("heading", { name: "AI에게 시켜서 스캔" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quick Start" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Why not just ask AI?" })).toBeVisible();
  await expect(page.getByText("먼저 로컬에서 스캔하세요")).toBeVisible();
  await expect(page.getByText("질문을 몰라도 됨")).toBeVisible();
  await page.getByLabel("GitHub 저장소 링크", { exact: true }).fill("https://github.com/example/demo");
  await expect(page.getByRole("textbox", { name: "AI 실행 프롬프트" })).toHaveValue(
    /npx ttalkak@latest scan \. --run-commands/
  );
  await expect(
    page
      .locator("section")
      .filter({ hasText: "Quick Start" })
      .getByText("npx ttalkak@latest scan .", { exact: true })
  ).toBeVisible();

  const fileInput = page.getByLabel("report.json 가져오기");
  await fileInput.setInputFiles(
    fileURLToPath(new URL("./fixtures/pass-report.json", import.meta.url))
  );

  await expect(page.getByText("통과")).toBeVisible();
  await expect(page.getByText("지금 배포 판단")).toBeVisible();
  await expect(page.getByText("발견 항목 0개")).toBeVisible();
  await expect(
    page.getByText("배포 전 마지막으로 실제 환경변수와 결제/로그인 플로우를 수동 확인하세요.")
  ).toBeVisible();
});
