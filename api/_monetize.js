// ASTRO IRON — 광고·제휴·후원 등록부 (한 곳에서 관리)
// 파일 이름이 _로 시작해 Vercel 함수(공개 엔드포인트)로 배포되지 않는다.
//
// 규칙
//  - status가 "active"이고 url이 https이며 기간(start~end, 한국 날짜) 안일 때만 사이트에 나온다.
//    그 밖(not_joined·applied·paused·ended, 빈 url, 기간 밖)은 화면·이동 주소 모두에서 자동으로 빠진다.
//  - 가입 승인·계약 체결 전에는 status를 바꾸지 않는다. 로고·상표는 계약이 허용할 때만 쓴다.
//  - 표시 문구는 "받을 수 있음" 같은 불확정 표현을 쓰지 않는다(공정위 추천·보증 심사지침).
//  - 금융투자상품(증권사·자산운용사 등) 광고는 해당 회사의 준법감시 심의를 거친 소재만 받고, 심의필 번호를 note에 적는다.
//  - 바꾼 뒤 /advertise.html의 '현재 진행 중인 후원·제휴' 목록도 함께 고친다.

// 제휴 프로그램 — 링크는 /out/<id> 로 걸고(클릭 수 집계 후 이동), rel="sponsored nofollow"
export const AFFILIATES = [
  {
    id: "tradingview", name: "TradingView", status: "not_joined", url: "",
    program: "https://www.tradingview.com/partner-program/",
    disclosure: {
      ko: "제휴 링크 — 이 링크로 TradingView 유료 요금제에 가입하면 ASTRO IRON이 TradingView로부터 수수료를 받습니다. 이용자가 내는 가격은 같습니다.",
      en: "Affiliate link — if you subscribe to a paid TradingView plan through this link, ASTRO IRON receives a commission from TradingView. Your price is the same.",
    },
  },
  {
    id: "coupang", name: "쿠팡 파트너스", status: "not_joined", url: "",
    program: "https://partners.coupang.com/",
    disclosure: {
      ko: "이 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",
      en: "This is a Coupang Partners link; ASTRO IRON receives a fixed-rate commission on resulting purchases.",
    },
  },
];

// 영역 후원 — slot: "calendar"(경제지표 일정) · "weekly"(주간 정리) · "daily"(마감 시황) · "earnings"(실적 일정)
// 예) { id: "acme-2027q1", slot: "weekly", name: "Acme", status: "active", url: "https://…", start: "2027-01-01", end: "2027-03-31",
//       text: { ko: "…", en: "…" }, note: "계약서 위치·금액은 여기 말고 비공개 장부에" }
export const SPONSORS = [];

const kstDate = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
export function isLive(x, now = Date.now()) {
  if (!x || x.status !== "active" || !/^https:\/\/[^\s"'<>]+$/.test(x.url || "")) return false;
  const d = kstDate(now);
  if (x.start && d < x.start) return false;
  if (x.end && d > x.end) return false;
  return true;
}
export function liveAffiliate(id) { const a = AFFILIATES.find((x) => x.id === id); return isLive(a) ? a : null; }
export function liveSponsor(slot) { return SPONSORS.find((x) => x.slot === slot && isLive(x)) || null; }

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// 제휴 링크 + 바로 옆 표시 문구. 활성 프로그램이 아니면 빈 문자열(아무것도 안 보임)
export function affLink(id, en, text) {
  const a = liveAffiliate(id); if (!a) return "";
  return '<span class="aff"><a href="/out/' + a.id + '" rel="sponsored nofollow noopener" target="_blank">' + esc(text || a.name) + "</a>"
    + '<small class="aff-d">' + esc(a.disclosure[en ? "en" : "ko"]) + "</small></span>";
}

// 페이지 맨 위 후원 한 줄. 해당 영역에 진행 중인 후원이 없으면 빈 문자열
const SPON_CSS = "<style>.spon{max-width:880px;margin:10px auto 0;padding:8px 14px;border:1px solid var(--line,#E8EAEE);border-radius:10px;font-size:13px;color:var(--sub,#5A606B)}.spon b{font-size:11px;letter-spacing:.06em;margin-right:8px;color:var(--faint,#5B616B)}.spon a{font-weight:700}</style>";
export function sponsorBox(slot, en) {
  const s = liveSponsor(slot); if (!s) return "";
  const t = (s.text && s.text[en ? "en" : "ko"]) || "";
  return SPON_CSS + '<div class="spon" data-spon="' + esc(s.id) + '"><b>' + (en ? "SPONSORED" : "후원") + '</b><a href="' + esc(s.url) + '" rel="sponsored nofollow noopener" target="_blank">' + esc(s.name) + "</a>" + (t ? " · " + esc(t) : "") + "</div>";
}

// 요청 경로(앱 주소) → 후원 영역
export function slotOfPath(p) {
  const m = String(p || "").replace(/^\/en(?=\/)/, "").match(/^\/(calendar|weekly|daily|earnings)(?:\/|$)/);
  return m ? m[1] : "";
}
