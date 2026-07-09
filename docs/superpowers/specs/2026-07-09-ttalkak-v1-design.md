# 딸깍 V1 Design

## Summary

딸깍 V1은 바이브코딩으로 만든 웹 프로젝트를 배포하기 전에 돌리는 출시 전 자동 QA 서비스다. 제품 표면은 한국어 웹 대시보드이고, 실제 코드는 사용자의 로컬 머신에서 스캔한다. 서버에는 전체 소스코드를 업로드하지 않고, 로컬 스캐너가 만든 redacted JSON 리포트만 대시보드에서 읽는다.

V1의 핵심 질문은 "이 코드가 좋은가?"가 아니라 "지금 배포해도 되는가?"이다. 결과는 개발자용 정적 분석 보고서가 아니라, 비전공자와 1인 개발자가 이해할 수 있는 배포 판단, 사고 가능성 설명, 수정 프롬프트로 제공한다.

## Target Users

1. 비전공 바이브코더
   - AI로 웹앱을 만들 수는 있지만 secret, auth, CORS, webhook, migration 같은 출시 위험을 잘 모른다.
   - 전문 보안 용어보다 "무슨 사고가 날 수 있는지"와 "AI에게 어떻게 고치라고 말할지"가 필요하다.

2. 1인 개발자와 사이드프로젝트 운영자
   - 기본적인 QA 항목은 알지만 매번 배포 전에 직접 체크리스트를 만들고 프롬프트로 점검시키는 일이 귀찮다.
   - 실제 운영 프로젝트에서 빠르게 반복 실행할 수 있는 자동 점검 루틴이 필요하다.

## Positioning

딸깍은 AI 코드리뷰 도구나 보안 스캐너가 아니라 출시 전 QA 코치다.

- CodeRabbit, Qodo, Greptile은 PR 리뷰 자동화에 가깝다.
- Semgrep Guardian은 AI-generated code 보안 guardrail에 가깝다.
- Checkly, mabl, QA Wolf, BrowserStack은 테스트 자동화와 모니터링에 가깝다.
- 딸깍은 바이브코딩 프로젝트를 배포하기 직전에 "배포 막기 / 고치고 배포 / 확인 필요 / 통과"로 판단해주는 로컬 퍼스트 QA 서비스다.

## V1 Product Shape

V1은 웹 대시보드와 로컬 스캐너로 구성한다.

```text
사용자 프로젝트
  -> npx ttalkak scan
  -> 로컬에서 스택 감지, 명령 실행, 정적 QA 검사
  -> .ttalkak/report.json 생성
  -> 웹 대시보드에서 report.json import
  -> 배포 판단, 위험 설명, 수정 프롬프트 표시
```

스킬은 V1의 본체가 아니다. Cursor, Claude, Codex 사용자를 위한 V1.5 보조 진입점으로 둔다. 비전공자에게는 스킬 설치와 에이전트 설정도 장벽이기 때문에, V1의 주 제품 경험은 웹 대시보드여야 한다.

## Core User Flow

1. 사용자가 딸깍 웹사이트에서 "내 프로젝트 검사하기"를 누른다.
2. 웹사이트가 프로젝트 루트에서 실행할 명령을 안내한다.
   ```bash
   npx ttalkak scan
   ```
3. 로컬 스캐너가 프로젝트를 분석하고 `.ttalkak/report.json`을 만든다.
4. 사용자가 웹 대시보드에 JSON 파일을 import한다.
5. 대시보드는 전체 결과를 네 단계로 보여준다.
   - 배포 막기
   - 고치고 배포
   - 확인 필요
   - 통과
6. 사용자는 각 항목에서 다음 정보를 확인한다.
   - 왜 문제인지
   - 실제로 어떤 사고가 날 수 있는지
   - 어디를 봐야 하는지
   - Cursor, Claude, Codex에 붙여넣을 수정 프롬프트
7. 수정 후 사용자가 다시 `npx ttalkak scan`을 실행하고 새 리포트를 import한다.

## V1 Scope

### Must Have

1. Local scanner CLI
   - 프로젝트 루트 감지
   - Next.js, Vite, React, FastAPI, Django, Prisma, Drizzle 신호 감지
   - `package.json`, Python 설정 파일, framework config, ORM schema, migration 파일 탐색
   - `.gitignore`와 env 파일 기본 검사

2. Existing command runner
   - `build`, `typecheck`, `lint`, `test` 스크립트 감지
   - 사용자가 허용한 명령만 실행
   - 성공/실패/미설정 상태 기록
   - 긴 로그는 요약하고 민감값은 redaction 처리

3. Rule-based preflight checks
   - secret, `.env`, public env prefix 위험
   - auth/admin route 보호 의심
   - CORS wildcard 또는 credentials 조합 위험
   - Django debug, allowed hosts, secret key, secure cookie 설정 위험
   - FastAPI debug/docs/CORS/auth guard 의심
   - Prisma/Drizzle schema와 migration 기본 위험
   - Stripe/Toss 등 payment webhook signature 검증 누락 의심
   - 개인정보 처리방침, 약관, 백업, 롤백, 에러 모니터링 수동 체크리스트

4. Report schema
   - finding 단위로 severity, confidence, category, files, evidence, explanation, fix prompt 포함
   - 전체 배포 판단 포함
   - redacted evidence만 저장

5. Web dashboard
   - JSON import
   - 전체 배포 판단 요약
   - 카테고리별 finding 목록
   - 초보자용 설명과 개발자용 근거 분리
   - 수정 프롬프트 복사 버튼
   - 재검사 리포트 import

### Should Have

1. 리포트 로컬 저장
   - 브라우저 IndexedDB에 최근 리포트 저장
   - 서버 저장은 하지 않는다.

2. Rule catalog
   - rule id, 설명, 위험도, 수정 프롬프트를 코드와 분리해서 관리
   - 한국어 UX 문구를 먼저 작성하고, 영어 technical label은 보조로 둔다.

3. Sample risky fixtures
   - Next.js 위험 예제
   - Vite 위험 예제
   - Django 위험 예제
   - FastAPI 위험 예제

## Non-goals for V1

V1에서는 다음을 만들지 않는다.

- GitHub App
- PR 자동 코멘트
- 팀/조직 기능
- 결제
- OAuth 로그인
- 서버 리포트 저장
- 전체 코드 업로드
- 자동 PR 생성
- 완전한 dataflow 분석
- 브라우저 기반 E2E 자동 생성
- 데스크톱 앱

이 항목들은 제품 본질이 검증된 뒤 V1.5 또는 V2로 미룬다.

## Risk Model

딸깍 V1은 취약점의 완전한 증명을 목표로 하지 않는다. 정적 신호와 프로젝트 설정을 기반으로 출시 전 위험을 빠르게 드러내는 것이 목표다.

각 finding은 confidence를 가진다.

- high: 파일과 패턴만으로 거의 확실한 문제
- medium: 실제 코드 흐름 확인이 필요한 강한 의심
- low: 사용자가 직접 확인해야 하는 체크리스트성 신호

대시보드 문구는 confidence를 숨기지 않는다. 확실한 문제와 확인 필요한 문제를 섞어서 "위험"으로만 표시하지 않는다.

## Finding Model

```ts
type Finding = {
  ruleId: string
  severity: "blocker" | "high" | "medium" | "low" | "info"
  confidence: "high" | "medium" | "low"
  category:
    | "secret"
    | "auth"
    | "cors"
    | "framework"
    | "database"
    | "payment"
    | "ops"
    | "command"
  titleKo: string
  summaryKo: string
  whyItMattersKo: string
  possibleIncidentKo: string
  files: Array<{ path: string; line?: number }>
  evidence: string
  fixPrompt: {
    cursor: string
    claude: string
    codex: string
  }
}
```

## Deployment Decision

리포트는 findings를 단순 나열하지 않고 배포 판단을 계산한다.

- blocker finding이 하나라도 있으면 "배포 막기"
- high finding 또는 command failure가 있으면 "고치고 배포"
- medium/low만 있으면 "확인 필요"
- critical command와 high-confidence risk가 없으면 "통과"

명령 실행 실패는 일반 finding과 별도로 취급한다. 예를 들어 `build` 실패는 보안 문제가 아니지만 배포 전 QA에서는 높은 우선순위의 차단 신호다.

## Architecture

```text
apps/web
  한국어 대시보드
  JSON import
  report rendering
  local browser storage

packages/cli
  npx ttalkak scan entrypoint
  config loading
  command permissions
  report file output

packages/scanner
  project detection
  file inventory
  command runner
  rule execution
  redaction

packages/report-schema
  zod schema
  TypeScript types
  report versioning

packages/rule-catalog
  rule metadata
  Korean explanations
  fix prompt templates

fixtures
  risky sample projects for scanner tests
```

## Suggested Tech Stack

- Monorepo: pnpm workspace
- CLI/scanner: TypeScript on Node.js
- Web: Next.js, React, Tailwind CSS
- Schema validation: Zod
- File discovery: fast-glob and ignore-compatible gitignore parsing
- Test runner: Vitest
- Browser verification for dashboard: Playwright
- Persistence in V1: browser IndexedDB only

V1에서 별도 backend API와 database는 만들지 않는다. 리포트 공유, 계정, 결제, 팀 기능이 들어가는 시점에 서버 저장소를 추가한다.

## Privacy and Security

V1의 기본 원칙은 "코드 전체를 서버에 보내지 않는다"이다.

- 로컬 스캐너는 파일 경로, 줄 번호, redacted evidence, rule 결과만 report에 저장한다.
- env 값, token, private key, full source snippet은 저장하지 않는다.
- CLI는 실행 전 어떤 명령을 실행할지 보여주고 사용자가 허용한 명령만 실행한다.
- 웹 대시보드 import는 브라우저에서 처리한다.
- V1에서는 분석 리포트를 서버에 저장하지 않는다.

## Error Handling

- 프로젝트 감지 실패: "지원 스택을 찾지 못했지만 공통 QA는 실행했습니다"로 표시한다.
- 명령 실행 timeout: command finding으로 기록하고 재실행 프롬프트를 제공한다.
- JSON schema mismatch: 대시보드에서 report version 오류와 업그레이드 안내를 표시한다.
- redaction 실패 의심: report 생성 실패로 처리하고 원본 evidence를 저장하지 않는다.

## Testing Strategy

1. Scanner unit tests
   - rule별 fixture 기반 테스트
   - redaction 테스트
   - report schema validation 테스트

2. CLI integration tests
   - sample project에서 `ttalkak scan` 실행
   - report JSON 생성 확인
   - command runner success/failure/timeout 확인

3. Web tests
   - sample report import
   - finding 필터링
   - 수정 프롬프트 복사
   - deployment decision rendering

4. Dogfooding
   - 사용자의 실제 운영 프로젝트에 V1 scanner를 돌려 false positive와 누락 rule을 기록한다.

## Initial Implementation Milestones

1. Report schema and sample reports
2. CLI skeleton and project detection
3. Common secret/env/gitignore rules
4. Command runner for build/lint/test/typecheck
5. Web dashboard import and finding detail
6. Next.js/Vite rules
7. Django/FastAPI rules
8. Prisma/Drizzle/payment rules
9. Dogfooding against real side projects

## Success Criteria

V1은 다음 조건을 만족하면 성공이다.

- 사용자가 실제 프로젝트에서 `npx ttalkak scan`을 실행할 수 있다.
- 코드 전체 업로드 없이 대시보드에서 리포트를 볼 수 있다.
- 적어도 하나의 실제 운영 프로젝트에서 배포 전 놓칠 만한 문제를 찾아낸다.
- 비전공자도 finding의 위험과 다음 행동을 이해할 수 있다.
- 개발자인 사용자가 배포 전 반복 루틴으로 다시 쓰고 싶다고 느낀다.

