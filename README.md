# ASTRO IRON (astroiron.com)

미국주식 실시간 시세·AI 분석 사이트. `main` 브랜치에 올리면 Vercel이 자동으로 astroiron.com에 배포합니다.

## 폴더 구조

| 위치 | 내용 | 사이트에 배포? |
|---|---|---|
| 루트의 `*.html` | 메인(`index.html`), 소개·FAQ·약관 등 페이지 | 예 |
| `stocks/` | 종목별 페이지 (`/stocks/aapl.html` …) | 예 |
| `blog/` | 블로그 글 | 예 |
| `api/` | Vercel 서버 함수 (`/api/ai`, `/api/finance` …) | 예 |
| `sw.js`, `manifest.webmanifest`, 아이콘, `og.png`, `world-geo.json`, `worldmap.js`(이전 지도) | 앱(PWA)·공유 이미지·지도 | 예 |
| `robots.txt`, `sitemap.xml`, `ads.txt`, `google…html` | 검색엔진·광고 인증 | 예 |
| `vercel.json` | 주소 연결(rewrites)·이동(redirects)·보안 헤더 | 설정 |
| `firestore.rules` | Firebase 보안 규칙 (Firebase 콘솔에 따로 적용) | 아니오 |
| `_tools/` | 앱 원본(`app-src/`), 언어별 파일 만들기, 로컬 서버, 점검 도구 | 아니오 |
| `CLAUDE.md`, `.claude/` | Claude Code 작업 지침·규칙·스킬·훅 | 아니오 |
| `docs/` | 구조 지도, 로드맵, 감사·작업·배포 기록 | 아니오 |
| `marketing/` | 홍보 영상·배너·SNS 이미지 | 아니오 |
| `drafts/` | 아직 사이트에 반영 안 된 작업 (영어판) | 아니오 |
| `_archive/` | 예전 버전·안 쓰는 파일 보관 | 아니오 |

배포 제외 목록은 `.vercelignore`에 있습니다.

## 주의

- API 키 등 비밀 값은 코드에 넣지 않고 Vercel 프로젝트의 Environment Variables에 둡니다.
- 서버 함수는 반드시 `api/` 폴더 안에 있어야 동작합니다. 루트에 올리면 함수가 아니라 그냥 공개 파일이 됩니다.
- 종목 페이지는 `stocks/`에 둡니다. 예전 주소(`/aapl.html` 등)는 `vercel.json`에서 `/stocks/…`로 자동 이동됩니다.
