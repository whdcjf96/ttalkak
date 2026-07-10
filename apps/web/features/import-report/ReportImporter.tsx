"use client";

import { useState } from "react";
import { reportSchema, type TtalkakReport } from "@ttalkak/report-schema";

type AiPromptTarget = "cursor" | "claude" | "codex";

const coverageItems = [
  "secret/.env",
  "auth/admin",
  "CORS",
  "Next/Vite/React",
  "Django/FastAPI",
  "Prisma/Drizzle",
  "webhook",
  "dependency"
];

const usageRows = [
  {
    label: "기본 스캔",
    command: "npx ttalkak@latest scan .",
    description: "코드를 로컬에서 읽고 출시 전 위험 신호를 report.json으로 만듭니다."
  },
  {
    label: "빌드/테스트까지 같이 확인",
    command: "npx ttalkak@latest scan . --run-commands",
    description: "프로젝트의 build, typecheck, lint, test 명령까지 함께 실행합니다."
  },
  {
    label: "의존성 취약점까지 확인",
    command: "npx ttalkak@latest scan . --with-vuln-audit",
    description: "패키지 매니저의 audit 명령으로 high/critical 취약점을 리포트에 포함합니다."
  }
];

const aiDifferenceItems = [
  {
    title: "질문을 몰라도 됨",
    body: "보안, 인증, CORS, DB, 결제처럼 비전공자가 놓치기 쉬운 질문을 체크리스트가 대신 던집니다."
  },
  {
    title: "결과가 남음",
    body: "스캔 시점, 위험도, 근거, 수정 프롬프트가 report.json으로 남아 다음 배포 전에도 비교할 수 있습니다."
  },
  {
    title: "같은 기준 반복",
    body: "그날의 프롬프트 감각에 기대지 않고 같은 프로젝트를 같은 출시 전 기준으로 다시 확인합니다."
  }
];

const aiPromptTargets: Array<{ key: AiPromptTarget; label: string }> = [
  { key: "cursor", label: "Cursor" },
  { key: "claude", label: "Claude" },
  { key: "codex", label: "Codex" }
];

const aiPromptTargetIntro: Record<AiPromptTarget, string> = {
  cursor: "Cursor에서 이 GitHub 저장소를 열고 딸깍 배포 전 QA를 실행해줘.",
  claude: "Claude에서 이 GitHub 저장소를 기준으로 딸깍 배포 전 QA를 실행해줘.",
  codex: "Codex에서 이 GitHub 저장소를 기준으로 딸깍 배포 전 QA를 실행해줘."
};

function buildAiExecutionPrompt(repoUrl: string, target: AiPromptTarget): string {
  const repository = repoUrl.trim() || "[GitHub 저장소 링크]";

  return `${aiPromptTargetIntro[target]}

저장소:
${repository}

해야 할 일:
1. 저장소를 열거나 clone 해줘.
2. 프로젝트 루트에서 다음 명령을 실행해줘:
   npx ttalkak@latest scan . --run-commands
3. 실행이 끝나면 .ttalkak/report.json 파일이 생성됐는지 확인해줘.
4. 코드를 임의로 수정하지 말고, 먼저 리포트 생성까지만 해줘.
5. 생성된 .ttalkak/report.json 파일을 내가 딸깍 웹 대시보드에 업로드할 수 있게 준비해줘.

주의:
- 딸깍 웹에는 코드가 아니라 report.json만 업로드해.
- private 저장소라면 접근 권한이 있는 워크스페이스에서만 진행해.`;
}

function readBrowserFileText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function ReportImporter({
  onImport,
  compact = false
}: {
  onImport: (report: TtalkakReport) => void | Promise<void>;
  compact?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [aiPromptTarget, setAiPromptTarget] = useState<AiPromptTarget>("cursor");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  const aiExecutionPrompt = buildAiExecutionPrompt(repoUrl, aiPromptTarget);

  async function copyAiExecutionPrompt() {
    try {
      await navigator.clipboard?.writeText(aiExecutionPrompt);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  const input = (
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
          const text = await readBrowserFileText(file);
          const report = reportSchema.parse(JSON.parse(text));
          setError(null);
          await onImport(report);
        } catch {
          setError("리포트 파일을 읽을 수 없습니다.");
        }
      }}
    />
  );

  if (compact) {
    return (
      <div className="grid gap-2">
        <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-slate-950 hover:text-slate-950">
          새 report.json 가져오기
          {input}
        </label>
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <article className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-red-400" />
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="h-3 w-3 rounded-full bg-emerald-400" />
        </div>
        <p className="text-xs font-semibold text-slate-500">README.md</p>
      </div>

      <div className="grid gap-8 px-5 py-7 sm:px-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8">
        <div className="min-w-0">
          <header className="border-b border-slate-200 pb-6">
            <h2 className="text-3xl font-bold tracking-normal text-slate-950">딸깍</h2>
            <p className="mt-3 text-base leading-7 text-slate-700">
              딸깍 만든 코드, 딸깍 배포하기 전에. 로컬에서 프로젝트를 스캔하고 웹에서는
              결과 JSON만 가져와 출시 전 QA 리포트와 수정 프롬프트를 확인합니다.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-md bg-slate-950 px-2 py-1 text-xs font-bold text-white">
                local-first
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                no code upload
              </span>
              <span className="rounded-md bg-sky-50 px-2 py-1 text-xs font-bold text-sky-700">
                pre-release QA
              </span>
            </div>
          </header>

          <section className="border-b border-slate-200 py-6">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
              <div>
                <h3 className="text-xl font-bold tracking-normal text-slate-950">
                  AI에게 시켜서 스캔
                </h3>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  터미널이 익숙하지 않아도 됩니다
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  GitHub 링크를 넣으면 Cursor, Claude, Codex에 붙여넣을 실행 프롬프트를
                  만듭니다. 딸깍 웹은 저장소를 읽거나 저장하지 않고, 링크는 프롬프트에만
                  들어갑니다.
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                <p className="font-semibold text-slate-950">추천 흐름</p>
                <p className="mt-1">GitHub 링크 입력 → AI가 스캔 실행 → report.json 업로드</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4">
              <label className="grid gap-2 text-sm font-semibold text-slate-950">
                GitHub 저장소 링크
                <input
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950"
                  value={repoUrl}
                  onChange={(event) => {
                    setRepoUrl(event.currentTarget.value);
                    setCopyState("idle");
                  }}
                  placeholder="https://github.com/owner/repo"
                  type="url"
                />
              </label>

              <div className="flex flex-wrap gap-2" aria-label="AI 도구 선택">
                {aiPromptTargets.map((target) => {
                  const isSelected = aiPromptTarget === target.key;

                  return (
                    <button
                      key={target.key}
                      className={`rounded-md border px-3 py-2 text-sm font-bold transition ${
                        isSelected
                          ? "border-slate-950 bg-slate-950 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-slate-950 hover:text-slate-950"
                      }`}
                      type="button"
                      onClick={() => {
                        setAiPromptTarget(target.key);
                        setCopyState("idle");
                      }}
                    >
                      {target.label}
                    </button>
                  );
                })}
              </div>

              <label className="grid gap-2 text-sm font-semibold text-slate-950">
                AI 실행 프롬프트
                <textarea
                  className="min-h-64 resize-y rounded-md border border-slate-300 bg-slate-950 px-3 py-3 font-mono text-xs leading-6 text-white outline-none focus:border-slate-500"
                  readOnly
                  value={aiExecutionPrompt}
                />
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  className="rounded-md bg-slate-950 px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800"
                  type="button"
                  onClick={() => {
                    void copyAiExecutionPrompt();
                  }}
                >
                  프롬프트 복사
                </button>
                {copyState === "copied" ? (
                  <p className="text-sm font-medium text-emerald-700">복사했습니다.</p>
                ) : null}
                {copyState === "failed" ? (
                  <p className="text-sm font-medium text-red-700">
                    복사할 수 없습니다. 프롬프트를 직접 선택해 복사하세요.
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="border-b border-slate-200 py-6">
            <h3 className="text-xl font-bold tracking-normal text-slate-950">Quick Start</h3>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              먼저 로컬에서 스캔하세요
            </p>
            <ol className="mt-4 grid gap-4 text-sm leading-6 text-slate-700">
              <li>
                <span className="font-semibold text-slate-950">1. 프로젝트 루트로 이동</span>
                <p className="mt-1">
                  배포하려는 Next.js, Vite, Django, FastAPI 프로젝트 폴더에서 터미널을
                  엽니다.
                </p>
              </li>
              <li>
                <span className="font-semibold text-slate-950">2. 로컬 스캐너 실행</span>
                <code className="mt-2 block overflow-x-auto rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white">
                  npx ttalkak@latest scan .
                </code>
              </li>
              <li>
                <span className="font-semibold text-slate-950">3. 리포트 가져오기</span>
                <p className="mt-1">
                  생성된 <code className="rounded bg-slate-100 px-1.5 py-0.5">.ttalkak/report.json</code>
                  을 아래 업로드 영역에 넣습니다.
                </p>
              </li>
            </ol>
          </section>

          <section className="border-b border-slate-200 py-6">
            <h3 className="text-xl font-bold tracking-normal text-slate-950">Usage</h3>
            <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
              <div className="grid grid-cols-[140px_1fr] border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500 sm:grid-cols-[180px_1fr_1fr]">
                <div className="px-3 py-2">Option</div>
                <div className="px-3 py-2">Command</div>
                <div className="hidden px-3 py-2 sm:block">Use when</div>
              </div>
              {usageRows.map((row) => (
                <div
                  key={row.command}
                  className="grid grid-cols-[140px_1fr] border-b border-slate-100 text-sm last:border-b-0 sm:grid-cols-[180px_1fr_1fr]"
                >
                  <div className="px-3 py-3 font-semibold text-slate-950">{row.label}</div>
                  <div className="min-w-0 px-3 py-3">
                    <code className="block overflow-x-auto whitespace-nowrap rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-900">
                      {row.command}
                    </code>
                  </div>
                  <div className="hidden px-3 py-3 text-slate-600 sm:block">{row.description}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="border-b border-slate-200 py-6">
            <h3 className="text-xl font-bold tracking-normal text-slate-950">
              Why not just ask AI?
            </h3>
            <p className="mt-3 text-sm leading-6 text-slate-700">
              AI에게 막연히 묻지 않고, 고정된 출시 전 체크리스트를 매번 같은 기준으로
              돌립니다.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {aiDifferenceItems.map((item) => (
                <div key={item.title} className="border-l-4 border-slate-300 bg-slate-50 p-3">
                  <p className="text-sm font-bold text-slate-950">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border-b border-slate-200 py-6">
            <h3 className="text-xl font-bold tracking-normal text-slate-950">Security Model</h3>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              코드는 업로드하지 않고 결과 JSON만 읽습니다.
            </p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-slate-700">
              <li>로컬 스캐너가 프로젝트 파일을 읽고 리포트를 생성합니다.</li>
              <li>웹 대시보드는 <code className="rounded bg-slate-100 px-1.5 py-0.5">report.json</code>만 파싱합니다.</li>
              <li>증거 문자열은 스캐너에서 민감값을 마스킹한 뒤 표시합니다.</li>
            </ul>
          </section>

          <section className="pt-6">
            <h3 className="text-xl font-bold tracking-normal text-slate-950">
              What 딸깍 checks
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {coverageItems.map((item) => (
                <span
                  key={item}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>
        </div>

        <aside className="border-t border-slate-200 pt-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <p className="text-sm font-semibold text-slate-500">Report</p>
          <h3 className="mt-2 text-xl font-bold tracking-normal text-slate-950">
            report.json 가져오기
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            스캔이 끝나면 프로젝트 안의 리포트 파일만 선택하세요.
          </p>

          <label className="mt-5 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center transition hover:border-slate-950 hover:bg-white">
            <span className="text-sm font-bold text-slate-950">report.json 가져오기</span>
            <span className="mt-2 text-xs text-slate-500">.ttalkak/report.json 파일 선택</span>
            {input}
          </label>

          <div className="mt-5 border-t border-slate-200 pt-5">
            <p className="text-sm font-semibold text-slate-950">리포트에서 볼 수 있는 것</p>
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-slate-600">
              <li>배포 가능 여부</li>
              <li>위험도와 검출 위치</li>
              <li>왜 위험한지</li>
              <li>Cursor/Claude/Codex 수정 프롬프트</li>
            </ul>
          </div>
        </aside>
      </div>
      {error ? (
        <p role="alert" className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </article>
  );
}
