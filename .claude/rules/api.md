---
paths:
  - "api/**/*.js"
  - "vercel.json"
---

# 서버(api/) 규칙

- `_`로 시작하지 않는 파일은 곧 공개 주소가 된다. 새 자료는 새 파일보다 `/api/finance?type=…`에 추가하고, 실제 코드는 `_fin_*.js` 모듈에 둔다.
- 외부 요청에는 반드시 시간 제한을 둔다. `_fin_core.js`의 `fetchText`·`withTimeout`·`yahooJson`·`fh`를 쓰고, 맨 `fetch(`에는 `signal`을 넣는다. 확인: `node _tools/security-check.mjs`.
- Finnhub는 무료 한도가 **서비스 전체 합쳐 분당 60회**다. `fh()`를 거쳐 공유 캐시와 묶음 요청을 쓴다. 한 요청에서 종목 수만큼 부르지 않는다.
- 실패하면 마지막 정상값을 그 시각과 함께 보이거나 빈 값과 이유를 돌려준다. 빈 결과·실패 응답은 길게 캐시하지 않는다.
- 캐시는 `edge(res, 초, 오래된값허용초)`로 붙인다. 기본은 `no-store`. 시세 10~30초, 뉴스 60~300초, 재무 1시간, 검색 하루가 지금 기준이다.
- 값이 비싼 주소(AI, 번역)는 `_ratelimit.js`의 `allow()`로 제한한다. 넘으면 429와 다시 시도할 시점을 알려 준다.
- 사용자 입력은 형식을 확인한 뒤 쓴다(종목은 기존처럼 `/^[A-Z0-9.]{1,6}$/`로 글자와 길이를 본다). 사용자 입력을 주소로 삼아 요청하지 않는다.
- `vercel.json`: 고정 주소 이동은 redirects, 화면 연결은 rewrites. 정기 작업(crons)은 알림을 보내므로 시각·주소를 바꿀 때 승인받는다.
- 고친 뒤: `node _tools/data-check.mjs --unit`, `node _tools/qa.mjs ai`(AI), 로컬 `--api local`로 응답 확인.
