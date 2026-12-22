// 공통: 외부 요청(Finnhub·Yahoo)·시간 제한 (api/finance.js에서 분리)

// ASTRO IRON — 금융 데이터 서버 (Finnhub + Yahoo + SEC EDGAR)
// 원칙: 실시간 금융 데이터는 AI 없이 공식/무료 API에서 직접 가져온다.
// 시세·차트·검색·대시보드는 Finnhub 키가 없거나 막혀도 Yahoo(무키)로 폴백 → 화면이 "—"로 죽지 않는다.
// [권장] Vercel 환경변수: FINNHUB_API_KEY (뉴스·재무·투자의견·실적용)

const FINNHUB = "https://finnhub.io/api/v1";
const KEY = process.env.FINNHUB_API_KEY;
const TIMEOUT = 8000;
const UA = { "User-Agent": "Mozilla/5.0 ASTRO IRON" };

function withTimeout() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

async function fh(path) {
  const t = withTimeout();
  try {
    const sep = path.includes("?") ? "&" : "?";
    const r = await fetch(`${FINNHUB}${path}${sep}token=${KEY}`, { signal: t.signal });
    if (r.status === 429) throw { code: 429, msg: "금융 데이터 요청이 많아요. 잠시 후 다시 시도해 주세요." };
    if (!r.ok) throw { code: 502, msg: `금융 데이터 오류 (${r.status})` };
    return await r.json();
  } finally { t.done(); }
}
async function fetchText(url) {
  const t = withTimeout();
  try { const r = await fetch(url, { signal: t.signal, headers: UA }); if (!r.ok) return ""; return await r.text(); }
  catch { return ""; } finally { t.done(); }
}
function decodeEnt(x) {
  return (x || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").trim();
}

// ── Yahoo Finance (무료·무키) ─────────────────────────────
// Yahoo가 가끔 429/5xx·연결 오류를 내므로: 한 번 재시도(query1 → query2), 그래도 실패하면 최근 성공 값(6시간 이내)을 대신 쓴다.
// 404(없는 종목)·시간 초과는 재시도하지 않음 (응답 시간이 두 배로 늘지 않게).
const _yLast = new Map(), Y_LAST_MAX = 1500, Y_LAST_TTL = 6 * 3600e3;
async function yahooOnce(url) {
  const t = withTimeout();
  try {
    const r = await fetch(url, { signal: t.signal, headers: UA });
    if (r.ok) return { j: await r.json() };
    return { retry: r.status === 429 || r.status >= 500 };
  } catch (e) { return { retry: e?.name !== "AbortError" }; }
  finally { t.done(); }
}
async function yahooJson(url) {
  let r = await yahooOnce(url);
  if (!r.j && r.retry) {
    await new Promise((ok) => setTimeout(ok, 250 + Math.random() * 250));
    r = await yahooOnce(url.replace("://query1.finance.yahoo.com/", "://query2.finance.yahoo.com/"));
  }
  if (r.j) {
    _yLast.delete(url); _yLast.set(url, { t: Date.now(), j: r.j });
    if (_yLast.size > Y_LAST_MAX) _yLast.delete(_yLast.keys().next().value);
    return r.j;
  }
  const last = _yLast.get(url);
  const ttl = /range=1d|\/spark\?/.test(url) ? 15 * 60e3 : Y_LAST_TTL; // 실시간 시세는 오래된 값을 오래 쓰지 않음
  return last && Date.now() - last.t < ttl ? last.j : null;
}

// Yahoo spark는 한 번에 10개 제한 → 10개씩 나눠 호출
async function sparkOne(symbols) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(symbols.join(","))}&range=1d&interval=5m`);
  const out = {};
  if (!j) return out;
  const rows = Array.isArray(j?.spark?.result) ? Object.fromEntries(j.spark.result.map((x) => [x.symbol, x])) : j;
  for (const s of symbols) {
    const row = rows[s];
    if (!row) { out[s] = { price: null, changePercent: null, spark: [] }; continue; }
    const closes = (row.close || []).filter((c) => c != null && !isNaN(c));
    const price = closes.length ? closes[closes.length - 1] : (row.chartPreviousClose ?? null);
    const prev = row.previousClose ?? row.chartPreviousClose ?? null;
    const changePercent = price != null && prev ? ((price - prev) / prev) * 100 : null;
    out[s] = { price, changePercent, spark: closes.slice(-20) };
  }
  return out;
}
async function yahooSpark(symbols) {
  const out = {};
  const chunks = [];
  for (let i = 0; i < symbols.length; i += 10) chunks.push(symbols.slice(i, i + 10));
  const results = await Promise.all(chunks.map((c) => sparkOne(c)));
  for (const r of results) Object.assign(out, r);
  return out;
}

// 단일 종목 시세 (chart meta)
async function yahooQuote(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=1d`); // range=1d → chartPreviousClose = 직전 거래일 종가 (5d면 5일 전 종가가 잡힘)
  const m = j?.chart?.result?.[0]?.meta;
  if (!m || m.regularMarketPrice == null) return null;
  const prev = m.chartPreviousClose ?? m.previousClose ?? null;
  const price = m.regularMarketPrice;
  return { price, change: prev != null ? price - prev : null, changePercent: prev ? ((price - prev) / prev) * 100 : null,
    high: m.regularMarketDayHigh ?? null, low: m.regularMarketDayLow ?? null, open: m.regularMarketOpen ?? null, prevClose: prev, name: m.shortName || m.longName || sym };
}

async function yahooSearch(q) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=12&newsCount=0`);
  const OK = ["EQUITY", "ETF", "MUTUALFUND", "INDEX"];
  const seen = new Set();
  return (j?.quotes || [])
    .filter((x) => x.symbol && !x.symbol.includes(".") && /^[A-Z0-9-]{1,7}$/.test(x.symbol) && OK.includes(x.quoteType) && (x.exchange !== "PNK"))
    .filter((x) => (seen.has(x.symbol) ? false : (seen.add(x.symbol), true)))
    .slice(0, 10).map((x) => ({ symbol: x.symbol, name: x.shortname || x.longname || x.symbol }));
}

// ── 배당: 배당 이력(Yahoo)과 최근 12개월 배당금·수익률. 사이트 전체가 이 계산 하나만 씀 ──
// Finnhub의 dividendYieldIndicatedAnnual은 실제 배당금과 크게 어긋나는 종목이 많아(AT&T 6.85% ↔ 4.7%) 쓰지 않음
const _etDay = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
async function divHist(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2y&interval=1mo&events=div`);
  const r = j?.chart?.result?.[0]; if (!r) return null;
  const divs = Object.values(r.events?.dividends || {}).filter((x) => x && x.amount > 0 && x.date).map((x) => ({ d: _etDay(x.date * 1000), a: +x.amount })).sort((a, b) => (a.d < b.d ? -1 : 1));
  return { price: r.meta?.regularMarketPrice ?? null, divs };
}
function divTtm(divs, price) {
  const from = new Date(Date.parse(_etDay(Date.now()) + "T12:00:00Z") - 365 * 86400e3).toISOString().slice(0, 10);
  const l = (divs || []).filter((x) => x.d > from), n = l.length; if (!n) return null;
  const ttm = l.reduce((s, x) => s + x.a, 0);
  return { ttm, n, freq: n >= 10 ? 12 : n >= 3 ? 4 : n === 2 ? 2 : 1, yld: price > 0 ? (ttm / price) * 100 : null };
}
export { divHist, divTtm, KEY, UA, decodeEnt, fetchText, fh, withTimeout, yahooJson, yahooQuote, yahooSearch, yahooSpark };
