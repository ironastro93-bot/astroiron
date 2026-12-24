---
name: astroiron-audit
description: ASTROIRON 전체 또는 한 영역의 감사(코드 구조, 자료 흐름, 보안, 검색, 속도, 화면, 정책 문구)를 근거와 함께 하고 문서에 기록한다. 감사·점검·진단·개선점 찾기·로드맵 갱신 요청에 쓴다.
argument-hint: "[영역 또는 PART 번호]"
---

# 감사

대상: $ARGUMENTS (비어 있으면 전체)

1. **있는 것부터 읽는다.** `docs/ASTROIRON_AUDIT.md`(발견), `ASTROIRON_TASKS.md`(작업), `audit-roadmap.md`(순서), `architecture-audit.md`(구조). 이미 적힌 것을 새로 발견한 것처럼 쓰지 않는다.
2. **읽기 전용으로 잰다.** 서로 겹치지 않으니 동시에 돌린다.
   - 구조·자료: `node _tools/data-check.mjs`, `node _tools/health.mjs`
   - 화면·흐름: `node _tools/smoke.mjs --browser --flows`(언어별로 나눔), `node _tools/qa.mjs layout`, `qa.mjs calls`
   - 속도·접근성: `node _tools/audit.mjs`
   - 검색: `node _tools/seo-check.mjs`
   - 보안: `node _tools/security-check.mjs --history --live`, `npm audit --omit=dev`
   - 사람 눈: 휴대폰 390px·PC 1280px, 한국어·영어에서 홈·종목·지도·캘린더·내 종목·모의투자를 직접 조작
3. **증거를 남긴다.** 발견마다 파일과 줄(또는 주소), 재현 방법, 실제 측정값. 코드만 보고 짐작한 것은 "확인 필요"로 적고, 도구가 잡은 것은 직접 열어 오탐인지 본다.
4. **등급을 매긴다.** Critical 돈·개인정보·서비스 중단 / High 핵심 기능이 막히거나 숫자가 틀림 / Medium 일부 상황에서 불편·위험 / Low 다듬기.
5. **기록한다.** 발견은 AUDIT, 할 일은 TASKS, 순서는 roadmap, 측정 결과는 QA에 한 번씩만. 같은 내용을 여러 문서에 복사하지 않는다. 고치지 않은 보안 약점의 자세한 내용은 채팅으로만 알린다.

감사 중에는 제품 코드를 고치지 않는다. 겹치지 않는 영역을 나눌 때는 `.claude/agents/`의 담당(제품, 자료, 보안, 속도, 검색)을 쓴다.
