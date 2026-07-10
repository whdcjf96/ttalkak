# Privacy

딸깍의 기본 원칙은 local-first입니다.

## What Stays Local

- 프로젝트 소스코드
- `.env` 파일과 실제 secret 값
- `node_modules`, 빌드 산출물, 테스트 산출물
- 로컬 스캔 중 실행되는 build/typecheck/lint/test 출력 원본

## What The Web Dashboard Reads

딸깍 웹 대시보드는 사용자가 직접 선택한 `.ttalkak/report.json` 파일만 브라우저에서 읽습니다.

V1 웹 대시보드는 계정, 서버 업로드, 서버 저장소, 업로드 API를 사용하지 않습니다. 가져온 리포트는 현재 탭의 React 메모리에서만 표시하며, IndexedDB나 다른 브라우저 영구 저장소에 저장하지 않습니다. 페이지를 새로고침하거나 탭을 닫으면 리포트는 제거됩니다.

## Report Contents

리포트에는 다음 정보가 들어갈 수 있습니다.

- finding id, severity, confidence, category
- 파일 경로와 라인 번호
- 마스킹된 evidence preview
- build/typecheck/lint/test 실행 요약
- Cursor/Claude/Codex에 넣을 수정 프롬프트

리포트는 원본 secret을 그대로 담지 않도록 redaction을 수행합니다. 그래도 파일 경로나 일부 evidence preview가 민감할 수 있으므로, 리포트 자체를 public issue나 외부 채팅에 공유하기 전에는 내용을 확인해야 합니다.

## Optional External Calls

`--with-vuln-audit` 옵션은 package manager audit 명령을 실행합니다.

이 과정에서 lockfile 또는 dependency metadata가 npm/pnpm audit registry 같은 외부 서비스로 전송될 수 있습니다. private dependency 정보가 민감한 프로젝트라면 이 옵션을 사용하기 전에 조직 정책을 확인하세요.

## Future Hosted Features

향후 서버 저장, 팀 공유, GitHub App, OAuth, 결제 기능이 추가되면 이 문서는 수집 항목, 보관 기간, 삭제 방법, 제3자 제공 여부를 포함하도록 업데이트해야 합니다.
