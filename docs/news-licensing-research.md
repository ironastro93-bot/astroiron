# 뉴스·번역 출처 라이선스 조사 (2026-12)

> 공개된 약관·가격 페이지와 제3자 비교 글을 바탕으로 정리했습니다. **법률 자문이 아니며**, 상업 서비스 전에는 각 업체에 서면 확인을 받고, 가능하면 변호사 검토를 받으세요.
> 표의 "확인됨"은 업체 공식 문서에서 본 것, "미확인"은 제3자 글이거나 약관 원문을 못 본 것입니다.

## 1. 지금 쓰고 있는 출처와 위험도

| 용도 | 현재 출처 (코드 위치) | 위험도 | 이유 |
|---|---|---|---|
| 시장 뉴스 | Google News RSS (`api/finance.js` 76·87·88행) | **높음** | 공개된 Google News 약관(2006년판)은 상업적 이용·재가공·광고 트래픽 목적 사용을 금지. 현행 약관은 미확인이지만 상업용 허가 근거가 없음 |
| 종목·시장 뉴스 | Finnhub `/news`, `/company-news` | **확인 필요** | 상업 이용 가능하다는 제3자 언급만 있고, 최종 사용자 화면 표시·번역 허용 여부는 약관 원문 미확인 |
| 뉴스 제목 번역 | Google 비공식 엔드포인트 `translate_a/single?client=gtx` (`api/translate.js`) | **높음** | 공식 API가 아닌 무키 엔드포인트. 상업 서비스에서 쓸 근거가 없고 언제든 차단될 수 있음 |
| 번역 폴백 | MyMemory 무료 티어 | 중간 | 무료 티어 사용 조건 확인 필요 |

**결론:** 차별화 포인트로 삼으려는 "해외 뉴스 한국어 번역"의 두 축(뉴스 원천, 번역 엔진)이 모두 상업적으로 허가받지 않은 상태입니다.

## 2. 번역 엔진 — 가장 쉽고 싸게 해결 가능

| 서비스 | 가격 (100만 자당) | 무료 구간 | 비고 |
|---|---|---|---|
| Google Cloud Translation | 약 $20 (확인 필요) | 월 50만 자 (제3자 자료) | 품질 무난, 공식 상업 이용 |
| Papago (NAVER Cloud) | 약 $15 (미확인, 무료 구간 없음) | 없음 | 한국어 품질 강점, 국내 결제 |
| DeepL API | 2026년 7월 개편 후 월 $26~32.5 기본 + 100만 자 초과분 $27.5 (출처마다 다름) | 없음 | 품질 최상급 평가, 가격 구조 변경 중 |

**예상 비용:** 제목+요약 평균 300자 × 하루 300건 ≈ 월 270만 자 → 캐시 적용 시 **월 $10~60 수준**. MVP 단계 부담이 거의 없음.

→ **추천: 바로 공식 API로 교체** (Google Cloud Translation 또는 Papago). 코드 교체 범위는 `api/translate.js` 하나.

## 3. 뉴스 원천 — 후보 비교

| 후보 | 가격 | 화면 표시·상업 이용 | 판단 |
|---|---|---|---|
| **Benzinga 직접** | Basic 무료 (제목·본문 티저·원문 링크) | 공식 페이지에 "embeddable" 표기. 상업 표시·**번역** 허용 여부는 미확인 | **1순위 문의 대상.** 무료로 제목+요약+링크 형태가 가능하다면 MVP에 딱 맞음 |
| **Marketaux** | 무료(100회/일) · $29/월 · $199/월 (공식 가격표) | 약관(`marketaux.com/tos`) 미확인 | **2순위 문의 대상.** 저렴, 표시·번역 조건만 확인되면 유력 |
| Finnhub (현행) | 현재 사용 중 | 상업 표시 조건 미확인 | 계속 쓰려면 서면 확인 필요 |
| Tiingo News | $50/월 Commercial | 제3자 자료: 내부 상업용만, 외부 표시는 Enterprise 필요 | 표시 목적이면 비쌀 가능성 |
| Financial Modeling Prep | Enterprise 견적 | 공식 약관: 개인 플랜은 상업 이용 금지, 표시·재배포는 Enterprise | 표시 목적이면 견적 필요 |
| Massive(구 Polygon) × Benzinga | Benzinga 파트너십 별도 / 표시 라이선스 예: 월 $5,000 (다른 상품 기준, 적용 범위 불명확) | 별도 계약 | MVP 단계엔 과함 |
| Google News RSS (현행) | 무료 | 상업 이용 근거 없음 | **제거 대상** |

## 4. 원천 자체가 자유로운 콘텐츠 — 차별화 + 법적 안전

뉴스 기사 대신 **1차 자료를 직접 번역·요약**하는 방향은 라이선스 부담이 훨씬 작고, 경쟁 서비스와 차별화도 됩니다.

| 자료 | 저작권 상태 | 활용 예 |
|---|---|---|
| 미 연방정부 발표 (BLS 고용·CPI, 재무부, SEC 보도자료 등) | 17 U.S.C. §105: 연방정부 직무 저작물은 미국 내 저작권 보호 없음 (확인됨). 단, 해외에서의 권리·외주 저작물은 예외 가능 | "오늘 발표된 CPI 원문 한국어 요약" |
| 연준(Fed) 성명·의사록 | 제3자 자료: 연방준비은행(지역 연은)은 정부기관이 아니라 저작권 주장. 이사회(Board of Governors) 자료는 별도 확인 필요 | FOMC 성명 한국어 번역·변화 비교 |
| 기업 공시 (SEC EDGAR 8-K, 실적 발표문) | 작성 주체가 기업이라 §105 대상 아님 (추론, 미확인). 다만 공시·보도자료는 배포 목적 문서 | "애플 실적 발표 핵심 5줄 한국어 요약" (이미 `api/ai.js` 공시 요약 기능과 연결 가능) |
| 기업 보도자료 (GlobeNewswire·PR Newswire 등 배포 서비스) | 배포를 위한 문서지만 각 서비스 RSS 약관 미확인 | 실적·M&A 속보 번역 |

## 5. 추천 순서

1. **이번 주 (코드, 제가 할 수 있음)**
   - `api/translate.js`를 공식 번역 API로 교체 (키 발급은 직접)
   - Google News RSS 제거 → Finnhub 뉴스만 유지 (확인 전까지 임시)
   - 뉴스 카드는 **제목·짧은 요약·출처 표기·원문 링크**만 표시 (본문 전체 번역 표시 금지)
2. **이번 주 (직접)**: Benzinga, Marketaux, Finnhub에 아래 질문을 이메일로 보내고 서면 답변 받기
   - "한국 사용자를 위한 상업 웹사이트(광고·유료 구독 포함)에서 기사 제목과 요약을 한국어로 기계 번역해 원문 링크와 함께 표시해도 되나요? 어떤 플랜이 필요하고 비용은 얼마인가요?"
   - Financial Modeling Prep에 종목 로고(`financialmodelingprep.com/image-stock/<티커>.png`) 사용을 문의: "We run astroiron.com, a Korean/English US stock information site with ads. May we display your company logo images on our public pages by linking to them directly? Which plan do we need, and what attribution do you require? If direct linking is not allowed, may we cache them?" 안 된다고 하면 첫 글자 아이콘만 쓰거나(코드에 이미 있음) 이용 조건이 분명한 로고 서비스로 바꿈
3. **다음 단계 (차별화)**: 1차 자료(경제지표 발표·FOMC 성명·실적 발표문) 한국어 요약을 핵심 콘텐츠로 키우기 — 분석 데이터에서 `news_translate`·뉴스 체류시간이 높게 나오면 우선 진행
4. **사업자등록 후**: 답변 받은 업체와 정식 계약, 이용약관·개인정보처리방침에 출처·번역 고지 추가

## 출처
- [Tiingo News API](https://www.tiingo.com/products/news-api)
- [Market Data API Commercial Use (SentiSense)](https://sentisense.ai/blog/market-data-api-commercial-use/)
- [Free Stock API for Commercial Use: Licences (MoneyFlock)](https://www.moneyflock.com/contents/articles/free-stock-api-commercial-use-licensing)
- [News API Pricing 2026](https://marketintelligencetools.com/reports/news-api-pricing/)
- [Best financial news API for trading 2026 (APITube)](https://apitube.io/blog/post/best-financial-news-api-trading)
- [Marketaux Pricing](https://marketaux.com/pricing)
- [Benzinga Stock News API](https://www.benzinga.com/apis/en-ca/cloud-product/stock-news-api/)
- [Massive × Benzinga partnership](https://massive.com/blog/benzingadata-partnership)
- [Massive: Introducing Poly Feed Plus](https://www.massive.com/blog/introducing-poly-feed-plus)
- [FMP Terms of Service](https://site.financialmodelingprep.com/developer/docs/terms-of-service)
- [FMP: Can you use FMP data in a public app?](https://site.financialmodelingprep.com/insights/platform/can-you-use-fmp-data-in-a-public-app-website-or-client-dashboard)
- [FMP Pricing (commercial)](https://site.financialmodelingprep.com/pricing-plans?planType=commercial)
- [Google News Terms](https://www.google.com/intl/en_us/terms_google_news.html)
- [17 U.S.C. §105](https://uscode.house.gov/us/usc/t17/s105/)
- [Copyright status of US federal government works (Wikipedia)](https://www.wikipedia.org/wiki/PD-USGov)
- [Are works authored by the government protected by copyright? (SNHU)](https://libanswers.snhu.edu/faq/363183)
- [Translation API Pricing Comparison (July 2026)](https://www.buildmvpfast.com/api-costs/translation)
- [Translation API Cost Calculator](https://apicostcalc.com/translation-api-cost-calculator.html)
- [Best translation APIs in 2026](https://www.machinetranslation.com/blog/best-language-translation-api)

## 6. 무료 전제 결정 (2026-12-08) — "단계적 전환"

조건: 비용 0원. 확인 결과 **무료이면서 상업 표시가 허가된 뉴스 API는 없음** (Finnhub 무료 플랜도 공식 가격표에 "Personal Use"로 표시됨).

| 항목 | 조치 | 상태 |
|---|---|---|
| 번역 엔진 | Microsoft Azure AI Translator **F0 무료 플랜** (월 200만 자, 초과 시 과금 없이 멈춤). `AZURE_TRANSLATOR_KEY`·`AZURE_TRANSLATOR_REGION` 설정 시 뉴스 제목·공식 발표 번역이 Azure로 전환되고 비공식 Google 엔드포인트는 쓰지 않음 | 코드 완료, 키 발급 필요. F0의 상업 이용 조건은 Azure 약관에서 직접 확인 필요 |
| 기존 번역 경로 | 뉴스 제목 번역은 지금까지 `api/ai.js` LLM(NVIDIA·Anthropic)으로 처리됨 — Anthropic은 유료 호출, NVIDIA 무료 API는 평가·개발 용도 | Azure 키 설정 후 자동 대체 |
| 공식 발표 탭 (신규) | 연준 이사회(보도자료·연설), BEA, BLS RSS → `official_news` | 완료. 연준 이사회 사이트는 "public domain, 출처 표기" 명시(확인됨), BEA·BLS는 연방정부 저작물(§105) |
| Google News RSS (세계지도·키워드 뉴스) | 사업자등록·수익화 전에 제거 또는 유료 라이선스로 교체 | 보류(MVP 기간 한시 유지) |
| Finnhub 뉴스 | 사업자등록·수익화 전에 Enterprise 문의 또는 제거 | 보류(MVP 기간 한시 유지) |
| SEC 보도자료 | SEC는 요청 헤더에 연락처 이메일을 요구 → 운영자 확인 후 추가 | 미적용 |

### Azure 키 발급 (무료)
1. portal.azure.com 가입 → "Translator" 리소스 만들기
2. 가격 책정 계층 **F0 (Free)** 선택, 지역 예: Korea Central
3. 키 및 엔드포인트 → 키 1 → Vercel `AZURE_TRANSLATOR_KEY`, 지역 → `AZURE_TRANSLATOR_REGION` (예: `koreacentral`)
4. 확인: `https://astroiron.com/api/translate?health=1` → `ok:true`와 한국어 문장(`config=1`은 키가 등록됐는지만 알려 줌)
