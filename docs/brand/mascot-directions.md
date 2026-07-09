# 딸깍 Mascot Directions

딸깍의 비주얼은 “보안 전문가”보다 “배포 전에 대충 한 번 눌렀는데 필요한 QA가 돌아가는 밈”에 가까워야 한다.

## Recommended Direction

### 1. Lazy Click QA Meme

- 형태: 2패널 밈 이미지. 왼쪽은 배포 전 불안한 개발자, 오른쪽은 발가락으로 버튼을 누르며 여유롭게 웃는 사람.
- 표정: 오른쪽 인물은 편하고 살짝 얄미운 표정. “이제 QA 프롬프트 일일이 안 돌려도 된다”는 농담이 보여야 한다.
- 소품: 바닥의 작은 버튼, 클릭 스파크, 노트북, 어지러운 책상 정도만 사용한다.
- 역할: “배포 전 귀찮은 점검을 딸깍 한 번으로 시작한다”는 감정을 README 첫 화면에서 전달한다.
- README 사용처: hero image.
- Asset: [docs/assets/ttalkak-hero.png](../assets/ttalkak-hero.png)
- Reference fit: 한국 인터넷 밈/낙서 감성이 제품의 넓은 타겟층과 잘 맞고, 너무 엔터프라이즈 보안 제품처럼 보이는 위험을 줄인다.

## Other Directions

### Click Button Inspector

- 장점: 버튼/스위치 캐릭터는 “딸깍”이라는 소리와 직접 연결된다.
- 단점: 체크리스트/방패를 붙이면 흔한 보안 SaaS 마스코트처럼 보이고, 현재 제품 톤보다 너무 친절하고 깔끔해진다.

### Shield Checklist

- 장점: 보안과 QA 의미가 즉시 전달된다.
- 단점: 너무 엔터프라이즈 보안 제품처럼 보일 수 있다.

### Toggle Switch Bot

- 장점: “배포 on/off 판단”과 잘 맞는다.
- 단점: 딸깍이라는 이름의 소리감은 버튼보다 약하다.

## Reference Scan

레퍼런스는 참고용이다. 그대로 복제하지 말고 딸깍 전용 캐릭터로 새로 그려야 한다.

| Reference | Useful signal | Risk |
| --- | --- | --- |
| Korean rough meme reference | “귀찮은 일을 딸깍으로 해결한다”는 정서를 가장 잘 전달한다. | 너무 장난스러워 보이면 보안/QA 신뢰가 약해질 수 있다. |
| Cute cursor with click rays, VectorPortal | AI/웹/클릭 맥락이 빠르게 보인다. | 일반 커서 도구처럼 보일 수 있다. |
| Light switch cartoon, VectorStock | “딸깍” 소리와 가장 직접 연결된다. | 전기/스마트홈 제품처럼 보일 수 있다. |
| Big orange button mascot, Squid&Pig | 버튼 자체를 캐릭터화하는 방향이 강하다. | 너무 귀여우면 QA 신뢰가 약해질 수 있다. |
| Antivirus shield with checklist, VectorStock | 보안/점검 신뢰가 즉시 전달된다. | 흔한 보안 SaaS처럼 보일 수 있다. |
| Korean click gesture mascot, Daum/Ssully result | 한국어 온보딩 UI와 잘 맞는 친근함이 있다. | “클릭 유도”에 머물고 QA/보안 의미가 약할 수 있다. |

Reference links:

- https://vectorportal.com/vector/arrow/36045
- https://www.vectorstock.com/royalty-free-vectors/light-switch-cartoon-vectors
- https://www.squidandpig.com/mascots
- https://www.vectorstock.com/royalty-free-vectors/antivirus-icon-cartoon-vectors
- https://v.daum.net/v/PffylEKw8C

## Visual Rules

- Meme first, mascot second.
- Prefer rough pixel/dot line art over polished 3D illustration.
- Keep the toe-button contact visually clear. The button must not float.
- Do not put generated Korean text inside the image; add copy in README or web UI instead.
- Avoid cyber-security cliches: hooded hacker, matrix code rain, dark blue enterprise dashboard.
- Prefer Korean product warmth: playful and memorable, but still connected to pre-release QA.
