"use client";

import type { Finding } from "@ttalkak/report-schema";

const severityLabels: Record<Finding["severity"], string> = {
  blocker: "배포 차단",
  high: "높음",
  medium: "중간",
  low: "낮음",
  info: "정보"
};

const confidenceLabels: Record<Finding["confidence"], string> = {
  high: "높음",
  medium: "중간",
  low: "낮음"
};

const promptTargets = [
  { key: "cursor", label: "Cursor" },
  { key: "claude", label: "Claude" },
  { key: "codex", label: "Codex" }
] as const;

function standardLabels(finding: Finding): string[] {
  const standards = finding.standards;
  if (!standards) {
    return [];
  }

  return [
    ...(standards.owaspTop10 ?? []),
    ...(standards.owaspApiTop10 ?? []),
    ...(standards.cwe ?? []),
    ...(standards.asvs ?? [])
  ];
}

export function FindingDetail({ finding }: { finding: Finding | null }) {
  if (!finding) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
        왼쪽에서 항목을 선택하면 위험 설명과 수정 프롬프트가 표시됩니다.
      </section>
    );
  }

  const standards = standardLabels(finding);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-normal text-slate-950">{finding.titleKo}</h2>
          <p className="mt-3 text-sm leading-6 text-slate-700">{finding.summaryKo}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-md bg-slate-950 px-2 py-1 text-xs font-bold text-white">
            {severityLabels[finding.severity]}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
            신뢰도 {confidenceLabels[finding.confidence]}
          </span>
        </div>
      </div>
      <div className="mt-5 grid gap-4">
        {standards.length > 0 ? (
          <div>
            <h3 className="text-sm font-semibold text-slate-950">보안 기준 매핑</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {standards.map((standard) => (
                <span
                  key={standard}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700"
                >
                  {standard}
                </span>
              ))}
            </div>
          </div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-950">검출 위치</h3>
            <ul className="mt-2 grid gap-2">
              {finding.files.length > 0 ? (
                finding.files.map((file) => (
                  <li
                    key={`${file.path}-${file.line ?? "file"}`}
                    className="rounded-md bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
                  >
                    {file.path}
                    {file.line ? <span className="text-slate-500">:{file.line}</span> : null}
                  </li>
                ))
              ) : (
                <li className="rounded-md bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
                  프로젝트 전체
                </li>
              )}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-950">탐지 근거</h3>
            <pre className="mt-2 min-h-10 whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-800">
              {finding.evidence || "세부 근거 없음"}
            </pre>
          </div>
        </div>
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
          </div>
          <div className="mt-2 grid gap-3">
            {promptTargets.map((target) => {
              const prompt = finding.fixPrompt[target.key];

              return (
                <div key={target.key} className="border-t border-slate-200 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-800">{target.label}</h4>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(prompt);
                      }}
                      className="rounded-md bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      {target.label} 프롬프트 복사
                    </button>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap rounded-md bg-slate-950 p-4 text-sm leading-6 text-white">
                    {prompt}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
