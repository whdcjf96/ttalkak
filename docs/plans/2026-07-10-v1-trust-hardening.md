# 딸깍 V1 신뢰도 강화 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 딸깍이 같은 규칙의 여러 발견을 정확히 구분하고, 실행되지 못한 검사를 숨기지 않으며, 실제 스캔 범위와 브라우저 데이터 처리를 사용자에게 정직하게 보여주도록 한다.

**Architecture:** 기존 local-first 구조와 `schemaVersion: 1.0.0` 호환성을 유지한다. 새 리포트 필드는 optional로 추가해 이미 생성된 `0.1.0` 리포트도 웹에서 계속 열리게 하고, CLI가 생성하는 새 리포트에는 고유 finding ID와 스캔 메타데이터를 채운다. 구현은 Terra worker가 작업별로 수행하고 메인 에이전트가 RED/GREEN 증거, diff, 패키지 테스트, 전체 게이트를 독립 검증한다.

**Tech Stack:** TypeScript, Node.js 20, Zod, Vitest, Next.js, React Testing Library, Playwright, pnpm workspace

---

## 작업 규칙

- 각 production 변경 전 실패 테스트를 먼저 작성하고 실제 실패 출력을 확인한다.
- Terra worker는 배정된 파일만 수정하고 다른 작업자의 변경을 되돌리지 않는다.
- Terra worker는 커밋하지 않는다. 메인 에이전트가 게이트 통과 후 작업별로 커밋한다.
- 기존 `schemaVersion: 1.0.0` 리포트 import 호환성을 깨지 않는다.
- 새 의존성은 추가하지 않는다.
- 사용자의 기존 파일과 이번 목표 밖 리팩터링은 건드리지 않는다.

## Gate 0: 기준점

수용 기준:

- 전용 브랜치 `codex/v1-trust-hardening`에서 작업한다.
- 이전 README/대시보드 안내 변경은 별도 커밋으로 고정한다.
- `git status --short`에서 계획 파일 외 예기치 않은 변경이 없어야 한다.

검증:

```bash
git branch --show-current
git status --short
```

예상: 브랜치는 `codex/v1-trust-hardening`, 계획 파일만 새 변경으로 표시된다.

### Task 1: 고유 finding ID와 정확한 대시보드 선택

**소유 파일:**

- Modify: `packages/report-schema/src/index.ts`
- Modify: `packages/report-schema/tests/report-schema.test.ts`
- Modify: `packages/scanner/src/report-builder.ts`
- Create or modify: `packages/scanner/tests/report-builder.test.ts`
- Modify: `apps/web/app/page.tsx`
- Modify: `apps/web/features/findings/FindingList.tsx`
- Modify: `apps/web/features/findings/findings.test.tsx`

**Step 1: RED 테스트 작성**

- 기존 ID 없는 리포트가 계속 parse되는지 테스트한다.
- `buildReport`가 모든 finding에 결정적이고 서로 다른 `id`를 부여하는지 테스트한다.
- 같은 `ruleId`가 두 파일에서 발견됐을 때 두 번째 항목을 누르면 두 번째 파일의 상세가 표시되는지 테스트한다.

**Step 2: RED 확인**

```bash
pnpm --filter @ttalkak/report-schema test
pnpm --filter @ttalkak/scanner test
pnpm --filter @ttalkak/web test
```

예상: `id` 생성 또는 두 번째 finding 선택 기대값 때문에 실패한다.

**Step 3: 최소 구현**

- `findingSchema`에 optional `id`를 추가해 구형 리포트 호환성을 유지한다.
- `buildReport`에서 `ruleId`, 파일 위치, evidence, 동일 fingerprint 발생 순서를 기반으로 안정적인 ID를 생성한다.
- 웹은 `ruleId`가 아니라 finding ID를 우선 사용하고, 구형 리포트는 index 기반 fallback key를 사용한다.

**Step 4: GREEN 및 메인 게이트**

```bash
pnpm --filter @ttalkak/report-schema test
pnpm --filter @ttalkak/scanner test
pnpm --filter @ttalkak/web test
pnpm --filter @ttalkak/web typecheck
git diff --check
```

예상: 모두 종료 코드 0.

### Task 2: 취약점 audit 상태와 스캔 메타데이터

**소유 파일:**

- Modify: `packages/report-schema/src/index.ts`
- Modify: `packages/report-schema/tests/report-schema.test.ts`
- Modify: `packages/scanner/src/vulnerability-audit.ts`
- Modify: `packages/scanner/tests/vulnerability-audit.test.ts`
- Modify: `packages/scanner/src/report-builder.ts`
- Modify: `packages/scanner/tests/report-builder.test.ts`
- Modify: `packages/cli/src/scan-command.ts`
- Modify: `packages/cli/tests/scan-command.test.ts`
- Modify: `apps/web/features/summary/DecisionSummary.tsx`
- Modify: `apps/web/features/summary/decision-summary.test.tsx`

**Step 1: RED 테스트 작성**

- audit 미요청, 지원 lockfile 없음, 성공, 실행 실패, 시간 초과를 구분하는 테스트를 작성한다.
- 새 리포트가 `toolVersion`, `durationMs`, `filesScanned`, `checks`를 포함하는지 테스트한다.
- 구형 메타데이터 없는 리포트가 계속 parse되는지 테스트한다.
- 대시보드가 실패하거나 건너뛴 검사를 명시하는지 테스트한다.

**Step 2: RED 확인**

```bash
pnpm --filter @ttalkak/report-schema test
pnpm --filter @ttalkak/scanner test
pnpm --filter ttalkak test
pnpm --filter @ttalkak/web test
```

예상: audit 결과 타입과 scan metadata가 없어 실패한다.

**Step 3: 최소 구현**

- `runVulnerabilityAudit`은 findings 배열만 반환하지 않고 상태와 요약을 반환한다.
- timeout/error를 빈 findings로 위장하지 않는다.
- report metadata는 optional schema로 정의하되 새 CLI 리포트에는 항상 기록한다.
- 정적 스캔과 선택 검사의 상태를 대시보드 요약에 표시한다.
- `0 findings`와 `check failed`가 같은 의미가 되지 않게 한다.

**Step 4: GREEN 및 메인 게이트**

```bash
pnpm --filter @ttalkak/report-schema test
pnpm --filter @ttalkak/scanner test
pnpm --filter ttalkak test
pnpm --filter @ttalkak/web test
pnpm typecheck
git diff --check
```

예상: 모두 종료 코드 0.

### Task 3: 스캔 파일 범위와 읽기 안전성

**소유 파일:**

- Modify: `packages/scanner/src/project-context.ts`
- Modify: `packages/scanner/src/types.ts`
- Modify: `packages/scanner/tests/project-detector.test.ts` 또는 Create: `packages/scanner/tests/project-context.test.ts`
- Add fixture files only under: `fixtures/fastapi-risky-app/`, `fixtures/django-risky-app/`

**Step 1: RED 테스트 작성**

- `routers/payment.py`, `users/views.py`, root `middleware.ts`가 수집되는지 테스트한다.
- test/fixture/build/venv 경로는 계속 제외되는지 테스트한다.
- 지나치게 큰 파일은 읽지 않고 skipped metadata로 남기는지 테스트한다.
- 읽기 실패를 빈 파일로 위장하지 않고 skipped metadata로 남기는지 테스트한다.

**Step 2: RED 확인**

```bash
pnpm --filter @ttalkak/scanner test
```

예상: 일반 Python route와 root middleware 누락 또는 skipped metadata 부재로 실패한다.

**Step 3: 최소 구현**

- source extension allowlist를 넓히되 기존 ignore glob을 유지한다.
- 파일당 크기 상한을 두고, 읽지 못한 파일과 큰 파일은 이유와 함께 context에 기록한다.
- 파일 읽기는 무제한 병렬화하지 않는다. 단순한 bounded batch 또는 기존 순차 방식 중 테스트를 만족하는 최소 구현을 사용한다.
- binary로 보이는 입력은 리포트 evidence에 포함하지 않는다.

**Step 4: GREEN 및 메인 게이트**

```bash
pnpm --filter @ttalkak/scanner test
pnpm --filter ttalkak test
node packages/cli/dist/index.cjs scan fixtures/fastapi-risky-app
node packages/cli/dist/index.cjs scan fixtures/django-risky-app
git diff --check
```

예상: fixture 리포트가 생성되고 신규 route 파일의 위험 신호가 포함된다.

### Task 4: 브라우저 저장과 개인정보 정합성

**결정:** V1에서는 숨은 영구 저장을 제거한다. 로컬 히스토리는 별도 후속 목표로 미룬다.

**소유 파일:**

- Modify: `apps/web/app/page.tsx`
- Delete: `apps/web/lib/report-storage.ts`
- Delete: `apps/web/lib/report-storage.test.ts`
- Modify: `apps/web/features/import-report/report-importer.test.tsx` 또는 관련 page test
- Modify: `docs/privacy.md`

**Step 1: RED 테스트 작성**

- report import가 IndexedDB를 열거나 영구 저장하지 않아도 화면에 표시되는지 테스트한다.
- 문서가 서버 업로드 없음, 현재 탭 메모리 처리, 새로고침 시 제거를 정확히 설명하는지 확인한다.

**Step 2: RED 확인**

```bash
pnpm --filter @ttalkak/web test
```

예상: 기존 코드가 `saveStoredReport`를 호출해 영구 저장 금지 기대와 충돌한다.

**Step 3: 최소 구현**

- IndexedDB 저장 호출과 사용되지 않는 저장 모듈을 제거한다.
- 리포트는 현재 React state에만 유지한다.
- privacy 문서를 실제 동작에 맞춘다.

**Step 4: GREEN 및 메인 게이트**

```bash
pnpm --filter @ttalkak/web test
pnpm --filter @ttalkak/web typecheck
pnpm --filter @ttalkak/web test:e2e
git diff --check
```

예상: 모두 종료 코드 0.

### Task 5: 정확도 회귀 fixture와 CI

**소유 파일:**

- Modify: `packages/scanner/tests/rules.test.ts`
- Add fixture files only under: `fixtures/*-risky-app/`
- Create: `.github/workflows/ci.yml`
- Modify: `README.md`
- Modify: `docs/project-management.md`

**Step 1: 정확도 회귀 테스트**

- 각 핵심 규칙에 위험 예제뿐 아니라 안전한 예제를 최소 하나 추가한다.
- 특히 auth guard, webhook signature, secure cookie, rate limit, CORS, quoted secret의 오탐/미탐을 기록한다.
- 현재 구현 범위를 넘는 검사는 README coverage에서 planned로 분리한다.

**Step 2: CI 추가**

- pull request와 main push에서 install, test, typecheck, lint, build를 실행한다.
- GitHub Action은 commit SHA로 고정한다.
- Pages 배포는 CI와 역할을 분리한다.

**Step 3: 전체 품질 게이트**

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm --filter @ttalkak/web test:e2e
node packages/cli/dist/index.cjs scan .
git diff --check
git status --short
```

예상:

- 모든 명령 종료 코드 0.
- 자체 스캔의 skipped/failed check가 리포트에 명시된다.
- 예기치 않은 build artifact가 git 변경으로 남지 않는다.

## 최종 수용 기준

- 같은 rule ID의 여러 finding을 각각 선택하고 확인할 수 있다.
- audit 실패 또는 미지원 상태가 취약점 0건으로 오해되지 않는다.
- 리포트에서 스캔 버전, 시간, 파일 수, check 상태를 확인할 수 있다.
- Django/FastAPI의 일반 route 파일과 root middleware가 스캔 대상에 포함된다.
- 대시보드는 report를 숨게 영구 저장하지 않으며 privacy 문서와 일치한다.
- 기존 `0.1.0` report JSON은 웹에서 계속 import된다.
- test, typecheck, lint, build, e2e, self-scan이 모두 통과한다.
