# 딸깍 V1 Dogfood Checklist

실제 운영 프로젝트에서 확인할 항목:

- `npx ttalkak@latest scan .`이 30초 안에 report를 생성한다.
- report에 원본 secret 값이 포함되지 않는다.
- build, lint, test 실패가 command result로 기록된다.
- Next.js 또는 Vite public env 위험을 찾는다.
- Django 또는 FastAPI debug/CORS 위험을 찾는다.
- webhook signature 누락 의심을 찾는다.
- raw SQL, command exec, XSS, SSRF 의심 패턴을 찾는다.
- 세션 쿠키 옵션, 보안 헤더, 민감 API rate limit 누락을 찾는다.
- GitHub Actions의 unpinned action을 찾는다.
- `--with-vuln-audit` 사용 시 npm/pnpm high/critical 의존성 취약점을 finding으로 기록한다.
- 보안 finding에 OWASP/CWE/ASVS 매핑이 있으면 대시보드 상세 화면에 표시된다.
- finding 설명을 비전공자가 읽어도 다음 행동을 이해할 수 있다.
