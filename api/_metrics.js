// ASTRO IRON — 지표 정의 한 곳 (라우트 아님). 외부 요청이 없는 순수 계산만 둠 → _tools/data-check.mjs가 그대로 시험
// 화면마다 같은 종목의 값이 달랐던 문제(2026-12: 웰스파고 시가총액 2,471억/2,349억, TSMC PER 21.6/23.2)를 막기 위해
// 종목 페이지·앱 재무·비교·종목 찾기·ETF 표·AI 자료가 모두 아래 정의를 씀
//  시가총액  = 회사 전체 달러 시가총액(Yahoo) × (지금 주가 ÷ 받을 때 주가)
//  EPS(TTM) = 최근 12개월, 달러, 미국 상장 1주(ADR이면 ADR 1주) 기준
//  PER(TTM) = 지금 주가 ÷ EPS(TTM). 적자면 없음
//  배당수익률·분배율 = 최근 365일 실제 지급액 ÷ 지금 주가 (_fin_core.js divTtm). 앞으로의 예상 배당이 아님
const pos = (v) => typeof v === "number" && isFinite(v) && v > 0;

// f = fundFetch 결과 { etf, mc, pe, eps, px, ta }, price = 지금 주가(달러)
export function valuation(f, price) {
  if (!f) return null;
  const p = pos(price) ? price : pos(f.px) ? f.px : null;
  const r = p && pos(f.px) ? p / f.px : 1, split = r < 0.6 || r > 1.67; // 액면분할 직후처럼 주가 단위가 달라졌으면 옛 EPS를 섞지 않음
  if (f.etf) return { etf: true, cap: null, eps: null, per: pos(f.pe) && !split ? f.pe * r : null };
  const cap = pos(f.mc) ? f.mc * (split ? 1 : r) : null;
  let eps = typeof f.eps === "number" && isFinite(f.eps) && !split ? f.eps : null;
  if (pos(eps) && pos(f.pe) && pos(f.px) && Math.abs(f.px / eps / f.pe - 1) > 0.15) eps = null; // EPS와 PER의 기준(통화·주식 수)이 서로 다르면 쓰지 않음
  const per = eps != null ? (eps > 0 && p ? p / eps : null) : pos(f.pe) && !split ? f.pe * r : null;
  return { etf: false, cap, eps, per };
}

// 시세가 너무 오래됐는지(주말+연휴 최대 4일을 넘김). t = 마지막 체결 시각(ms)
export const quoteStale = (t, now = Date.now()) => !(t > 0) || now - t > 5 * 86400e3;

// 한 종목의 값들이 서로 말이 되는지. 빈 배열 = 문제 없음
export function metricIssues(x) {
  const out = [], off = (a, b) => Math.abs(a / b - 1);
  if (!pos(x.price)) return ["주가 없음"];
  if (pos(x.hi) && pos(x.lo) && (x.price > x.hi * 1.1 || x.price < x.lo * 0.9)) out.push(`주가 ${x.price}가 52주 범위 ${x.lo}~${x.hi} 밖(통화 단위 의심)`);
  if (pos(x.per) && pos(x.eps) && x.epsCurrency === "USD" && off(x.price / x.eps, x.per) > 0.05) out.push(`PER ${x.per.toFixed(1)} ≠ 주가÷EPS ${(x.price / x.eps).toFixed(1)}`);
  if (x.eps < 0 && pos(x.per)) out.push("적자인데 PER 있음");
  if (pos(x.dps) && pos(x.yld) && off((x.dps / x.price) * 100, x.yld) > 0.05) out.push(`배당수익률 ${x.yld.toFixed(2)} ≠ 배당금÷주가 ${((x.dps / x.price) * 100).toFixed(2)}`);
  if (x.yld > 60) out.push(`배당수익률 ${x.yld}% 비정상`);
  return out;
}

// 상승·하락 종목 수. 우선주·워런트와 마지막 거래일에 거래되지 않은 종목은 빼고, 보합은 따로 셈
export function countBreadth(quotes) {
  const day = (t) => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const seen = new Set(), rows = [];
  for (const q of quotes || []) {
    if (!q || seen.has(q.symbol) || /-(P[A-Z]?|W[A-Z]?|U|R)$/.test(q.symbol)) continue;
    if (![q.regularMarketChangePercent, q.marketCap, q.regularMarketTime].every((v) => typeof v === "number" && isFinite(v))) continue;
    seen.add(q.symbol); rows.push(q);
  }
  if (!rows.length) return null;
  const at = rows.reduce((a, q) => Math.max(a, q.regularMarketTime), 0), d = day(at);
  const count = (cap) => { const o = { n: 0, up: 0, down: 0, flat: 0 }; for (const q of rows) { if (q.marketCap < cap || day(q.regularMarketTime) !== d) continue; o.n++; const p = q.regularMarketChangePercent; o[p > 0 ? "up" : p < 0 ? "down" : "flat"]++; } return o; };
  const mid = count(2e9), large = count(10e9);
  return mid.n < 1000 || large.n < 300 ? null : { day: d, at: at * 1000, mid, large }; // 너무 적으면 자료 이상
}
