// 52주 고저·펀더멘털·스크리너·ETF 표 (api/finance.js에서 분리)
import { yahooJson, yahooSpark } from "./_fin_core.js";
import { usd2 } from "./_fin_official.js";
import { escH, relShell } from "./_fin_html.js";
import { stockNames } from "./_fin_market.js";
import { CMP_PAIRS } from "./_fin_compare.js";
import { SNAP_TOK, SNAP_URL, etDayOf, pooled, prevTradeDay, snapCmd } from "./_fin_recap.js";
import { divYields } from "./_fin_calendar.js";
import { valuation } from "./_metrics.js";

// ── 52주 신고가·신저가 (/52-week-highs): 종목 페이지가 있는 종목의 1년 일봉으로 계산 ──
let _hlCache = null, _hlTs = 0;
async function hl52One(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], q = r?.indicators?.quote?.[0] || {};
  const rows = []; for (let i = 0; i < ts.length; i++) { const c = q.close?.[i]; if (typeof c === "number" && isFinite(c)) rows.push({ t: ts[i], c, h: q.high?.[i] ?? c, l: q.low?.[i] ?? c }); }
  if (rows.length < 120) return null; // 상장 1년 미만 등은 제외
  // Yahoo가 최근 거래일 종가를 비워 두면(2026-12-22 전 종목) 이틀치 등락이 '전일 대비'로 나옴
  // → 시세가 찍힌 날을 기준으로 바로 앞 거래일 종가를 찾고, 없으면 gap으로 알려 당일 시세의 전일 종가로 채움
  const m = r.meta || {}, pDay = etDayOf((m.regularMarketTime || rows[rows.length - 1].t) * 1000);
  if (etDayOf(rows[rows.length - 1].t * 1000) < pDay && m.regularMarketPrice > 0) rows.push({ t: m.regularMarketTime, c: m.regularMarketPrice, h: m.regularMarketDayHigh ?? m.regularMarketPrice, l: m.regularMarketDayLow ?? m.regularMarketPrice });
  const last = rows[rows.length - 1], prev = rows.slice(0, -1), prevC = prev[prev.length - 1].c, gap = etDayOf(prev[prev.length - 1].t * 1000) !== prevTradeDay(etDayOf(last.t * 1000));
  const prevHi = Math.max(...prev.map((x) => x.h)), prevLo = Math.min(...prev.map((x) => x.l));
  const price = r.meta?.regularMarketPrice ?? last.c, hi = Math.max(prevHi, last.h), lo = Math.min(prevLo, last.l);
  return { r1y: ((price - rows[0].c) / rows[0].c) * 100, price, cp: gap ? null : ((price - prevC) / prevC) * 100, gap, hi, lo, offHi: ((price - hi) / hi) * 100, offLo: ((price - lo) / lo) * 100,
    newHi: last.h >= prevHi, newLo: last.l <= prevLo, day: etDayOf(last.t * 1000) };
}
async function hl52Data() {
  if (_hlCache && Date.now() - _hlTs < 30 * 60e3) return _hlCache;
  const names = await stockNames(), tks = Object.keys(names.ko); // 레버리지·인버스 ETF는 lev 표시 (신고가 페이지에서는 뺌)
  const res = await pooled(tks, 24, (t) => hl52One(t));
  const hole = tks.filter((t, i) => res[i] && res[i].gap);
  if (hole.length) { const sp = await yahooSpark(hole.map((t) => t.replace(".", "-"))).catch(() => ({})); tks.forEach((t, i) => { const v = res[i] && res[i].gap && sp[t.replace(".", "-")]; if (v && v.changePercent != null) res[i].cp = v.changePercent; }); }
  const rows = tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, lev: /\d배|인버스|레버리지/.test(names.ko[t]), ...res[i] })).filter((x) => x.price);
  const out = { rows, at: Date.now() };
  if (rows.length >= 50) { _hlCache = out; _hlTs = Date.now(); }
  return out;
}
async function hl52Page(en) {
  const d = await hl52Data(), R = d.rows.filter((x) => !x.lev), L = en ? "/en" : "";
  const day = R.reduce((m, x) => (x.day > m ? x.day : m), "");
  const sgn = (v, g = 1) => v == null ? "–" : (v >= 0 ? "+" : "") + v.toFixed(g) + "%", cls = (v) => v == null ? "" : (v >= 0 ? "up" : "dn");
  const nm = (x) => (en ? x.en : x.ko);
  const nH = R.filter((x) => x.newHi && x.day === day).sort((a, b) => b.cp - a.cp), nL = R.filter((x) => x.newLo && x.day === day).sort((a, b) => a.cp - b.cp);
  const nearH = R.filter((x) => !(x.newHi && x.day === day) && x.offHi >= -3).sort((a, b) => b.offHi - a.offHi);
  const nearL = R.filter((x) => !(x.newLo && x.day === day) && x.offLo <= 5).sort((a, b) => a.offLo - b.offLo);
  const farH = [...R].sort((a, b) => a.offHi - b.offHi).slice(0, 15);
  const dayL = day ? (en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(new Date(day + "T12:00:00Z")) : new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(new Date(day + "T12:00:00Z"))) : "";
  const S = [];
  S.push(en ? `As of ${dayL}, ${nH.length} of the ${R.length} US stocks and ETFs we track hit a new 52-week high and ${nL.length} hit a new 52-week low.` : `${dayL} 기준 ASTRO IRON 종목 ${R.length}개 중 ${nH.length}개가 52주 신고가, ${nL.length}개가 52주 신저가를 새로 기록했습니다.`);
  if (nearH.length) S.push(en ? `${nearH.length} more are within 3% of their 52-week high.` : `52주 최고가와 3% 이내로 가까운 종목은 ${nearH.length}개입니다.`);
  if (farH.length) S.push(en ? `${farH[0].en} is furthest below its high (${sgn(farH[0].offHi)}).` : `52주 최고가보다 가장 많이 내려와 있는 종목은 ${farH[0].ko}(${sgn(farH[0].offHi)})입니다.`);
  const link = (x) => `<a href="${L}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta">${x.sym}</span>`;
  const table = (list, mode) => `<table class="wt"><tr><th>${en ? "Stock" : "종목"}</th><th>${en ? "Price" : "현재가"}</th><th>${en ? "Day" : "전일 대비"}</th><th>${mode === "lo" ? (en ? "vs. 52w low" : "52주 최저가 대비") : (en ? "vs. 52w high" : "52주 최고가 대비")}</th></tr>`
    + list.map((x) => `<tr><td>${link(x)}</td><td>${usd2(x.price)}</td><td class="${cls(x.cp)}">${sgn(x.cp, 2)}</td><td>${mode === "lo" ? sgn(x.offLo) + `<div class="meta">${en ? "Low" : "최저"} ${usd2(x.lo)}</div>` : sgn(x.offHi) + `<div class="meta">${en ? "High" : "최고"} ${usd2(x.hi)}</div>`}</td></tr>`).join("") + `</table>`;
  const none = `<p class="note">${en ? "None today." : "오늘은 없습니다."}</p>`;
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}.wt td:first-child,.wt th:first-child{text-align:left}.wt .meta{font-size:11.5px}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}</style>`;
  if (!R.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  else {
    body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
    body += `<h2>${en ? "New 52-week highs" : "52주 신고가 경신"} (${nH.length})</h2>` + (nH.length ? table(nH, "hi") : none);
    if (nearH.length) body += `<h2>${en ? "Near 52-week highs (within 3%)" : "52주 신고가 근접 (3% 이내)"}</h2>` + table(nearH.slice(0, 20), "hi");
    body += `<h2>${en ? "New 52-week lows" : "52주 신저가 경신"} (${nL.length})</h2>` + (nL.length ? table(nL, "lo") : none);
    if (nearL.length) body += `<h2>${en ? "Near 52-week lows (within 5%)" : "52주 신저가 근접 (5% 이내)"}</h2>` + table(nearL.slice(0, 20), "lo");
    body += `<h2>${en ? "Furthest below 52-week high" : "52주 최고가 대비 많이 내린 종목"}</h2>` + table(farH, "hi");
  }
  const faq = en ? [["What is a 52-week high?", "The highest price a stock traded at over the past year (about 252 trading days). A new 52-week high means today's high went above every price of the previous year."], ["How is this list built?", "From daily price data for the US stocks and ETFs with ASTRO IRON stock pages (leveraged and inverse ETFs excluded). It refreshes about every 30 minutes and may be delayed."]]
    : [["52주 신고가란?", "최근 1년(약 252거래일) 동안 가장 높은 가격입니다. 신고가 경신은 오늘 고가가 지난 1년의 모든 가격보다 높아졌다는 뜻입니다."], ["이 목록은 어떻게 만드나요?", "ASTRO IRON 종목 페이지가 있는 미국 주식·ETF의 일봉 데이터로 계산합니다(레버리지·인버스 ETF 제외). 약 30분마다 갱신되며 지연될 수 있습니다."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${L}/daily">${en ? "Daily market close recap" : "미국 증시 마감 정리"}</a><a href="${L}/weekly">${en ? "Weekly recap" : "주간 정리"}</a><a href="${L}/dividends">${en ? "Dividend calendar" : "배당 일정"}</a><a href="${L}/compare">${en ? "Stock comparisons" : "종목 비교"}</a></div>`;
  const base = "https://astroiron.com", k = "52-week-highs", url = `${base}${en ? "/en/" : "/"}${k}`;
  const title = (en ? `52-Week Highs & Lows Today — US Stocks${dayL ? " (" + dayL + ")" : ""}` : `미국 주식 52주 신고가·신저가 종목${dayL ? " (" + dayL + ")" : ""}`) + " | ASTRO IRON";
  const desc = S.join(" ").slice(0, 158);
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "52-week highs & lows" : "52주 신고가·신저가", item: url }] },
  ];
  const html = relShell({ en, k, title, desc, url, ld,
    kw: en ? "52 week high stocks,52 week low stocks,new 52 week highs today,stocks near 52 week high" : "52주 신고가,52주 신저가,미국주식 신고가,신고가 종목,신저가 종목,미국 주식 52주 최고가",
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? "52-week highs & lows" : "52주 신고가·신저가",
    h1: en ? "US Stocks at 52-Week Highs & Lows" : "미국 주식 52주 신고가·신저가",
    lead: en ? "Stocks and ETFs that set new 52-week highs or lows today, plus those close to them. Updated automatically from market data." : "오늘 52주 신고가·신저가를 새로 쓴 미국 주식·ETF와, 신고가·신저가에 가까운 종목을 시장 데이터로 자동 정리했습니다.",
    body, disc: en ? "Not investment advice. Based on daily highs and lows over the past year; data may be delayed." : "투자 권유가 아닙니다. 최근 1년 일봉의 고가·저가 기준이며, 데이터는 지연될 수 있습니다." });
  return { ttl: R.length >= 50 ? 1800 : 300, html };
}
// ── Yahoo 상세 데이터(quoteSummary): 시가총액(달러)·PER·배당·섹터, ETF 총보수·운용자산·보유 종목 ──
const YUA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" };
let _yCrumb = null, _yCrumbT = 0, _yCrumbP = null;
function yCrumb(force) {
  if (!force && _yCrumb && Date.now() - _yCrumbT < 6 * 3600e3) return Promise.resolve(_yCrumb);
  if (_yCrumbP) return _yCrumbP;
  _yCrumbP = (async () => {
    const r1 = await fetch("https://fc.yahoo.com", { headers: YUA, redirect: "manual", signal: AbortSignal.timeout(5000) }).catch(() => null);
    const ck = r1 ? (r1.headers.getSetCookie?.() || []).map((c) => c.split(";")[0]).join("; ") : "";
    if (!ck) return null;
    const r2 = await fetch("https://query2.finance.yahoo.com/v1/test/getcrumb", { headers: { ...YUA, Cookie: ck }, signal: AbortSignal.timeout(5000) }).catch(() => null);
    const cr = r2 && r2.ok ? (await r2.text()).trim() : "";
    if (!cr || cr.length > 40 || /[<\s]/.test(cr)) return null;
    _yCrumb = { ck, cr }; _yCrumbT = Date.now(); return _yCrumb;
  })().finally(() => { _yCrumbP = null; });
  return _yCrumbP;
}
async function ySummary(sym, modules) {
  for (let i = 0; i < 2; i++) {
    const c = await yCrumb(i > 0); if (!c) return null;
    const r = await fetch("https://query2.finance.yahoo.com/v10/finance/quoteSummary/" + encodeURIComponent(sym) + "?modules=" + modules + "&crumb=" + encodeURIComponent(c.cr), { headers: { ...YUA, Cookie: c.ck }, signal: AbortSignal.timeout(6000) }).catch(() => null);
    if (r && r.ok) { const j = await r.json().catch(() => null); return j?.quoteSummary?.result?.[0] || null; }
    if (!r || (r.status !== 401 && r.status !== 403)) return null;
  }
  return null;
}
const rawN = (o) => (o && typeof o.raw === "number" && isFinite(o.raw) ? o.raw : null);
async function fundFetch(sym) {
  const r = await ySummary(sym, "price,summaryDetail,assetProfile,defaultKeyStatistics,fundProfile,topHoldings,quoteType,financialData");
  if (!r) return null;
  const sd = r.summaryDetail || {}, ap = r.assetProfile || {}, ks = r.defaultKeyStatistics || {}, fp = r.fundProfile || {}, th = r.topHoldings || {}, fe = fp.feesExpensesInvestment || {};
  const etf = (r.quoteType && r.quoteType.quoteType) === "ETF", fd = r.financialData || {}, pb = rawN(ks.priceToBook);
  return { etf, mc: rawN(sd.marketCap), pe: rawN(sd.trailingPE), eps: rawN(ks.trailingEps), px: rawN((r.price || {}).regularMarketPrice), dy: rawN(sd.dividendYield) ?? rawN(sd.yield), beta: rawN(sd.beta) ?? rawN(ks.beta3Year),
    sec: ap.sector || null, ind: ap.industry || null, er: rawN(fe.annualReportExpenseRatio) ?? rawN(fe.netExpRatio), ta: rawN(sd.totalAssets),
    cat: fp.categoryName || null, fam: fp.family || null, y3: rawN(ks.threeYearAverageReturn), y5: rawN(ks.fiveYearAverageReturn),
    // PBR: 본국 통화로 결산하는 해외 기업은 주가(달러)와 장부가의 통화가 달라 쓰지 않음. 주식 종류 차이로 0에 가깝게 나오는 값(BRK.B)도 제외
    roe: rawN(fd.returnOnEquity), nm: rawN(fd.profitMargins), rg: rawN(fd.revenueGrowth), pb: fd.financialCurrency === "USD" && pb > 0.05 ? pb : null,
    hold: etf ? (th.holdings || []).slice(0, 10).map((h) => [String(h.symbol || ""), String(h.holdingName || ""), rawN(h.holdingPercent)]) : [], t: Date.now() };
}
// 종목별 상세 데이터는 Redis에 한 덩어리로 저장 (주식 1일, ETF 3일마다 새로 받음)
let _fund = null, _fundT = 0;
async function fundMap() {
  if (_fund && Date.now() - _fundT < 10 * 60e3) return _fund;
  let m = null;
  if (SNAP_URL && SNAP_TOK) { try { const v = await snapCmd(["GET", "fund:v1"], 2000); if (v) m = JSON.parse(v); } catch { /* 없으면 새로 */ } }
  _fund = m || _fund || {}; _fundT = Date.now(); return _fund;
}
async function fundSave() { if (_fund && SNAP_URL && SNAP_TOK) { try { await snapCmd(["SET", "fund:v1", JSON.stringify(_fund)], 4000); } catch { /* 무시 */ } } }
const fundStale = (x) => !x || x.px === undefined || x.roe === undefined || Date.now() - x.t > (x.etf ? 3 : 1) * 86400e3;
const FUND_WAIT = 2500, FUND_WAIT_NEW = 9000;
async function fundAll(syms, maxFetch) {
  const m = await fundMap();
  // 없는 종목 먼저, 그다음 오래된 순서
  const need = syms.filter((s) => fundStale(m[s])).sort((a, b) => (m[a] ? m[a].t : 0) - (m[b] ? m[b].t : 0)).slice(0, maxFetch);
  if (need.length) {
    // 이전 값이 있으면 그대로 보여주고 갱신은 정해진 시간만큼만(방문자가 10초 넘게 기다리던 문제). 남은 종목은 다음 요청에서 이어서 갱신
    const end = Date.now() + (need.filter((s) => !m[s]).length > syms.length * 0.1 ? FUND_WAIT_NEW : FUND_WAIT);
    let n = 0, tm;
    const run = pooled(need, 8, async (s) => { if (Date.now() >= end) return; const g = await fundFetch(s); if (g) { m[s] = g; n++; } });
    await Promise.race([run, new Promise((ok) => { tm = setTimeout(ok, end - Date.now()); })]);
    clearTimeout(tm);
    if (n) await fundSave();
  }
  return m;
}
async function fundOne(sym) { const m = await fundAll([sym], 1); return m[sym] || null; }
// 종목 페이지가 있는 종목은 공용 저장소에서, 그 밖의 종목은 받아서 이 서버에서만 6시간 기억. 늦으면 기다리지 않음
const _fundEtc = new Map();
async function fundFor(sym, ms = 3000) {
  const get = async () => {
    if ((await stockNames()).ko[sym]) return fundOne(sym);
    const h = _fundEtc.get(sym); if (h && Date.now() - h.t < 6 * 3600e3) return h;
    const f = await fundFetch(sym); if (f) { if (_fundEtc.size > 300) _fundEtc.clear(); _fundEtc.set(sym, f); } return f;
  };
  let tm; const late = new Promise((ok) => { tm = setTimeout(ok, ms, null); });
  return Promise.race([get().catch(() => null), late]).finally(() => clearTimeout(tm));
}
const SECTOR_KO = { "Technology": "기술", "Communication Services": "커뮤니케이션", "Consumer Cyclical": "경기소비재", "Consumer Defensive": "필수소비재", "Healthcare": "헬스케어", "Financial Services": "금융", "Industrials": "산업재", "Energy": "에너지", "Utilities": "유틸리티", "Real Estate": "부동산", "Basic Materials": "소재" };
function capFmt(v, en) { // v = 달러
  if (v == null || !(v > 0)) return "–";
  if (en) return v >= 1e12 ? "$" + (v / 1e12).toFixed(2) + "T" : v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + "B" : "$" + Math.round(v / 1e6) + "M";
  return v >= 1e12 ? (v / 1e12).toFixed(2) + "조 달러" : v >= 1e8 ? Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러" : Math.round(v / 1e6) + "백만 달러";
}
const pctF = (v, sign, dg = 1) => (v == null || !isFinite(v) ? "–" : (sign && v > 0 ? "+" : "") + v.toFixed(dg) + "%");
const SCR_CSS = '<style>.more{margin:0 0 10px}.more>summary{cursor:pointer;font-weight:700;font-size:13.5px;padding:8px 0}.cols>div{display:flex;flex-wrap:wrap;gap:4px 14px}.cols label{display:inline-flex;align-items:center;gap:6px;min-height:36px;font-size:13.5px}.tb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}.tb form{display:flex;gap:6px;flex:1 1 220px;max-width:340px}.tb input{flex:1;min-width:0;height:40px;border:1px solid var(--line-d);border-radius:10px;padding:0 12px;background:var(--card);color:var(--ink);font:500 13.5px var(--font)}.tb button,.cmpb{height:40px;padding:0 14px;border:1px solid var(--line-d);border-radius:10px;background:var(--card);color:var(--ink);font:700 13px var(--font);cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}.cmpb{background:var(--accent);border-color:var(--accent);color:#fff}.cmpb[hidden]{display:none}.sv{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.sv span{display:inline-flex;border:1px solid var(--line-d);border-radius:999px;overflow:hidden}.sv button{border:0;background:var(--soft);color:var(--ink);font:700 13px var(--font);min-height:36px;padding:0 10px 0 13px;cursor:pointer}.sv button[data-x]{padding:0 12px 0 4px;color:var(--sub)}.st td a{display:inline-block;min-width:24px;line-height:24px}.ra{width:32px;height:32px;border:0;background:none;color:var(--sub);font-size:15px;cursor:pointer;vertical-align:middle}.ra[aria-pressed=true]{color:var(--accent)}</style>';
// 표 정렬·필터 (종목 찾기·ETF 페이지 공용). 데이터는 <script type="application/json" id="tbl-data">
const TBL_CSS = '<style>.flt{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}.flt select,.flt input{height:36px;border:1px solid var(--line-d);border-radius:10px;padding:0 10px;font:600 13.5px var(--font);background:var(--card);color:var(--ink)}.flt input{flex:1 1 160px;min-width:0}.pre{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.pre button{border:1px solid var(--line);background:var(--soft);color:var(--ink);font:700 13px var(--font);padding:7px 12px;border-radius:999px;cursor:pointer}.pre button.on,.pre button:hover{border-color:var(--accent);color:var(--accent)}.cnt{font-size:13px;color:var(--faint);margin:0 0 6px}.tw{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--card)}.st{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:13.5px;white-space:nowrap}.st th,.st td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:right}.st th{position:sticky;top:0;background:var(--soft);font-size:12.5px;color:var(--sub);cursor:pointer;user-select:none}.st th[data-k]:hover{color:var(--accent)}.st th.on{color:var(--accent)}.st td:first-child,.st th:first-child{text-align:left;position:sticky;left:0;background:var(--card);z-index:1}.st th:first-child{background:var(--soft);z-index:2}.st td:nth-child(2),.st th:nth-child(2){text-align:left}.st .tk{font-size:11.5px;color:var(--faint);margin-left:4px}.st tr:last-child td{border-bottom:0}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}</style>';
const TBL_JS = String.raw`<script>(function(){var D=JSON.parse(document.getElementById("tbl-data").textContent),C=D.cols,R=D.rows,en=D.en,sk=D.sort,sd=-1,F={};var tb=document.querySelector(".st tbody"),cnt=document.querySelector(".cnt");
function fmt(c,v){if(v==null)return"–";if(c.f==="cap"){if(en)return v>=1e12?"$"+(v/1e12).toFixed(2)+"T":v>=1e9?"$"+(v/1e9).toFixed(1)+"B":"$"+Math.round(v/1e6)+"M";return v>=1e12?(v/1e12).toFixed(2)+"조 달러":v>=1e8?Math.round(v/1e8).toLocaleString("ko-KR")+"억 달러":Math.round(v/1e6)+"백만 달러"}if(c.f==="usd")return"$"+v.toFixed(2);if(c.f==="n2")return v.toFixed(2);if(c.f==="x")return v.toFixed(1)+(en?"x":"배");if(c.f==="pct")return v.toFixed(2)+"%";if(c.f==="chg")return(v>0?"+":"")+v.toFixed(c.d==null?1:c.d)+"%";return String(v)}
function esc(s){return String(s).replace(/[&<>]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;"}[c]})}
function ok(r){for(var k in F){var f=F[k];if(f==null||f==="")continue;var v=r[k];if(k==="q"){var q=f.toLowerCase();if((r.n+" "+r.s).toLowerCase().indexOf(q)<0)return false}else if(typeof f==="function"){if(!f(v,r))return false}else if(v!==f)return false}return true}
var hid={},T=!!D.tools,view=[];C.forEach(function(c){if(c.hide)hid[c.k]=1});
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v))}catch(e){}return null}
function arr(k){var a=ls(k);return Array.isArray(a)?a:[]}
function acts(r){if(!T)return"";var w=arr("watchlist").some(function(x){return x&&x.ticker===r.s}),c=arr("compare").indexOf(r.s)>=0;return'<button type="button" class="ra" data-w="'+r.s+'" aria-pressed="'+w+'" aria-label="'+esc(r.n).replace(/"/g,"")+(en?" watchlist":" 관심종목")+'">'+(w?"★":"☆")+'</button><button type="button" class="ra" data-c="'+r.s+'" aria-pressed="'+c+'" aria-label="'+esc(r.n).replace(/"/g,"")+(en?" compare":" 비교")+'">'+(c?"✓":"⇄")+"</button>"}
function cond(){var o={};document.querySelectorAll(".flt [data-f]").forEach(function(el){if(el.value)o[el.dataset.f]=el.value});return o}
function apply(p){document.querySelectorAll(".flt [data-f]").forEach(function(el){var v=p[el.dataset.f]||"";el.value=v;set(el.dataset.f,el.value)});var m=document.querySelector(".more");if(m&&["roe","nm","rg","pb","beta"].some(function(k){return p[k]}))m.open=true}
function draw(){var L=view=R.filter(ok).sort(function(a,b){var x=a[sk],y=b[sk];if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return typeof x==="string"?x.localeCompare(y)*sd:(x-y)*sd});
tb.innerHTML=L.map(function(r){return"<tr>"+C.map(function(c,i){var v=r[c.k];if(i===0)return'<td>'+acts(r)+'<a href="'+r.u+'">'+esc(r.n)+'</a><span class="tk">'+r.s+"</span></td>";if(hid[c.k])return"";var cl=c.f==="chg"&&v!=null?(v>=0?' class="up"':' class="dn"'):"";return"<td"+cl+">"+esc(c.f?fmt(c,v):(v==null?"–":v))+"</td>"}).join("")+"</tr>"}).join("");
cnt.textContent=(en?L.length+" of "+R.length+" shown":R.length+"개 중 "+L.length+"개");document.querySelectorAll(".st th[data-k]").forEach(function(th){th.classList.toggle("on",th.dataset.k===sk);th.hidden=!!hid[th.dataset.k];th.setAttribute("aria-sort",th.dataset.k===sk?(sd>0?"ascending":"descending"):"none")});
if(!L.length)tb.innerHTML='<tr><td colspan="'+C.length+'" style="text-align:center;padding:28px;white-space:normal">'+(en?"No stocks match. Try loosening a filter.":"조건에 맞는 종목이 없어요. 조건을 하나 풀어 보세요.")+"</td></tr>";
if(T){var q=new URLSearchParams(cond()).toString();try{history.replaceState(null,"",location.pathname+(q?"?"+q:""))}catch(e){}bar()}}
function bar(){var n=arr("compare").length,b=document.querySelector(".cmpb");if(b){b.hidden=!n;b.textContent=(en?"Compare ":"고른 종목 비교 ")+n+"/3"}}
function saved(){var box=document.querySelector(".sv");if(!box)return;box.innerHTML=arr("scrSaved").map(function(x,i){return'<span><button type="button" data-s="'+i+'">'+esc(x.n)+'</button><button type="button" data-x="'+i+'" aria-label="'+esc(x.n).replace(/"/g,"")+(en?" delete":" 삭제")+'">✕</button></span>'}).join("")}
if(T){var hc=ls("scrCols");if(hc&&typeof hc==="object")hid=hc;
document.querySelectorAll(".cols input").forEach(function(el){el.checked=!hid[el.value];el.addEventListener("change",function(){if(el.checked)delete hid[el.value];else hid[el.value]=1;ls("scrCols",hid);draw()})});
tb.addEventListener("click",function(e){var b=e.target.closest(".ra");if(!b)return;var s=b.dataset.w||b.dataset.c,r=R.filter(function(x){return x.s===s})[0],l;
if(b.dataset.w){l=arr("watchlist");var has=l.some(function(x){return x&&x.ticker===s});ls("watchlist",has?l.filter(function(x){return x.ticker!==s}):l.concat({ticker:s,name:r.n}));b.textContent=has?"☆":"★";b.setAttribute("aria-pressed",!has)}
else{l=arr("compare");var i=l.indexOf(s);if(i>=0)l.splice(i,1);else if(l.length>=3){document.querySelector(".cnt").textContent=en?"You can compare up to 3 stocks.":"비교는 최대 3종목까지예요.";return}else l.push(s);ls("compare",l);b.textContent=i>=0?"⇄":"✓";b.setAttribute("aria-pressed",i<0);bar()}});
document.querySelector(".svn").addEventListener("submit",function(e){e.preventDefault();var el=this.querySelector("input"),n=el.value.trim().slice(0,20),l=arr("scrSaved");if(!n||!Object.keys(cond()).length){cnt.textContent=en?"Set at least one filter and a name first.":"조건을 하나 이상 고르고 이름을 적어 주세요.";return}l=l.filter(function(x){return x.n!==n});l.push({n:n,p:cond(),k:sk,d:sd});ls("scrSaved",l.slice(-12));el.value="";saved()});
document.querySelector(".sv").addEventListener("click",function(e){var b=e.target.closest("button"),l=arr("scrSaved");if(!b)return;if(b.dataset.x){l.splice(+b.dataset.x,1);ls("scrSaved",l);saved()}else{var x=l[+b.dataset.s];if(x){document.querySelectorAll(".pre button").forEach(function(z){z.classList.remove("on")});apply(x.p||{});sk=x.k||sk;sd=x.d||-1;draw()}}});
document.querySelector(".csv").addEventListener("click",function(){var cs=C.filter(function(c){return!hid[c.k]}),q=function(v){return'"'+String(v==null?"":v).replace(/"/g,'""')+'"'},h=[].slice.call(document.querySelectorAll(".st th")).filter(function(t){return!t.hidden}).map(function(t){return q(t.textContent)});h.splice(1,0,q(en?"Ticker":"티커"));
var t=[h.join(",")].concat(view.map(function(r){var o=cs.map(function(c){var v=r[c.k];return q(c.f==="cap"&&v!=null?Math.round(v):v)});o.splice(1,0,q(r.s));return o.join(",")})).join("\r\n"),a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"}));a.download="astroiron-screener.csv";a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},1000)});
document.querySelector(".rst").addEventListener("click",function(){document.querySelectorAll(".pre button").forEach(function(z){z.classList.remove("on")});apply({});draw()});saved()}
document.querySelectorAll(".st th[data-k]").forEach(function(th){th.addEventListener("click",function(){var k=th.dataset.k;if(sk===k)sd=-sd;else{sk=k;sd=(th.dataset.asc?1:-1)}draw()})});
document.querySelectorAll(".flt [data-f]").forEach(function(el){el.addEventListener("input",function(){set(el.dataset.f,el.value);draw()})});
function set(k,v){var spec=(D.filters||{})[k];if(spec&&v!==""){var p=v.split(":"),op=p[0],n=parseFloat(p[1]);F[k]=op===">="?function(x){return x!=null&&x>=n}:op==="<="?function(x){return x!=null&&x>0&&x<=n}:op===">"?function(x){return x!=null&&x>n}:op==="<"?function(x){return x!=null&&x<n}:p[0]}else F[k]=v}
document.querySelectorAll(".pre button").forEach(function(b){b.addEventListener("click",function(){var on=!b.classList.contains("on");document.querySelectorAll(".pre button").forEach(function(x){x.classList.remove("on")});document.querySelectorAll(".flt [data-f]").forEach(function(el){el.value="";F[el.dataset.f]=""});if(on){b.classList.add("on");var p=JSON.parse(b.dataset.p);for(var k in p){var el=document.querySelector('.flt [data-f="'+k+'"]');if(el)el.value=p[k];set(k,p[k])}if(b.dataset.sort){sk=b.dataset.sort;sd=b.dataset.asc?1:-1}}draw()})});
try{new URLSearchParams(location.search).forEach(function(v,k){var el=document.querySelector('.flt [data-f="'+k+'"]');if(el){el.value=v;if(el.value===v){set(k,v);var m=el.closest("details");if(m)m.open=true}}})}catch(e){}
draw();
})();</script>`;
function tblHtml(cols, rows, en, sortKey, tools) { // 서버에서 미리 그린 표 (검색 로봇·JS 꺼진 환경용) + 데이터
  const L = [...rows].sort((a, b) => (b[sortKey] ?? -Infinity) - (a[sortKey] ?? -Infinity));
  const td = (c, r) => { const v = r[c.k]; if (!c.f) return escH(v == null ? "–" : String(v));
    return escH(c.f === "cap" ? capFmt(v, en) : c.f === "usd" ? (v == null ? "–" : usd2(v)) : c.f === "n2" ? (v == null ? "–" : v.toFixed(2)) : c.f === "x" ? (v == null ? "–" : v.toFixed(1) + (en ? "x" : "배")) : c.f === "pct" ? (v == null ? "–" : v.toFixed(2) + "%") : pctF(v, true, c.d == null ? 1 : c.d)); };
  return '<div class="tw"><table class="st"><thead><tr>' + cols.map((c, i) => "<th" + (i ? ' data-k="' + c.k + '"' + (c.asc ? ' data-asc="1"' : "") + (c.hide ? " hidden" : "") : "") + ">" + escH(c.h) + "</th>").join("") + "</tr></thead><tbody>"
    + L.map((r) => "<tr>" + cols.map((c, i) => i === 0 ? '<td><a href="' + r.u + '">' + escH(r.n) + '</a><span class="tk">' + r.s + "</span></td>" : "<td" + (c.hide ? " hidden" : "") + (c.f === "chg" && r[c.k] != null ? (r[c.k] >= 0 ? ' class="up"' : ' class="dn"') : "") + ">" + td(c, r) + "</td>").join("") + "</tr>").join("")
    + "</tbody></table></div>"
    + '<script type="application/json" id="tbl-data">' + JSON.stringify({ cols: cols.map(({ k, f, d, hide }) => ({ k, f, d, hide })), rows, en, tools: tools ? 1 : 0, sort: sortKey, filters: { roe: 1, nm: 1, rg: 1, pb: 1, beta: 1, mc: 1, pe: 1, dy: 1, off: 1, er: 1, ta: 1 } }).replace(/</g, "\\u003c") + "</script>" + TBL_JS;
}
// ── 종목 찾기 (/screener) ──
async function screenerPage(en) {
  const P = (v) => (v == null ? null : +(v * 100).toFixed(1)); // 0.153 → 15.3(%)
  const names = await stockNames();
  const [d, fm, dy] = await Promise.all([hl52Data(), fundAll(Object.keys(names.ko), 60), divYields()]);
  const L = en ? "/en" : "";
  const rows = d.rows.map((x) => { const f = fm[x.sym] || {}, v = valuation(fm[x.sym], x.price) || {}, etf = f.etf || /ETF|Trust|Fund/.test(names.en[x.sym] || "") || x.lev;
    const sec = etf ? (en ? "ETF" : "ETF") : f.sec ? (en ? f.sec : SECTOR_KO[f.sec] || f.sec) : "–";
    return { s: x.sym, n: en ? x.en : x.ko, u: L + "/stocks/" + x.sym.toLowerCase() + ".html", t: etf ? "etf" : "stock", sec, p: x.price, cp: x.cp != null ? +x.cp.toFixed(2) : null,
      mc: etf ? (f.ta || null) : v.cap || null, pe: v.per ? +v.per.toFixed(1) : null, dy: dy[x.sym] ? +dy[x.sym].toFixed(2) : null, r1: x.r1y != null ? +x.r1y.toFixed(1) : null, off: x.offHi != null ? +x.offHi.toFixed(1) : null,
      ...(etf ? {} : { roe: P(f.roe), nm: P(f.nm), rg: P(f.rg), pb: f.pb != null ? +f.pb.toFixed(1) : null }), beta: f.beta != null ? +f.beta.toFixed(2) : null }; });
  const secs = [...new Set(rows.filter((r) => r.t === "stock" && r.sec !== "–").map((r) => r.sec))].sort();
  const cols = [{ k: "n", h: en ? "Stock" : "종목" }, { k: "sec", h: en ? "Sector" : "섹터", asc: 1 }, { k: "p", h: en ? "Price" : "현재가", f: "usd" }, { k: "cp", h: en ? "Day" : "전일 대비", f: "chg", d: 2 },
    { k: "mc", h: en ? "Market cap*" : "시가총액*", f: "cap" }, { k: "pe", h: "PER", f: "x", asc: 1 }, { k: "dy", h: en ? "Div. yield" : "배당수익률", f: "pct" }, { k: "r1", h: en ? "1Y return" : "1년 수익률", f: "chg" }, { k: "off", h: en ? "vs 52w high" : "52주 고점 대비", f: "chg" },
    { k: "roe", h: "ROE", f: "chg", hide: 1 }, { k: "nm", h: en ? "Net margin" : "순이익률", f: "chg", hide: 1 }, { k: "rg", h: en ? "Revenue growth" : "매출 성장률", f: "chg", hide: 1 }, { k: "pb", h: "PBR", f: "x", asc: 1, hide: 1 }, { k: "beta", h: en ? "Beta" : "베타", f: "n2", asc: 1, hide: 1 }];
  const opt = (k, list) => '<select data-f="' + k + '" aria-label="' + k + '">' + list.map(([v, t]) => '<option value="' + escH(v) + '">' + escH(t) + "</option>").join("") + "</select>";
  const flt = '<div class="flt"><input data-f="q" type="search" aria-label="' + (en ? "Filter" : "거르기") + '" placeholder="' + (en ? "Filter by name or ticker" : "이름·티커로 거르기") + '">'
    + opt("t", [["", en ? "Stocks & ETFs" : "주식·ETF 전체"], ["stock", en ? "Stocks only" : "주식만"], ["etf", en ? "ETFs only" : "ETF만"]])
    + opt("sec", [["", en ? "All sectors" : "모든 섹터"], ...secs.map((s) => [s, s])])
    + opt("mc", [["", en ? "Any size" : "시가총액 전체"], [">=:1e12", en ? "$1T+" : "1조 달러 이상"], [">=:1e11", en ? "$100B+" : "1,000억 달러 이상"], [">=:1e10", en ? "$10B+" : "100억 달러 이상"], ["<:1e10", en ? "Under $10B" : "100억 달러 미만"]])
    + opt("pe", [["", en ? "Any P/E" : "PER 전체"], ["<=:15", en ? "P/E ≤ 15" : "PER 15배 이하"], ["<=:25", en ? "P/E ≤ 25" : "PER 25배 이하"], ["<=:40", en ? "P/E ≤ 40" : "PER 40배 이하"]])
    + opt("dy", [["", en ? "Any yield" : "배당 전체"], [">=:1", en ? "Yield ≥ 1%" : "배당 1% 이상"], [">=:2", en ? "Yield ≥ 2%" : "배당 2% 이상"], [">=:3", en ? "Yield ≥ 3%" : "배당 3% 이상"], [">=:5", en ? "Yield ≥ 5%" : "배당 5% 이상"]])
    + opt("off", [["", en ? "Any vs high" : "고점 대비 전체"], [">=:-3", en ? "Within 3% of high" : "신고가 3% 이내"], ["<=:-20", en ? "20%+ below high" : "고점 대비 20% 이상 하락"], ["<=:-40", en ? "40%+ below high" : "고점 대비 40% 이상 하락"]]) + "</div>"
    + '<details class="more"><summary>' + (en ? "Fundamentals: ROE, margin, growth, P/B, beta" : "재무 조건 더 보기 · ROE·순이익률·성장률·PBR·베타") + '</summary><div class="flt">'
    + opt("roe", [["", en ? "Any ROE" : "ROE 전체"], [">=:10", "ROE 10%+"], [">=:20", "ROE 20%+"], ["<:0", en ? "Negative ROE" : "ROE 마이너스"]])
    + opt("nm", [["", en ? "Any net margin" : "순이익률 전체"], [">=:10", en ? "Net margin 10%+" : "순이익률 10% 이상"], [">=:20", en ? "Net margin 20%+" : "순이익률 20% 이상"], ["<:0", en ? "Loss-making" : "적자"]])
    + opt("rg", [["", en ? "Any revenue growth" : "매출 성장률 전체"], [">=:10", en ? "Revenue +10%" : "매출 10% 이상 증가"], [">=:25", en ? "Revenue +25%" : "매출 25% 이상 증가"], ["<:0", en ? "Revenue falling" : "매출 감소"]])
    + opt("pb", [["", en ? "Any P/B" : "PBR 전체"], ["<=:1", en ? "P/B ≤ 1" : "PBR 1배 이하"], ["<=:3", en ? "P/B ≤ 3" : "PBR 3배 이하"]])
    + opt("beta", [["", en ? "Any beta" : "베타 전체"], ["<:0.8", en ? "Beta < 0.8 (steadier)" : "베타 0.8 미만(덜 출렁)"], [">:1.5", en ? "Beta > 1.5 (swingier)" : "베타 1.5 초과(더 출렁)"]]) + "</div></details>";
  const bar = '<details class="more cols"><summary>' + (en ? "Choose columns" : "표에 보일 항목 고르기") + "</summary><div>" + cols.slice(1).map((c) => '<label><input type="checkbox" value="' + c.k + '"' + (c.hide ? "" : " checked") + ">" + escH(c.h) + "</label>").join("") + "</div></details>"
    + '<div class="tb"><form class="svn"><input maxlength="20" aria-label="' + (en ? "Name for these filters" : "저장할 조건 이름") + '" placeholder="' + (en ? "Name these filters" : "이 조건 이름") + '"><button>' + (en ? "Save" : "조건 저장") + '</button></form><button type="button" class="rst">' + (en ? "Reset" : "초기화") + '</button><button type="button" class="csv">CSV</button><a class="cmpb" href="' + (en ? "/en/" : "/") + '#compare" hidden></a></div><div class="sv"></div>';
  const pre = [[en ? "Dividend stocks" : "배당주", { t: "stock", dy: ">=:3" }, "dy"], [en ? "Low P/E large caps" : "저PER 대형주", { t: "stock", mc: ">=:1e11", pe: "<=:15" }, "pe", 1], [en ? "Near 52w highs" : "신고가 근접", { off: ">=:-3" }, "off"], [en ? "Beaten down" : "고점 대비 급락", { t: "stock", off: "<=:-40" }, "off", 1], [en ? "Mega caps" : "초대형주", { mc: ">=:1e12" }, "mc"], [en ? "High-yield ETFs" : "고배당 ETF", { t: "etf", dy: ">=:3" }, "dy"]];
  const preH = '<div class="pre">' + pre.map(([t, p, s, asc]) => "<button type=\"button\" data-p='" + JSON.stringify(p) + "' data-sort=\"" + s + '"' + (asc ? ' data-asc="1"' : "") + ">" + escH(t) + "</button>").join("") + "</div>";
  const nFund = rows.filter((r) => r.mc != null).length;
  let body = TBL_CSS + SCR_CSS + preH + flt + bar + '<p class="cnt" role="status"></p>' + tblHtml(cols, rows, en, "mc", true);
  body += '<p class="note">' + (en ? "*For ETFs the market-cap column shows assets under management. Prices may be delayed; P/E is price divided by trailing 12-month EPS, and yield is dividends actually paid over the last 365 days divided by price. ROE, net margin and revenue growth (latest quarter vs a year earlier) come from company financials via Yahoo Finance; P/B is left blank for companies that report in another currency. Filters skip stocks with no value. Fundamentals refresh daily (" + nFund + " of " + rows.length + " loaded)." : "*ETF는 시가총액 칸에 운용자산(AUM)을 표시합니다. 시세는 지연될 수 있고, PER은 주가를 최근 12개월 EPS로, 배당수익률은 최근 365일 실제 배당금을 주가로 나눈 값입니다. ROE·순이익률·매출 성장률(최근 분기, 1년 전 대비)은 Yahoo Finance의 회사 재무 값이고, 다른 통화로 결산하는 해외 기업의 PBR은 비워 둡니다. 값이 없는 종목은 그 조건에서 빠집니다. 재무 데이터는 하루 한 번 갱신됩니다(" + rows.length + "개 중 " + nFund + "개 불러옴).") + "</p>";
  const faq = en ? [["How do I use the screener?", "Pick a preset or combine the filters — type, sector, market cap, P/E, dividend yield and distance from the 52-week high — then click a column header to sort."], ["Where does the data come from?", "Prices and 52-week ranges come from daily price data; market cap, P/E, dividend yield and sector come from Yahoo Finance and refresh daily. See our data sources page for details."], ["Is this a list of recommended stocks?", "No. The screener only filters public data. It is not investment advice."]]
    : [["종목 찾기는 어떻게 쓰나요?", "추천 조건 버튼을 누르거나 유형·섹터·시가총액·PER·배당수익률·52주 고점 대비 조건을 조합한 뒤, 표의 머리글을 눌러 정렬하면 됩니다."], ["데이터는 어디서 오나요?", "현재가와 52주 범위는 일봉 시세로 계산하고, 시가총액·PER·배당수익률·섹터는 Yahoo Finance 데이터를 하루 한 번 갱신합니다. 자세한 내용은 데이터 출처 페이지에 있습니다."], ["추천 종목 목록인가요?", "아닙니다. 공개 데이터를 조건으로 거르는 도구일 뿐이며 투자 권유가 아닙니다."]];
  body += "<h2>" + (en ? "FAQ" : "자주 묻는 질문") + "</h2>" + faq.map(([q, a]) => "<details><summary>" + escH(q) + "</summary><p>" + escH(a) + "</p></details>").join("");
  body += '<div class="rel"><div class="rt">' + (en ? "Related" : "함께 보기") + '</div><a href="' + L + '/etf">' + (en ? "Compare ETFs: fees, assets & yield" : "ETF 비교: 총보수·운용자산·배당") + '</a><a href="' + L + '/52-week-highs">' + (en ? "52-week highs & lows" : "52주 신고가·신저가") + '</a><a href="' + L + '/dividends">' + (en ? "Dividend calendar" : "배당 일정") + '</a><a href="' + L + '/compare">' + (en ? "Stock comparisons" : "종목 비교") + "</a></div>";
  const base = "https://astroiron.com", k = "screener", url = base + (en ? "/en/" : "/") + k;
  const title = en ? "US Stock Screener — Filter by P/E, Dividend Yield & Market Cap | ASTRO IRON" : "미국 주식 종목 찾기(스크리너) · PER·배당·시가총액으로 거르기 | ASTRO IRON";
  const desc = en ? "Free US stock screener for " + rows.length + " stocks and ETFs: filter by sector, market cap, P/E, dividend yield and distance from the 52-week high, then sort." : "미국 주식·ETF " + rows.length + "개를 섹터·시가총액·PER·배당수익률·52주 고점 대비로 걸러 보는 무료 종목 찾기(스크리너)입니다. 배당주·저PER·신고가 근접 조건을 바로 쓸 수 있습니다.";
  const ld = [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Stock screener" : "종목 찾기", item: url }] }];
  const html = relShell({ en, k, title, desc, url, ld, ogImage: base + "/img/og/screener" + (en ? "-en" : "") + ".png", kw: en ? "stock screener,free stock screener,dividend stock screener,low pe stocks,us stock screener" : "주식 스크리너,미국 주식 스크리너,종목 찾기,배당주 찾기,저PER 종목,미국 배당주",
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? "Stock screener" : "종목 찾기", h1: en ? "US Stock Screener" : "미국 주식 종목 찾기",
    lead: en ? "Filter " + rows.length + " US stocks and ETFs by sector, size, valuation, dividend yield and momentum." : "미국 주식·ETF " + rows.length + "개를 섹터·규모·PER·배당·주가 위치로 걸러 보세요.",
    body, disc: en ? "Not investment advice. Data may be delayed or incomplete." : "투자 권유가 아닙니다. 데이터는 지연되거나 빠질 수 있습니다." });
  return { ttl: nFund >= rows.length * 0.9 ? 1800 : 300, html };
}
// ── ETF 비교 (/etf) ──
async function etfPage(en) {
  const [d, names] = await Promise.all([hl52Data(), stockNames()]);
  const L = en ? "/en" : "";
  const cand = d.rows.filter((x) => x.lev || /ETF|Trust|Fund/.test(names.en[x.sym] || "") || /ETF/.test(names.ko[x.sym] || ""));
  const [fm, dy] = await Promise.all([fundAll(cand.map((x) => x.sym), 60), divYields()]);
  const rows = cand.filter((x) => !fm[x.sym] || fm[x.sym].etf).map((x) => { const f = fm[x.sym] || {};
    return { s: en ? x.en : x.ko, n: x.sym, u: L + "/stocks/" + x.sym.toLowerCase() + ".html", cat: f.cat || "–", fam: f.fam || "–", er: f.er != null ? +(f.er * 100).toFixed(2) : null, ta: f.ta || null,
      dy: dy[x.sym] ? +dy[x.sym].toFixed(2) : null, r1: x.r1y != null ? +x.r1y.toFixed(1) : null, y3: f.y3 != null ? +(f.y3 * 100).toFixed(1) : null, off: x.offHi != null ? +x.offHi.toFixed(1) : null, p: x.price }; });
  const cols = [{ k: "n", h: "ETF" }, { k: "cat", h: en ? "Category" : "유형", asc: 1 }, { k: "er", h: en ? "Expense ratio" : "총보수", f: "pct", asc: 1 }, { k: "ta", h: en ? "Assets" : "운용자산", f: "cap" },
    { k: "dy", h: en ? "Yield" : "분배율", f: "pct" }, { k: "r1", h: en ? "1Y return" : "1년 수익률", f: "chg" }, { k: "y3", h: en ? "3Y avg/yr" : "3년 연평균", f: "chg" }, { k: "off", h: en ? "vs 52w high" : "52주 고점 대비", f: "chg" }];
  const cats = [...new Set(rows.map((r) => r.cat).filter((c) => c !== "–"))].sort();
  const flt = '<div class="flt"><input data-f="q" type="search" aria-label="' + (en ? "Filter" : "거르기") + '" placeholder="' + (en ? "Filter by ticker" : "티커로 거르기") + '"><select data-f="cat" aria-label="category"><option value="">' + (en ? "All categories" : "모든 유형") + "</option>" + cats.map((c) => '<option value="' + escH(c) + '">' + escH(c) + "</option>").join("") + "</select>"
    + '<select data-f="er" aria-label="fee"><option value="">' + (en ? "Any fee" : "총보수 전체") + '</option><option value="<=:0.1">' + (en ? "≤ 0.10%" : "0.10% 이하") + '</option><option value="<=:0.3">' + (en ? "≤ 0.30%" : "0.30% 이하") + "</option></select>"
    + '<select data-f="dy" aria-label="yield"><option value="">' + (en ? "Any yield" : "분배율 전체") + '</option><option value=">=:2">' + (en ? "≥ 2%" : "2% 이상") + '</option><option value=">=:4">' + (en ? "≥ 4%" : "4% 이상") + "</option></select></div>";
  const pre = [[en ? "Lowest fees" : "보수 낮은 순", {}, "er", 1], [en ? "Largest" : "규모 큰 순", {}, "ta"], [en ? "Income ETFs" : "고배당 ETF", { dy: ">=:3" }, "dy"], [en ? "Best 1-year" : "1년 수익률 순", {}, "r1"]];
  const preH = '<div class="pre">' + pre.map(([t, p, s, asc]) => "<button type=\"button\" data-p='" + JSON.stringify(p) + "' data-sort=\"" + s + '"' + (asc ? ' data-asc="1"' : "") + ">" + escH(t) + "</button>").join("") + "</div>";
  let body = TBL_CSS + preH + flt + '<p class="cnt"></p>' + tblHtml(cols, rows, en, "ta");
  body += '<p class="note">' + (en ? "Expense ratio, assets and 3-year average return come from Yahoo Finance fund data (refreshed every few days). Yield is distributions paid over the last 365 days divided by price. 1-year return and distance from high are computed from daily prices. Leveraged and inverse ETFs reset daily and can lose value quickly over long periods." : "총보수·운용자산·3년 연평균 수익률은 Yahoo Finance 펀드 데이터(며칠마다 갱신), 분배율은 최근 365일 실제 분배금을 주가로 나눈 값, 1년 수익률·고점 대비는 일봉 시세로 계산합니다. 레버리지·인버스 ETF는 매일 배율이 초기화돼 오래 들고 있으면 기초지수와 수익률이 크게 달라질 수 있습니다.") + "</p>";
  const etfPairs = (CMP_PAIRS.find((g) => g[1] === "ETFs") || [, , []])[2];
  body += "<h2>" + (en ? "Popular ETF comparisons" : "많이 찾는 ETF 비교") + '</h2><div class="pre">' + etfPairs.map((s) => '<a class="chip" href="' + L + "/compare/" + s + '">' + s.toUpperCase().replace("-VS-", " vs ") + "</a>").join("") + "</div>";
  const faq = en ? [["What is an expense ratio?", "The annual fee a fund deducts from its assets, as a percentage. A 0.03% expense ratio costs $3 a year on $10,000 invested."], ["What is the difference between yield and dividend yield?", "For ETFs we show the fund's distribution yield over the past 12 months, which can include dividends from holdings and, for covered-call funds, option income."], ["Are leveraged ETFs suitable for long-term holding?", "They target a multiple of the index's daily move, so over longer periods returns can differ widely from that multiple. Check the fund's prospectus."]]
    : [["총보수란?", "ETF가 운용자산에서 매년 떼어 가는 비용 비율입니다. 총보수 0.03%면 1,000만 원을 맡겼을 때 1년에 약 3,000원입니다."], ["분배율은 배당수익률과 같은가요?", "ETF는 최근 12개월 분배금을 가격으로 나눈 분배율을 표시합니다. 보유 종목의 배당뿐 아니라, 커버드콜 ETF는 옵션 수익도 포함될 수 있습니다."], ["레버리지 ETF를 오래 들고 있어도 되나요?", "레버리지 ETF는 하루 등락의 배수를 목표로 하기 때문에 오래 보유하면 기초지수 수익률의 배수와 크게 달라질 수 있습니다. 운용사 설명서를 꼭 확인하세요."]];
  body += "<h2>" + (en ? "FAQ" : "자주 묻는 질문") + "</h2>" + faq.map(([q, a]) => "<details><summary>" + escH(q) + "</summary><p>" + escH(a) + "</p></details>").join("");
  body += '<div class="rel"><div class="rt">' + (en ? "Related" : "함께 보기") + '</div><a href="' + L + '/screener">' + (en ? "Stock screener" : "종목 찾기") + '</a><a href="' + L + '/dividends">' + (en ? "Dividend calendar" : "배당 일정") + '</a><a href="' + L + '/compare">' + (en ? "All comparisons" : "전체 비교") + "</a></div>";
  body = body.replace("</style>", ".chip{display:inline-block;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 11px;font-size:13px;font-weight:700}</style>");
  const base = "https://astroiron.com", k = "etf", url = base + (en ? "/en/" : "/") + k;
  const title = en ? "Compare US ETFs — Expense Ratio, Assets, Yield & Returns | ASTRO IRON" : "미국 ETF 비교 · 총보수·운용자산·분배율·수익률 한눈에 | ASTRO IRON";
  const desc = en ? "Compare " + rows.length + " popular US ETFs such as SPY, VOO, QQQ and SCHD by expense ratio, assets, distribution yield, 1-year and 3-year returns." : "SPY·VOO·QQQ·SCHD 등 인기 미국 ETF " + rows.length + "개를 총보수·운용자산·분배율·1년 수익률·3년 연평균 수익률로 비교합니다. 보수 낮은 순·고배당 순 정렬도 됩니다.";
  const ld = [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "ETF comparison" : "ETF 비교", item: url }] }];
  const html = relShell({ en, k, title, desc, url, ld, ogImage: base + "/img/og/etf" + (en ? "-en" : "") + ".png", kw: en ? "etf comparison,compare etfs,etf expense ratio,best dividend etf,spy vs voo" : "ETF 비교,미국 ETF 비교,ETF 총보수,고배당 ETF,미국 ETF 추천 순위,SCHD JEPI 비교",
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? "ETF comparison" : "ETF 비교", h1: en ? "Compare US ETFs" : "미국 ETF 비교",
    lead: en ? "Fees, size, income and returns for " + rows.length + " popular US-listed ETFs, side by side." : "인기 미국 ETF " + rows.length + "개의 총보수·규모·분배율·수익률을 한 표에서 비교하세요.",
    body, disc: en ? "Not investment advice. Fund data may be delayed; check the issuer's documents before investing." : "투자 권유가 아닙니다. 펀드 데이터는 지연될 수 있으니 투자 전 운용사 자료를 확인하세요." });
  return { ttl: rows.every((r) => r.er != null) ? 3600 : 300, html };
}

export { SECTOR_KO, capFmt, etfPage, fundFor, fundMap, fundOne, hl52One, hl52Page, pctF, screenerPage, yCrumb };
