# 딸깍 프로젝트 관리 노트

이 문서는 제품 의사결정, 공개 배포 상태, 다음 작업 우선순위를 기록한다.

## 현재 공개 상태

- GitHub repository: `https://github.com/whdcjf96/ttalkak`
- npm package: `ttalkak`
- npm version: `0.1.0`
- npm package URL: `https://www.npmjs.com/package/ttalkak`
- Web dashboard: 현재 레포에서 로컬 실행 가능, GitHub Pages 공개 URL은 배포 예정
- README dashboard screenshot: `docs/assets/dashboard-preview.png`
- 공개 실행 명령:

```bash
npx ttalkak@latest scan .
```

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

## 다음 우선순위

1. GitHub Pages 대시보드 공개 배포
2. 실제 운영 프로젝트 1개 이상에 dogfood 실행 후 false positive와 누락 rule 기록
3. public GitHub repo shallow scan 실험
4. GitHub App 또는 PR comment는 V1 이후로 유지

## 릴리스 체크리스트

배포 전:

- `pnpm test`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm build`
- `pnpm audit --audit-level moderate`
- `node packages/cli/dist/index.cjs scan . --run-commands --with-vuln-audit`
- `npm publish --access public --dry-run`

배포 후:

- `npm view ttalkak version`
- `npx ttalkak@latest scan fixtures/next-risky-app`
- README의 설치/실행 명령이 최신인지 확인
