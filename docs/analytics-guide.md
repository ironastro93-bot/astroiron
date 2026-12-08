# 사용 데이터 · 피드백 보는 법

목표: 2~4주 동안 데이터를 모아서 **많이 쓰는 기능은 키우고, 안 쓰는 기능은 정리**한다.

## 1. 처음 한 번만 할 일

### ① 피드백 저장 켜기 (Firestore 규칙 게시)
Firebase 콘솔 → Firestore Database → **규칙** 탭 → 저장소의 `firestore.rules` 전체를 붙여넣고 **게시**.
(게시 전에는 의견 보내기가 "이메일로 보내기"로 대체됩니다.)

### ② GA4 맞춤 측정기준 등록
GA4(측정 ID `G-9GQYWQ2GEQ`) → 관리 → 데이터 표시 → **맞춤 정의** → 맞춤 측정기준 만들기 (범위: 이벤트)

| 측정기준 이름 | 이벤트 매개변수 |
|---|---|
| 화면 | `screen` |
| 이전 화면 | `prev` |
| 사이트 언어 | `site_lang` |
| 종목 | `symbol` |
| 차트 기간 | `period` |
| 피드백 기능 | `uses` |

맞춤 측정항목(범위: 이벤트): `seconds` (단위: 초), `rating`

> 등록한 날부터 집계됩니다. 이전 데이터에는 소급되지 않아요.

## 2. 수집하는 이벤트

| 이벤트 | 언제 | 보는 이유 |
|---|---|---|
| `view_screen` | 화면 이동 (`screen`: home, news, cal, map, board, paper, stock_overview, stock_ai …) | 어떤 화면에 가장 많이 들어오나 |
| `screen_time` | 화면을 떠날 때 머문 시간 (`seconds`) | 들어와서 실제로 쓰나, 바로 나가나 |
| `stock_open` | 종목 열기 (`from`: 어느 화면에서) | 종목 진입 경로 |
| `ai_analysis_run` | AI 분석 실행 | AI 기능 수요 |
| `news_translate` | 뉴스 번역 켜기/끄기 | 번역(차별화 포인트) 실제 사용 |
| `news_read` | 뉴스 열기 (기존) | 뉴스 소비량 |
| `chart_period` | 차트 기간 변경 | 차트 사용 깊이 |
| `watchlist_toggle` | 관심종목 추가/삭제 | 재방문 동기 |
| `calendar_event_info` / `calendar_add` | 캘린더 일정 설명 / 내 일정 추가 | 캘린더 쓰임새 |
| `paper_order` | 모의투자 주문 | 모의투자 유지 여부 판단 |
| `board_post` | 토론방 글 작성 | 토론방 유지 여부 판단 |
| `feedback_open` / `feedback_submit` | 의견 창 열기 / 보내기 (`rating`, `uses`) | 정성 피드백 |
| `begin_checkout` / `purchase` | 결제 시작 / 완료 | 유료 전환 |

## 3. 2주 후 볼 리포트 (GA4 → 탐색 → 자유 형식)
1. **화면별 사용**: 측정기준 `화면` × 측정항목 `이벤트 수`(view_screen만), `사용자`, `seconds` 합계
2. **기능별 사용자 수**: 측정기준 `이벤트 이름` × `총 사용자` — 위 표의 이벤트만 필터
3. **재방문**: 보고서 → 유지 → 재사용자 비율

판단 기준 예시
- 전체 사용자의 5% 미만이 쓰고, 피드백에서도 언급이 없는 화면 → 숨기기 후보
- `news_translate`(ko) 비율·뉴스 체류 시간이 높으면 → 번역 뉴스를 홈 중심으로

## 4. 피드백 보기
Firebase 콘솔 → Firestore Database → 데이터 → `feedback` 컬렉션
(rating 1~5, uses = 가장 쓸모 있다고 고른 기능, text, email(선택), screen = 의견 남긴 화면)
