# drafts — 아직 사이트에 반영되지 않은 작업

- `english-site/` — 사이트 전체 영어판 (2026-11-04 업로드). 원래 루트의 `astroiron-english-full/`에 있었고, 메뉴 어디에도 연결되지 않은 상태였습니다.
- `api-ai-newer.js` — 원래 루트에 `ai.js`로 올라가 있던 파일. 실제로 돌아가는 `api/ai.js`(10-18)보다 새 버전(10-20)입니다. 메인 화면이 쓰는 기능(공시 요약 `filing_summary`, 아침 브리핑의 `why`/`agenda` 항목)이 이 파일에만 있습니다. 반영하려면 `api/ai.js`를 이 내용으로 바꿔야 하며, 이때 AI 기본 순서가 NVIDIA 우선에서 Anthropic 우선으로 바뀝니다(비용 영향 확인 필요).
