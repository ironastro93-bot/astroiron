// 종목 페이지·실적 페이지·환산 (api/finance.js에서 분리)
import "../js/market-clock.js";
import { checkedQuote, KEY, divTtm, fh, yahooJson, yahooQuote } from "./_fin_core.js";
import { isClickbait } from "./_fin_news.js";
import { toKo, usd2 } from "./_fin_official.js";
import { SHARE_BAR, escH, fmtWhen, relShell } from "./_fin_html.js";
import { chartEvents, stockNames } from "./_fin_market.js";
import { CMP_ALL, compareLinksHtml, etfInfoBlock, josa, sectorPeersHtml } from "./_fin_compare.js";
import { addDays, etDayOf, isTradeDay } from "./_fin_recap.js";
import { fundFor, hl52One } from "./_fin_screens.js";
import { quoteStale, valuation } from "./_metrics.js";
import { whatIfCard, won } from "./_fin_whatif.js";

// ── 종목 검색용 페이지 (/stocks/xxx.html, /en/stocks/xxx.html) ──
// 정적 틀(stock-tpl/)에 실제 데이터(시세·재무·실적·투자의견·뉴스)를 채워 서버에서 완성해 내려준다.
// 데이터 일부가 실패해도 해당 블록만 빠지고 페이지는 항상 나온다.
const _stockCache = new Map();
async function stockTemplate(t, en) {
  const { readFile } = await import("node:fs/promises");
  const rel = `../stock-tpl/${en ? "en" : "ko"}/${t}.html`;
  try { return await readFile(new URL(rel, import.meta.url), "utf8"); }
  catch { try { return await readFile(`${process.cwd()}/stock-tpl/${en ? "en" : "ko"}/${t}.html`, "utf8"); } catch { return null; } }
}
// 최근 3개월 일별 종가 (미니 차트·공유 이미지용)
async function stockHist(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=3mo&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], q = r?.indicators?.quote?.[0] || {}, cl = q.close || [];
  const out = [], n = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  // [날짜, 종가, 시가, 고가, 저가, 거래량] — 앞의 두 칸만 쓰는 곳(비교 차트·공유 이미지)과 호환
  for (let i = 0; i < ts.length; i++) if (n(cl[i]) != null) out.push([etDayOf(ts[i] * 1000), cl[i], n(q.open?.[i]), n(q.high?.[i]), n(q.low?.[i]), n(q.volume?.[i])]);
  return out.length >= 5 ? out : [];
}
// 종가 배열 → SVG 경로 (w×h 안에 맞춤)
function sparkPath(vals, w, h, pad = 4) {
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1;
  return vals.map((v, i) => `${i ? "L" : "M"}${((i / (vals.length - 1)) * w).toFixed(1)} ${(pad + (1 - (v - mn) / rg) * (h - 2 * pad)).toFixed(1)}`).join(" ");
}
function sparkSvg(hist, en, ev) { // 3개월 일봉 캔들 + 거래량 (한국어: 양봉 빨강·음봉 파랑, 영어: 상승 초록·하락 빨강)
  if (!hist || hist.length < 5) return "";
  const C = hist.map((x) => { const c = x[1], o = x[2] ?? c; return { d: x[0], c, o, h: Math.max(x[3] ?? c, o, c), l: Math.min(x[4] ?? c, o, c), v: x[5] || 0 }; });
  const first = C[0].c, last = C[C.length - 1].c, chg = ((last - first) / first) * 100, up = chg >= 0;
  const UP = en ? "#16a34a" : "#e5484d", DN = en ? "#dc2626" : "#3b6fe0";
  const hi = Math.max(...C.map((x) => x.h)), lo = Math.min(...C.map((x) => x.l)), pad = (hi - lo || 1) * 0.04, mn = lo - pad, rg = hi + pad - mn || 1;
  const W = 600, pl = 2, pr = 72, pT = 8, pB = 228, vT = 240, vB = 296, H = 300, n = C.length, step = (W - pl - pr) / n, bw = Math.max(1.5, step * 0.66);
  const X = (i) => pl + step * (i + 0.5), Y = (v) => pT + (1 - (v - mn) / rg) * (pB - pT), mv = Math.max(...C.map((x) => x.v), 1);
  const f = (v) => v.toFixed(v < 1 ? 4 : 2), dg = hi - lo < 2 ? 3 : hi - lo < 20 ? 2 : hi - lo < 500 ? 1 : 0;
  let g = "";
  for (let k = 0; k <= 3; k++) { const v = lo + ((hi - lo) * k) / 3, y = Y(v).toFixed(1); g += `<line x1="${pl}" y1="${y}" x2="${W - pr}" y2="${y}" stroke="#8a93a6" stroke-opacity=".25" stroke-width=".6"/><text x="${W - pr + 4}" y="${(+y + 5).toFixed(1)}" font-size="15" fill="#8a93a6">${v.toFixed(dg)}</text>`; }
  C.forEach((x, i) => { const col = x.c >= x.o ? UP : DN, cx = X(i).toFixed(1), y1 = Y(Math.max(x.o, x.c)), y2 = Y(Math.min(x.o, x.c)), vh = (x.v / mv) * (vB - vT);
    g += `<g><title>${x.d} · ${en ? "O" : "시"} ${f(x.o)} ${en ? "H" : "고"} ${f(x.h)} ${en ? "L" : "저"} ${f(x.l)} ${en ? "C" : "종"} ${f(x.c)}</title><line x1="${cx}" y1="${Y(x.h).toFixed(1)}" x2="${cx}" y2="${Y(x.l).toFixed(1)}" stroke="${col}" stroke-width="1.4"/><rect x="${(X(i) - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, y2 - y1).toFixed(1)}" fill="${col}"/>`
      + (vh > 0.4 ? `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${(vB - vh).toFixed(1)}" width="${bw.toFixed(1)}" height="${vh.toFixed(1)}" fill="${col}" fill-opacity=".4"/>` : "") + "</g>"; });
  // 실적 발표(E)·배당락(D) 표시: 그날(휴일이면 다음 거래일) 봉 아래
  const mk = new Map(), at = (day) => { if (day < C[0].d || day > C[n - 1].d) return -1; return C.findIndex((x) => x.d >= day); };
  (ev?.earn || []).forEach((day) => { const i = at(day); if (i >= 0) (mk.get(i) || mk.set(i, []).get(i)).push(["E", "#7c3aed", en ? "Earnings release" : "실적 발표"]); });
  (ev?.div || []).forEach((x) => { const i = at(x.d); if (i >= 0) (mk.get(i) || mk.set(i, []).get(i)).push(["D", "#0d9488", (en ? "Ex-dividend $" : "배당락 $") + x.a.toFixed(x.a < 0.1 ? 4 : 2)]); });
  mk.forEach((arr, i) => arr.forEach(([L, col, tip], k) => { const cy = Math.min(pB - 9, Y(C[i].l) + 13 + k * 19);
    g += `<g><title>${C[i].d} · ${tip}</title><circle cx="${X(i).toFixed(1)}" cy="${cy.toFixed(1)}" r="8.5" fill="${col}"/><text x="${X(i).toFixed(1)}" y="${(cy + 4).toFixed(1)}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">${L}</text></g>`; }));
  const ly = Y(last).toFixed(1), lc = up ? UP : DN;
  g += `<line x1="${pl}" y1="${ly}" x2="${W - pr}" y2="${ly}" stroke="${lc}" stroke-width=".8" stroke-dasharray="3 3"/><rect x="${W - pr + 1}" y="${(+ly - 11).toFixed(1)}" width="${pr - 2}" height="22" rx="4" fill="${lc}"/><text x="${W - pr + 4}" y="${(+ly + 5.2).toFixed(1)}" font-size="15" font-weight="700" fill="#fff">${f(last)}</text>`;
  const md = (iso) => en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(iso + "T12:00:00Z")) : `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`;
  const mid = C[Math.floor(n / 2)].d;
  return `<div class="spk"><div class="spk-h"><b>${en ? "Last 3 months (daily candles)" : "최근 3개월 일봉"}</b> <span style="color:${lc};font-weight:800">${(up ? "+" : "") + chg.toFixed(1)}%</span><span class="asof">${en ? "High" : "최고"} ${usd2(hi)} · ${en ? "Low" : "최저"} ${usd2(lo)}</span></div>`
    + `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${en ? "3-month daily candlestick chart" : "3개월 일봉 캔들 차트"}" style="height:auto" font-family="system-ui,sans-serif">${g}</svg>`
    + `<div class="spk-x" style="padding-right:${((pr / W) * 100).toFixed(1)}%"><span>${md(C[0].d)}</span><span>${md(mid)}</span><span>${md(C[n - 1].d)}</span></div>`
    + `<div class="spk-n">${en ? "Green candle: closed above open · Red: closed below open · Bars below: volume" + (mk.size ? " · E: earnings release · D: ex-dividend date" : "") : "빨간 봉: 시가보다 종가가 높음(양봉) · 파란 봉: 낮음(음봉) · 아래 막대: 거래량" + (mk.size ? " · E: 실적 발표 · D: 배당락일" : "")}</div></div>`;
}
// ── 해외 상장 종목(ADR): Finnhub 재무 수치는 본국 통화라서 달러로 환산하거나 통화를 표시 ──
const _fxCache = new Map(), _curCache = new Map();
async function fxToUsd(cur) { // 본국 통화 1단위 = ? 달러
  if (!cur || cur === "USD") return 1;
  const hit = _fxCache.get(cur); if (hit && Date.now() - hit.t < 6 * 3600e3) return hit.v;
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${cur}USD=X?range=5d&interval=1d`);
  const v = j?.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (!(typeof v === "number" && v > 0)) return null;
  _fxCache.set(cur, { t: Date.now(), v }); return v;
}
async function listCurrency(sym) { // Finnhub 재무 통화·발행 주식 수(백만) (없으면 USD로 간주)
  const hit = _curCache.get(sym); if (hit && Date.now() - hit.t < 24 * 3600e3) return hit.v;
  let v = { cur: "USD", so: null }; if (KEY) { try { const p = await fh(`/stock/profile2?symbol=${sym}`); if (p && p.currency) v = { cur: String(p.currency).toUpperCase(), so: typeof p.shareOutstanding === "number" ? p.shareOutstanding : null }; } catch { return { ...v, err: 1 }; } }
  if (_curCache.size > 500) _curCache.clear(); _curCache.set(sym, { t: Date.now(), v }); return v;
}
// 해외 종목 시가총액(백만 달러): Finnhub 값이 본국 통화일 때도, 이미 달러일 때도 있어
// 두 후보 중 "현재가 × 발행 주식 수"로 검산한 ADR 비율(1주=본국 k주)이 자연스러운 값만 채택, 없으면 null(숨김)
function adrCapUsd(mc, fx, so, price) {
  if (!(typeof mc === "number" && mc > 0 && so > 0 && price > 0)) return null;
  const c = [fx ? mc * fx : null, mc].filter((v) => v > 0).map((v) => ({ v, k: (price * so) / v }))
    .filter((x) => x.k >= 0.9 && x.k <= 20).map((x) => ({ ...x, s: Math.abs(x.k - Math.round(x.k)) / x.k })).filter((x) => x.s < 0.06);
  c.sort((a, b) => a.s - b.s); return c[0] ? c[0].v : null;
}
const curMoney = (v, cur) => (cur && cur !== "USD" ? (v < 0 ? "-" : "") + cur + " " + Math.abs(v).toFixed(2) : usd2(v));
// 해외 기업은 Finnhub 52주 범위가 본국 통화일 때가 있음(TSMC 2,590 대만달러 등) → 통화가 달러가 아니거나 현재가가 범위를 크게 벗어나면 Yahoo 달러 값으로, 그것도 없으면 숨김
const rangeOff = (m, price) => { const h = m["52WeekHigh"], l = m["52WeekLow"]; return price > 0 && h > 0 && l > 0 && (price > h * 1.1 || price < l * 0.9); };
async function usdRange(sym, m, cur, price) {
  if ((!cur || cur === "USD") && !rangeOff(m, price)) return { hi: m["52WeekHigh"], lo: m["52WeekLow"] };
  const hl = await hl52One(sym).catch(() => null);
  return { hi: hl ? hl.hi : null, lo: hl ? hl.lo : null, r1y: hl ? hl.r1y : null };
}
// AI 분석용(api/_trust.js): 해외 기업의 52주 범위·수익률·시가총액을 달러 기준으로
async function foreignFacts(sym, m, prof, price) {
  const cur = String(prof?.currency || "USD").toUpperCase();
  const [r, hist, fx] = await Promise.all([usdRange(sym, m, cur, price), stockHist(sym).catch(() => []), fxToUsd(cur).catch(() => null)]);
  return { hi: r.hi, lo: r.lo, r52: r.r1y ?? null, r13: hist.length > 40 ? (price / hist[0][1] - 1) * 100 : null, cap: cur === "USD" ? prof?.marketCapitalization : adrCapUsd(prof?.marketCapitalization, fx, prof?.shareOutstanding, price) };
}
async function stockData(sym) {
  const hit = _stockCache.get(sym);
  if (hit && Date.now() - hit.t < 20 * 60000) return hit.d;
  let miss = 0; // 못 받은 자료 수(gone: 다시 물어도 없는 자료는 빼고)
  const safe = (p) => p.catch((e) => { if (!(e && e.gone)) miss++; return null; });
  const today = new Date(), iso = (d) => d.toISOString().slice(0, 10);
  const fq = async () => { // Finnhub 시세(앱과 같은 출처) → 실패 시 Yahoo
    if (KEY) { try { let x = await fh(`/quote?symbol=${sym}`); if (x && x.c && (x = await checkedQuote(x, sym))) return { price: x.c, changePercent: x.dp, high: x.h, low: x.l, prevClose: x.pc, t: x.t ? nyClock.regT(x.t * 1000) : null }; } catch { /* fallback */ } }
    return yahooQuote(sym);
  };
  const [yq, met, earn, rec, news, cal, hist, ev, hl, cur, fund] = await Promise.all([
    safe(fq()),
    KEY ? safe(fh(`/stock/metric?symbol=${sym}&metric=all`)) : null,
    KEY ? safe(fh(`/stock/earnings?symbol=${sym}`)) : null,
    KEY ? safe(fh(`/stock/recommendation?symbol=${sym}`)) : null,
    KEY ? safe(fh(`/company-news?symbol=${sym}&from=${iso(new Date(Date.now() - 10 * 86400000))}&to=${iso(today)}`)) : null,
    KEY ? safe(fh(`/calendar/earnings?from=${iso(today)}&to=${iso(new Date(Date.now() + 100 * 86400000))}&symbol=${sym}`)) : null,
    safe(stockHist(sym)),
    safe(chartEvents(sym)),
    safe(hl52One(sym)),
    safe(listCurrency(sym)),
    safe(fundFor(sym)),
  ]);
  let m = (met && met.metric) || {};
  if (cur && cur.cur !== "USD") { // 시가총액은 검산한 달러 값, 52주 범위는 Yahoo 달러 값, EPS는 통화 표시
    const fx = await fxToUsd(cur.cur).catch(() => null);
    m = { ...m, marketCapitalization: adrCapUsd(m.marketCapitalization, fx, cur.so, yq && yq.price), "52WeekHigh": hl ? hl.hi : null, "52WeekLow": hl ? hl.lo : null };
  }
  // 시가총액·PER·EPS는 공용 정의(api/_metrics.js). 못 받았을 때만 Finnhub 값, 해외 기업의 Finnhub PER은 본국 주가 기준이라 쓰지 않음
  const v = valuation(fund, yq && yq.price), local = !!(cur && cur.cur !== "USD");
  if (v) m = { ...m, marketCapitalization: v.etf ? null : v.cap ? v.cap / 1e6 : m.marketCapitalization, peTTM: v.per, epsTTM: v.etf ? null : v.eps ?? m.epsTTM };
  else if (local) m = { ...m, peTTM: null };
  const seen = new Set();
  const d = {
    q: yq, m, etf: !!(v && v.etf), epsCur: v && v.eps != null ? "USD" : (cur && cur.cur) || "USD",
    earn: (Array.isArray(earn) ? earn : []).filter((x) => x && x.actual != null).slice(0, 4),
    earnErr: earn == null, // 실적 API 호출 자체가 실패(일시적) — 빈 배열([])은 원래 데이터 없음
    rec: Array.isArray(rec) && rec[0] ? rec[0] : null,
    news: (Array.isArray(news) ? news : []).filter((x) => { const k = String(x.headline || "").toLowerCase().slice(0, 50); if (!x.headline || !x.url || seen.has(k) || isClickbait(x.headline)) return false; seen.add(k); return true; }).slice(0, 5)
      .map((x) => ({ title: x.headline, url: x.url, source: x.source, dt: x.datetime })),
    next: ((cal && cal.earningsCalendar) || []).map((e) => e.date).filter(Boolean).sort()[0] || null,
    hist: hist || [], ev: ev || null, hl: hl || null, cur: (cur && cur.cur) || "USD",
    at: Date.now(), partial: miss > 0 || !yq || !!(ev && ev.partial),
  };
  if (_stockCache.size > 300) _stockCache.clear();
  _stockCache.set(sym, { t: Date.now() - (d.partial ? 19 * 60000 : 0), d }); // 덜 받은 자료는 1분만
  return d;
}
// 이름 + 티커 표기: 이름이 곧 티커면 한 번만(UPS), 이름에 괄호가 있으면 합쳐서(알파벳(구글, GOOGL))
function symLabel(name, sym, en) {
  if (name.toUpperCase() === sym) return name;
  const p = name.match(/^(.*\([^()]*)\)$/);
  return p ? `${p[1]}, ${sym})` : `${name}${en ? " " : ""}(${sym})`;
}
// 검색 결과 설명: 틀 문장 대신 종목별 실제 수치. 자주 바뀌는 현재가는 넣지 않음(검색 결과에 옛 가격이 남기 때문)
function stockDesc(tplDesc, name, sym, d, en, g5, react) {
  const m0 = tplDesc.match(en ? /^.*? live price, .*? — free\.\s*(.*)$/ : /^.*? 실시간 주가·차트·재무·배당·투자의견·최근 뉴스와 AI 분석을 한국어로 무료 제공\.\s*(.*)$/);
  if (!m0) return null; // 직접 쓴 설명은 그대로
  const n = (v) => (typeof v === "number" && isFinite(v) && v > 0 ? v : null), m = d.m || {}, hl = d.hl, ne = nextEarn(d), F = [], r$ = (v) => (v >= 100 ? "$" + Math.round(v).toLocaleString("en-US") : usd2(v));
  if (n(m.peTTM) && m.peTTM < 1000) F.push(en ? `P/E ${m.peTTM.toFixed(1)}` : `PER ${m.peTTM.toFixed(1)}배`);
  const dy = divTtm(d.ev?.div, d.q?.price)?.yld;
  if (n(dy)) F.push(`${d.etf ? (en ? "distribution yield" : "분배율") : en ? "dividend yield" : "배당수익률"} ${dy.toFixed(2)}%`);
  if (hl && hl.hi > hl.lo) F.push(`${en ? "52-week range" : "52주 범위"} ${r$(hl.lo)}–${r$(hl.hi)}`);
  if (ne && !ne.est) { const dt = new Date(ne.day + "T12:00:00Z"); F.push(en ? `next earnings ${new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(dt)}` : `다음 실적 발표 ${dt.getUTCMonth() + 1}월 ${dt.getUTCDate()}일`); }
  if (react) F.push(en ? `moves ${react.avg.toFixed(1)}% on average after earnings` : `실적 발표 뒤 평균 ${react.avg.toFixed(1)}% 움직임`);
  if (!F.length) return null;
  const lb = escH(symLabel(name, sym, en)), tag = m0[1].trim();
  if (g5) return en ? `$1,000 in ${lb} 5 years ago is now about $${Math.round(1000 * g5.g).toLocaleString("en-US")}. ${escH(F.join(", "))}. ${tag}`.trim()
                    : `5년 전 ${lb}에 100만원을 넣었다면 지금 약 ${won(1e6 * g5.g)}. ${escH(F.join(", "))}. 원화 1주 가격도 확인하세요.`;
  return en ? `${lb} stock: ${escH(F.join(", "))}. ${tag ? tag + " " : ""}Live chart and AI analysis.`
            : `${lb} 주가: ${escH(F.join(", "))}. ${tag ? tag + " " : ""}실시간 차트와 AI 분석 무료.`;
}
function stockBlock(sym, name, d, en, koNews) {
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  const usd = (v) => (num(v) == null ? null : "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(v) < 1 ? 4 : 2 }));
  const pct = (v, sign) => (num(v) == null ? null : (sign && v > 0 ? "+" : "") + v.toFixed(2) + "%");
  const x2 = (v) => (num(v) == null || v <= 0 ? null : v.toFixed(1) + (en ? "x" : "배"));
  const cap = (mil) => { if (num(mil) == null || mil <= 0) return null; const v = mil * 1e6;
    if (en) return v >= 1e12 ? "$" + (v / 1e12).toFixed(2) + "T" : v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + "B" : "$" + (v / 1e6).toFixed(0) + "M";
    return v >= 1e12 ? (v / 1e12).toFixed(2) + "조 달러" : v >= 1e8 ? Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러" : Math.round(v / 1e4).toLocaleString("ko-KR") + "만 달러"; };
  const q = d.q, m = d.m || {};
  const L = en
    ? { snap: "Price & key numbers", asof: "As of", price: "Price", chg: "Change", range: "Day range", prev: "Prev. close", cap: "Market cap", hi: "52-week high", lo: "52-week low", per: "P/E (TTM)", pbr: "P/B", roe: "ROE (TTM)", eps: "EPS (TTM)", dy: "Dividend yield", beta: "Beta",
        earn: "Recent earnings (EPS)", qtr: "Quarter", act: "Actual", est: "Estimate", sur: "Surprise", next: "Next earnings date", rec: "Analyst ratings", recN: (r) => `Strong buy ${r.strongBuy} · Buy ${r.buy} · Hold ${r.hold} · Sell ${r.sell} · Strong sell ${r.strongSell}`,
        news: "Latest news", sum: "At a glance", note: "Numbers update automatically and may be delayed. Not investment advice." }
    : { snap: "현재 시세와 주요 지표", asof: "기준", price: "현재가", chg: "전일 대비", range: "오늘 범위", prev: "전일 종가", cap: "시가총액", hi: "52주 최고", lo: "52주 최저", per: "PER(TTM)", pbr: "PBR", roe: "ROE(TTM)", eps: "EPS(TTM)", dy: "배당수익률", beta: "베타",
        earn: "최근 실적 (주당순이익 EPS)", qtr: "분기", act: "실제", est: "예상", sur: "서프라이즈", next: "다음 실적 발표일", rec: "애널리스트 투자의견", recN: (r) => `적극 매수 ${r.strongBuy} · 매수 ${r.buy} · 보유 ${r.hold} · 매도 ${r.sell} · 적극 매도 ${r.strongSell}`,
        news: "최근 뉴스", sum: "한눈에 보기", note: "수치는 자동으로 갱신되며 지연될 수 있습니다. 투자 권유가 아닙니다." };
  const rows = [
    [L.price, q && usd(q.price)], [L.chg, q && pct(q.changePercent, true)], [L.range, q && q.low != null && q.high != null ? usd(q.low) + " – " + usd(q.high) : null], [L.prev, q && usd(q.prevClose)],
    [L.cap, cap(m.marketCapitalization)], [L.hi, usd(m["52WeekHigh"])], [L.lo, usd(m["52WeekLow"])], [L.per, x2(m.peTTM)], [L.pbr, x2(m.pbQuarterly)],
    [L.roe, pct(m.roeTTM)], [L.eps, num(m.epsTTM) == null ? null : curMoney(m.epsTTM, d.epsCur) + (d.cur !== "USD" && d.epsCur === "USD" ? (en ? " per US share" : " (미국 상장 1주)") : "")], [d.etf ? (en ? "Distribution yield (12M)" : "분배율(최근 12개월)") : L.dy, pct(divTtm(d.ev?.div, q?.price)?.yld)], [L.beta, num(m.beta) == null ? null : m.beta.toFixed(2)],
  ].filter((r) => r[1]);
  const when = fmtWhen(q?.t || d.at, en, true) + (q && q.t && quoteStale(q.t) ? (en ? " · latest quote unavailable" : " · 최신 시세를 받지 못했습니다") : ""); // 페이지를 만든 시각이 아니라 마지막 체결 시각
  // 한눈에 보기: 데이터로 만든 문장 (종목마다 내용이 달라짐)
  const S = [];
  if (q && num(q.price) != null) {
    const cp = num(q.changePercent);
    const flat = cp != null && Math.abs(cp) < 0.005, lb = symLabel(name, sym, en);
    S.push(en ? `${lb} last traded at ${usd(q.price)}${flat ? ", unchanged from the previous close" : cp != null ? `, ${cp >= 0 ? "up" : "down"} ${Math.abs(cp).toFixed(2)}% from the previous close` : ""}.`
              : `${lb} 주가는 ${usd(q.price)}${flat ? "로 전일 종가와 같습니다" : cp != null ? `로 전일보다 ${Math.abs(cp).toFixed(2)}% ${cp >= 0 ? "올랐습니다" : "내렸습니다"}` : "입니다"}.`);
    const hi = num(m["52WeekHigh"]), lo = num(m["52WeekLow"]);
    if (hi && lo && hi > lo) {
      const off = ((q.price - hi) / hi) * 100, posn = Math.round(((q.price - lo) / (hi - lo)) * 100);
      S.push(en ? `That is ${Math.abs(off).toFixed(1)}% ${off >= 0 ? "above" : "below"} its 52-week high, around the ${Math.min(100, Math.max(0, posn))}th percentile of its 52-week range.`
                : `52주 최고가보다 ${Math.abs(off).toFixed(1)}% ${off >= 0 ? "높고" : "낮고"}, 52주 가격 범위에서 아래부터 약 ${Math.min(100, Math.max(0, posn))}% 위치입니다.`);
    }
  }
  if (num(m.peTTM) && m.peTTM > 0) S.push(en ? `It trades at about ${m.peTTM.toFixed(1)} times trailing earnings.` : `최근 12개월 이익 기준 PER은 약 ${m.peTTM.toFixed(1)}배입니다.`);
  if (d.earn.length) {
    const beat = d.earn.filter((e) => num(e.actual) != null && num(e.estimate) != null && e.actual > e.estimate).length;
    S.push(en ? `EPS beat estimates in ${beat} of the last ${d.earn.length} reported quarters.` : `최근 ${d.earn.length}개 분기 중 ${beat}개 분기에 EPS가 시장 예상치를 웃돌았습니다.`);
  }
  if (d.rec) {
    const r = d.rec, buy = (r.strongBuy || 0) + (r.buy || 0), tot = buy + (r.hold || 0) + (r.sell || 0) + (r.strongSell || 0);
    if (tot) S.push(en ? `${buy} of ${tot} analysts rate it a buy.` : `애널리스트 ${tot}명 중 ${buy}명이 매수 의견입니다.`);
  }
  if (d.next) S.push(en ? `The next earnings report is expected on ${d.next}.` : `다음 실적 발표 예정일은 ${d.next}입니다.`);
  let h = `<div class="card live"><h2>${L.snap}</h2><div class="asof">${L.asof}: ${escH(when)}</div>`;
  if (S.length) h += `<p class="sum"><b>${L.sum}</b> — ${escH(S.join(" "))}</p>`;
  h += sparkSvg(d.hist, en, d.ev);
  if (rows.length) h += `<dl class="kv">` + rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${escH(v)}</dd></div>`).join("") + `</dl>`;
  h += `</div>`;
  if (d.earn.length || d.next) {
    h += `<div class="card"><h2>${L.earn}</h2>`;
    if (d.earn.length) h += `<table class="et"><tr><th>${L.qtr}</th><th>${L.act}</th><th>${L.est}</th><th>${L.sur}</th></tr>` + d.earn.map((e) => `<tr><td>${escH(e.year + " Q" + e.quarter)}</td><td>${num(e.actual) == null ? "–" : curMoney(e.actual, d.cur)}</td><td>${num(e.estimate) == null ? "–" : curMoney(e.estimate, d.cur)}</td><td class="${num(e.surprisePercent) != null && e.surprisePercent >= 0 ? "up" : "dn"}">${num(e.surprisePercent) == null ? "–" : pct(e.surprisePercent, true)}</td></tr>`).join("") + `</table>`;
    if (d.next) h += `<p style="margin:10px 0 0">${L.next}: <b>${escH(d.next)}</b></p>`;
    h += `</div>`;
  }
  if (d.rec) h += `<div class="card"><h2>${L.rec}</h2><p style="margin:0">${escH(L.recN(d.rec))} <span class="asof">(${escH(d.rec.period || "")})</span></p></div>`;
  if (d.news.length) {
    const orig = !en && !d.news.some((n, i) => koNews && koNews[i]); // 번역된 제목이 하나도 없음
    h += `<div class="card"><h2>${L.news}${orig ? ` <span class="asof">영어 원문 제목</span>` : ""}</h2><ul class="nl">` + d.news.map((n, i) => {
      const t = (!en && koNews && koNews[i]) ? koNews[i] : n.title;
      return `<li><a${!en && t === n.title ? ' lang="en"' : ""} href="${escH(n.url)}" target="_blank" rel="nofollow noopener">${escH(t)}</a> <span class="asof">${escH(n.source || "")} · ${escH(fmtWhen((n.dt || 0) * 1000, en, false))}</span></li>`;
    }).join("") + `</ul></div>`;
  }
  if (d.cur && d.cur !== "USD") h += `<p class="asof" style="margin:4px 2px 0">${en ? `Market cap is in US dollars. Quarterly EPS figures are in ${d.cur} per local share and may differ from one US-listed (ADR) share.` : `시가총액은 달러 기준입니다. 분기별 EPS는 본국 통화(${d.cur})·본국 주식 1주 기준이라 미국 상장(ADR) 1주와 다를 수 있습니다.`}</p>`;
  h += `<p class="asof" style="margin:4px 2px 0">${L.note}</p>`;
  return h;
}
const STOCK_CSS = `<style>.card.live .asof,.asof{color:var(--faint,#8a93a6);font-size:12px}.card .sum{line-height:1.75;margin:8px 0 12px}.kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}@media(min-width:640px){.kv{grid-template-columns:repeat(4,minmax(0,1fr))}}.kv div{border:1px solid var(--line,#2a3142);border-radius:10px;padding:8px 10px}.kv dt{font-size:12px;color:var(--faint,#8a93a6)}.kv dd{margin:2px 0 0;font-weight:800;font-variant-numeric:tabular-nums}.et{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.et th,.et td{text-align:right;padding:6px 4px;border-bottom:1px solid var(--line,#2a3142)}.et th:first-child,.et td:first-child{text-align:left}.et .up{color:var(--up)}.et .dn{color:var(--down)}.nl{margin:0;padding-left:18px;line-height:1.7}.nl li{margin:4px 0}.spk{margin:0 0 12px}.spk-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;font-size:13.5px;margin-bottom:6px}.spk-h .asof{margin-left:auto}.spk .up{color:var(--up);font-weight:800}.spk .dn{color:var(--down);font-weight:800}.spk svg{display:block;width:100%;height:auto}.up-k{display:grid;gap:8px;margin:0}.up-k div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;border-bottom:1px solid var(--line,#2a3142);padding:8px 0}.up-k div:last-child{border-bottom:0}.up-k dt{color:var(--faint,#8a93a6);font-size:13px}.up-k dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}.up-k a{font-weight:600;font-size:13px;margin-left:6px}.spk-n{font-size:11.5px;color:var(--faint,#8a93a6);margin-top:4px}.spk-x{display:flex;justify-content:space-between;font-size:11.5px;color:var(--faint,#8a93a6);margin-top:4px}</style>`;
// ── 종목별 실적 페이지 (/earnings/{t}) + 종목 페이지 "다가오는 일정" 공용 계산 ──
const fmtDay = (iso, en) => { const dt = new Date(iso + "T12:00:00Z"); return en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(dt) : new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(dt); };
const toWeekday = (iso) => { let x = iso; while (!isTradeDay(x)) x = addDays(x, 1); return x; };
// 다음 실적 발표일: Finnhub 예정일 → 없으면 지난 발표일 + 91일씩(추정)
function nextEarn(d) {
  const today = etDayOf(Date.now());
  if (d.next && d.next >= today) return { day: d.next, est: false };
  const e = d.ev?.earn || []; if (!e.length) return null;
  let x = e[e.length - 1]; if (addDays(x, 200) < today) return null; // 최근 발표 기록이 너무 오래됨
  while (x < today) x = addDays(x, 91);
  return { day: toWeekday(x), est: true };
}
// 다음 배당락일(추정): 최근 1년 배당 기록의 간격 중앙값으로
function nextDiv(d) {
  const today = etDayOf(Date.now()), divs = d.ev?.div || [];
  const last12 = divs.filter((x) => x.d > addDays(today, -400)); if (!last12.length) return null;
  const gaps = []; for (let i = 1; i < divs.length; i++) gaps.push((Date.parse(divs[i].d) - Date.parse(divs[i - 1].d)) / 86400e3);
  gaps.sort((a, b) => a - b); const g = gaps.length ? Math.round(gaps[Math.floor(gaps.length / 2)]) : 365;
  const lastD = divs[divs.length - 1]; let x = lastD.d; while (x < today) x = addDays(x, g);
  const y1 = divTtm(divs); // 365일 안에 없고 400일 안에만 있으면(연배당 날짜가 밀린 경우) 마지막 배당 기준
  return { day: toWeekday(x), amt: lastD.a, freq: y1 ? y1.freq : 1, ttm: y1 ? y1.ttm : lastD.a };
}
// 실적 발표 전후 주가 반응: 발표일(8-K 제출일) 직전 거래일 종가 → 다음 거래일 종가
async function earnReactions(sym, days) {
  if (!days.length) return [];
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2y&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || [];
  const px = []; for (let i = 0; i < ts.length; i++) if (typeof cl[i] === "number") px.push([etDayOf(ts[i] * 1000), cl[i]]);
  const out = days.map((day) => {
    let b = null, a = null;
    for (const [dd, c] of px) { if (dd < day) b = [dd, c]; else if (dd > day && !a) a = [dd, c]; }
    return b && a ? { day, before: b, after: a, pct: ((a[1] - b[1]) / b[1]) * 100 } : { day };
  });
  out.px = px; // 차트용 일별 종가
  return out;
}
// 2년 주가 선 차트 + 실적 발표일 표시(점 색 = 발표 후 등락)
function earnChartSvg(px, re, en) {
  if (!px || px.length < 30) return "";
  const W = 600, H = 230, pl = 8, pr = 8, pt = 26, pb = 22, n = px.length;
  const v = px.map((p) => p[1]), mn = Math.min(...v), mx = Math.max(...v), rg = mx - mn || 1;
  const X = (i) => pl + (i / (n - 1)) * (W - pl - pr), Y = (c) => pt + (1 - (c - mn) / rg) * (H - pt - pb);
  const UP = en ? "#16A34A" : "#E5484D", DN = en ? "#DC2626" : "#3B6FE0";
  let path = ""; px.forEach((p, i) => { path += (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p[1]).toFixed(1); });
  let dots = "";
  for (const r of re) {
    if (r.pct == null) continue;
    const i = px.findIndex((p) => p[0] > r.day); if (i < 0) continue;
    const x = X(i), y = Y(px[i][1]), c = r.pct >= 0 ? UP : DN, lab = (r.pct >= 0 ? "+" : "") + r.pct.toFixed(1) + "%";
    dots += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${pt - 4}" y2="${H - pb}" stroke="${c}" stroke-opacity=".25" stroke-dasharray="3 3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${c}" stroke="#fff" stroke-width="1.5"/><text x="${Math.min(W - 24, Math.max(24, x)).toFixed(1)}" y="${pt - 9}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}">${lab}</text>`;
  }
  const yl = (d) => d.slice(0, 7).replace("-", ".");
  return `<div class="card" style="padding:12px 14px"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${en ? "Two-year price chart with earnings dates" : "2년 주가와 실적 발표일"}" style="display:block;width:100%;height:auto"><path d="${path}" fill="none" stroke="var(--accent,#2F6BFF)" stroke-width="1.8"/>${dots}<text x="${pl}" y="${H - 5}" font-size="11" fill="#8a93a6">${yl(px[0][0])}</text><text x="${W - pr}" y="${H - 5}" font-size="11" fill="#8a93a6" text-anchor="end">${yl(px[n - 1][0])}</text></svg><p class="note" style="margin:6px 0 0">${en ? "Line: daily close over 2 years. Dots: earnings reports, colored by the next-day move." : "선은 최근 2년 일별 종가, 점은 실적 발표일입니다. 점 색은 발표 다음 날 등락(오르면 빨강, 내리면 파랑)입니다."}</p></div>`;
}
async function earnPage(t, en) {
  const sym = t.toUpperCase(), names = await stockNames();
  if (!names.ko[sym]) return null;
  const d = await stockData(sym);
  const days = (d.ev?.earn || []).slice(-8);
  if (!days.length && !d.earn.length) return d.earnErr ? { retry: true } : null; // 실적 데이터 없음(ETF·일부 외국 기업)은 404, 실적 API가 잠깐 실패한 경우는 503(잠시 후 다시)
  const name = (en ? names.en[sym] : names.ko[sym]) || sym, L = en ? "/en" : "";
  const re = (await earnReactions(sym, days).catch(() => [])).reverse();
  const ne = nextEarn(d), moves = re.filter((x) => x.pct != null);
  const avgAbs = moves.length ? moves.reduce((s, x) => s + Math.abs(x.pct), 0) / moves.length : null, ups = moves.filter((x) => x.pct > 0).length;
  const beat = d.earn.filter((e) => typeof e.actual === "number" && typeof e.estimate === "number" && e.actual > e.estimate).length;
  const sgn = (v) => (v >= 0 ? "+" : "") + v.toFixed(1) + "%", cls = (v) => (v >= 0 ? "up" : "dn");
  const S = [];
  if (ne) S.push(en ? `${name} (${sym})'s next earnings report is ${ne.est ? "estimated for around" : "scheduled for"} ${fmtDay(ne.day, en)}.` : `${name}(${sym})의 다음 실적 발표${ne.est ? "는 " + fmtDay(ne.day, en) + " 전후로 예상됩니다" : " 예정일은 " + fmtDay(ne.day, en) + "입니다"}.`);
  if (moves.length) S.push(en ? `Over the last ${moves.length} reports, the stock moved ${avgAbs.toFixed(1)}% on average (either direction) from the close before to the close after, rising ${ups} times.` : `최근 ${moves.length}번의 실적 발표 때 주가는 발표 전날 종가에서 다음 날 종가까지 평균 ${avgAbs.toFixed(1)}%(오르내림 합산) 움직였고, ${ups}번 올랐습니다.`);
  if (d.earn.length) S.push(en ? `EPS beat estimates in ${beat} of the last ${d.earn.length} quarters.` : `최근 ${d.earn.length}개 분기 중 ${beat}개 분기에 EPS가 예상치를 웃돌았습니다.`);
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}.next{font-size:15px}</style>`;
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (ne) body += `<h2>${en ? "Next earnings date" : "다음 실적 발표일"}</h2><div class="card next"><b>${escH(fmtDay(ne.day, en))}</b> <span class="meta">${ne.est ? (en ? "estimated from past report dates (not confirmed)" : "지난 발표 주기로 추정한 날짜 (회사 발표 전)") : (en ? "scheduled" : "예정")}</span></div>`;
  if (re.length) body += `<h2>${en ? "Stock reaction to recent earnings" : "최근 실적 발표와 주가 반응"}</h2>${earnChartSvg(re.px, re, en)}<table class="wt"><tr><th>${en ? "Report date" : "발표일"}</th><th>${en ? "Close before" : "발표 전 종가"}</th><th>${en ? "Close after" : "발표 후 종가"}</th><th>${en ? "Move" : "변동"}</th></tr>`
    + re.map((x) => `<tr><td>${escH(fmtDay(x.day, en))}</td><td>${x.before ? usd2(x.before[1]) : "–"}</td><td>${x.after ? usd2(x.after[1]) : "–"}</td><td class="${x.pct == null ? "" : cls(x.pct)}">${x.pct == null ? "–" : sgn(x.pct)}</td></tr>`).join("") + `</table><p class="note">${en ? "Report date = the day the company filed its earnings 8-K with the SEC. Move = previous trading day's close to next trading day's close." : "발표일은 회사가 SEC에 실적 공시(8-K)를 낸 날입니다. 변동은 발표 직전 거래일 종가 → 다음 거래일 종가 기준입니다."}</p>`;
  if (d.earn.length) body += `<h2>${en ? "EPS vs. estimates" : "주당순이익(EPS) 실제 vs 예상"}</h2><table class="wt"><tr><th>${en ? "Quarter" : "분기"}</th><th>${en ? "Actual" : "실제"}</th><th>${en ? "Estimate" : "예상"}</th><th>${en ? "Surprise" : "서프라이즈"}</th></tr>`
    + d.earn.map((e) => `<tr><td>${escH(e.year + " Q" + e.quarter)}</td><td>${typeof e.actual === "number" ? curMoney(e.actual, d.cur) : "–"}</td><td>${typeof e.estimate === "number" ? curMoney(e.estimate, d.cur) : "–"}</td><td class="${typeof e.surprisePercent === "number" ? cls(e.surprisePercent) : ""}">${typeof e.surprisePercent === "number" ? sgn(e.surprisePercent) : "–"}</td></tr>`).join("") + `</table>`;
  const faq = [];
  if (ne) faq.push([en ? `When is ${name}'s next earnings date?` : `${name} 다음 실적 발표일은 언제인가요?`, en ? `${ne.est ? "Around" : "On"} ${fmtDay(ne.day, en)}${ne.est ? ", estimated from its past reporting schedule; the company has not confirmed it yet." : "."}` : `${fmtDay(ne.day, en)}${ne.est ? " 전후로 예상됩니다. 지난 발표 주기로 추정한 날짜이며, 회사가 아직 확정하지 않았습니다." : "로 예정되어 있습니다."}`]);
  if (moves.length) faq.push([en ? `How much does ${sym} stock usually move after earnings?` : `${name} 주가는 실적 발표 후 보통 얼마나 움직이나요?`, en ? `Over the last ${moves.length} reports, about ${avgAbs.toFixed(1)}% on average (up or down) from the close before to the close after. It rose after ${ups} of them.` : `최근 ${moves.length}번 기준으로 발표 전날 종가에서 다음 날 종가까지 평균 약 ${avgAbs.toFixed(1)}%(오르내림 합산) 움직였고, 그중 ${ups}번 올랐습니다.`]);
  if (d.earn.length) faq.push([en ? `Has ${name} been beating EPS estimates?` : `${josa(name, "은", "는")} 최근 실적 예상치를 웃돌았나요?`, en ? `In ${beat} of the last ${d.earn.length} quarters, reported EPS was above the consensus estimate.` : `최근 ${d.earn.length}개 분기 중 ${beat}개 분기에 주당순이익(EPS)이 시장 예상치를 웃돌았습니다.`]);
  if (faq.length) body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${L}/stocks/${t}.html">${escH(en ? `${name} stock price & chart` : `${name} 주가·차트`)}</a><a href="${L}/earnings">${en ? "Earnings calendar this week" : "이번 주 실적 발표 일정"}</a>${compareFor(t).slice(0, 2).map((s) => `<a href="${L}/compare/${s}">${escH(s.toUpperCase().replace("-VS-", " vs "))}</a>`).join("")}</div>`;
  const base = "https://astroiron.com", k = `earnings/${t}`, url = `${base}${en ? "/en/" : "/"}${k}`;
  const title = (en ? `${name} (${sym}) Earnings Date, EPS & Stock Reaction` : `${name}(${sym}) 실적 발표일·EPS·실적 후 주가 반응`) + " | ASTRO IRON";
  const desc = (S.join(" ") || (en ? `${name} earnings dates and history.` : `${name} 실적 발표일과 지난 실적.`)).slice(0, 158);
  const ld = [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Earnings" : "실적 발표", item: `${base}${L}/earnings` }, { "@type": "ListItem", position: 3, name: `${name} (${sym})`, item: url }] }];
  if (faq.length) ld.unshift({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  const html = relShell({ en, k, title, desc, url, ld, ogImage: `${base}/og/stock/${t}${en ? "-en" : ""}.png`,
    kw: en ? `${sym} earnings date,${name} earnings,${sym} EPS,${sym} earnings reaction` : `${name} 실적 발표일,${name} 실적,${sym} 실적 발표,${name} EPS,${name} 어닝`,
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? `${sym} earnings` : `${name} 실적`,
    h1: en ? `${name} (${sym}) Earnings` : `${name}(${sym}) 실적 발표`,
    lead: en ? "Next report date, how the stock reacted to past reports, and EPS versus estimates." : "다음 실적 발표일, 지난 실적 발표 때 주가 반응, 주당순이익(EPS) 실제·예상치를 정리했습니다.",
    body, disc: en ? "Not investment advice. Estimated dates are not confirmed by the company; data may be delayed." : "투자 권유가 아닙니다. 추정 날짜는 회사가 확정한 일정이 아니며, 데이터는 지연될 수 있습니다." });
  return { html, ttl: d.partial || (days.length && !(re.px || []).length) ? 60 : 3600 }; // 시세·재무나 주가 흐름을 덜 받았으면 1분만
}
// 종목이 들어간 비교 쌍 (관련 링크용)
function compareFor(t) { return CMP_ALL.filter((s) => s.split("-vs-").includes(t)); }
// 종목 페이지: 다가오는 일정 카드 + FAQ 자동 답변
function upcomingCard(sym, name, d, en) {
  const t = sym.toLowerCase(), ne = nextEarn(d), nd = nextDiv(d), hl = d.hl, L = en ? "/en" : "";
  const rows = [], faq = [];
  if (ne) {
    rows.push([en ? "Next earnings" : "다음 실적 발표", `${fmtDay(ne.day, en)}${ne.est ? (en ? " (est.)" : " (추정)") : ""}`, (d.ev?.earn || []).length || d.earn.length ? `${L}/earnings/${t}` : ""]);
    faq.push([en ? `When is ${name}'s next earnings date?` : `${name} 다음 실적 발표일은 언제인가요?`, en ? `${ne.est ? "Around" : "On"} ${fmtDay(ne.day, en)}${ne.est ? " (estimated from past report dates; not yet confirmed by the company)." : "."}` : `${fmtDay(ne.day, en)}${ne.est ? " 전후로 예상됩니다(지난 발표 주기로 추정, 회사 확정 전)." : "로 예정되어 있습니다."}`]);
  }
  if (nd) {
    const fq = en ? { 12: "monthly", 4: "quarterly", 2: "semi-annual", 1: "annual" }[nd.freq] : { 12: "월배당", 4: "분기배당", 2: "반기배당", 1: "연배당" }[nd.freq];
    rows.push([en ? "Next ex-dividend (est.)" : "다음 배당락일 (추정)", `${fmtDay(nd.day, en)} · ${usd2(nd.amt)} (${fq})`, `${L}/dividends`]);
    faq.push([en ? `When does ${name} pay dividends?` : `${name} 배당은 언제 받나요?`, en ? `It pays ${fq} dividends, $${nd.ttm.toFixed(2)} per share over the last 12 months. Based on past dates, the next ex-dividend date is estimated around ${fmtDay(nd.day, en)}. You must own the shares before the ex-dividend date.` : `${fq}이며 최근 12개월 배당금은 주당 $${nd.ttm.toFixed(2)}입니다. 지난 일정으로 보면 다음 배당락일은 ${fmtDay(nd.day, en)} 전후로 예상됩니다. 배당을 받으려면 배당락일 전까지 주식을 보유해야 합니다.`]);
  }
  if (hl && hl.hi > hl.lo) {
    const pos = Math.round(((hl.price - hl.lo) / (hl.hi - hl.lo)) * 100);
    rows.push([en ? "52-week range" : "52주 범위", `${usd2(hl.lo)} – ${usd2(hl.hi)} · ${en ? `${pos}% of range` : `아래에서 ${pos}% 위치`}`, `${L}/52-week-highs`]);
    faq.push([en ? `What is ${name}'s 52-week high?` : `${name} 52주 최고가는 얼마인가요?`, en ? `The 52-week high is ${usd2(hl.hi)} and the low is ${usd2(hl.lo)}. The latest price ${usd2(hl.price)} is ${Math.abs(hl.offHi).toFixed(1)}% below the high.` : `52주 최고가는 ${usd2(hl.hi)}, 최저가는 ${usd2(hl.lo)}입니다. 최근 가격(${usd2(hl.price)})은 최고가보다 ${Math.abs(hl.offHi).toFixed(1)}% ${hl.offHi < 0 ? "낮습니다" : "높습니다"}.`]);
  }
  if (!rows.length) return { html: "", faq };
  const html = `<div class="card"><h2>${en ? "Upcoming dates & 52-week range" : "다가오는 일정 · 52주 범위"}</h2><dl class="up-k">` + rows.map(([k, v, href]) => `<div><dt>${escH(k)}</dt><dd>${escH(v)}${href ? ` <a href="${href}">${en ? "more" : "자세히"} ›</a>` : ""}</dd></div>`).join("") + `</dl></div>`;
  return { html, faq };
}
// 실적 발표 전날 → 다음 날 주가 반응 (최근 8번)
function reactStats(re) { const m = re.filter((x) => x.pct != null); return m.length >= 3 ? { n: m.length, avg: m.reduce((s, x) => s + Math.abs(x.pct), 0) / m.length, up: m.filter((x) => x.pct > 0).length } : null; }
function reactCard(t, name, re, st, en) {
  if (!st) return "";
  const L = en ? "/en" : "";
  return `<div class="card"><h2>${en ? "Stock reaction after earnings" : "실적 발표 후 주가 반응"}</h2><p class="sum" style="margin:0 0 8px">${escH(en ? `Over the last ${st.n} reports, ${name} stock moved ${st.avg.toFixed(1)}% on average (up or down) and rose ${st.up} times.` : `최근 ${st.n}번 실적 발표 때 ${name} 주가는 평균 ${st.avg.toFixed(1)}%(오르내림 합산) 움직였고, ${st.up}번 올랐습니다.`)}</p><table class="et"><tr><th>${en ? "Report date" : "발표일"}</th><th>${en ? "Before" : "발표 전"}</th><th>${en ? "After" : "발표 후"}</th><th>${en ? "Move" : "변동"}</th></tr>`
    + re.filter((x) => x.pct != null).slice(0, 4).map((x) => `<tr><td>${escH(fmtDay(x.day, en))}</td><td>${usd2(x.before[1])}</td><td>${usd2(x.after[1])}</td><td class="${x.pct >= 0 ? "up" : "dn"}">${(x.pct >= 0 ? "+" : "") + x.pct.toFixed(1)}%</td></tr>`).join("")
    + `</table><p class="asof" style="margin:8px 0 0">${en ? "Previous trading day's close to next trading day's close." : "발표 직전 거래일 종가 → 다음 거래일 종가 기준입니다."} <a href="${L}/earnings/${t}">${en ? "All recent reports" : "지난 실적 모두 보기"} ›</a></p></div>`;
}
// 검색 결과 제목: 똑같은 틀 문구 대신 이 페이지에서 답을 찾을 수 있는 것을 적음 (직접 쓴 제목은 그대로)
function stockTitle(t0, name, sym, d, en, g5, past) {
  if (!(en ? / Stock Price, Chart &amp; Outlook \(/ : / 주가 실시간·차트·전망 \(/).test(t0)) return null;
  const lb = symLabel(name, sym, en), ne = nextEarn(d), pays = !!divTtm(d.ev?.div, d.q?.price);
  if (en) {
    const day = ne && !ne.est ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(ne.day + "T12:00:00Z")) : "";
    const tail = g5 ? "5-Year Return" : "52-Week Range";
    return day ? `${lb} Stock: Earnings ${day}, Price & ${tail}` : `${lb} Stock Price${ne ? ", Earnings Date" : pays ? ", Dividend" : ""} & ${tail}`;
  }
  const nm = name.toUpperCase() === sym ? `${name} 주가` : `${name} 주가 (${sym})`;
  return `${nm} 1주 가격 원화${pays ? (d.etf ? "·분배금" : "·배당금") : ""}${ne ? "·실적 발표일" : ""}${past ? "·과거 수익률" : ""}`;
}
async function stockPage(t, en) {
  const tpl = await stockTemplate(t, en);
  if (!tpl) return { html: "" };
  const sym = t.toUpperCase();
  const name = ((tpl.match(/<h1>([^<]+?)\s*<span/) || [])[1] || sym).trim().replace(/&amp;/g, "&"); // 템플릿의 &amp; → & (출력할 때 다시 이스케이프)
  let block = "", up = { html: "", faq: [] }, sd = null, wi = { html: "", faq: [], g5: null }, st = null, rcH = "";
  try {
    const d = sd = await stockData(sym);
    const koNews = !en && d.news.length ? await toKo(d.news.map((n) => n.title)) : null;
    block = stockBlock(sym, name, d, en, koNews);
    up = upcomingCard(sym, name, d, en);
    const [w, re] = await Promise.all([whatIfCard(sym, name, d, en).catch(() => null), earnReactions(sym, (d.ev?.earn || []).slice(-8)).catch(() => [])]);
    if (w) { wi = w; up.faq = [...up.faq, ...w.faq]; }
    re.reverse(); st = reactStats(re); rcH = reactCard(t, name, re, st, en);
  } catch (e) { if (process.env.DEBUG_FIN) console.error(e); }
  let html = tpl.replace(/<title>([^<]*)<\/title>/, (m0, t0) => { const len = (x) => x.replace(/&amp;/g, "&").length; if (len(t0) <= 70) return m0; let t1 = t0.replace(/ \| ASTRO IRON$/, ""); if (len(t1) > 70) t1 = t1.replace(" Stock Price, Chart &amp; Outlook ", " Price &amp; Outlook "); return `<title>${t1}</title>`; }).replace("</head>", STOCK_CSS + "</head>")
    .replace(/content="https:\/\/astroiron\.com\/og-v2(-en)?\.png"/, `content="https://astroiron.com/og/stock/${t}${en ? "-en" : ""}.png"`);
  const nt = sd && stockTitle((tpl.match(/<title>([^<]*)/) || [])[1] || "", name, sym, sd, en, wi.g5, wi.past);
  if (nt) { const full = escH(nt.length <= 52 ? nt + " | ASTRO IRON" : nt); html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${full}</title>`).replace(/(<meta property="og:title" content=")[^"]*"/, (m0, a) => a + escH(nt) + '"'); }
  if (sd) { // 검색·공유 설명을 종목별 실제 수치로
    const de = stockDesc((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "", name, sym, sd, en, wi.g5, st);
    if (de) html = html.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g, (m0, a) => a + de + '"');
  }
  const iN = html.indexOf('<div class="card note">'), i = iN > 0 ? iN : html.indexOf('<div class="card"><h2>'); // 시세·지표 → 직접 쓴 해설 순서
  const peersH = block ? await sectorPeersHtml(sym, en).catch(() => "") : "";
  const etfB = block ? await etfInfoBlock(sym, en, sd ? divTtm(sd.ev?.div, sd.q?.price)?.yld : null).catch(() => ({ html: "", faq: [] })) : { html: "", faq: [] };
  if (etfB.faq.length) up.faq = [...etfB.faq, ...(up.faq || [])];
  if (block && i > 0) html = html.slice(0, i) + block + wi.html + etfB.html + up.html + rcH + compareLinksHtml(t, en) + peersH + "\n" + html.slice(i);
  if (up.faq.length) { // 데이터로 채운 FAQ를 기존 FAQ 앞에 (화면 + 구조화 데이터)
    const fq = up.faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
    html = html.replace(/(<div class="card"><h2>(?:자주 묻는 질문|FAQ)<\/h2>)/, (m0) => m0 + fq);
    html = html.replace(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"FAQPage"[\s\S]*?)<\/script>/, (m0, js) => {
      try { const o = JSON.parse(js); o.mainEntity = [...up.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })), ...(o.mainEntity || [])]; return `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`; } catch { return m0; }
    });
  }
  { const dup = `${name}${en ? " " : ""}(${sym})`, lb = symLabel(name, sym, en); if (dup !== lb) for (const [a, b] of new Set([[dup, lb], [escH(dup), escH(lb)]])) html = html.split(a).join(b); } // "UPS(UPS)", "알파벳(구글)(GOOGL)" 정리
  { const sb = SHARE_BAR[en ? "en" : "ko"], fq = html.search(/<div class="card"><h2>(?:자주 묻는 질문|FAQ)<\/h2>/); html = fq > 0 ? html.slice(0, fq) + sb + html.slice(fq) : html.replace('<footer class="sf"', sb + '<footer class="sf"'); }
  return { html, partial: !block || !sd || sd.partial };
}

export { adrCapUsd, curMoney, earnPage, foreignFacts, fxToUsd, listCurrency, usdRange, nextDiv, nextEarn, sparkPath, stockData, stockHist, stockPage, stockTemplate };
