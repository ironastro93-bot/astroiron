// 시장 전체 상승·하락 종목 수, 선물·환율 현재가 (Yahoo 스크리너·시세)
import { yCrumb } from "./_fin_screens.js";
import { countBreadth } from "./_metrics.js";

const YUA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" };
// 인증값(crumb)이 만료되면 한 번 새로 받아 다시 요청
async function yAuth(url, body) {
  for (let i = 0; i < 2; i++) {
    const c = await yCrumb(i > 0); if (!c) return null;
    const r = await fetch(url + (url.includes("?") ? "&" : "?") + "crumb=" + encodeURIComponent(c.cr), {
      method: body ? "POST" : "GET", headers: { ...YUA, Cookie: c.ck, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(7000),
    }).catch(() => null);
    if (r && r.ok) return r.json().catch(() => null);
    if (!r || (r.status !== 401 && r.status !== 403)) return null;
  }
  return null;
}

// 전일 대비는 '지금 월물'의 전일 정산가 기준. 일봉 차트로 계산하면 월물이 바뀌는 날 가짜 급등락이 생김
export async function yQuotes(syms) {
  const j = await yAuth("https://query2.finance.yahoo.com/v7/finance/quote?symbols=" + encodeURIComponent(syms.join(",")));
  const out = {};
  for (const q of j?.quoteResponse?.result || []) {
    const v = q.regularMarketPrice, p = q.regularMarketPreviousClose;
    if (typeof v !== "number" || !isFinite(v)) continue;
    out[q.symbol] = { latest: v, change: p ? v - p : null, changePercent: p ? ((v - p) / p) * 100 : null, at: (q.regularMarketTime || 0) * 1000 || null };
  }
  return out;
}

const EX = ["NMS", "NYQ", "NGM", "NCM", "ASE"].map((x) => ({ operator: "EQ", operands: ["exchange", x] })), PAGE = 250, MIN_CAP = 2e9;
const page = async (offset) => (await yAuth("https://query2.finance.yahoo.com/v1/finance/screener", {
  size: PAGE, offset, sortField: "intradaymarketcap", sortType: "DESC", quoteType: "EQUITY", userId: "", userIdType: "guid",
  query: { operator: "AND", operands: [{ operator: "eq", operands: ["region", "us"] }, { operator: "or", operands: EX }, { operator: "GTE", operands: ["intradaymarketcap", MIN_CAP] }] },
}))?.finance?.result?.[0] || null;

let _brd = null, _brdT = 0, _brdP = null;
async function breadthRun() {
  const first = await page(0);
  if (!first || !(first.total > 0)) return null;
  const offs = []; for (let o = PAGE; o < Math.min(first.total, 4000); o += PAGE) offs.push(o);
  const rest = await Promise.all(offs.map(page));
  if (rest.some((p) => !p)) return null; // 일부 쪽만 받으면 비율이 틀어짐 → 쓰지 않음
  return countBreadth([first, ...rest].flatMap((p) => p.quotes || []));
}
// 1분 캐시. 새로 못 받으면 15분 안의 값만 이어 씀(기준 시각이 함께 나감)
export async function breadth() {
  if (_brd && Date.now() - _brdT < 60e3) return _brd;
  if (!_brdP) _brdP = breadthRun().catch(() => null).finally(() => { _brdP = null; });
  const d = await _brdP;
  if (d) { _brd = d; _brdT = Date.now(); return d; }
  return _brd && Date.now() - _brdT < 15 * 60e3 ? _brd : null;
}
