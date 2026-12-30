---
name: astroiron-qa
description: ASTROIRON 변경을 시험하고 결과를 기록한다(단위, 흐름, 화면, 자료, 두 언어, 휴대폰·PC). 고친 뒤 확인, 회귀 시험, 버그 재현, 배포 전 검사 요청에 쓴다.
argument-hint: "[바뀐 영역]"
---

# 시험

대상: $ARGUMENTS

**1단계 — 몇 초, 항상**
```
node .claude/hooks/guard.mjs check
node _tools/data-check.mjs --unit
node _tools/userdata-check.mjs
node _tools/qa.mjs ai
```

**2단계 — 화면·흐름.** `node _tools/serve.mjs`를 뒤에서 띄우고(서버 코드를 고쳤으면 `--api <종류>`) 언어별로 동시에 돌린다.
```
node _tools/smoke.mjs --no-http --browser --base http://localhost:5178
node _tools/smoke.mjs --no-http --flows --lang ko --base http://localhost:5178
node _tools/smoke.mjs --no-http --flows --lang en --base http://localhost:5178
```

| 바뀐 곳 | 더할 것 |
|---|---|
| CSS·배치 | `qa.mjs layout --lang ko|en`, 정보 쪽은 `qa.mjs pages --lang ko|en`(좁은 화면에서 옆으로 넘치는지) |
| 검색·종목·지도·캘린더 | `qa.mjs journey` |
| 첫 화면·불러오기 | `qa.mjs calls`, `audit.mjs` |
| 서버 자료 | `data-check.mjs`, `health.mjs`, 운영 응답과 비교. 둘은 차례로 돌린다(동시에 돌리면 한 사람당 요청 제한에 걸려 429가 나옴) |
| AI | `qa.mjs ai`, 필요하면 `ai-live` 한 번(무료 횟수 1회 사용) |
| 정적 페이지·메타 | `seo-check.mjs --base http://localhost:5178` |

**3단계 — 직접 조작.** 바뀐 기능을 사람처럼 끝까지 써 본다. 휴대폰·PC, 한국어·영어, 뒤로가기·새로고침, 실패 상황.

지키는 것
- 실패를 다시 돌려 통과시키고 끝내지 않는다. 원인을 찾고, 검사가 잘못됐으면 검사를 고친다.
- 운영에서 계정 생성·비밀번호 입력·결제·글쓰기·알림 발송을 하지 않는다.
- 띄운 서버와 브라우저는 끝나면 닫는다.
- 결과는 "몇 개 중 몇 개 통과, 실패 이유, 못 한 시험"으로 `docs/ASTROIRON_QA.md`에 적는다. 하지 않은 시험을 통과로 적지 않는다.
- 고친 버그는 되돌아오면 잡히도록 `smoke.mjs`·`qa.mjs`·`data-check.mjs` 중 한 곳에 검사를 넣는다.
