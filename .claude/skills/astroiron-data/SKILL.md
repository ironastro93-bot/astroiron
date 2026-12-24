---
name: astroiron-data
description: ASTROIRON의 시세·재무·지표·뉴스·일정 자료를 더하거나 고치고 정확성을 검증한다. 숫자가 이상함, 값이 빠짐, 화면마다 다름, 지연·장 상태 표기, 새 지표·새 출처, 캐시 시간 요청에 쓴다.
---

# 금융 자료 작업

1. **값이 지나온 길을 따라간다.** 화면 → `/api/finance?type=…` → `_fin_*.js` → 원자료(Yahoo, Finnhub, SEC, FRED …). 어느 단계에서 달라졌는지 찾은 뒤 그 단계를 고친다. 지도는 `docs/architecture-audit.md`.
2. **원자료와 대조한다.** 최소 5종목(대형주, 최근 분할, 배당주, ETF, 적자 기업)과 경계 상황(휴장, 조기 폐장, 장전·장후, 상장 1년 미만, 값 없음).
3. **식을 정한다.** 정의·단위·기간·결측 처리를 적고 `_metrics.js`에 둔다. 손으로 계산한 예를 `data-check.mjs --unit`에 넣는다.
4. **캐시를 정한다.** 바뀌는 속도에 맞추고, 실패·빈 결과는 짧게 둔다. Finnhub 합계 분당 60회를 넘지 않는지 계산한다.
5. **화면 표기를 맞춘다.** 기준 시각, 장 상태, 지연 여부, 출처. 없는 값은 `—`와 이유.
6. **확인한다.**
   - `node _tools/data-check.mjs --unit`(식), `node _tools/data-check.mjs`(운영 173항목), `node _tools/health.mjs`(누락·지연)
   - 고친 서버 코드는 `node _tools/serve.mjs --api <종류>`로 띄워 운영 응답과 나란히 비교
   - AI가 관련되면 `node _tools/qa.mjs ai`

지연 시간·이용 조건 문구는 잰 값과 제공처 조건이 있어야 바꿀 수 있고, 바꾸기 전에 소유자 승인을 받는다. 자세한 규칙은 `.claude/rules/data.md`.
