# ASTRO IRON — 배포 가이드 (v180)

## 🚨 이번 버전(v180) 핵심 — 반드시 배포해야 적용됩니다
- **AI 전면 복구:** NVIDIA `meta/llama-3.3-70b-instruct` 모델이 2026-08-26 EOL(수명 종료)되어 410 오류로 **아이언봇·번역·뉴스정리·종목AI가 전부 다운**된 상태였습니다.
  - `api/ai.js`를 **후보 모델 체인**으로 교체 — 죽은 모델은 자동 스킵하고 살아있는 첫 모델을 찾아 캐시합니다. (아이언봇 `board_qa` 태스크도 포함)
- **지금 라이브에 뜨는 410/400 오류는 "옛 배포본"에서 나는 것**입니다. 아래대로 v180을 배포하면 사라집니다.

### 배포 방법 (셋 중 하나)
1. **Git 방식(권장):** 이 zip 내용을 저장소 루트에 덮어쓰기 → `git add -A && git commit -m "v180 AI fix" && git push` → Vercel 자동 배포.
2. **Vercel CLI:** zip을 푼 폴더에서 `vercel --prod`.
3. **대시보드 드래그&드롭:** Vercel 프로젝트 → Deployments → 이 zip의 **내용물**(폴더 안 파일들, `index.html`·`api/`가 최상단)을 업로드.
> ⚠️ zip 안의 `ironastro/` 폴더째가 아니라 **그 안의 파일들이 사이트 루트**가 되어야 합니다(`/index.html`, `/api/ai.js`).

### 배포 직후 확인 (1분)
1. `https://astroiron.com/api/ai` 접속 → `ready:true`이면 **AI 키가 연결된 상태**. 실제로 답하는지는 종목 화면의 AI 분석이나 `node _tools/health.mjs`로 확인. (모델별 점검 `?diag=1`은 `CRON_SECRET`이 있어야 열림)
2. `ok:false`(후보 전부 불가)라면 → Vercel 환경변수 **`NVIDIA_MODEL`** 에 [build.nvidia.com/models](https://build.nvidia.com/models)의 현재 제공 모델 ID를 넣고 재배포. (콤마로 여러 개 가능)
3. (권장) **`ANTHROPIC_API_KEY`** 등록 시 NVIDIA 전체 장애에도 폴백 → 재발 방지.

---

# (이전) 배포 가이드

## ✅ 현재 배포 파일 (zip에 모두 포함)
```
ironastro/
├── index.html                  (앱 본체 · SPA)
├── manifest.webmanifest, sw.js, offline.html, firebase-messaging-sw.js   (PWA/설치)
├── icon-192.png, icon-512.png, icon-180.png, og.png                       (아이콘/공유이미지)
├── robots.txt, sitemap.xml, ads.txt, google7b2f13fdceb9da06.html          (SEO/광고)
├── about.html, faq.html, contact.html, terms.html, privacy.html, community-policy.html  (정적 페이지)
├── mock-investing.html, realtime-us-stocks.html, ai-stock-analysis.html   (SEO 랜딩)
└── api/
    ├── finance.js   ← 시세·차트·재무·뉴스·지수·크립토·세계뉴스·실적캘린더  [FINNHUB_API_KEY]
    ├── macro.js     ← 국채·달러·원자재                                    [FRED_API_KEY]
    ├── ai.js        ← AI 해석(NVIDIA 우선 → Anthropic 폴백)               [NVIDIA_API_KEY/ANTHROPIC_API_KEY]
    └── redeem.js    ← Premium 결제코드 서버검증(HMAC 30일 토큰)           [PRO_SECRET, PRO_CODES]
```
> 블로그(`/blog/…`)는 별도 관리 폴더로, 이 zip에는 없지만 라이브에 이미 존재합니다. sitemap이 참조하므로 **삭제하지 마세요.**

## ⚙️ Vercel 환경변수 (한눈에)
| 변수 | 용도 | 필수 |
|---|---|---|
| `FINNHUB_API_KEY` | 시세·뉴스·재무·실적캘린더 | 권장(없으면 Yahoo 폴백) |
| `FRED_API_KEY` | 국채·달러·원자재 | 선택 |
| `NVIDIA_API_KEY` | **기본 AI 엔진** | AI 쓰려면 |
| `ANTHROPIC_API_KEY` | AI 폴백 | 선택 |
| `AI_PROVIDER_ORDER` | 예: `nvidia,anthropic` (우선순위 재정의) | 선택 |
| `PRO_SECRET` | 결제 토큰 서명 비밀키(임의 긴 문자열) | 결제 서버검증 켤 때 |
| `PRO_CODES` | 발급할 해제코드들, 쉼표구분 예)`ASTRO-AB12,ASTRO-CD34` | 결제 서버검증 켤 때 |
> `PRO_SECRET`/`PRO_CODES` 미설정이면 결제는 기존(클라이언트) 방식으로 계속 동작합니다.

## 🔥 Firebase 콘솔 설정 (로그인·토론방용, 한 번만)
1. **Authentication → 로그인 방법 → Google 사용 설정 ON**
2. **Authentication → 설정 → 승인된 도메인**에 `astroiron.com` 추가
3. **Firestore → 규칙**에 제공한 규칙(`firestore_rules_토론방_신고자동숨김.txt`) 게시 — 로그인 동기화(`users/{uid}`)와 토론방 신고자동숨김 포함
4. (권장) **App Check → Firestore 시행(Enforce)** — 봇/우회 차단
> 안 하면: 로그인 버튼은 보이되 누르면 "콘솔에서 Google 로그인을 켜주세요" 안내(정상), 토론방은 규칙 게시 전까지 실시간 안 됨.

## 🔎 배포 후 (유입)
- **구글 서치콘솔** + **네이버 서치어드바이저**에 `sitemap.xml` 제출 · 주요 URL 색인 요청
- 카톡/트위터 공유 미리보기가 옛 이미지면 각 디버거에서 "스크랩 초기화"

---

# (참고) 이전 상세 가이드 (v7 · 글로벌 시장 대시보드)

## 구조
- **금융 데이터**(시세·차트·재무·뉴스·공시·지수·크립토) → Finnhub / SEC EDGAR
- **거시 데이터**(국채금리·달러인덱스·원자재) → FRED (미국 연준)
- **AI**(요약·리스크·시나리오·시장요약) → Anthropic (선택 · 없어도 앱 정상)
- 세 서버가 분리되어 한쪽 장애가 다른 쪽에 영향 없음

## 폴더 구성
```
ironastro/
├── index.html
└── api/
    ├── finance.js   ← Finnhub + SEC EDGAR   [FINNHUB_API_KEY 필수]
    ├── macro.js     ← FRED 국채·달러·원자재  [FRED_API_KEY 필수]
    └── ai.js        ← Anthropic 해석         [ANTHROPIC_API_KEY 선택]
```

---

## 1단계 — Finnhub 키 (필수, 3분)
1. https://finnhub.io → Get free API key → 가입 → 키 복사
2. 무료 티어: 분당 60회

## 2단계 — FRED 키 (필수, 3분)
1. https://fred.stlouisfed.org → 가입
2. My Account → API Keys → Request API Key → 키 복사
3. 완전 무료, 국채금리·달러·원자재 데이터 제공

## 3단계 — Claude(Anthropic) 키 — AI 분석용 (필수는 아니지만, AI 분석을 쓰려면 반드시 필요)
> AI 분석이 "사용할 수 없습니다"로 뜨는 이유는 이 키가 없어서예요. 키를 넣으면 바로 켜집니다.
1. https://console.anthropic.com → **API Keys → Create Key** → 키 복사 (sk-ant-... 로 시작)
2. **Billing → 결제수단 등록 + $5 충전** (충전 안 하면 401/사용불가). **Usage limits에서 월 한도**도 걸어두면 안전.
3. Vercel 환경변수에 `ANTHROPIC_API_KEY` = 복사한 키 등록 → **Redeploy**
4. 없어도 시세·차트·뉴스·공시·재무·배당·투자의견·실적은 정상 작동. (AI 요약/분석만 비활성)

### ⚠️ 모델 ID 주의 (이전 버전 버그 수정됨)
- 이전 코드의 모델명 `claude-sonnet-4-6` 은 **존재하지 않는 이름**이라 키를 넣어도 AI가 실패했어요.
- 이번 버전은 `api/ai.js` 기본 모델을 **`claude-sonnet-4-20250514`** (실제 존재하는 ID)로 수정했습니다.
- 모델을 바꾸고 싶으면 Vercel 환경변수 `ANTHROPIC_MODEL` 에 원하는 모델 ID를 넣으면 코드 수정 없이 교체됩니다.

## 4단계 — Vercel 배포 (10분)
1. https://vercel.com → GitHub 가입
2. GitHub에 ironastro 저장소 만들고 폴더 업로드 (index.html + api 폴더 전체)
3. Add New > Project → Import
4. **Environment Variables**:
   - `FINNHUB_API_KEY` = 1단계 키  (필수)
   - `FRED_API_KEY` = 2단계 키     (필수 · 국채·원자재용)
   - `ANTHROPIC_API_KEY` = 3단계 키 (AI 분석용)
   - `ANTHROPIC_MODEL` = (선택) 모델 교체용. 미입력 시 claude-sonnet-4-20250514 사용
5. Deploy

## 5단계 — .com 연결 (15분)
가비아/Namecheap에서 .com 구매 → Vercel Settings > Domains에 추가 → DNS 입력

---

## 홈 대시보드 데이터 출처
- 지수·ETF·크립토: Finnhub
- 국채금리(2Y/10Y/30Y)·달러인덱스·금·은·유가·천연가스: FRED
- AI 시장 요약: Anthropic (선택)
- 각 카드의 미니 차트(스파크라인)는 자체 SVG로 렌더

## 주의
- 키는 **Vercel 환경변수에만.**
- Finnhub 무료 티어는 미국 주식·ETF·크립토 위주. 환율(forex)은 무료 티어에서 제한될 수 있음(그 경우 "—" 표시).
- FRED 원자재는 일부 시리즈가 영업일 기준 1~2일 지연될 수 있음(공식 데이터 특성).
- 검색은 Finnhub search로 미국 전체 상장 종목·ETF 자동완성 지원 (DIRECTORY 제한 없음).
- 유료화 본격화 시 유사투자자문업 신고(금감원) 검토. 면책 문구 삭제 금지.
- 차트는 자체 SVG 렌더(타사 차트 캡처·iframe 없음), 뉴스는 제목+원문링크만(저작권 준수).

---

## v8 변경 사항 (이번 업데이트)
- **로고 클릭 → 홈**: 상단 좌측 ASTRO IRON 로고를 누르면 첫 화면(홈)으로 이동.
- **차트 살림**: Finnhub 무료 티어가 막은 차트를 **Yahoo Finance 일봉(무료·무키)** 으로 교체, 실패 시 Stooq 폴백. 기간 1개월/3개월/1년/5년.
- **AI 분석 수정**: 잘못된 모델 ID(`claude-sonnet-4-6`) → 유효 모델로 교체. `ANTHROPIC_API_KEY`만 넣으면 즉시 동작.
- **미국 주식 검색 확대**: Common Stock·ETF·ADR·REIT·우선주 등 더 많은 미국 종목이 자동완성에 노출.
- **새 탭 추가**: 종목 상세에 **배당 · 투자의견(애널리스트) · 실적(EPS 서프라이즈)** 탭 추가.
- **홈 히트맵**: 인기 미국 종목 급등락 히트맵 + 섹터 ETF(11개) 히트맵. 셀 클릭 시 바로 분석.
- **뉴스·공시 UI 정리**: 뉴스에 상대시간 표시, 공시는 종류 배지 + 한글 라벨(연간/분기/수시 보고서)로 깔끔하게.

## 데이터 출처 요약
- 시세·프로필·뉴스·재무·배당·투자의견·실적·지수·크립토·히트맵: **Finnhub** (FINNHUB_API_KEY)
- 차트(일봉): **Yahoo Finance**(주) / **Stooq**(폴백) — 키 불필요
- 공시: **SEC EDGAR** — 키 불필요
- 국채·달러·원자재: **FRED** (FRED_API_KEY)
- AI 요약·분석: **Anthropic Claude** (ANTHROPIC_API_KEY, 선택)

---

## v10 — 502(AI) 및 차트/UX 문제 해결

### 1) Anthropic 모델명 고정 (502의 핵심 원인)
- `api/ai.js` 기본 모델을 **`claude-3-5-sonnet-latest`** 로 고정했습니다. (원하면 `claude-3-5-sonnet-20241022` 로 바꿔도 됩니다.)
- 존재하지 않는 모델 ID를 쓰면 Anthropic이 400/404를 주고 서버가 502로 죽습니다. 이제 유효 ID로 고정 + 실패 시 **Vercel 로그에 원인**(`[ai] Anthropic API 오류 ...`)을 남깁니다.
- 모델 교체는 코드 수정 없이 환경변수 `ANTHROPIC_MODEL` 로 가능.

### 2) ⚠️ 반드시 확인 — ANTHROPIC_API_KEY 를 **Production 에도** 체크
- 현재 이 키가 **Preview(미리보기)** 에만 걸려 있어서, 실제 도메인(Production)에서는 `undefined` → 401 → **502** 로 튕깁니다.
- Vercel → Settings → **Environment Variables** → `ANTHROPIC_API_KEY` 의 ⋯ → Edit → **Production 체크박스 켜기** → Save.
- 그 다음 **Deployments → 최신 배포 → Redeploy**. (환경변수는 재배포해야 반영)
- Anthropic **Billing에 결제수단 등록 + 크레딧 충전**도 필요(없으면 401).

### 3) 로컬 실행 주의 (Windows Script Host 800A03EA 방지)
- `api/*.js` 는 **서버(Vercel/Node) 전용** 파일입니다. Windows에서 **더블클릭하지 마세요** → WScript가 실행하려다 `800A03EA 구문 오류`가 납니다. (코드 문제가 아니라 실행 방식 문제)
- 로컬 점검이 필요하면 터미널에서 `node --check api/ai.js` 처럼 Node로만 검사하세요. 전 파일 문법 검사 완료.

### 4) 프론트엔드 차트 침범(Overflow) 수정
- 차트 컨테이너에 `overflow:hidden` 적용 → 선이 영역 밖으로 삐져나가지 않고 잘립니다.
- Y축 도메인에 위아래 **10% 여백**을 줘서 선이 천장/바닥을 뚫지 않게 스케일링.
- SVG를 `width:100%` + `preserveAspectRatio` 반응형으로, 전역 `svg{max-width:100%}` / `body{overflow-x:hidden}` 로 창 크기 변경·모바일 가로 넘침 방지.
- 모바일: 차트 영역 `touch-action:pan-y` → 차트를 만져도 **세로 스크롤 정상**.

### 그 외 UX
- 검색창 **디바운스 260ms** 적용됨(타자 멈춘 뒤에만 요청 → 무료 한도 보호).
- 데이터/AI 로딩 중 **스켈레톤 UI** 유지.
- **차트 점 툴팁**: 마우스 올리면 날짜·가격 표시.
- AI 시장 요약 실패 시 **다시 시도 버튼**(전체 새로고침 불필요). 종목 AI 실패 시 **사유 표시**.
- **최근 조회·관심종목 localStorage 저장**, **다크모드 상태 기억** 유지.

## v12 — 우주 테마 + SpaceX(비상장) 추가
- **다크모드 우주 배경**: `index.html`의 `<style>`에서 `[data-theme="dark"] #sky`에 우주 이미지(`space-bg.jpg`) + 어두운 오버레이(rgba 0.6). 라이트모드는 기존 유지. 이미지 없으면 우주풍 그라데이션+별로 자동 대체(멈춤 없음). → 사진을 쓰려면 **`space-bg.jpg`를 index.html과 같은 폴더(저장소 루트)**에 두세요.
- **글래스모피즘**: 다크모드에서 카드·내비·모달 반투명 + `backdrop-blur`.
- **SpaceX(비상장)**:
  - 검색창에 `SpaceX` 입력(또는 자동완성 선택) 시 Finnhub 시세를 호출하지 않고 **전용 뉴스 상세**로 라우팅.
  - 홈 하단에 **🚀 SpaceX 비상장 카드** — 최신 뉴스 3건 요약, 우주 테마와 어울리는 글래스 카드.
  - 데이터 소스: 서버 `/api/finance?type=keyword_news&query=SpaceX` — **Finnhub 일반뉴스에서 'SpaceX/Starship/Falcon' 키워드 필터**, 키가 없거나 결과가 없으면 **Yahoo 뉴스로 폴백**(무키). 전 구간 try-catch로 실패해도 앱이 멈추지 않음.

## v14 — /api/ai 502 근본 해결
- **모델 자동 폴백**: 지정 모델이 틀려도(404/400 model) `claude-3-5-sonnet-latest → claude-3-5-sonnet-20241022 → haiku → claude-3-haiku` 순으로 자동 재시도. 성공한 모델은 기억.
- **502 제거**: AI 실패를 이제 HTTP 502가 아니라 **200 + `{aiUnavailable:true, error:"실제 사유"}`** 로 반환 → Vercel 로그의 빨간 502가 사라지고, 화면 AI 탭에 **진짜 사유**가 표시됩니다.
  - 사유가 "credit balance is too low" 면 → Anthropic Billing 크레딧 충전.
  - "invalid x-api-key" / 401 이면 → 키 오류(재발급/재등록) + **ANTHROPIC_API_KEY를 Production 스코프에도 체크 후 Redeploy**.
- **최종 안전망**: 핸들러 전체를 try-catch로 감싸 어떤 예외에도 함수가 죽지 않음(502 원천 차단).
- 참고: `/api/finance`·`/api/macro`는 로그상 200 정상. 문제는 `/api/ai` 하나였고, 위 변경으로 502가 나지 않습니다.

## v19 — 추천 3종(가격 알림 · 공유 · 인트라데이 차트)
- **가격 알림 🔔**: 종목 → 개요 탭에서 "이상(≥)/이하(≤) + 목표가" 설정. 1분 간격으로 감지해 도달 시 **브라우저 알림**(권한 없으면 사이트 내 배너). 상단 메뉴 "알림"에서 관리. 이 기기 저장.
- **URL 딥링크 / 공유 🔗**: 이제 종목·화면마다 주소가 바뀝니다(`astroiron.com/#stock/AAPL`, `/#watchlist`). 상세의 "🔗 공유" 버튼으로 링크 복사. 링크로 들어오면 해당 종목이 바로 열림(뒤로가기 지원). 북마크·공유·SEO에 유리.
- **인트라데이 + 거래량 차트 📈**: 차트 탭에 **1일(5분봉)** 추가 + 모든 기간에 **거래량 막대** 표시. 점 툴팁에 거래량 포함. Yahoo 무료 데이터.

## v22 — 인기 종목 리스트 고도화
- **출처 표기(신뢰도)**: 인기 종목 상단에 `Data Source: Yahoo Finance · 최대 15분 지연` 9px 회색으로 명시(실제 소스에 맞춰 정직하게).
- **Progressive 더보기**: 63개 유니버스에서 **10개씩** 표시, "더보기(+10)"로 확장 → 초기 로딩 부담↓.
- **LIVE 뱃지 + 30초 갱신**: 초록 점 깜빡이는 LIVE 배지, 30초마다 랭킹 재정렬/갱신.
- **네이티브 광고**: 리스트 **5위와 6위 사이**에 [Sponsored] 카드 삽입(팝업 아님, 콘텐츠형).
- (기술) Yahoo spark 10개 제한을 서버에서 10개씩 자동 분할 호출로 해결 → movers 히트맵 등 다른 배치 시세도 안정화.
- 제목: "글로벌 시장, 한눈에" → **"Market Pulse · 시장의 흐름"**.

## v23 — 기술적 지표 + 멀티 타임프레임 차트
- **타임프레임**: 1분 · 5분 · 15분 · 1시간 · 일 · 주 · 월 (Yahoo 무료, OHLC+거래량).
- **지표 토글**: 거래량 · MA(20/60) · EMA(12/26) · 볼린저밴드(20,2) · VWAP · RSI(14) · MACD(12/26/9). 종가 기준 클라이언트 계산.
- 가격 패널에 오버레이(MA/EMA/볼린저/VWAP), 하단에 거래량·RSI·MACD 서브패널이 켠 만큼 자동으로 쌓임. 점 툴팁에 값 표시. 지표 참고용 면책 표기.

## v24 — AI 뉴스 센터 (상단 메뉴 "뉴스")
- **컴플라이언스**: 라이선스 API(Finnhub 우선 → Yahoo 폴백)만 사용. 제목·출처·시간·관련종목·원문링크만 표시하고 기사 전문은 저장/재배포하지 않음. 요약·분석은 AI 생성.
- **Top News + 카드 그리드**: 첫 항목을 크게, 나머지는 카드로. 토스/블룸버그 느낌.
- **자동 처리**: 중복 뉴스 제거, 클릭베이트/스팸 필터, 카테고리 자동 분류(Market·Earnings·Economy·Technology·AI·Crypto), 제목 기반 감성(긍정/부정/중립) 뱃지.
- **카테고리 필터 + 무한 더보기(12개씩)** + 스켈레톤 로딩 + LIVE 뱃지.
- **AI 요약·분석**: 각 카드의 "✨ AI 요약·분석" 버튼으로 해당 헤드라인을 AI가 요약(ai.js news_summary). 관련 종목 칩 클릭 시 종목 분석으로 이동.
- **근실시간**: WebSocket은 백엔드가 필요해 무료 범위에선 90초 폴링으로 자동 갱신(탭 숨기면 정지). 종목 상세의 [뉴스] 탭은 기존처럼 해당 기업 뉴스만 표시.

## v26 — 실시간 시장 대시보드 강화
- **실시간 상태줄**: 홈 상단에 초록/노랑/빨강 점 + "실시간 · HH:MM:SS 업데이트 · 15초마다 자동". 클릭 시 즉시 새로고침.
- **자동 갱신 15초**(기존 30초): 지수·크립토·인기 종목 랭킹 + AI 시장 점수까지 실시간 반영, 값 변동 시 초록/빨강 글로우.
- **자동 재연결**: 갱신 실패 시 "재연결 중…" 표시 후 8초 뒤 재시도(최대 3회 백오프), 성공하면 자동 복구.
- **탭 절전**: 다른 탭으로 가면 폴링 정지, 돌아오면 즉시 1회 갱신(불필요한 호출·배터리 절약).
- (무료 범위라 WebSocket 대신 폴링 기반의 근실시간입니다.)

## v29 — 인기 종목: 등락률 → 거래량(관심도) 중심 전환
- **정렬**: 상승/하락률 순 → **당일 거래량 순**(투자자 시선이 쏠린 종목).
- **전면 지표**: 카드 우측에 **거래량**을 크게(예: "1.23억 주"), 등락률은 작은 보조로.
- **문구**: "오늘 투자자 시선이 가장 많이 쏠린 종목 · 당일 거래량 순", 라벨 "등락 상위 → 거래량 순".
- 데이터: Yahoo 차트 메타의 당일 거래량(무키). 서버 30초 캐시, 폴링은 60초마다만 랭킹 갱신(부하 방지).
- 광고 카드 문구도 "상승 유망주 → 지금 가장 활발한 종목"으로 정정(거래량 1위가 하락 종목일 수도 있으므로).

## v31 — 페이월(Paywall) UI + 수익화 메모
- **블러 페이월**: 비회원에게 PRO 콘텐츠(투자 시나리오, AI 포트폴리오 진단)를 블러 티저 + 🔒 오버레이 + "잠금 해제 →"(모달)로 노출. 티저는 실제 분석이 아닌 placeholder(●)로, 오해 방지.
- **무료/PRO 프롬프트 분기**: 이미 `api/ai.js`의 `premium` 파라미터로 무료=간결/PRO=심층 분기 처리됨(기존).
- 결제: 현재는 코드-언락(수동)입니다. Stripe/토스페이먼츠 정기결제는 백엔드+결제사 연동이 필요(정적 앱만으로는 불가). 카드 정보는 앱에서 직접 다루지 않고 결제사 페이지로 위임하세요.
- ⚠️ 컴플라이언스: "강력 매수·적정 진입가·손절가·매물대 돌파 시그널" 같은 개인 맞춤 매매 지시는 유사투자자문 소지가 있어 앱 원칙상 자동 생성하지 않습니다. AI는 가이던스·리스크 요약 등 '참고 정보'로 유지하고 면책 문구를 표시합니다.

## v32 — 광고/제휴(1단계) + GA4(2단계)
설정은 `index.html` 상단 스크립트의 상수에 입력(비워두면 아무것도 로드되지 않고 앱도 정상):
- `ADSENSE_CLIENT`, `ADSENSE_SLOT` → 채우면 개요 탭 광고 자리에 실제 애드센스 인피드 광고 노출("SPONSORED" 라벨).
- `GA4_ID` → 채우면 GA4 자동 로드 + 커스텀 이벤트 전송: `search_ticker`(검색), `click_premium_preview`(페이월 클릭=결제 의향), `read_ai_summary_fully`(AI 분석 10초 체류).
- `AFFILIATE.broker/book.link` → 채우면 AI 분석 아래 **문맥 기반 제휴 배너**(AI 텍스트에 재무·리스크 키워드면 도서, 아니면 증권사) 노출. 링크 비면 자동 숨김. `rel="sponsored"` + "· 광고" 라벨로 정직 표기.

⚠️ 개인정보/규정: GA4·애드센스는 쿠키를 씁니다. EU/한국 대상이면 **쿠키 동의 배너·개인정보처리방침**이 필요합니다(애드센스 정책 필수). 제휴 링크는 "광고/제휴"임을 표기하세요(이미 반영). 투자 매매 시그널(진입가·손절)은 앱 원칙상 미제공 유지.

## v33 — 실제 값 입력 + ads.txt + 쿠키 동의 + 개인정보처리방침
- **입력 완료**: `GA4_ID="G-9GQYWQ2GEQ"`, `ADSENSE_CLIENT="ca-pub-9617531470345660"`. AdSense 인증 스크립트를 `<head>`에 추가(사이트 "검토 필요" 확인용). 광고 자리 실제 노출은 승인 + 광고단위 `ADSENSE_SLOT` 입력 후.
- **ads.txt 생성**: `google.com, pub-9617531470345660, DIRECT, f08c47fec0942fa0` → 저장소 루트에 두면 `astroiron.com/ads.txt`로 서빙되어 "Ads.txt 찾을 수 없음"이 해결됩니다.
- **쿠키 동의 배너**: 첫 방문 시 동의/거부. **동의 전에는 GA4가 로드되지 않음**(옵트인). 선택은 기기에 저장.
- **개인정보처리방침**: `privacy.html` 생성(푸터·동의배너·`/privacy.html`에서 링크). 애드센스 승인에 필요.
- ⚠️ 배포 시 `index.html`, `api/`, `ads.txt`, `privacy.html`을 **모두** 저장소 루트에 올리세요(우주 배경 쓰려면 `space-bg.jpg`도).

## v57 — 무료 AI 옵션: NVIDIA NIM 지원
- `api/ai.js`가 이제 두 제공자를 지원합니다: **ANTHROPIC_API_KEY 있으면 Claude 사용**, 없고 **NVIDIA_API_KEY 있으면 NVIDIA NIM(무료·OpenAI 호환) 자동 사용**.
- NVIDIA 무료 키 발급: **build.nvidia.com** → 로그인(카드 불필요) → API Key 생성(`nvapi-...`). 가입 무료 크레딧 + 분당 40회.
- Vercel 환경변수: `NVIDIA_API_KEY = nvapi-...` (선택: `NVIDIA_MODEL`, 기본 `meta/llama-3.3-70b-instruct`).
- 점검: `astroiron.com/api/ai?health=1` 에서 `provider:"nvidia"`, `nvidiaModel` 확인.
- 주의: 무료 티어라 처리량 보장은 없음(개인 앱엔 충분). 모델명이 안 맞으면 `NVIDIA_MODEL`을 build.nvidia.com의 정확한 모델 ID로 지정.
