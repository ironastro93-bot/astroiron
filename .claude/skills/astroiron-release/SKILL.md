---
name: astroiron-release
description: ASTROIRON을 운영에 올리는 절차(준비, 승인 요청, 배포, 운영 확인, 되돌리기, 기록). 배포·출시·main에 올리기·되돌리기 요청에 쓴다. 승인 전에는 올리지 않는다.
---

# 배포

`main`에 올리면 Vercel이 바로 https://astroiron.com 에 배포한다. 항목별 확인은 `docs/release-checklist.md`.

1. **준비**: 브랜치에서 커밋까지 마친다. `git fetch origin && git rebase origin/main`. `main`이 움직였으면 `node _tools/stamp-assets.js`를 다시 돌리고(만들어지는 파일의 충돌은 다시 만들어 푼다) 시험을 다시 한다.
2. **시험**: `astroiron-qa`의 1·2단계와 바뀐 영역의 시험. 실패가 있으면 멈춘다.
3. **승인 요청**: 채팅에 ① 바뀐 기능과 고친 오류 ② 시험 결과와 못 한 시험 ③ 이용자 영향 ④ 되돌리는 방법을 적고 묻는다. DB 규칙·인증·결제·환경변수·면책 문구가 들어 있으면 따로 밝힌다. **승인 답을 받기 전에는 올리지 않는다.**
4. **배포**: `git push origin HEAD:main`. 훅이 올라갈 커밋을 보여 주며 한 번 더 묻는다. 강제로 덮어쓰지 않는다.
5. **운영 확인**(배포가 끝난 뒤):
   - 바뀐 파일이 새 버전으로 나오는지(`?v=` 값)
   - `node _tools/smoke.mjs`, 바뀐 흐름은 `--flows`, 자료가 바뀌었으면 `data-check.mjs`·`health.mjs`
   - 바뀐 기능을 운영 주소에서 직접 조작(한국어·영어, 휴대폰·PC)
   - 알림 발송 주소는 부르지 않는다
6. **문제가 생기면**: 이용자가 막혔으면 원인을 찾기 전에 되돌리는 것을 먼저 제안한다. `git revert <커밋>` → 승인 → 올리기. 급하면 소유자가 Vercel의 이전 배포를 다시 올릴 수 있다(Deployments → 이전 배포 → Promote/Rollback).
7. **기록**: CHANGELOG(무엇이 언제), QA(운영 확인 결과), TASKS(상태), 필요하면 PROJECT-STATUS.

하루 배포 한도(무료 100회)가 있으니 작은 수정은 모아 올린다.
