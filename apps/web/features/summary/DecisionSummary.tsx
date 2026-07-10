import type { DeploymentDecision, Finding, ScanCheck } from "@ttalkak/report-schema";
import { decisionLabel } from "../../lib/report-view-model";

const decisionTone: Record<DeploymentDecision, string> = {
  block: "border-red-200 bg-red-50 text-red-800",
  fix: "border-amber-200 bg-amber-50 text-amber-800",
  review: "border-sky-200 bg-sky-50 text-sky-800",
  pass: "border-emerald-200 bg-emerald-50 text-emerald-800"
};

function nextAction(decision: DeploymentDecision): string {
  if (decision === "pass") {
    return "배포 전 마지막으로 실제 환경변수와 결제/로그인 플로우를 수동 확인하세요.";
  }

  if (decision === "review") {
    return "확인이 필요한 항목과 실행하지 못한 점검을 확인한 뒤 배포하세요.";
  }

  return "Blocker/High부터 수정하고 다시 스캔하세요.";
}

function decisionSummary(decision: DeploymentDecision): string {
  if (decision === "block") {
    return "운영 사고로 이어질 수 있는 항목이 있어 지금 배포를 멈추는 판단입니다.";
  }

  if (decision === "fix") {
    return "배포 전 먼저 고칠 항목이 있습니다. 수정 후 같은 기준으로 다시 확인하세요.";
  }

  if (decision === "review") {
    return "치명적 신호는 없지만 사람이 한 번 더 확인해야 하는 항목이 있습니다.";
  }

  return "자동 점검 기준에서는 배포 차단 항목이 발견되지 않았습니다.";
}

function formatGeneratedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "생성 시각 알 수 없음";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

const checkStatusLabel: Record<ScanCheck["status"], string> = {
  passed: "완료",
  failed: "실행 실패",
  timed_out: "시간 초과",
  not_requested: "요청하지 않아 실행하지 않음",
  not_supported: "지원되는 lockfile이 없어 실행하지 않음"
};

export function DecisionSummary({
  decision,
  findingCount,
  projectName,
  detectedStacks,
  generatedAt,
  commandCount,
  filesScanned,
  filesSkipped,
  checks,
  topFindings
}: {
  decision: DeploymentDecision;
  findingCount: number;
  projectName: string;
  detectedStacks: string[];
  generatedAt: string;
  commandCount: number;
  filesScanned?: number | undefined;
  filesSkipped?: number | undefined;
  checks?: ScanCheck[] | undefined;
  topFindings: Finding[];
}) {
  const stacks = detectedStacks.length > 0 ? detectedStacks.join(" · ") : "unknown";
  const failedChecks =
    checks?.filter((check) => check.status === "failed" || check.status === "timed_out") ?? [];
  const optionalChecks =
    checks?.filter(
      (check) => check.status === "not_requested" || check.status === "not_supported"
    ) ?? [];

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div>
          <p className="text-sm font-semibold text-slate-500">지금 배포 판단</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-bold tracking-normal text-slate-950">
              {decisionLabel(decision)}
            </h2>
            <span
              className={`rounded-md border px-2 py-1 text-xs font-bold ${decisionTone[decision]}`}
            >
              발견 항목 {findingCount}개
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-700">{decisionSummary(decision)}</p>
          <p className="mt-3 text-sm font-semibold text-slate-800">{nextAction(decision)}</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            AI에게 다시 막연히 묻는 대신, 수정이 끝나면 같은 프로젝트에서 다시 스캔하고 새
            report.json을 가져오세요.
          </p>
        </div>

        <dl className="grid gap-3 border-l border-slate-200 pl-5 text-sm lg:pl-6">
          <div className="grid gap-1">
            <dt className="text-xs font-semibold uppercase text-slate-500">Project</dt>
            <dd className="font-semibold text-slate-950">{projectName}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-xs font-semibold uppercase text-slate-500">Stack</dt>
            <dd className="text-slate-700">{stacks}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-xs font-semibold uppercase text-slate-500">Generated</dt>
            <dd className="text-slate-700">{formatGeneratedAt(generatedAt)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-xs font-semibold uppercase text-slate-500">Commands</dt>
            <dd className="text-slate-700">실행된 명령 {commandCount}개</dd>
          </div>
          {filesScanned !== undefined ? (
            <div className="grid gap-1">
              <dt className="text-xs font-semibold uppercase text-slate-500">Scan files</dt>
              <dd className="text-slate-700">
                분석 {filesScanned}개 · 제외 {filesSkipped ?? 0}개
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      {failedChecks.length > 0 ? (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-base font-bold tracking-normal text-slate-950">실행하지 못한 점검</h3>
          <ul className="mt-3 grid gap-2 text-sm">
            {failedChecks.map((check) => (
              <li key={check.name} className="border-l-4 border-amber-300 bg-amber-50 px-3 py-2">
                <p className="font-semibold text-amber-950">
                  {check.name}: {checkStatusLabel[check.status]}
                </p>
                <p className="mt-1 leading-6 text-amber-900">{check.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {optionalChecks.length > 0 ? (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-base font-bold tracking-normal text-slate-950">선택 점검 상태</h3>
          <ul className="mt-3 grid gap-2 text-sm">
            {optionalChecks.map((check) => (
              <li key={check.name} className="border-l-4 border-slate-300 bg-slate-50 px-3 py-2">
                <p className="font-semibold text-slate-950">
                  {check.name}: {checkStatusLabel[check.status]}
                </p>
                <p className="mt-1 leading-6 text-slate-700">{check.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {topFindings.length > 0 ? (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h3 className="text-base font-bold tracking-normal text-slate-950">
              먼저 고칠 Top 3
            </h3>
            <p className="text-sm text-slate-500">
              배포 위험도와 신뢰도 기준으로 우선순위를 잡았습니다.
            </p>
          </div>
          <ol className="mt-4 grid gap-3">
            {topFindings.slice(0, 3).map((finding, index) => (
              <li
                key={finding.id ?? `legacy-top-finding-${index}`}
                className="grid gap-1 border-l-4 border-slate-300 bg-slate-50 px-4 py-3"
              >
                <p className="flex gap-2 text-sm font-bold text-slate-950">
                  <span className="text-slate-500">{index + 1}.</span>
                  <span>{finding.titleKo}</span>
                </p>
                <p className="text-sm leading-6 text-slate-700">{finding.whyItMattersKo}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
