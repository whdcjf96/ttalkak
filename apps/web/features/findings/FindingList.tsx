"use client";

import type { Finding } from "@ttalkak/report-schema";

const severityLabels: Record<Finding["severity"], string> = {
  blocker: "배포 차단",
  high: "높음",
  medium: "중간",
  low: "낮음",
  info: "정보"
};

const severityTone: Record<Finding["severity"], string> = {
  blocker: "bg-red-50 text-red-700",
  high: "bg-amber-50 text-amber-700",
  medium: "bg-sky-50 text-sky-700",
  low: "bg-slate-100 text-slate-700",
  info: "bg-emerald-50 text-emerald-700"
};

export function findingIdentity(finding: Finding, index: number): string {
  return finding.id ?? `legacy-finding-${index}`;
}

export function FindingList({
  findings,
  selectedFindingId,
  onSelect
}: {
  findings: Finding[];
  selectedFindingId: string | null;
  onSelect: (findingId: string) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-950">발견 항목</h2>
      </div>
      <div className="divide-y divide-slate-100">
        {findings.length === 0 ? (
          <div className="px-4 py-6">
            <p className="text-sm font-semibold text-slate-950">발견 항목이 없습니다</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              수정 후 다시 스캔해서 결과가 유지되는지 확인하세요.
            </p>
          </div>
        ) : null}
        {findings.map((finding, index) => {
          const id = findingIdentity(finding, index);

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`w-full px-4 py-4 text-left transition hover:bg-slate-50 ${
                selectedFindingId === id ? "bg-slate-100" : "bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold leading-5 text-slate-950">{finding.titleKo}</p>
                <span
                  className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-bold ${severityTone[finding.severity]}`}
                >
                  {severityLabels[finding.severity]}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {finding.category} · 신뢰도 {finding.confidence}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
