# ASTROIRON 작업 지침

미국 주식·ETF 정보를 한국어 먼저, 영어(`/en/`)로도 보여 주는 웹앱 https://astroiron.com. 홈은 시장을 한눈에 보는 화면이고, 모의투자는 실제 주문이 없는 연습 기능이다. 이 저장소는 **공개**다.

## 반드시 지킬 것
1. 작동하는 기능(홈, 뉴스, 세계 뉴스 지도, 캘린더, 내 종목, 검색, AI 분석, 모의투자, 한/영)을 없애거나 깨뜨리지 않는다.
2. 코드·실제 응답·안내 문구를 먼저 확인하고 고친다. 추측으로 구조를 바꾸지 않는다.
3. 수치·정책·약관·시세 지연·면책 문구를 지어내지 않는다. 자료가 없으면 0이나 예시값 대신 `—`와 이유를 보인다.
4. `main`에 올리면 곧 **운영 배포**다. 소유자가 채팅에서 승인한 뒤에만 올린다.
5. 다음도 변경 요약·영향·되돌리는 방법을 적어 먼저 승인받는다: Firestore 규칙·데이터 구조, 인증·권한, 결제·API 키 정책, 환경변수, `vercel.json`의 배포 설정, 공개 면책 문구, 유료 서비스, 새 패키지, 외부로 자료를 보내는 연결.
6. 비밀값은 읽지도, 출력하지도, 저장소에 넣지도 않는다. 값은 소유자가 Vercel에 직접 넣는다.
7. `/api/push-daily`, `/api/push-earnings`는 확인용으로도 부르지 않는다(이용자에게 알림이 간다).
8. 아직 고치지 않은 보안 약점의 자세한 내용은 문서·커밋에 쓰지 않고 소유자에게 채팅으로 알린다.
9. 모의투자는 시세를 읽기만 한다. 실제 주문·계좌·증권사 연결을 섞지 않는다.

## 구조
- 정적 HTML + 기본 JS, 서버는 `api/`의 Vercel 함수(`_`로 시작하면 주소가 없는 모듈). 빌드 도구·TypeScript·포맷터는 없다.
- 앱 본체의 원본은 `_tools/app-src/{app,paper,portfolio}.js`이고 `⟦한국어¦English⟧`로 두 언어를 함께 쓴다. `js/*-ko.js`, `js/*-en.js`는 **만들어지는 파일이라 직접 고치지 않는다**.
- 로그인·저장은 Firebase, 공유 캐시는 Upstash Redis, 시세는 Yahoo·Finnhub. 전체 지도: `docs/architecture-audit.md`

## 고치고 확인하기
| 언제 | 명령 |
|---|---|
| 앱 원본, `home.js`, `account.js`, `track.js`, `app.css`를 고친 뒤 | `node _tools/stamp-assets.js` |
| 빠른 핵심 검사(커밋할 때 훅이 자동 실행) | `node .claude/hooks/guard.mjs check` |
| 인터넷 없이 하는 시험 | `node _tools/data-check.mjs --unit`, `node _tools/userdata-check.mjs`, `node _tools/qa.mjs ai`, `node _tools/qa.mjs guard`(요청 제한·시간 제한·점검 기능 잠금), `node _tools/qa.mjs pay`(결제 확인·이용권, 가짜 Toss) |
| 로컬에서 열기 | `node _tools/serve.mjs` → http://localhost:5178 (서버 코드를 고쳤으면 `--api local`) |
| 화면·기능 흐름 | `node _tools/smoke.mjs --no-http --browser --flows --base http://localhost:5178` (한 흐름만: `--only "뒤로가기"`) |
| 중앙은행 일정을 각 은행 사이트와 대조 | `node _tools/data-check.mjs --cal` |
| 올리기 전 GitHub 시험 | 작업 브랜치를 올리면 '배포 전 시험'(`.github/workflows/test.yml`)이 저절로 돈다. 통과한 뒤 `main`에 올린다 |
| 운영 자료·속도·검색·보안 | `node _tools/health.mjs`, `_tools/data-check.mjs`, `_tools/audit.mjs`, `_tools/seo-check.mjs`, `_tools/security-check.mjs` |

- 한국어·영어, 휴대폰(390px)·PC(1280px)를 모두 본다. 숫자가 바뀌는 수정은 원자료와 대조한다.
- 오래 걸리는 검사는 언어(`--lang ko|en`)와 조각(`--part 1/4`)으로 나눠 동시에 돌린다.
- Git Bash에서 `/`, `/en/` 같은 인자는 Windows 경로로 바뀐다. 앞에 `MSYS_NO_PATHCONV=1`을 붙인다.

## 작업 순서
감사 → 우선순위 → 브랜치에서 구현과 시험 → 담당을 나눈 독립 검토 → 소유자 승인 → 배포 → 운영 확인. 배포 절차는 `astroiron-release` 스킬을 따른다. 같은 파일을 두 채팅이 동시에 고치지 않는다.

보고는 한국어로 결론부터: ① 현황과 발견(심각도·파일·근거) ② 고친 것과 기존 기능 보존 ③ 검증 결과와 검증하지 못한 것 ④ 남은 위험과 되돌리는 방법 ⑤ 승인받을 것.

## 문서
상태는 `docs/PROJECT-STATUS.md`와 `docs/ASTROIRON_*.md`(AUDIT 발견, TASKS 작업, DECISIONS 결정, QA 검증 기록, CHANGELOG 배포), 앞으로 할 일은 `docs/audit-roadmap.md`. 새 문서를 만들기 전에 있는 문서를 고친다.
