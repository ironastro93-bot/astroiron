# 배포 체크리스트

`main`에 올리면 곧 운영 배포다. 절차 설명은 `.claude/skills/astroiron-release/SKILL.md`, 결과는 [QA](ASTROIRON_QA.md)에 적는다. 해당 없는 칸은 "해당 없음"으로 남긴다.

## 올리기 전
- [ ] `git fetch` 뒤 `origin/main` 위로 옮겼고, `main`이 움직였으면 다시 시험했다
- [ ] `node .claude/hooks/guard.mjs check` 통과(문법, 두 언어, 버전 표시, 계산식·사용자 자료·AI 시험)
- [ ] 로컬 서버에서 `smoke.mjs --browser`와 `--flows` 통과(한국어·영어)
- [ ] 작업 브랜치를 올려 GitHub의 '배포 전 시험'(코드 1개, 화면 5개)이 모두 통과했다. 운영에 남은 보안 약점이 드러나는 변경이면 승인 뒤 배포 직전에 올린다
- [ ] 바뀐 기능을 휴대폰·PC, 한국어·영어에서 직접 끝까지 써 봤다(뒤로가기·새로고침·실패 상황 포함)
- [ ] 숫자가 바뀌었으면 원자료와 대조했다
- [ ] 정적 쪽이 바뀌었으면 `seo-check.mjs`, 서버가 바뀌었으면 `security-check.mjs`와 `qa.mjs guard` 통과
- [ ] 만든 사람이 아닌 담당이 검토했다(기능·자료·보안·접근성 중 바뀐 것)
- [ ] CHANGELOG·TASKS를 고쳤다
- [ ] 되돌릴 커밋과 방법을 적었다

## 승인 요청에 넣을 것
- [ ] 바뀐 기능과 고친 오류
- [ ] 시험 결과와 **하지 못한 시험**
- [ ] 이용자 영향, 남은 문제
- [ ] 되돌리는 방법
- [ ] 따로 밝힐 것: Firestore 규칙, 인증·권한, 결제·키, 환경변수, `vercel.json`, 공개 면책 문구

**소유자 답을 받은 뒤에만** `git push origin HEAD:main`.

## 올린 뒤
- [ ] Vercel 배포 성공, 바뀐 파일의 `?v=`가 새 값
- [ ] `node _tools/smoke.mjs`(63쪽), 바뀐 흐름 `--flows`
- [ ] 자료가 바뀌었으면 `data-check.mjs`, 끝난 뒤 `health.mjs`(동시에 돌리면 요청 제한에 걸림)
- [ ] 운영 주소에서 바뀐 기능을 직접 조작(한국어·영어, 휴대폰·PC)
- [ ] `/api/push-*`는 부르지 않았다
- [ ] 결과를 QA에, 상태를 TASKS와 PROJECT-STATUS에 적었다

## 되돌리기
심각도를 나누는 기준과 기록하는 틀은 [문제가 생겼을 때의 순서](incident.md).

1. 이용자가 막혔으면 원인을 찾기 전에 되돌리기를 먼저 제안한다.
2. `git revert <커밋>` → 핵심 검사 → 승인 → `git push origin HEAD:main`.
3. 급하면 소유자가 Vercel의 Deployments에서 바로 앞 배포를 다시 올린다.
4. 저장 형식이나 Firestore 규칙이 함께 바뀌었으면 옛 코드가 새 자료를 읽을 수 있는지 먼저 확인한다.
