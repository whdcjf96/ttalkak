"use client";

import { useMemo, useState } from "react";
import type { Finding, TtalkakReport } from "@ttalkak/report-schema";
import { FindingDetail } from "../features/findings/FindingDetail";
import { findingIdentity, FindingList } from "../features/findings/FindingList";
import { ReportImporter } from "../features/import-report/ReportImporter";
import { DecisionSummary } from "../features/summary/DecisionSummary";
import { saveStoredReport } from "../lib/report-storage";

const severityRank: Record<Finding["severity"], number> = {
  blocker: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1
};

const confidenceRank: Record<Finding["confidence"], number> = {
  high: 3,
  medium: 2,
  low: 1
};

export default function Page() {
  const [report, setReport] = useState<TtalkakReport | null>(null);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);

  const selectedFinding = useMemo(() => {
    if (!report || !selectedFindingId) {
      return report?.findings[0] ?? null;
    }
    return (
      report.findings.find(
        (finding, index) => findingIdentity(finding, index) === selectedFindingId
      ) ?? null
    );
  }, [report, selectedFindingId]);

  const topFindings = useMemo(() => {
    if (!report) {
      return [];
    }

    return [...report.findings]
      .sort((a, b) => {
        const severityDiff = severityRank[b.severity] - severityRank[a.severity];

        if (severityDiff !== 0) {
          return severityDiff;
        }

        return confidenceRank[b.confidence] - confidenceRank[a.confidence];
      })
      .slice(0, 3);
  }, [report]);

  async function handleImport(nextReport: TtalkakReport) {
    setReport(nextReport);
    setSelectedFindingId(null);

    try {
      await saveStoredReport(nextReport);
    } catch {
      // Imported reports should remain viewable even when browser storage is unavailable.
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-5 py-7 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">딸깍</p>
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950 sm:text-4xl">
            딸깍 만든 코드, 배포 전에 한 번 더 확인
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            로컬에서 프로젝트를 스캔하고, 웹에서는 결과 JSON만 가져와 위험도와 수정
            프롬프트를 확인합니다.
          </p>
        </div>
        {report ? <ReportImporter compact onImport={handleImport} /> : null}
      </header>

      {report ? (
        <>
          <DecisionSummary
            decision={report.decision}
            findingCount={report.findings.length}
            projectName={report.project.name}
            detectedStacks={report.project.detectedStacks}
            generatedAt={report.generatedAt}
            commandCount={report.commandResults.length}
            filesScanned={report.metadata?.filesScanned}
            filesSkipped={report.metadata?.filesSkipped}
            checks={report.metadata?.checks}
            topFindings={topFindings}
          />
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <FindingList
              findings={report.findings}
              selectedFindingId={
                selectedFinding
                  ? findingIdentity(selectedFinding, report.findings.indexOf(selectedFinding))
                  : null
              }
              onSelect={setSelectedFindingId}
            />
            <FindingDetail finding={selectedFinding} />
          </div>
        </>
      ) : (
        <ReportImporter onImport={handleImport} />
      )}
    </main>
  );
}
