# ASTRO IRON 구조 지도 (통합 지시서 PART 1)

2026-12-24, 운영 커밋 `0fcd2d2` 기준. 코드에서 확인한 것만 적었다. 구조가 바뀌면 이 문서를 고친다.

## 1. 전체 흐름

```mermaid
flowchart LR
  U[브라우저<br>index.html · home.js · js/app-ko,en.js] -->|정적 파일| V[Vercel 전송망]
  U -->|/api/finance?type=…| V
  V -->|캐시에 없을 때| F[api/ 서버 함수]
  F --> R[(Upstash Redis<br>공유 캐시·횟수)]
  F --> Q[시세·재무<br>Yahoo · Finnhub · SEC · stooq]
  F --> E[경제·일정<br>BLS · BEA · 연준 · FRED]
  F --> N[뉴스<br>Google News · Finnhub]
  F --> A[AI 제공사]
  F --> T[Azure 번역]
  U <-->|로그인·관심종목 동기화| B[(Firebase<br>Auth · Firestore)]
  U -.->|모의투자·메모| L[(이 기기의 저장소)]
```

- 정적 HTML과 기본 JavaScript다. 프레임워크, 번들러, TypeScript, 포맷터가 없다. 운영 패키지는 `@vercel/og` 하나다.
- `main`에 올리면 Vercel이 바로 배포한다. `.vercelignore`에 있는 폴더는 올라가지 않는다.

## 2. 주소와 만드는 곳

| 주소(영어는 앞에 `/en`) | 만드는 곳 | 색인 |
|---|---|---|
| `/` 와 `/#home, #news, #map, #cal, #my, #portfolio, #paper, #compare, #calc, #alerts` | `index.html` + `home.js` + `js/app-*.js` | 첫 화면만 |
| `/stock/<티커>` | 위와 같은 앱(종목 화면) | noindex |
| `/stocks/<티커>.html` 249종목 | `finance.js` `stock_page` + `stock-tpl/` 틀 | 색인 |
| `/screener`, `/etf`, `/52-week-highs`, `/what-if` | `_fin_screens.js`, `_fin_whatif.js` | 색인 |
| `/calendar`, `/cpi`, `/jobs`, `/ppi`, `/pce`, `/gdp`, `/fomc`, `/earnings`, `/dividends` | `_fin_release.js`, `_fin_calendar.js` | 색인 |
| `/weekly/<날짜>`, `/monthly/<달>` | `_fin_recap.js` | 색인 |
| `/daily/<날짜>`, `/compare/<a-vs-b>`, `/earnings/<티커>` | `_fin_recap.js`, `_fin_compare.js`, `_fin_calendar.js` | noindex |
| `/exchange`, `/tax-calculator`, `/market-hours`, `/blog/*`, 소개·약관 등 | 정적 HTML | 색인 |
| `/og/…png` | `_fin_og.js` | 이미지 |
| `/go`, `/out/<id>` | `_monetize.js`에 등록된 제휴 주소만 | noindex |

규칙은 모두 `vercel.json`에 있다(rewrites 65, redirects 52, 헤더 6묶음). 사이트맵은 `sitemap.xml` 595개와 `sitemap-weekly.xml` 122개.

## 3. 브라우저 코드

| 파일 | 크기(압축 전) | 하는 일 |
|---|---|---|
| `js/app-ko.js`, `app-en.js` | 313KB, 312KB | 화면 전환, 검색, 종목, 뉴스, 지도, 캘린더, 관심종목, 알림, 비교, 계산기, 동기화 |
| `home.js` | 118KB | 홈 화면(지수, 브리핑, 시장 폭, 일정) |
| `js/paper-*.js`, `js/portfolio-*.js` | 64KB, 28KB | 모의투자, 포트폴리오(해당 화면을 열 때만 받음) |
| `account.js` | 29KB | 로그인, 설정, 공용 창(`sheet`) |
| `track.js`, `consent.js` | 12KB, 4KB | 방문 통계, 쿠키 동의(고르기 전에는 분석 도구를 불러오지 않음) |
| `ds.css` | 6KB | 디자인 변수(색·간격·둥글기·그림자·글자 크기)와 테마. 정적 쪽도 함께 씀 |
| `app.css` | 111KB | 앱 화면 모양 |

- **원본은 `_tools/app-src/{app,paper,portfolio}.js`**이고 `⟦한국어¦English⟧` 표시로 두 언어를 함께 쓴다. `_tools/stamp-assets.js`가 언어별 파일을 만들고 HTML의 `?v=`를 맞춘다.
- 화면 상태는 전역 객체 `state`(view, symbol, tab, data) 하나다. `switchView()`·`loadStock()`이 바꾸고 `render()`가 다시 그린다. 주소는 `syncHash()`가 맞추고 `routeFromHash()`가 읽는다.
- 자료 요청은 `finApi()`(시세·뉴스 등)와 `aiApi()` 두 곳을 지난다.

### 저장되는 것
| 어디 | 무엇 |
|---|---|
| 이 기기 + 로그인하면 Firestore `users/{uid}` | 관심종목, 포트폴리오, 가격 알림, 경제 일정 알림, 내 일정(`UD_KEYS` 다섯 가지, 충돌 시 병합) |
| 이 기기에만 | 모의투자(보유·주문·예약·현금·기록), 투자 메모, 최근 본 종목, 테마·글자 크기, 화면 설정 |
| Firestore 기타 | `invites`(초대), `feedback`(의견), `users/{uid}/devices`(알림 기기). `board`는 이제 쓰지 않음 |

모의투자는 시세(`quote`, `quotes`, `candle`)만 읽고 실제 주문을 내는 코드나 주소가 없다.

## 4. 서버

| 주소 | 하는 일 | 확인하는 것 |
|---|---|---|
| `/api/finance?type=…` | 시세·재무·뉴스·일정·정보 페이지(55종) | 종류와 종목 형식 |
| `/api/macro` | 금리·환율·원자재·지표 | 정해진 묶음만 |
| `/api/ai` | 종목·뉴스·시장 해석, 질문 | 하루 5회, 글자 수, 서버가 모은 자료만 사용 |
| `/api/translate` | 뉴스 제목 번역 | 글자 수 |
| `/api/auth-social` | 카카오·네이버 로그인 | state 쿠키, 정해진 돌아올 주소 |
| `/api/me`, `/api/pay`, `/api/redeem` | 이용권 확인, 결제 확인(새 판매 닫힘), 코드 | Firebase 토큰, 서명 |
| `/api/push-daily`, `/api/push-earnings` | 알림 발송 | `CRON_SECRET` (**확인용으로도 부르지 않음**) |

`_`로 시작하는 21개 파일은 주소가 없는 모듈이다: 공통 요청·캐시 `_fin_core`, 시세 `_fin_live`·`_fin_market`, 종목 `_fin_stock`, 계산식 `_metrics`, AI 사실 확인 `_trust`, 요청 제한 `_ratelimit`, 해외 중앙은행 일정 `_cb_dates`, 결제 `_pay`, 제휴 `_monetize`, HTML 틀 `_fin_html` 등.

### 캐시 시간(초, 새 값 / 오래된 값을 잠시 허용)
| 자료 | 시간 |
|---|---|
| 종목 시세, 지수, 코인 | 10 / 10~20 |
| 여러 종목 시세, 순위, 업종 | 30 / 60 |
| 차트, 환율, 시장 폭, 시장 뉴스 | 60 / 60~120 |
| 종목 뉴스, 세계 뉴스 | 300 / 600 |
| 실적·공시 | 1,800 / 3,600 |
| 재무, 추천 의견 | 3,600 / 3,600 |
| 검색, 비슷한 종목 | 86,400 / 86,400 |

- 실패·빈 응답은 저장하지 않거나 짧게 둔다. 시간은 장이 열렸는지와 관계없이 같다.
- Finnhub는 전체 합쳐 분당 60회라 `fh()`가 같은 요청을 묶고, 실패하면 Redis의 마지막 값을 쓴다. Yahoo는 한 번 더 시도하고(0.25~0.5초 무작위 간격) 다른 서버로 바꾼다.

### 요청 제한(`_ratelimit.js`, 한 사람 기준)
| 주소 | 한도 |
|---|---|
| `/api/finance`와 서버가 만드는 쪽 | 1분에 900점(자료 3점, 쪽 1점, 공유 그림 15점). 넘으면 429 |
| 저장된 값이 없어 Finnhub에 새로 묻는 것(쪽·AI 포함) | 1분에 45번(서버가 여러 대여도 합쳐서 셈). 넘으면 저장된 값이나 빈 값 |
| `/api/macro` | 1분에 120번 |
| `/api/ai` | 무료 하루 5번, 10초에 12번 |
| `/api/translate` | 10분에 60번, 하루 15만 자 |
| `/api/pay` | 1시간에 60번. 결과를 모르는 결제의 조회는 1시간에 30번 |
| `/api/redeem` | 1시간에 10번 |

시세·거시 주소는 저장소 사용량을 아끼려고 서버마다 한도의 1/20까지는 따로 센다. 그래서 요청이 여러 서버로 나뉘면 한도를 조금 넘겨 통과할 수 있다(18대일 때 두 배 아래).

### Redis 이름
`live1:` 시세, `fh1:` Finnhub, `ai4:` 같은 날 공유하는 종목 해석, `ai:run`·`ai:err` 성공·실패 기록, `cost:` AI 사용량, `rl:` 횟수, `paid:`(지급 기록)·`ent:`(예전 방식) 이용권, `pend:` 결과를 아직 모르는 결제, `order:` 주문(그때의 금액·기간), `pay:` 승인 기록, `aff:` 제휴 클릭 합계.

## 5. 환경변수(이름만, 값은 Vercel에만 있음)

| 쓰는 곳 | 이름 |
|---|---|
| AI | `GROQ_`·`NVIDIA_`·`GEMINI_`·`CEREBRAS_`·`OPENROUTER_`·`ANTHROPIC_API_KEY`, `AI_PROVIDER_ORDER`, `AI_ALLOW_PAID`, `FREE_AI_DAILY`, `AI_BURST` |
| 시세·지표·번역 | `FINNHUB_API_KEY`, `FRED_API_KEY`, `AZURE_TRANSLATOR_KEY`·`REGION` |
| 공유 저장소 | `UPSTASH_REDIS_REST_URL`·`TOKEN` |
| 로그인·알림 | `FIREBASE_*`, `KAKAO_*`, `NAVER_*`, `CRON_SECRET`, `SITE_URL` |
| 결제·광고 | `TOSS_*`, `LS_*`, `PRO_*`, `PREMIUM_SALES_OPEN`, `ADSENSE_SLOT_ID` |

## 6. 저절로 도는 것
| 때(한국 시간) | 하는 일 |
|---|---|
| 매일 08:30 | `/cron/indexnow` 바뀐 페이지를 검색엔진에 알림 |
| 매일 20:00 | `/api/push-earnings` 실적 알림 |
| 하루 4번 | GitHub Actions `data-health.yml` 운영 자료의 누락·지연 확인, 실패하면 소유자에게 메일 |

## 7. 구조에서 조심할 곳
1. **앱 원본이 한 파일(358KB, 2,477줄)**이라 두 작업이 동시에 고치면 충돌한다. 화면 작업은 한 번에 한 브랜치만 이 파일을 고친다.
2. `state`와 `window.*` 전역에 기대는 곳이 많아 이름을 바꾸면 `home.js`·`paper`·`portfolio`가 함께 깨질 수 있다. 바꾸기 전에 네 파일을 모두 찾는다.
3. Finnhub 무료 한도(분당 60회)는 서비스 전체가 함께 쓴다. 종목마다 따로 부르는 화면을 만들지 않고 한꺼번에 받는 `quotes`를 쓴다.
4. 옛 지도 파일 `worldmap.js`(283KB)는 배포되지만 쓰는 곳이 없다. 이용자가 받지는 않는다.
5. 손으로 적은 날짜 목록은 해가 바뀌면 빈다. 휴장일은 계산하거나 2027~2028년까지 있지만 해외 중앙은행 일정은 `api/_cb_dates.js`에 은행이 공개한 2027년 날짜까지 있다. 앞으로의 일정이 비면 `health.mjs`가 알리고, 은행 사이트와의 대조는 `data-check.mjs --cal`로 한다.
