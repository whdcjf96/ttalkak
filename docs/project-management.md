# 딸깍 프로젝트 관리 노트

이 문서는 제품 의사결정, 공개 배포 상태, 다음 작업 우선순위를 기록한다.

## 현재 공개 상태

- GitHub repository: `https://github.com/whdcjf96/ttalkak`
- npm package: `ttalkak`
- npm version: `0.2.0`
- npm package URL: `https://www.npmjs.com/package/ttalkak`
- Web dashboard: `https://whdcjf96.github.io/ttalkak/`, 가져온 report는 현재 탭 메모리에만 유지
- README dashboard screenshot: `docs/assets/dashboard-preview.png`
- CI: `.github/workflows/ci.yml` 구성 완료. pull request와 `main` push에서 Node 22/pnpm 10으로 frozen install 후 build, test, typecheck, lint를 실행하며, Pages deploy workflow와 분리된다.
- CI 상태: `0.2.0` 배포 기준 PR과 `main` CI, Pages build/deploy 통과
- 다음 npm 버전: 다음 릴리스 범위 확정 후 결정
- 공개 실행 명령:

```bash
npx ttalkak@latest scan .
```

## 2026-07-10 npm 0.2.0 및 웹 공개 배포 기록

`ttalkak@0.2.0`을 npm registry에 public package로 배포하고 GitHub Pages 대시보드를 공개했다.

검증한 내용:

- `npm view ttalkak@0.2.0 version` -> `0.2.0`
- 비어 있는 별도 npm cache에서 `npx ttalkak@0.2.0 scan <temp-project>` 실행 성공
- risky Next.js fixture 기준 발견 항목 `5개`, 배포 판단 `block`
- 생성 리포트의 `metadata.toolVersion` -> `0.2.0`
- 생성 리포트의 로컬 root -> `[LOCAL_PROJECT_ROOT]`
- GitHub Pages HTML과 CSS asset 모두 HTTP `200`
- `main` CI와 Pages build/deploy 통과

## 2026-07-10 npm 첫 배포 기록

`ttalkak@0.1.0`을 npm registry에 public package로 배포했다.

검증한 내용:

- `npm view ttalkak version` -> `0.1.0`
- `npx ttalkak@latest scan fixtures/next-risky-app` 실행 성공
- risky Next.js fixture 기준 발견 항목 `5개`
- npm 배포 직후 git 작업트리 clean 확인

배포 당시 패키지 구성:

- `packages/cli/dist/index.cjs`
- `packages/cli/dist/index.d.ts`
- `packages/cli/dist/index.d.ts.map`
- `packages/cli/README.md`
- `packages/cli/LICENSE`
- `packages/cli/package.json`

운영 메모:

- npm 2FA가 켜져 있어 publish 시 브라우저 인증이 필요할 수 있다.
- 로컬 npm cache 권한 문제가 있으면 `--cache /private/tmp/ttalkak-npm-cache`를 붙여 publish/view를 실행한다.
- 다음 배포는 `packages/cli/package.json`의 version을 올린 뒤 `npm publish --access public`로 진행한다.

## 현재 V1 포지션

딸깍은 CodeQL이나 전문 보안 진단을 대체하는 도구가 아니라, 비전공자와 사이드프로젝트 개발자가 배포 직전에 반복 실행하는 출시 전 QA 게이트다.

핵심 강점:

- 질문을 몰라도 실행 가능한 기본 QA 체크리스트를 제공한다.
- 로컬 스캐너가 코드를 읽고, 웹은 redacted `report.json`만 가져온다.
- 각 finding에 운영 사고 관점 설명과 Cursor/Claude/Codex 수정 프롬프트를 제공한다.
- `npx` 한 줄로 설치 없이 실행할 수 있다.

## 리포트 및 검사 범위

- 현재 규칙 catalog은 20개 엔트리이며, 대부분은 local static pattern 규칙이고 dependency audit 엔트리는 옵션 실행 결과를 변환한다. finding에는 고유 ID, 규칙 ID, 심각도/신뢰도, 근거 파일, 수정 프롬프트를 남긴다.
- 호환성을 위해 schema에서 metadata는 optional이지만 새 CLI report에는 도구 버전, 스캔 시간, 스캔/제외 파일 수와 제외 사유, static analysis와 의존성 audit의 check status가 항상 들어간다. 구버전 report는 metadata와 finding ID가 없어도 가져올 수 있다.
- `--run-commands`는 root `package.json`에 있는 `build`, `typecheck`, `lint`, `test` script만 요청 시 실행한다. 임의 script와 test coverage는 검사하지 않는다.
- `--with-vuln-audit`는 요청 시 지원 lockfile에 대한 npm/pnpm audit의 high/critical 결과만 반영한다. 미요청, 미지원, 실패, timeout은 0개 발견으로 처리하지 않는다.
- 인증 우회, 데이터플로우, 런타임/인프라 설정, 법률 적합성은 현재 규칙 범위 밖이며 수동 확인이 필요하다.

## 다음 우선순위

1. 실제 운영 프로젝트 1개 이상에 dogfood 실행 후 false positive와 누락 rule 기록
2. 공개 Pages에서 실제 `report.json` import 상호작용 브라우저 회귀 검증 자동화
3. public GitHub repo shallow scan 실험
4. 다음 npm 릴리스 범위와 버전 결정
5. GitHub App 또는 PR comment는 V1 이후로 유지

## 릴리스 체크리스트

배포 전:

- `pnpm test`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm build`
- PR/main CI가 모두 통과했는지 GitHub Actions에서 확인
- `pnpm audit --audit-level moderate`
- `node packages/cli/dist/index.cjs scan . --run-commands --with-vuln-audit`
- `npm publish --access public --dry-run`

배포 후:

- `npm view ttalkak version`
- `npx ttalkak@latest scan fixtures/next-risky-app`
- README의 설치/실행 명령이 최신인지 확인
