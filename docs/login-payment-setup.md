# 로그인·결제 설정 가이드

코드는 모두 들어가 있습니다. 아래 키를 **Vercel → 프로젝트 → Settings → Environment Variables**에 넣고 다시 배포하면 해당 기능이 켜집니다.
키가 없는 기능은 화면에 나타나지 않거나(카카오·네이버 버튼), 기존 방식(무통장입금 안내)으로 동작합니다.

> 모든 값은 **서버 전용**입니다. `index.html` 같은 프런트 파일에 넣지 마세요.

## 0. 이미 필요한 공통 값 (기존 `/api/me`와 같음)
| 변수 | 어디서 |
|---|---|
| `FIREBASE_PROJECT_ID` | `astroiron-46437` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash 콘솔 → Redis DB → REST API |
| `PRO_SECRET` | 임의의 긴 문자열 (기존 값 유지) |

## 1. 이메일·비밀번호 로그인
1. Firebase 콘솔 → Authentication → 로그인 방법 → **이메일/비밀번호** 사용 설정
2. (선택) 템플릿 → 비밀번호 재설정·이메일 인증 메일 문구를 한국어로 수정

## 2. 카카오·네이버 로그인
공통: Firebase 콘솔 → 프로젝트 설정 → **서비스 계정** → "새 비공개 키 생성" → 받은 JSON에서
| 변수 | JSON 항목 |
|---|---|
| `FIREBASE_CLIENT_EMAIL` | `client_email` |
| `FIREBASE_PRIVATE_KEY` | `private_key` (줄바꿈 `\n` 그대로 붙여넣기) |

**카카오** (developers.kakao.com → 내 애플리케이션 → 앱 추가)
- 카카오 로그인 활성화 ON
- Redirect URI: `https://astroiron.com/api/auth-social?p=kakao`
- 동의항목: 닉네임(필수), 이메일(선택)
- `KAKAO_REST_KEY` = 앱 키 → REST API 키
- (보안 → Client Secret 사용 시) `KAKAO_CLIENT_SECRET`

**네이버** (developers.naver.com → Application 등록 → 네이버 로그인)
- 서비스 URL: `https://astroiron.com`
- Callback URL: `https://astroiron.com/api/auth-social?p=naver`
- 제공 정보: 별명(필수), 이메일(선택)
- `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`
- 개발 중 상태에서는 등록한 테스트 계정만 로그인됩니다 → 검수 요청 후 전체 공개

## 3. 토스페이먼츠 (한국어판 결제)
1. tosspayments.com 가입 → 사업자 정보 등록 → 계약 (심사 후 라이브 키 발급)
2. 개발자센터 → API 키 → **API 개별 연동 키** 사용 (`ck_…`, `sk_…`, 결제위젯 키 아님)
3. `TOSS_CLIENT_KEY` = 클라이언트 키, `TOSS_SECRET_KEY` = 시크릿 키
4. 먼저 **테스트 키**(`test_ck_…`, `test_sk_…`)로 넣어서 결제 흐름을 확인한 뒤 라이브 키로 교체하세요. 테스트 키로는 실제 돈이 나가지 않습니다.

흐름: 결제하기 → 토스 결제창(카드·카카오페이·네이버페이·토스페이 등) → 사이트로 돌아옴 → 서버가 금액(4,900원)과 주문자를 확인해 토스에 승인 요청 → 바로 Premium 30일.

## 4. Lemon Squeezy (영어판 결제)
1. lemonsqueezy.com → Store 생성 → Product(일회성, 30-day Premium) 생성
2. Product → Share → **Buy link** → `LS_CHECKOUT_URL`
3. Product 설정 → Confirmation → Button link: `https://astroiron.com/en/?pay=ls`
4. Settings → Webhooks → 추가
   - URL: `https://astroiron.com/api/pay?a=ls-webhook`
   - Events: `order_created`
   - Signing secret 아무 문자열 → 같은 값을 `LS_WEBHOOK_SECRET`
5. (선택) `LS_PRICE_LABEL` = `$3.99` 처럼 화면에 표시할 가격

## 확인 방법
- `https://astroiron.com/api/auth-social?config=1` → `{"kakao":true,"naver":true}` 이면 버튼 표시
- `https://astroiron.com/api/pay?a=config` → `toss` / `ls` 가 `true` 면 결제 버튼 표시
