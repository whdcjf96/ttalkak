import type { Category, Confidence, Severity } from "@ttalkak/report-schema";

export type RuleMeta = {
  ruleId: string;
  category: Category;
  defaultSeverity: Severity;
  defaultConfidence: Confidence;
  titleKo: string;
  summaryKo: string;
  whyItMattersKo: string;
  possibleIncidentKo: string;
  standards?: {
    owaspTop10?: string[];
    owaspApiTop10?: string[];
    cwe?: string[];
    asvs?: string[];
  };
  fixPrompt: {
    cursor: string;
    claude: string;
    codex: string;
  };
};

const secretPrompt =
  "이 프로젝트에서 코드나 env 파일에 직접 들어간 민감정보를 제거해줘. 실제 값은 새 환경변수로 옮기고, 커밋된 secret은 폐기/재발급이 필요하다는 안내도 남겨줘. 변경 후 build와 test가 통과하는지 확인해줘.";

const rawSqlPrompt =
  "사용자 입력이 raw SQL 문자열에 직접 들어갈 수 있는 부분을 찾아서 파라미터 바인딩 또는 ORM의 안전한 query API로 바꿔줘. SQL 문자열 조합을 제거하고, 관련 API의 테스트를 추가하거나 기존 테스트/build/typecheck를 실행해줘.";

const commandExecPrompt =
  "사용자 입력이 shell/command 실행에 들어가는 부분을 제거해줘. shell 실행이 꼭 필요하면 allowlist 기반 인자 검증과 배열 인자 실행으로 바꾸고, shell:true나 문자열 명령 조합을 피하도록 수정해줘.";

const xssPrompt =
  "dangerouslySetInnerHTML 또는 innerHTML로 렌더링하는 HTML의 출처를 확인하고, 가능한 일반 React 렌더링으로 바꿔줘. HTML 렌더링이 필요하면 DOMPurify 같은 sanitizer를 서버/클라이언트 환경에 맞게 적용해줘.";

const ssrfPrompt =
  "사용자 입력 URL로 서버에서 fetch/axios/requests/httpx 요청을 보내는 부분을 찾아 SSRF 방어를 추가해줘. 허용 도메인 allowlist, http/https scheme 제한, localhost/private IP 차단, redirect 제한을 적용해줘.";

const cookiePrompt =
  "세션이나 인증 쿠키 설정을 점검해서 httpOnly, secure, sameSite, path, maxAge를 명시해줘. 로컬 개발과 운영 환경에서 secure 옵션이 안전하게 동작하도록 환경별 분기도 정리해줘.";

const securityHeaderPrompt =
  "이 프로젝트에 배포용 보안 헤더 baseline을 추가해줘. 최소한 Content-Security-Policy, Strict-Transport-Security, X-Frame-Options 또는 frame-ancestors, Referrer-Policy, X-Content-Type-Options, Permissions-Policy를 프레임워크 방식에 맞게 설정해줘.";

const rateLimitPrompt =
  "로그인, 회원가입, 비밀번호 재설정, 결제, webhook, 문의 제출 같은 민감 API에 rate limit을 추가해줘. IP/사용자 기준 제한과 실패 응답을 구현하고, 운영 환경에서 쓸 저장소 Redis/Upstash 등도 고려해줘.";

const githubActionPrompt =
  "GitHub Actions workflow에서 uses: 항목이 태그나 브랜치만 참조하는 부분을 검토해줘. 신뢰할 수 있는 액션은 commit SHA pinning으로 고정하고, 업데이트 절차와 보안상 이유를 주석이나 문서에 남겨줘.";

const dependencyVulnerabilityPrompt =
  "의존성 audit에서 발견된 high/critical 취약 패키지를 안전한 버전으로 올려줘. lockfile을 갱신하고 breaking change 여부를 확인한 뒤 build/test/typecheck를 실행해줘. 자동 수정이 어려운 패키지는 대체 패키지나 임시 완화책을 제안해줘.";

export const ruleCatalog: RuleMeta[] = [
  {
    ruleId: "common.secret.inline",
    category: "secret",
    defaultSeverity: "blocker",
    defaultConfidence: "high",
    titleKo: "민감정보가 코드에 직접 들어가 있습니다",
    summaryKo: "API 키, 토큰, 비밀번호로 보이는 문자열이 코드나 설정 파일에서 발견되었습니다.",
    whyItMattersKo:
      "민감정보가 저장소에 들어가면 외부인이 서비스를 사용하거나 데이터에 접근할 수 있습니다.",
    possibleIncidentKo:
      "배포 후 저장소, 빌드 로그, 클라이언트 번들을 통해 키가 노출되어 요금 폭탄이나 개인정보 접근 사고가 날 수 있습니다.",
    fixPrompt: {
      cursor: secretPrompt,
      claude: secretPrompt,
      codex: secretPrompt
    }
  },
  {
    ruleId: "common.env.committed",
    category: "secret",
    defaultSeverity: "high",
    defaultConfidence: "high",
    titleKo: ".env 파일이 커밋될 수 있는 상태입니다",
    summaryKo: ".env 계열 파일이 `.gitignore`에 충분히 막혀 있지 않습니다.",
    whyItMattersKo:
      ".env 파일에는 데이터베이스 주소, 인증 토큰, 결제 키가 들어가는 경우가 많습니다.",
    possibleIncidentKo:
      "실수로 저장소에 올리면 서비스를 비공개로 운영하더라도 민감정보가 퍼질 수 있습니다.",
    fixPrompt: {
      cursor:
        ".gitignore에 .env, .env.*, !.env.example 규칙을 안전하게 정리하고 실제 secret 값이 있는 파일은 커밋 대상에서 제거해줘.",
      claude:
        ".gitignore에 .env, .env.*, !.env.example 규칙을 안전하게 정리하고 실제 secret 값이 있는 파일은 커밋 대상에서 제거해줘.",
      codex:
        ".gitignore에 .env, .env.*, !.env.example 규칙을 안전하게 정리하고 실제 secret 값이 있는 파일은 커밋 대상에서 제거해줘."
    }
  },
  {
    ruleId: "javascript.public-env.secret-name",
    category: "secret",
    defaultSeverity: "high",
    defaultConfidence: "medium",
    titleKo: "브라우저에 공개되는 환경변수 이름이 민감해 보입니다",
    summaryKo:
      "NEXT_PUBLIC_ 또는 VITE_ 환경변수에 secret, token, private, password 같은 단어가 포함되어 있습니다.",
    whyItMattersKo:
      "Next.js와 Vite의 public env prefix는 값이 브라우저 번들에 포함될 수 있습니다.",
    possibleIncidentKo:
      "서비스 키가 클라이언트로 전달되면 누구나 개발자도구에서 값을 확인할 수 있습니다.",
    fixPrompt: {
      cursor:
        "NEXT_PUBLIC_ 또는 VITE_로 시작하는 민감 환경변수를 서버 전용 환경변수로 바꾸고, 클라이언트에서 직접 secret을 읽지 않도록 API route나 server action으로 분리해줘.",
      claude:
        "NEXT_PUBLIC_ 또는 VITE_로 시작하는 민감 환경변수를 서버 전용 환경변수로 바꾸고, 클라이언트에서 직접 secret을 읽지 않도록 API route나 server action으로 분리해줘.",
      codex:
        "NEXT_PUBLIC_ 또는 VITE_로 시작하는 민감 환경변수를 서버 전용 환경변수로 바꾸고, 클라이언트에서 직접 secret을 읽지 않도록 API route나 server action으로 분리해줘."
    }
  },
  {
    ruleId: "javascript.admin-route.unguarded",
    category: "auth",
    defaultSeverity: "high",
    defaultConfidence: "medium",
    titleKo: "관리자 API가 인증 확인 없이 열려 있을 수 있습니다",
    summaryKo: "admin 경로의 route handler에서 로그인이나 권한 확인 코드가 보이지 않습니다.",
    whyItMattersKo: "관리자 API는 사용자 목록, 결제 정보, 운영 데이터에 접근하는 경우가 많습니다.",
    possibleIncidentKo:
      "배포 후 누구나 관리자 API를 호출해 민감 데이터를 조회하거나 변경할 수 있습니다.",
    fixPrompt: {
      cursor:
        "admin API route에 현재 사용자 인증과 관리자 권한 확인을 추가해줘. 인증 실패는 401, 권한 부족은 403으로 응답하고, 기존 테스트나 build가 통과하는지 확인해줘.",
      claude:
        "admin API route에 현재 사용자 인증과 관리자 권한 확인을 추가해줘. 인증 실패는 401, 권한 부족은 403으로 응답하고, 기존 테스트나 build가 통과하는지 확인해줘.",
      codex:
        "admin API route에 현재 사용자 인증과 관리자 권한 확인을 추가해줘. 인증 실패는 401, 권한 부족은 403으로 응답하고, 기존 테스트나 build가 통과하는지 확인해줘."
    }
  },
  {
    ruleId: "python.django.debug-enabled",
    category: "framework",
    defaultSeverity: "blocker",
    defaultConfidence: "high",
    titleKo: "Django DEBUG가 켜져 있습니다",
    summaryKo: "Django 설정에서 DEBUG = True가 발견되었습니다.",
    whyItMattersKo:
      "운영 환경에서 DEBUG가 켜져 있으면 에러 화면에 설정, 경로, 내부 코드 정보가 노출될 수 있습니다.",
    possibleIncidentKo:
      "장애가 발생했을 때 사용자에게 내부 설정과 코드 일부가 그대로 노출될 수 있습니다.",
    fixPrompt: {
      cursor:
        "Django 운영 설정에서 DEBUG=False가 되도록 환경변수 기반 설정으로 바꾸고, 로컬 개발에서는 DEBUG=True를 쓸 수 있게 분리해줘.",
      claude:
        "Django 운영 설정에서 DEBUG=False가 되도록 환경변수 기반 설정으로 바꾸고, 로컬 개발에서는 DEBUG=True를 쓸 수 있게 분리해줘.",
      codex:
        "Django 운영 설정에서 DEBUG=False가 되도록 환경변수 기반 설정으로 바꾸고, 로컬 개발에서는 DEBUG=True를 쓸 수 있게 분리해줘."
    }
  },
  {
    ruleId: "python.django.allowed-hosts-wildcard",
    category: "framework",
    defaultSeverity: "high",
    defaultConfidence: "high",
    titleKo: "Django ALLOWED_HOSTS가 와일드카드입니다",
    summaryKo: "ALLOWED_HOSTS에 '*'가 들어 있습니다.",
    whyItMattersKo:
      "허용할 host를 제한하지 않으면 host header 기반 공격과 잘못된 도메인 접근을 막기 어렵습니다.",
    possibleIncidentKo:
      "운영 도메인이 아닌 요청이 애플리케이션까지 전달되어 보안 설정이 우회될 수 있습니다.",
    fixPrompt: {
      cursor:
        "Django ALLOWED_HOSTS를 운영 도메인 목록 기반으로 제한하고, 환경변수에서 쉼표로 받은 도메인을 파싱하도록 바꿔줘.",
      claude:
        "Django ALLOWED_HOSTS를 운영 도메인 목록 기반으로 제한하고, 환경변수에서 쉼표로 받은 도메인을 파싱하도록 바꿔줘.",
      codex:
        "Django ALLOWED_HOSTS를 운영 도메인 목록 기반으로 제한하고, 환경변수에서 쉼표로 받은 도메인을 파싱하도록 바꿔줘."
    }
  },
  {
    ruleId: "python.fastapi.cors-wildcard",
    category: "cors",
    defaultSeverity: "high",
    defaultConfidence: "high",
    titleKo: "FastAPI CORS가 너무 넓게 열려 있습니다",
    summaryKo: "allow_origins=['*']와 allow_credentials=True 조합이 발견되었습니다.",
    whyItMattersKo:
      "인증 쿠키나 Authorization 헤더를 쓰는 API에서 origin을 넓게 열면 외부 사이트에서 API 호출을 시도할 수 있습니다.",
    possibleIncidentKo:
      "사용자가 로그인한 상태에서 악성 사이트를 열었을 때 API가 의도치 않게 호출될 수 있습니다.",
    fixPrompt: {
      cursor:
        "FastAPI CORSMiddleware 설정에서 allow_origins를 운영 프론트엔드 도메인 목록으로 제한하고 credentials 사용 여부를 실제 인증 방식에 맞게 조정해줘.",
      claude:
        "FastAPI CORSMiddleware 설정에서 allow_origins를 운영 프론트엔드 도메인 목록으로 제한하고 credentials 사용 여부를 실제 인증 방식에 맞게 조정해줘.",
      codex:
        "FastAPI CORSMiddleware 설정에서 allow_origins를 운영 프론트엔드 도메인 목록으로 제한하고 credentials 사용 여부를 실제 인증 방식에 맞게 조정해줘."
    }
  },
  {
    ruleId: "database.prisma.email-not-unique",
    category: "database",
    defaultSeverity: "medium",
    defaultConfidence: "medium",
    titleKo: "사용자 이메일이 중복될 수 있습니다",
    summaryKo: "Prisma User 모델의 email 필드에 @unique가 없습니다.",
    whyItMattersKo:
      "로그인, 초대, 결제 고객 연결에서 이메일 중복은 계정 혼선과 권한 문제로 이어질 수 있습니다.",
    possibleIncidentKo:
      "같은 이메일을 가진 계정이 여러 개 생겨 로그인이나 결제 데이터가 잘못 연결될 수 있습니다.",
    fixPrompt: {
      cursor:
        "Prisma User 모델의 email 필드가 로그인 식별자로 쓰이는지 확인하고, 맞다면 @unique를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터가 있을 때의 처리 방법도 함께 제안해줘.",
      claude:
        "Prisma User 모델의 email 필드가 로그인 식별자로 쓰이는지 확인하고, 맞다면 @unique를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터가 있을 때의 처리 방법도 함께 제안해줘.",
      codex:
        "Prisma User 모델의 email 필드가 로그인 식별자로 쓰이는지 확인하고, 맞다면 @unique를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터가 있을 때의 처리 방법도 함께 제안해줘."
    }
  },
  {
    ruleId: "database.drizzle.email-not-unique",
    category: "database",
    defaultSeverity: "medium",
    defaultConfidence: "low",
    titleKo: "Drizzle 사용자 이메일 unique 확인이 필요합니다",
    summaryKo: "Drizzle users 테이블의 email 컬럼에서 unique 제약이나 uniqueIndex를 찾지 못했습니다.",
    whyItMattersKo:
      "이메일이 로그인 식별자나 결제 고객 연결에 쓰이면 중복 계정과 권한 혼선이 생길 수 있습니다.",
    possibleIncidentKo:
      "같은 이메일로 여러 사용자가 만들어져 주문, 구독, 관리자 권한이 잘못 연결될 수 있습니다.",
    fixPrompt: {
      cursor:
        "Drizzle schema에서 users.email이 로그인 식별자로 쓰이는지 확인하고, 맞다면 email 컬럼에 .unique() 또는 uniqueIndex를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터 처리 방법도 함께 제안해줘.",
      claude:
        "Drizzle schema에서 users.email이 로그인 식별자로 쓰이는지 확인하고, 맞다면 email 컬럼에 .unique() 또는 uniqueIndex를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터 처리 방법도 함께 제안해줘.",
      codex:
        "Drizzle schema에서 users.email이 로그인 식별자로 쓰이는지 확인하고, 맞다면 email 컬럼에 .unique() 또는 uniqueIndex를 추가한 뒤 migration을 생성해줘. 기존 중복 데이터 처리 방법도 함께 제안해줘."
    }
  },
  {
    ruleId: "payment.webhook.no-signature",
    category: "payment",
    defaultSeverity: "blocker",
    defaultConfidence: "medium",
    titleKo: "결제 webhook 검증이 보이지 않습니다",
    summaryKo: "결제 webhook route에서 signature 검증 코드가 발견되지 않았습니다.",
    whyItMattersKo:
      "Webhook은 결제 완료, 환불, 구독 변경 같은 중요한 상태를 바꾸기 때문에 발신자 검증이 필요합니다.",
    possibleIncidentKo:
      "외부인이 가짜 결제 완료 요청을 보내 유료 기능을 열거나 주문 상태를 조작할 수 있습니다.",
    fixPrompt: {
      cursor:
        "결제 webhook route에서 Stripe/Toss가 제공하는 signature 검증을 추가해줘. raw body를 사용해야 하는지 확인하고, 검증 실패 시 400을 반환하게 만들어줘. 결제 상태 변경은 signature 검증 이후에만 실행되도록 정리해줘.",
      claude:
        "결제 webhook route에서 Stripe/Toss가 제공하는 signature 검증을 추가해줘. raw body를 사용해야 하는지 확인하고, 검증 실패 시 400을 반환하게 만들어줘. 결제 상태 변경은 signature 검증 이후에만 실행되도록 정리해줘.",
      codex:
        "결제 webhook route에서 Stripe/Toss가 제공하는 signature 검증을 추가해줘. raw body를 사용해야 하는지 확인하고, 검증 실패 시 400을 반환하게 만들어줘. 결제 상태 변경은 signature 검증 이후에만 실행되도록 정리해줘."
    }
  },
  {
    ruleId: "security.injection.raw-sql",
    category: "security",
    defaultSeverity: "high",
    defaultConfidence: "medium",
    titleKo: "사용자 입력이 raw SQL에 들어갈 수 있습니다",
    summaryKo: "raw SQL 실행 또는 문자열 조합으로 보이는 코드가 발견되었습니다.",
    whyItMattersKo:
      "SQL 문자열에 사용자 입력이 섞이면 공격자가 조건을 조작해 데이터를 조회, 변경, 삭제할 수 있습니다.",
    possibleIncidentKo:
      "배포 후 사용자/주문/결제 데이터가 노출되거나 관리자 권한 데이터가 조작될 수 있습니다.",
    standards: {
      owaspTop10: ["A05:2025 Injection"],
      cwe: ["CWE-89"]
    },
    fixPrompt: {
      cursor: rawSqlPrompt,
      claude: rawSqlPrompt,
      codex: rawSqlPrompt
    }
  },
  {
    ruleId: "security.injection.command-exec",
    category: "security",
    defaultSeverity: "blocker",
    defaultConfidence: "medium",
    titleKo: "사용자 입력이 명령 실행에 들어갈 수 있습니다",
    summaryKo: "shell/command 실행에 외부 입력이 섞일 수 있는 패턴이 발견되었습니다.",
    whyItMattersKo:
      "명령 실행 취약점은 서버 파일 접근, 환경변수 탈취, 원격 코드 실행로 이어질 수 있습니다.",
    possibleIncidentKo:
      "공격자가 서버에서 임의 명령을 실행해 secret을 훔치거나 서비스를 장악할 수 있습니다.",
    standards: {
      owaspTop10: ["A05:2025 Injection"],
      cwe: ["CWE-78"]
    },
    fixPrompt: {
      cursor: commandExecPrompt,
      claude: commandExecPrompt,
      codex: commandExecPrompt
    }
  },
  {
    ruleId: "security.xss.dangerous-html",
    category: "security",
    defaultSeverity: "medium",
    defaultConfidence: "medium",
    titleKo: "검증되지 않은 HTML 렌더링 가능성이 있습니다",
    summaryKo: "dangerouslySetInnerHTML 또는 innerHTML 사용이 발견되었습니다.",
    whyItMattersKo:
      "사용자 입력 HTML이 그대로 렌더링되면 다른 사용자의 브라우저에서 악성 스크립트가 실행될 수 있습니다.",
    possibleIncidentKo:
      "세션 탈취, 피싱 UI 삽입, 관리자 화면 조작 같은 사고로 이어질 수 있습니다.",
    standards: {
      owaspTop10: ["A05:2025 Injection"],
      cwe: ["CWE-79"]
    },
    fixPrompt: {
      cursor: xssPrompt,
      claude: xssPrompt,
      codex: xssPrompt
    }
  },
  {
    ruleId: "security.ssrf.user-controlled-url",
    category: "security",
    defaultSeverity: "high",
    defaultConfidence: "medium",
    titleKo: "사용자 입력 URL로 서버 요청을 보낼 수 있습니다",
    summaryKo: "서버 코드에서 사용자 입력 URL을 fetch/axios/requests/httpx로 호출하는 패턴이 발견되었습니다.",
    whyItMattersKo:
      "SSRF는 서버가 내부망, metadata endpoint, 관리자 API에 대신 요청하게 만드는 취약점입니다.",
    possibleIncidentKo:
      "클라우드 credential, 내부 관리자 페이지, 비공개 API가 외부 공격자에게 노출될 수 있습니다.",
    standards: {
      owaspApiTop10: ["API7:2023 Server Side Request Forgery"],
      cwe: ["CWE-918"]
    },
    fixPrompt: {
      cursor: ssrfPrompt,
      claude: ssrfPrompt,
      codex: ssrfPrompt
    }
  },
  {
    ruleId: "security.cookie.insecure-session",
    category: "security",
    defaultSeverity: "high",
    defaultConfidence: "medium",
    titleKo: "세션 쿠키 보안 옵션 확인이 필요합니다",
    summaryKo: "session/auth/token 쿠키 설정에서 httpOnly, secure, sameSite 같은 옵션이 충분히 보이지 않습니다.",
    whyItMattersKo:
      "인증 쿠키가 JavaScript에서 읽히거나 평문 HTTP로 전송되면 계정 탈취 위험이 커집니다.",
    possibleIncidentKo:
      "XSS나 네트워크 탈취를 통해 사용자 세션이 유출되어 계정이 도용될 수 있습니다.",
    standards: {
      owaspTop10: ["A07:2025 Authentication Failures"],
      asvs: ["ASVS 5.0 Session Management"]
    },
    fixPrompt: {
      cursor: cookiePrompt,
      claude: cookiePrompt,
      codex: cookiePrompt
    }
  },
  {
    ruleId: "security.headers.missing-baseline",
    category: "security",
    defaultSeverity: "medium",
    defaultConfidence: "low",
    titleKo: "배포용 보안 헤더 baseline이 보이지 않습니다",
    summaryKo: "CSP, HSTS, clickjacking 방어 등 기본 보안 헤더 설정을 찾지 못했습니다.",
    whyItMattersKo:
      "보안 헤더는 XSS 피해 범위, 클릭재킹, MIME sniffing, referrer 노출 같은 브라우저 기반 공격을 줄입니다.",
    possibleIncidentKo:
      "작은 XSS나 외부 리소스 삽입 문제가 계정 탈취나 피싱 화면 노출로 커질 수 있습니다.",
    standards: {
      owaspTop10: ["A02:2025 Security Misconfiguration"],
      asvs: ["ASVS 5.0 HTTP Security Headers"]
    },
    fixPrompt: {
      cursor: securityHeaderPrompt,
      claude: securityHeaderPrompt,
      codex: securityHeaderPrompt
    }
  },
  {
    ruleId: "security.rate-limit.missing-sensitive-route",
    category: "security",
    defaultSeverity: "medium",
    defaultConfidence: "low",
    titleKo: "민감 API에 rate limit 확인이 필요합니다",
    summaryKo: "로그인, 가입, 결제, 비밀번호 재설정 등 민감 route에서 rate limit 코드가 보이지 않습니다.",
    whyItMattersKo:
      "자동화 요청을 제한하지 않으면 credential stuffing, 비용 폭탄, 스팸, 결제/이메일 남용이 발생할 수 있습니다.",
    possibleIncidentKo:
      "공격자가 로그인 시도나 이메일 발송을 대량으로 발생시켜 계정 탈취와 운영 비용 증가를 유발할 수 있습니다.",
    standards: {
      owaspApiTop10: [
        "API4:2023 Unrestricted Resource Consumption",
        "API6:2023 Unrestricted Access to Sensitive Business Flows"
      ]
    },
    fixPrompt: {
      cursor: rateLimitPrompt,
      claude: rateLimitPrompt,
      codex: rateLimitPrompt
    }
  },
  {
    ruleId: "supply-chain.github-action-unpinned",
    category: "supply-chain",
    defaultSeverity: "medium",
    defaultConfidence: "medium",
    titleKo: "GitHub Action이 commit SHA로 고정되어 있지 않습니다",
    summaryKo: "workflow의 uses 항목이 태그나 브랜치를 참조하고 있습니다.",
    whyItMattersKo:
      "외부 액션이 변경되면 같은 workflow라도 나중에 다른 코드가 실행될 수 있습니다.",
    possibleIncidentKo:
      "CI에서 secret이 노출되거나 배포 파이프라인에 악성 코드가 끼어들 수 있습니다.",
    standards: {
      owaspTop10: ["A03:2025 Software Supply Chain Failures"],
      cwe: ["CWE-494"]
    },
    fixPrompt: {
      cursor: githubActionPrompt,
      claude: githubActionPrompt,
      codex: githubActionPrompt
    }
  },
  {
    ruleId: "supply-chain.dependency-vulnerability",
    category: "supply-chain",
    defaultSeverity: "high",
    defaultConfidence: "high",
    titleKo: "알려진 의존성 취약점이 있습니다",
    summaryKo: "dependency audit에서 high 또는 critical 취약점이 발견되었습니다.",
    whyItMattersKo:
      "공개된 패키지 취약점은 공격자가 자동화 도구로 빠르게 악용할 수 있습니다.",
    possibleIncidentKo:
      "취약 패키지를 통해 원격 코드 실행, 정보 노출, 권한 우회, 서비스 장애가 발생할 수 있습니다.",
    standards: {
      owaspTop10: ["A03:2025 Software Supply Chain Failures"]
    },
    fixPrompt: {
      cursor: dependencyVulnerabilityPrompt,
      claude: dependencyVulnerabilityPrompt,
      codex: dependencyVulnerabilityPrompt
    }
  },
  {
    ruleId: "ops.privacy-policy.missing",
    category: "ops",
    defaultSeverity: "low",
    defaultConfidence: "low",
    titleKo: "개인정보 처리방침 확인이 필요합니다",
    summaryKo: "프로젝트에서 개인정보 처리방침 파일이나 페이지를 찾지 못했습니다.",
    whyItMattersKo:
      "회원가입, 이메일 수집, 결제, 분석 도구를 쓰는 서비스는 개인정보 처리 안내가 필요할 수 있습니다.",
    possibleIncidentKo:
      "서비스 공개 후 사용자 문의, 앱 심사, 광고 심사, 결제 심사에서 운영 준비 부족으로 막힐 수 있습니다.",
    fixPrompt: {
      cursor:
        "이 프로젝트가 수집하는 개인정보 항목을 코드에서 확인하고, 한국어 개인정보 처리방침 초안을 작성해줘. 이메일, 결제, 분석 도구, 쿠키 사용 여부를 반영해줘.",
      claude:
        "이 프로젝트가 수집하는 개인정보 항목을 코드에서 확인하고, 한국어 개인정보 처리방침 초안을 작성해줘. 이메일, 결제, 분석 도구, 쿠키 사용 여부를 반영해줘.",
      codex:
        "이 프로젝트가 수집하는 개인정보 항목을 코드에서 확인하고, 한국어 개인정보 처리방침 초안을 작성해줘. 이메일, 결제, 분석 도구, 쿠키 사용 여부를 반영해줘."
    }
  }
];
