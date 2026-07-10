# 딸깍

<p align="center">
  <img src="docs/assets/ttalkak-hero.png" alt="배포 전 불안한 개발자가 딸깍 버튼을 누른 뒤 여유로워지는 딸깍 히어로 이미지" width="760" />
</p>

<p align="center">
  <strong>딸깍 만든 코드, 딸깍 배포하기 전에.</strong>
</p>

<p align="center">
  AI/바이브코딩으로 빠르게 만든 프로젝트를 배포 전에 점검하는 local-first pre-release QA scanner.
</p>

<p align="center">
  <img alt="status" src="https://img.shields.io/badge/status-MVP-orange" />
  <img alt="local first" src="https://img.shields.io/badge/local--first-no_code_upload-0f766e" />
  <img alt="npm" src="https://img.shields.io/badge/CLI-npx%20ttalkak-111827" />
  <img alt="license" src="https://img.shields.io/badge/license-MIT-blue" />
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a>
  ·
  <a href="docs/examples/risky-report.json">Sample Report</a>
  ·
  <a href="#security-model">Security Model</a>
  ·
  <a href="docs/privacy.md">Privacy</a>
  ·
  <a href="docs/project-management.md">Project Notes</a>
  ·
  <a href="#roadmap">Roadmap</a>
</p>

> 딸깍은 보안 전문가용 정밀 SAST를 대체하려는 도구가 아닙니다. 배포 직전에 “내가 뭘 물어봐야 하는지도 모르는 상태”를 줄여주는 반복 가능한 QA 게이트를 목표로 합니다.

## Why 딸깍?

AI에게 “보안 문제 찾아줘”라고 막연히 묻는 방식은 매번 질문 품질이 달라집니다. 딸깍은 배포 전에 반복해서 확인해야 하는 항목을 같은 기준으로 스캔하고, 결과를 `report.json`으로 남깁니다.

딸깍이 집중하는 지점은 세 가지입니다.

- 질문을 몰라도 됩니다. secret, auth, admin route, CORS, DB schema, webhook, dependency 같은 기본 출시 전 질문을 딸깍이 먼저 던집니다.
- 결과가 남습니다. 스캔 시점, 위험도, 근거, 수정 프롬프트가 JSON으로 남아 다음 배포 전에도 다시 비교할 수 있습니다.
- 바로 고칠 수 있습니다. 각 finding은 “왜 위험한지”와 Cursor/Claude/Codex에 넣을 수정 프롬프트를 함께 제공합니다.

## Two Ways To Use

딸깍은 개발자와 비전공자 흐름을 둘 다 지원합니다.

### 1. 터미널이 익숙하다면

```bash
npx ttalkak@latest scan .
```

스캔이 끝나면 프로젝트 안에 `.ttalkak/report.json`이 생성됩니다. 딸깍 웹 대시보드에서 이 파일을 가져오면 배포 판단, Top 3 위험 항목, 수정 프롬프트를 볼 수 있습니다.

### 2. 터미널이 어렵다면

GitHub 링크를 딸깍 웹 첫 화면에 넣으면 Cursor/Claude/Codex에 붙여넣을 실행 프롬프트를 만들 수 있습니다.

```text
GitHub 링크 입력
-> AI 실행 프롬프트 복사
-> Cursor/Claude/Codex에 붙여넣기
-> AI가 npx ttalkak@latest scan . --run-commands 실행
-> 생성된 .ttalkak/report.json을 딸깍 웹에서 가져오기
```

이 방식도 딸깍 서버가 저장소 코드를 읽지 않습니다. 사용자가 쓰는 AI 코딩 도구가 권한이 있는 워크스페이스에서 로컬 스캐너를 실행하고, 딸깍 웹은 결과 JSON만 읽습니다.

## Web Dashboard

CLI는 npm에 공개되어 바로 사용할 수 있습니다. 웹 대시보드 공개 URL은 GitHub Pages 배포가 끝난 뒤 연결할 예정입니다.

가져온 리포트는 현재 탭의 React 메모리에만 표시됩니다. 새로고침하거나 탭을 닫으면 삭제되며, 웹 대시보드는 업로드 API나 브라우저 영구 저장소를 사용하지 않습니다.

지금 레포에서 대시보드를 확인하려면 로컬에서 실행하세요.

```bash
git clone https://github.com/whdcjf96/ttalkak.git
cd ttalkak
pnpm install
pnpm --filter @ttalkak/web dev
```

그다음 브라우저에서 `http://localhost:3000`을 열고 `.ttalkak/report.json`을 가져오면 됩니다.

## What You Get

리포트는 “많은 경고 목록”보다 배포 전 의사결정에 맞춰져 있습니다.

| 화면 | 설명 |
| --- | --- |
| 지금 배포 판단 | `통과`, `확인 필요`, `고치고 배포`, `배포 막기` 중 하나로 요약합니다. |
| 먼저 고칠 Top 3 | 위험도와 신뢰도 기준으로 먼저 볼 항목을 뽑습니다. |
| 왜 위험한가요? | 비전공자도 이해할 수 있게 운영 사고 관점으로 설명합니다. |
| 검출 위치와 근거 | 파일 경로, 라인, 마스킹된 evidence를 보여줍니다. |
| AI 수정 프롬프트 | Cursor, Claude, Codex에 바로 넣을 수 있는 수정 요청을 제공합니다. |

## Dashboard Preview

<p align="center">
  <img src="docs/assets/dashboard-preview.png" alt="딸깍 웹 대시보드에서 배포 막기 판단, Top 3 위험 항목, 수정 프롬프트를 보여주는 화면" width="900" />
</p>

## Quick Start

```bash
# 현재 프로젝트를 스캔합니다.
npx ttalkak@latest scan .

# 모노레포에서 특정 앱만 스캔합니다.
npx ttalkak@latest scan apps/web

# build/typecheck/lint/test까지 함께 확인합니다.
npx ttalkak@latest scan . --run-commands

# npm/pnpm audit 기반 high/critical 의존성 취약점도 확인합니다.
npx ttalkak@latest scan . --with-vuln-audit
```

기본 스캔은 `fixtures`, `tests`, `examples`, `e2e`, 빌드 산출물, `node_modules`를 제외합니다.

## Try It On A Risky Fixture

이 저장소를 clone한 상태라면 일부러 위험하게 만든 fixture로 딸깍 리포트를 바로 볼 수 있습니다.

```bash
npx ttalkak@latest scan fixtures/next-risky-app
```

예상되는 항목:

- 관리자 API 보호 누락
- public env secret name
- 결제 webhook signature 검증 누락
- 보안 헤더 baseline 누락
- 개인정보 처리방침 확인 필요

샘플 결과 파일은 [docs/examples/risky-report.json](docs/examples/risky-report.json)에 있습니다.

## Example Report Shape

```json
{
  "schemaVersion": "1.0.0",
  "project": {
    "name": "my-app",
    "detectedStacks": ["nextjs", "react", "prisma"]
  },
  "decision": "fix",
  "findings": [
    {
      "ruleId": "payment.webhook.no-signature",
      "severity": "high",
      "titleKo": "결제 webhook 검증이 보이지 않습니다",
      "whyItMattersKo": "Webhook은 결제 완료, 환불, 구독 변경 같은 중요한 상태를 바꾸기 때문에 발신자 검증이 필요합니다."
    }
  ]
}
```

실제 리포트에는 검출 위치, evidence, 가능한 사고, Cursor/Claude/Codex 수정 프롬프트가 함께 들어갑니다.

## What 딸깍 Checks

### 현재 구현됨

현재 rule catalog은 아래 20개 엔트리로 구성됩니다. 대부분은 로컬 정적 패턴 규칙이고, dependency audit 엔트리는 `--with-vuln-audit`를 요청했을 때만 외부 audit 결과를 변환합니다. 리포트의 각 finding에는 고유 ID, 규칙 ID, 심각도, 신뢰도, 경로/근거, 수정 프롬프트가 들어갑니다.

| 범주 | 규칙 수 | 현재 감지 대상 |
| --- | ---: | --- |
| Secret / env | 3 | inline secret, `.gitignore` 보호가 불충분한 `.env`, public env가 민감한 이름인 경우 |
| Auth | 1 | 인증/권한 확인이 보이지 않는 admin route |
| Python framework / CORS | 3 | Django `DEBUG=True`, wildcard `ALLOWED_HOSTS`, FastAPI wildcard CORS + credentials |
| Database | 2 | Prisma/Drizzle users email unique 제약 누락 신호 |
| Payment | 1 | 결제 webhook signature 검증 부재 신호 |
| Security | 7 | raw SQL, command exec, dangerous HTML, SSRF 의심 URL fetch, insecure session cookie, security headers, 민감 route rate limit |
| Supply chain | 2 | unpinned GitHub Actions, optional dependency audit의 high/critical 결과 |
| Ops | 1 | privacy policy 문서 부재 |

스키마상 호환성을 위해 `metadata`는 optional이지만, 새 CLI가 생성하는 리포트에는 tool version, 스캔 시간, 스캔/제외 파일 수와 제외 사유, static analysis와 의존성 audit의 check status가 항상 기록됩니다. 이전 `schemaVersion: 1.0.0` 리포트는 metadata와 finding ID가 없어도 가져올 수 있습니다.

`--run-commands`는 명시적으로 요청했을 때만 root `package.json`의 `build`, `typecheck`, `lint`, `test` script가 존재하는 경우에 실행하고 각 결과를 리포트에 기록합니다. 임의의 script를 실행하거나 테스트 커버리지를 평가하지 않습니다. `--with-vuln-audit`는 별도로 요청했을 때 지원되는 `pnpm-lock.yaml` 또는 `package-lock.json`에 대해 npm/pnpm audit의 high/critical 결과만 반영합니다. 요청하지 않았거나 지원 lockfile이 없는 경우는 finding 0건으로 단정하지 않고 check status로 남겨집니다.

### Planned / 수동 확인

- 규칙 결과는 정적 패턴 기반 신호이며, 인증 우회, 데이터플로우, 런타임 설정, 인프라 전체를 증명하는 정밀 분석은 아닙니다.
- 도메인, 비밀번호/인증 운영, 백업, 모니터링, 법률/개인정보 적합성과 같은 배포 요건은 프로젝트 소유자가 별도로 확인해야 합니다.
- GitHub Pages 공개 배포와 다음 npm 버전 publish는 아직 완료된 상태가 아닙니다.

## Security Model

V1의 기본 원칙은 단순합니다.

```text
local project
  -> npx ttalkak@latest scan .
  -> .ttalkak/report.json
  -> web dashboard imports JSON in the browser
```

- 코드를 서버에 업로드하지 않습니다.
- 웹 대시보드는 `report.json`만 브라우저에서 파싱합니다.
- evidence 문자열은 스캐너에서 민감값을 마스킹한 뒤 표시합니다.
- `--with-vuln-audit`는 lockfile 기반 의존성 정보를 registry/audit API에 보낼 수 있으므로 기본값은 꺼져 있습니다.
- private repo는 사용자의 로컬 환경 또는 권한이 있는 AI 코딩 도구 워크스페이스에서만 스캔하는 흐름을 권장합니다.

자세한 데이터 처리 원칙은 [docs/privacy.md](docs/privacy.md)에 정리되어 있습니다.

## What 딸깍 Is Not

딸깍은 아래 도구들을 대체하지 않습니다.

| Not a replacement for | Why |
| --- | --- |
| CodeQL / Semgrep | 정밀한 데이터플로우 분석보다 출시 전 체크리스트와 운영 QA에 집중합니다. |
| 전문 보안 진단 | 인증 우회, 비즈니스 로직 취약점, 인프라 설정 전체를 완전히 검증하지 않습니다. |
| 테스트 프레임워크 | 테스트를 대신 작성하지 않습니다. 대신 `--run-commands`로 기존 build/test 실패를 리포트에 넣습니다. |
| 법률 자문 | 개인정보/약관 항목은 배포 전 확인 신호이며 법률 검토를 대체하지 않습니다. |

딸깍은 “정확도 높은 보안 분석가”보다 “비전공자와 사이드프로젝트 개발자가 배포 직전에 빠르게 돌리는 QA 게이트”에 가깝습니다.

## Architecture

```text
CLI scanner
  - project detection
  - rule catalog
  - optional command runner
  - optional dependency audit
  - redacted report builder

Web dashboard
  - report.json import
  - deployment decision
  - Top 3 priority findings
  - finding detail
  - AI fix prompts
```

## Current Status

V1 MVP is local-first.

- CLI package name: `ttalkak`
- npm package: [`ttalkak@0.1.0`](https://www.npmjs.com/package/ttalkak)
- Web dashboard: static Next.js app, local 실행 가능, GitHub Pages 배포 예정
- CI: pull request와 `main` push에서 Node 22/pnpm 10 frozen install 후 build, test, typecheck, lint를 실행하도록 구성됨; 실제 GitHub Actions 실행 결과는 GitHub에서 확인 필요
- Server storage: 없음
- GitHub App / OAuth / PR comments: 아직 없음
- Mascot direction: [docs/brand/mascot-directions.md](docs/brand/mascot-directions.md)
- Project notes: [docs/project-management.md](docs/project-management.md)

## Roadmap

- [x] Local scanner and `report.json`
- [x] Web dashboard import flow
- [x] Cursor/Claude/Codex fix prompts
- [x] GitHub link -> AI execution prompt
- [x] Optional build/typecheck/lint/test runner
- [x] Optional npm/pnpm vulnerability audit
- [x] Screenshot/GIF in README
- [x] Mascot / hero image
- [ ] Public GitHub repo shallow scan experiment
- [ ] GitHub App / PR comments
- [ ] Team workspace and historical reports

## Development

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Open Source Launch Checklist

- [x] npm package `ttalkak` publish
- [x] LICENSE 결정 및 파일 추가
- [ ] GitHub Pages dashboard publish
- [x] README screenshot/GIF 추가
- [x] Mascot / hero image 추가
- [ ] GitHub topics: `security`, `qa`, `nextjs`, `react`, `fastapi`, `django`, `prisma`, `vibe-coding`
