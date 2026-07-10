# 딸깍 V1 로컬 스캔 사용법

1. 검사할 프로젝트 루트로 이동합니다.

```bash
cd /path/to/project
```

2. 딸깍 스캔을 실행합니다.

```bash
npx ttalkak@latest scan .
```

모노레포에서 특정 앱만 검사하려면 경로를 넘깁니다.

```bash
npx ttalkak@latest scan apps/web
```

빌드, 타입체크, 린트, 테스트 스크립트까지 함께 실행하려면 `--run-commands`를 붙입니다.

```bash
npx ttalkak@latest scan . --run-commands
```

알려진 npm/pnpm 의존성 취약점까지 확인하려면 `--with-vuln-audit`를 붙입니다.

```bash
npx ttalkak@latest scan . --with-vuln-audit
```

이 옵션은 lockfile 기반 의존성 정보를 registry/audit API에 보낼 수 있으므로 명시적으로 켠 경우에만 실행됩니다.

기본 스캔은 `fixtures`, `tests`, `examples`, `e2e`, 빌드 산출물, `node_modules`를 제외합니다.

## 검사 범위

- secret/env 노출과 public env 오용
- admin route, 결제 webhook, Django/FastAPI CORS/debug 설정
- Prisma/Drizzle schema 위험
- raw SQL, shell command 실행, XSS 위험 HTML 렌더링
- 사용자 입력 URL을 서버에서 요청하는 SSRF 의심 패턴
- 세션 쿠키 보안 옵션, 보안 헤더, 민감 API rate limit
- GitHub Actions의 unpinned action
- npm/pnpm high/critical 의존성 취약점 (`--with-vuln-audit`)

3. 생성된 파일을 확인합니다.

```bash
ls .ttalkak/report.json
```

4. 딸깍 웹 대시보드에서 `report.json`을 가져옵니다.

5. 결과가 `배포 막기` 또는 `고치고 배포`이면 상세 항목의 수정 프롬프트를 Cursor, Claude, Codex에 붙여넣고 수정합니다.
