// 시장 데이터: 캔들·공시·이벤트·지수·랭킹·종목 이름 (api/finance.js에서 분리)
import "../js/market-clock.js";
import { EV, PLAIN, UA, dayChart, noDiv, prevOf, regAt, withTimeout, yahooJson, yahooSpark } from "./_fin_core.js";
import { divHist, shareGet, shareSet, soon } from "./_fin_core.js";
import { addDays, etDayOf, pooled } from "./_fin_recap.js";

// ── SpaceX 발사 통계 (Launch Library 2, 무키·best-effort) ──
let spacexCache = null, spacexAt = 0;
async function spacexStats() {
  if (spacexCache && Date.now() - spacexAt < 3600000) return spacexCache; // 1시간 캐시
  try {
    const [a, b] = await Promise.all([
      yahooJson("https://ll.thespacedevs.com/2.2.0/launch/?lsp__name=SpaceX&limit=1&mode=list"),
      yahooJson("https://ll.thespacedevs.com/2.2.0/launch/upcoming/?lsp__name=SpaceX&limit=1&mode=list"),
    ]);
    const out = { total: a?.count ?? null, upcoming: b?.count ?? null };
    if (out.total != null) { spacexCache = out; spacexAt = Date.now(); }
    return out;
  } catch { return { total: null, upcoming: null }; }
}

// ── Yahoo 일봉 차트 (우선), Stooq 폴백 ─────────────────────────
// Yahoo 일봉의 빈칸 채우기(안 채우면 그날 봉이 통째로 빠지고 등락률이 이틀치로 계산됨)
// · 마감 뒤: 마지막 날 종가만 비어 있음 → 그날 마감 현재가  · 다음 날 장중: 전날 봉이 통째로 비어 있음 → 공식 전일 종가 + 시간별 자료의 시가·고가·저가·거래량
const etDay = (t) => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
async function fillDaily(sym, res) {
  const ts = res?.timestamp || [], q = res?.indicators?.quote?.[0], m = res?.meta, k = ts.length - 1;
  if (!q?.close || k < 1 || !m?.regularMarketTime || !(m.regularMarketPrice > 0) || etDay(ts[k]) !== etDay(regAt(m, sym) / 1000)) return;
  if (q.close[k] == null) q.close[k] = m.regularMarketPrice;
  if (q.close[k - 1] != null) return;
  const u = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}`, get = (p) => yahooJson(u + p).then((j) => j?.chart?.result?.[0], () => null);
  const [d1, h] = await Promise.all([get("?range=1d&interval=1d" + EV), get("?range=5d&interval=60m")]);
  const day = etDay(ts[k - 1]), hq = h?.indicators?.quote?.[0], ix = (h?.timestamp || []).map((t, i) => i).filter((i) => etDay(h.timestamp[i]) === day && hq?.close?.[i] != null), c = noDiv(prevOf(d1, sym), PLAIN.test(sym) ? hq?.close?.[ix.at(-1)] : null, day);
  if (!(c > 0) || etDay(regAt(d1.meta, sym) / 1000) !== etDay(ts[k])) return;
  q.close[k - 1] = c; if (!ix.length) return;
  const set = (key, v) => { if (q[key] && q[key][k - 1] == null) q[key][k - 1] = v; };
  set("open", hq.open[ix[0]]); set("high", Math.max(c, ...ix.map((i) => hq.high[i]))); set("low", Math.min(c, ...ix.map((i) => hq.low[i]))); set("volume", ix.reduce((a, i) => a + (hq.volume[i] || 0), 0));
}
// 야후는 이번 주·이번 달을 '지난 거래일까지의 봉'과 '오늘 봉'으로 떼어 보내고, 이번 달 봉에는 최근 며칠이 빠져 있기도 함(2026-12-29에 12월 봉이 12/24까지였음) → 한 봉으로 합침. days = 이번 달 일봉
function onePeriod(rows, wk, days, tz) {
  const key = (t) => { const d = new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: tz }), x = new Date(d); if (!wk) return d.slice(0, 7); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
  const z = rows.at(-1), now = key(z.t), cur = rows.filter((x) => key(x.t) === now), day = days.filter((x) => key(x.t) === now), all = [...cur, ...day].sort((a, b) => a.t - b.t), sum = (L) => L.reduce((a, x) => a + (x.v || 0), 0);
  if (all.length < 2) return rows;
  return [...rows.slice(0, -cur.length), { t: all[0].t, o: all[0].o, h: Math.max(...all.map((x) => x.h ?? x.c)), l: Math.min(...all.map((x) => x.l ?? x.c)), c: z.c, v: Math.max(sum(cur), sum(day)) }];
}
async function yahooCandles(sym, period) {
  const map = {
    "1m": ["1d", "1m"], "5m": ["5d", "5m"], "15m": ["1mo", "15m"], "1h": ["3mo", "60m"],
    "1d": ["1y", "1d"], "1w": ["5y", "1wk"], "1mo": ["10y", "1mo"],
    // legacy(스파크라인/구버전 호환)
    "1D": ["1d", "5m"], "1M": ["1mo", "1d"], "3M": ["3mo", "1d"], "1Y": ["1y", "1d"], "5Y": ["5y", "1wk"],
  };
  const [range, interval] = map[period] || map["1d"];
  const mins = interval.endsWith("m");
  const get = async (r, i) => (await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${r}&interval=${i}`))?.chart?.result?.[0];
  const rowsOf = (r) => { const q = r?.indicators?.quote?.[0] || {}; return (r?.timestamp || []).map((t, i) => ({ t, o: q.open?.[i], h: q.high?.[i], l: q.low?.[i], c: q.close?.[i], v: q.volume?.[i] })).filter((x) => x.c != null && !isNaN(x.c)); };
  const [res, days] = await Promise.all([get(range, interval), interval === "1mo" ? get("1mo", "1d").catch(() => null) : null]);
  const ts = res?.timestamp || [];
  if (interval === "1d") await fillDaily(sym, res);
  let rows = rowsOf(res);
  if (!rows.length) return [];
  if (interval === "1wk" || interval === "1mo") rows = onePeriod(rows, interval === "1wk", rowsOf(days), res.meta?.exchangeTimezoneName || "America/New_York");
  if (rows.length > 500) rows = rows.slice(rows.length - 500); // 지표 정확도 위해 다운샘플 대신 최근 500개
  const intradayLabel = ["1m", "5m", "15m"].includes(interval);
  const out = rows.map((x) => {
    const dt = new Date(x.t * 1000);
    const p2 = (n) => String(n).padStart(2, "0");
    let d;
    if (intradayLabel) d = p2(dt.getHours()) + ":" + p2(dt.getMinutes());
    else if (interval === "60m") d = (dt.getMonth() + 1) + "/" + dt.getDate() + " " + p2(dt.getHours()) + "시";
    else if (interval === "1mo") d = String(dt.getFullYear()).slice(2) + "/" + p2(dt.getMonth() + 1);
    else d = (dt.getMonth() + 1) + "/" + dt.getDate();
    const hi = x.h == null ? x.h : Math.max(x.h, x.o ?? x.c, x.c), lo = x.l == null ? x.l : Math.min(x.l, x.o ?? x.c, x.c); // 장중 마지막 봉은 시가가 고가~저가 밖에 있을 때가 있음(314종목 가운데 21종목)
    return { d, t: x.t, o: x.o, h: hi, l: lo, c: x.c, v: x.v || 0, ...(res.cut && x.t === ts[0] && { cut: 1 }) }; // cut: 이 봉 앞은 분할이 반영되지 않은 값이라 뺐음(fixSplits)
  });
  if (res.raw) out.raw = 1; // 분할을 대조하지 못한 차트 → 공용 캐시에 두지 않음(finance.js). 배열의 속성이라 응답에는 실리지 않음
  return out;
}
function ymd(dt) { return dt.toISOString().slice(0, 10).replace(/-/g, ""); }
async function stooqCandles(sym, period) {
  const spanDays = { "1M": 31, "3M": 93, "1Y": 370, "5Y": 1830 }[period] || 93;
  const now = new Date();
  const url = `https://stooq.com/q/d/l/?s=${encodeURIComponent(sym.toLowerCase())}.us&i=d&d1=${ymd(new Date(now - spanDays * 86400000))}&d2=${ymd(now)}`;
  const t = withTimeout();
  try {
    const r = await fetch(url, { signal: t.signal, headers: UA });
    if (!r.ok) return [];
    const txt = await r.text();
    if (!txt || txt.trim().startsWith("<") || /No data|N\/D/i.test(txt.slice(0, 40))) return [];
    let rows = txt.trim().split("\n").slice(1).map((l) => { const p = l.split(","); return { d: p[0], c: parseFloat(p[4]) }; }).filter((x) => x.d && !isNaN(x.c));
    if (!rows.length) return [];
    const step = Math.max(1, Math.floor(rows.length / 56));
    return rows.filter((_, i) => i % step === 0 || i === rows.length - 1).map((x) => ({ d: x.d.slice(5).replace("-", "/"), c: x.c }));
  } catch { return []; } finally { t.done(); }
}
async function getCandles(sym, period) {
  const y = await yahooCandles(sym, period);
  return y.length ? y : await stooqCandles(sym, period);
}

// ── SEC EDGAR 공시 ─────────────────────────────
let tickerCikMap = null;
async function loadCikMap() {
  if (tickerCikMap) return tickerCikMap;
  const r = await fetch("https://www.sec.gov/files/company_tickers.json", { headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("SEC " + r.status);
  const j = await r.json(), map = {};
  for (const k in j) map[j[k].ticker] = String(j[k].cik_str).padStart(10, "0");
  return (tickerCikMap = map); // 다 만든 뒤에만 기억(중간에 실패한 빈 목록이 남지 않게)
}
// SEC가 응답하지 않으면 한 번 더 시도하고, 그래도 안 되면 null(= 공시가 없는 것과 구분)
async function getFilings(ticker) {
  for (let i = 0; i < 2; i++) {
    try { return await filingsOnce(ticker); } catch { if (!i) await new Promise((ok) => setTimeout(ok, 400)); }
  }
  return null;
}
async function filingsOnce(ticker) {
  const t = withTimeout();
  try {
    const map = await loadCikMap(); const cik = map[ticker];
    if (!cik) return [];
    const r = await fetch(`https://data.sec.gov/submissions/CIK${cik}.json`, { signal: t.signal, headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" } });
    if (!r.ok) throw new Error("SEC " + r.status);
    const j = await r.json(); const rec = j.filings?.recent; if (!rec) return [];
    const LABEL = { "10-K": "연간 보고서", "10-Q": "분기 보고서", "8-K": "수시 공시", "S-1": "상장 신고서", "424B4": "증권 신고서" };
    const out = [];
    for (let i = 0; i < rec.form.length && out.length < 8; i++) {
      if (LABEL[rec.form[i]]) {
        out.push({ type: rec.form[i], label: LABEL[rec.form[i]], date: rec.filingDate[i], desc: rec.primaryDocDescription[i] || LABEL[rec.form[i]],
          url: `https://www.sec.gov/Archives/edgar/data/${parseInt(cik)}/${rec.accessionNumber[i].replace(/-/g, "")}/${rec.primaryDocument[i]}` });
      }
    }
    return out;
  } finally { t.done(); }
}

// 8-K(미국 기업)·6-K(해외 기업) 접수 시각과 항목. 주가가 움직인 날과 맞춰 볼 때 씀
const ITEM_8K = { "1.01": "주요 계약", "1.02": "계약 종료", "1.03": "파산·회생", "1.05": "사이버 보안 사고", "2.01": "인수·매각 완료", "2.02": "실적 발표", "2.05": "구조조정", "2.06": "자산 손상", "3.01": "상장 규정 관련", "4.02": "재무제표 정정", "5.02": "임원 변동", "7.01": "투자자 설명 자료", "8.01": "기타 주요 사항" };
const _feCache = new Map();
async function filingEvents(ticker) {
  const hit = _feCache.get(ticker); if (hit && Date.now() - hit.t < 1800e3) return hit.d;
  const cik = (await loadCikMap())[ticker]; if (!cik) return [];
  const t = withTimeout();
  try {
    const r = await fetch(`https://data.sec.gov/submissions/CIK${cik}.json`, { signal: t.signal, headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" } });
    if (!r.ok) throw new Error("SEC " + r.status);
    const rec = (await r.json()).filings?.recent, d = [], min = Date.now() - 380 * 86400e3;
    for (let i = 0; rec && i < rec.form.length; i++) {
      if (rec.form[i] !== "8-K" && rec.form[i] !== "6-K") continue;
      const at = Date.parse(rec.acceptanceDateTime?.[i] || ""); if (!at || at < min) continue;
      const items = String(rec.items?.[i] || "").split(",").map((x) => x.trim()).filter((x) => ITEM_8K[x]);
      d.push({ at, form: rec.form[i], items, label: items.map((x) => ITEM_8K[x]).join("·") || "수시 공시", url: `https://www.sec.gov/Archives/edgar/data/${parseInt(cik)}/${rec.accessionNumber[i].replace(/-/g, "")}/${rec.primaryDocument[i]}` });
    }
    if (_feCache.size > 300) _feCache.clear();
    _feCache.set(ticker, { t: Date.now(), d }); return d;
  } finally { t.done(); }
}

// ── 차트 이벤트: 실적 발표일(SEC 8-K 2.02 "실적 공시" 제출일) + 배당락일(Yahoo) ──
// 외국 기업(6-K 제출)·ETF는 실적 표시 없음. 인스턴스별 12시간 캐시.
async function secEarn(sym) { // 실적 발표일 목록. SEC가 거절하면 throw(= 실적이 없는 것과 구분)
  const map = await loadCikMap(), cik = map[sym]; if (!cik) return [];
  const t = withTimeout();
  try {
    const r = await fetch(`https://data.sec.gov/submissions/CIK${cik}.json`, { signal: t.signal, headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" } });
    if (!r.ok) throw Object.assign(new Error("SEC " + r.status), { status: r.status });
    const rec = (await r.json()).filings?.recent; if (!rec) return [];
    const out = []; const since = addDays(etDayOf(Date.now()), -800);
    for (let i = 0; i < rec.form.length; i++) if (rec.form[i] === "8-K" && /(^|,)2.02(,|$)/.test(rec.items?.[i] || "") && rec.filingDate[i] >= since && !out.includes(rec.filingDate[i])) out.push(rec.filingDate[i]);
    return out.sort();
  } finally { t.done(); }
}
// 전 종목 실적 발표일 장부(서버끼리 공유). SEC는 1초 10회까지만 받으므로 초당 약 7개씩, 정해진 시간만큼만 받고 나머지는 다음 요청에서 이어 받음
const BOOK_FRESH = 86400e3, BOOK_GAP = 140;
let _book = {}, _bookBusy = null, _secOff = 0;
const bookMerge = (b) => { for (const k in b || {}) if (b[k] && (!_book[k] || b[k].t > _book[k].t)) _book[k] = b[k]; };
const bookLoad = async () => bookMerge((await shareGet("secearn", 30 * 86400))?.d);
function earnBook(syms, ms) { return _bookBusy || (_bookBusy = earnBookRun(syms, ms).finally(() => { _bookBusy = null; })); }
async function earnBookRun(syms, ms) {
  await bookLoad();
  const now = Date.now(), need = syms.filter((s) => !_book[s] || now - _book[s].t > BOOK_FRESH).sort((a, b) => (_book[a]?.t || 0) - (_book[b]?.t || 0)); // 없는 종목 먼저, 그다음 오래된 순서
  if (!need.length || now < _secOff) return _book;
  const map = await loadCikMap().catch(() => null); if (!map) return _book;
  const ask = []; for (const s of need) if (map[s]) ask.push(s); else _book[s] = { t: now, e: [] }; // SEC에 없는 종목(ETF 등)은 묻지 않음
  const end = performance.now() + ms, run = [];
  for (const s of ask) {
    if (performance.now() >= end || Date.now() < _secOff) break;
    run.push(secEarn(s).then((e) => { _book[s] = { t: Date.now(), e }; }).catch((x) => { if (x && x.status === 404 && !_book[s]) _book[s] = { t: Date.now(), e: [] }; if (x && (x.status === 429 || x.status === 403)) _secOff = Date.now() + 600e3; })); // 거절되면 10분 쉼
    await new Promise((ok) => setTimeout(ok, BOOK_GAP));
  }
  await Promise.all(run);
  await bookLoad(); // 그 사이 다른 서버가 받은 것과 합쳐 저장
  await shareSet("secearn", 30 * 86400, _book);
  return _book;
}
const _evCache = new Map();
async function chartEvents(sym) {
  const hit = _evCache.get(sym); if (hit && Date.now() - hit.t < 12 * 3600e3) return hit.d;
  let miss = false; // 일부를 못 받음(없는 것과 구분)
  const earnP = secEarn(sym).catch(async () => { if (!_book[sym]) await bookLoad(); if (_book[sym]) return _book[sym].e; miss = true; return []; });
  const [earn, dh] = await Promise.all([earnP, divHist(sym).catch(() => null)]);
  const d = { earn, div: (dh?.divs || []).map((x) => ({ d: x.d, a: x.a })) };
  if (!dh || miss) d.partial = true;
  if (_evCache.size > 500) _evCache.clear();
  _evCache.set(sym, { t: d.partial ? Date.now() - 12 * 3600e3 + 300e3 : Date.now(), d }); // 덜 받은 자료는 5분만
  return d;
}

// ── 히트맵 목록 ─────────────────────────────
const IDX = [["SPY", "S&P 500"], ["QQQ", "나스닥100"], ["DIA", "다우존스"], ["IWM", "러셀2000"], ["VTI", "미국전체"], ["SCHD", "배당ETF"]];
const MOVERS = [["AAPL", "Apple"], ["MSFT", "Microsoft"], ["NVDA", "NVIDIA"], ["AMZN", "Amazon"], ["GOOGL", "Alphabet"], ["META", "Meta"], ["TSLA", "Tesla"], ["AMD", "AMD"], ["AVGO", "Broadcom"], ["NFLX", "Netflix"], ["PLTR", "Palantir"], ["COIN", "Coinbase"], ["JPM", "JPMorgan"], ["XOM", "Exxon"], ["LLY", "Eli Lilly"], ["WMT", "Walmart"]];
const SECTORS = [["XLK", "기술"], ["XLF", "금융"], ["XLE", "에너지"], ["XLV", "헬스케어"], ["XLY", "임의소비재"], ["XLI", "산업재"], ["XLP", "필수소비재"], ["XLU", "유틸리티"], ["XLB", "소재"], ["XLRE", "리츠"], ["XLC", "통신"]];
const CRYPTO = [["BTC-USD", "Bitcoin", "BTC"], ["ETH-USD", "Ethereum", "ETH"], ["SOL-USD", "Solana", "SOL"]];

const UNIVERSE = [
  ["AAPL","Apple"],["MSFT","Microsoft"],["NVDA","NVIDIA"],["AMZN","Amazon"],["GOOGL","Alphabet"],["META","Meta"],["TSLA","Tesla"],["AVGO","Broadcom"],
  ["AMD","AMD"],["NFLX","Netflix"],["ADBE","Adobe"],["CRM","Salesforce"],["ORCL","Oracle"],["INTC","Intel"],["QCOM","Qualcomm"],["MU","Micron"],
  ["PLTR","Palantir"],["SMCI","Super Micro"],["ARM","Arm"],["TSM","TSMC"],["ASML","ASML"],["MRVL","Marvell"],["NOW","ServiceNow"],["SNOW","Snowflake"],
  ["JPM","JPMorgan"],["BAC","Bank of America"],["V","Visa"],["MA","Mastercard"],["GS","Goldman Sachs"],["MS","Morgan Stanley"],["BRK-B","Berkshire"],["COIN","Coinbase"],
  ["XOM","Exxon"],["CVX","Chevron"],["LLY","Eli Lilly"],["UNH","UnitedHealth"],["JNJ","Johnson & Johnson"],["PFE","Pfizer"],["MRK","Merck"],["ABBV","AbbVie"],
  ["WMT","Walmart"],["COST","Costco"],["HD","Home Depot"],["MCD","McDonald's"],["NKE","Nike"],["SBUX","Starbucks"],["PG","P&G"],["KO","Coca-Cola"],
  ["DIS","Disney"],["UBER","Uber"],["ABNB","Airbnb"],["SHOP","Shopify"],["PYPL","PayPal"],["SQ","Block"],["BA","Boeing"],["CAT","Caterpillar"],
  ["GE","GE Aerospace"],["RTX","RTX"],["LMT","Lockheed"],["RKLB","Rocket Lab"],["MSTR","Strategy"],["RIVN","Rivian"],["F","Ford"],["GM","GM"],
];
const POPULAR = [
  ["NVDA","NVIDIA"],["TSLA","Tesla"],["AAPL","Apple"],["AMD","AMD"],["PLTR","Palantir"],["AMZN","Amazon"],
  ["MSFT","Microsoft"],["META","Meta"],["GOOGL","Alphabet"],["INTC","Intel"],["SMCI","Super Micro"],["COIN","Coinbase"],
  ["MU","Micron"],["AVGO","Broadcom"],["SOFI","SoFi"],["F","Ford"],["BAC","Bank of America"],["NFLX","Netflix"],
  ["UBER","Uber"],["RIVN","Rivian"],["SNAP","Snap"],["PFE","Pfizer"],["T","AT&T"],["DIS","Disney"],
  ["XOM","Exxon"],["WMT","Walmart"],["BABA","Alibaba"],["LCID","Lucid"],
];
async function yahooMeta(sym) {
  const q = await dayChart(sym); if (!q) return null;
  const { m, prev } = q;
  return { price: m.regularMarketPrice, changePercent: prev ? ((m.regularMarketPrice - prev) / prev) * 100 : null, volume: m.regularMarketVolume ?? null };
}
// 프리마켓·애프터마켓의 마지막 거래가. 등락률은 직전 정규장 종가와 비교. 그 시간대가 아니거나 아직 거래가 없으면 null
// 분할·병합 당일에는 야후의 직전 종가가 나누기 전 값일 때가 있어(2026-12-28 VTGN 등 5종목) 분할 표시가 있거나 세 배 넘게 차이 나면 보내지 않음
function extOf(j, now) {
  const s = globalThis.nyClock.at(now), r = j?.chart?.result?.[0], base = r?.meta?.regularMarketPrice, c = r?.indicators?.quote?.[0]?.close || [];
  if ((s.k !== "pre" && s.k !== "post") || !base) return null;
  let i = c.length - 1; while (i >= 0 && c[i] == null) i--;
  if (i < 0 || r.events?.splits || c[i] > base * 3 || c[i] < base / 3) return null;
  const t = r.timestamp[i] * 1000, a = globalThis.nyClock.at(t);
  return a.k === s.k && a.date === s.date ? { k: s.k, price: c[i], change: c[i] - base, changePercent: ((c[i] - base) / base) * 100, t } : null;
}
async function extQuote(sym) {
  const k = globalThis.nyClock.at().k; if (k !== "pre" && k !== "post") return null;
  return extOf(await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym.replace(".", "-"))}?range=1d&interval=5m&includePrePost=true&events=split`), Date.now());
}
// 관심종목의 시간외 가격을 한 번에(10종목에 요청 1번). 이 응답에는 분할 표시가 없으므로, 4% 넘게 움직인 종목(21:20 분할이 -4.8%)은 하나씩 다시 확인. 동시에 6개까지, 2.5초 안에 확인하지 못하면 보내지 않음
async function extQuotes(syms) {
  const k = globalThis.nyClock.at().k, out = {}, y = (s) => s.replace(".", "-"); if (k !== "pre" && k !== "post") return out;
  const parts = []; for (let i = 0; i < syms.length; i += 10) parts.push(syms.slice(i, i + 10));
  await Promise.all(parts.map(async (c) => {
    const j = await soon(yahooJson(`https://query1.finance.yahoo.com/v7/finance/spark?symbols=${encodeURIComponent(c.map(y).join(","))}&range=1d&interval=5m&includePrePost=true`), 4000), rows = j?.spark?.result;
    for (const s of c) { const r = Array.isArray(rows) ? rows.find((x) => x?.symbol === y(s))?.response?.[0] : null, x = r && extOf({ chart: { result: [r] } }, Date.now()); if (x) out[s] = x; }
  }));
  const big = Object.keys(out).filter((s) => Math.abs(out[s].changePercent) > 4), until = Date.now() + 2500;
  await pooled(big, 6, async (s) => { const ms = until - Date.now(), x = ms > 0 ? await soon(extQuote(s).catch(() => null), ms) : null; if (x) out[s] = x; else delete out[s]; });
  return out;
}
let popCache = null, popAt = 0;
async function popularRanking() {
  if (popCache && Date.now() - popAt < 30000) return popCache; // 30초 캐시(폴링 부하 방지)
  const out = [];
  for (let i = 0; i < POPULAR.length; i += 8) {
    const chunk = POPULAR.slice(i, i + 8);
    const res = await Promise.all(chunk.map(async ([s, name]) => {
      const m = await yahooMeta(s);
      return m ? { symbol: s, name, price: m.price, changePercent: m.changePercent, volume: m.volume } : { symbol: s, name, price: null, changePercent: null, volume: null };
    }));
    out.push(...res);
  }
  const rows = out.filter((x) => x.volume != null).sort((a, b) => b.volume - a.volume);
  if (rows.length) { popCache = rows; popAt = Date.now(); }
  return rows;
}

async function sparkChunked(symbols) {
  const out = {};
  for (let i = 0; i < symbols.length; i += 40) {
    const part = await yahooSpark(symbols.slice(i, i + 40));
    Object.assign(out, part);
  }
  return out;
}

async function heatList(list) { // [sym,name] → Yahoo spark 배치
  const sparks = await yahooSpark(list.map((x) => x[0]));
  return list.map(([s, name]) => ({ symbol: s, name, price: sparks[s]?.price ?? null, changePercent: sparks[s]?.changePercent ?? null, spark: sparks[s]?.spark || [] }));
}

// ── 이번 주·다음 주 미국 기업 실적 발표 일정 (/earnings) ──
// Finnhub 실적 캘린더 → 우리 종목 페이지가 있는 종목 + 매출 큰 주요 기업만. 발표 후엔 실제 EPS·서프라이즈 표시.
let _tkNames = null;
async function stockNames() {
  if (_tkNames) return _tkNames;
  const { readdir, readFile } = await import("node:fs/promises");
  const out = { ko: {}, en: {} };
  for (const lang of ["ko", "en"]) {
    let dir = new URL(`../stock-tpl/${lang}/`, import.meta.url), files = [];
    try { files = await readdir(dir); } catch { try { dir = `${process.cwd()}/stock-tpl/${lang}/`; files = await readdir(dir); } catch { files = []; } }
    await Promise.all(files.filter((f) => f.endsWith(".html")).map(async (f) => {
      try { const s = await readFile(typeof dir === "string" ? dir + f : new URL(f, dir), "utf8"); const n = (s.match(/<h1>([^<]+?)\s*<span/) || [])[1]; if (n) out[lang][f.slice(0, -5).toUpperCase()] = n.trim().replace(/&amp;/g, "&"); } catch { /* skip */ }
    }));
  }
  if (Object.keys(out.ko).length) _tkNames = out;
  return out;
}

export { extOf, extQuote, extQuotes, CRYPTO, IDX, MOVERS, SECTORS, chartEvents, earnBook, fillDaily, filingEvents, getCandles, getFilings, heatList, popularRanking, spacexStats, stockNames };
