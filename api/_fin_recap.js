// 일일·주간·월간 시황 페이지와 저장 (api/finance.js에서 분리)
import "../js/market-clock.js";
import { EV, KEY, PLAIN, SNAP_TOK, SNAP_URL, earnCal, noDiv, prevOf, shareGet, shareSet, snapCmd, yahooJson } from "./_fin_core.js";
import { releaseCalendar, usd2 } from "./_fin_official.js";
import { escH, fmtWhen, padDesc, relShell } from "./_fin_html.js";
import { CAL_KIND } from "./_fin_release.js";
import { SECTORS, stockNames } from "./_fin_market.js";
import { josa } from "./_fin_compare.js";

// ── 미국 증시 주간 정리 (/weekly = 직전 완료 주, /weekly/YYYY-MM-DD = 그 주 월요일) ──
// 매주 자동으로 새 글이 생기는 셈: 지수·자산·섹터·종목 주간 등락, 그 주 실적 결과와 경제지표 발표를 데이터로 정리.
// 같은 주 페이지는 같은 데이터로 다시 만들어지므로(규칙 기반 문장) 내용이 흔들리지 않는다.
const WEEKLY_START = "2026-01-05";
const WK_ASSETS = [
  ["^GSPC", "S&P 500", "S&P 500"], ["^IXIC", "나스닥 종합", "Nasdaq Composite"], ["^DJI", "다우존스", "Dow Jones"], ["^RUT", "러셀 2000", "Russell 2000"],
  ["^VIX", "VIX(변동성 지수)", "VIX"], ["^TNX", "미 국채 10년 금리", "10-year Treasury yield"], ["DX-Y.NYB", "달러 인덱스", "US dollar index"],
  ["KRW=X", "원·달러 환율", "USD/KRW"], ["GC=F", "금", "Gold"], ["CL=F", "WTI 유가", "WTI crude"], ["BTC-USD", "비트코인", "Bitcoin"],
];
const SECTOR_EN = { XLK: "Technology", XLF: "Financials", XLE: "Energy", XLV: "Health care", XLY: "Consumer discretionary", XLI: "Industrials", XLP: "Consumer staples", XLU: "Utilities", XLB: "Materials", XLRE: "Real estate", XLC: "Communication services" };
const _wkCache = new Map();
const etDayOf = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
const addDays = (iso, n) => new Date(Date.parse(iso + "T12:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
function latestWeekMonday() { // 직전에 끝난 주의 월요일 (토·일이면 이번 주, 평일이면 지난주)
  const today = etDayOf(Date.now()), dow = new Date(today + "T12:00:00Z").getUTCDay();
  const thisMon = addDays(today, -((dow + 6) % 7));
  return dow === 0 || dow === 6 ? thisMon : addDays(thisMon, -7);
}
// Yahoo가 최근 거래일 종가를 몇 시간씩 비워 두는 일이 있음(2026-12-22: 전 종목). 그대로 두면 전날 값이 그날 값처럼 나오거나 휴장일로 오해함
// → 그날 마감 현재가(meta), 지수는 그것도 없으면 시간별 자료의 마지막 값(잠정치, est)으로 채움. 24시간 거래되는 환율·선물·코인·달러지수는 대상 아님
const usSession = (sym) => !/=|^BTC-|^DX-/.test(sym);
async function hourlyClose(sym, day) {
  if (day < addDays(etDayOf(Date.now()), -6)) return null;
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1h`).catch(() => null);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || []; let v = null;
  for (let i = 0; i < ts.length; i++) if (cl[i] != null && etDayOf(ts[i] * 1000) === day) v = cl[i];
  return v;
}
async function fillClose(sym, r, day) {
  const m = r?.meta || {}, t = (m.regularMarketTime || 0) * 1000;
  if (m.regularMarketPrice > 0 && etDayOf(t) === day && +new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", hour12: false }).format(new Date(t)) >= 13) return { v: m.regularMarketPrice }; // 단축 거래일은 13시 마감
  // 다음 거래일 장이 열리면 현재가는 그날 값으로 바뀜 → 하루짜리 차트의 '전일 종가'가 비어 있는 날의 공식 종가(2026-12-23 확인: 전날 적어 둔 종가 6개와 모두 같음)
  if (etDayOf(t) > day && prevTradeDay(etDayOf(t)) === day) {
    const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=1d${EV}`).catch(() => null), r1 = j?.chart?.result?.[0], q = r1?.meta || {}, c = prevOf(r1, sym);
    if (c > 0 && q.regularMarketTime && prevTradeDay(etDayOf(q.regularMarketTime * 1000)) === day) { const v = noDiv(c, PLAIN.test(sym) ? await hourlyClose(sym, day) : null, day); return v === c ? { v } : { v, est: true }; }
  }
  const v = await hourlyClose(sym, day); return v != null ? { v, est: true } : null;
}
async function weekMove(sym, mon) { // 그 주 마지막 종가 vs 직전 주 마지막 종가
  const p1 = Math.floor(Date.parse(addDays(mon, -12) + "T00:00:00Z") / 1000), p2 = Math.floor(Date.parse(addDays(mon, 6) + "T00:00:00Z") / 1000);
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=${p1}&period2=${p2}&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || [];
  let prev = null, last = null, lastDay = "", est; const fri = addDays(mon, 4), sun = addDays(mon, 6), want = isTradeDay(fri) ? fri : prevTradeDay(fri);
  for (let i = 0; i < ts.length; i++) {
    if (cl[i] == null) continue;
    const d = etDayOf(ts[i] * 1000);
    if (d < mon) prev = cl[i]; else if (d <= (sym === "BTC-USD" ? sun : fri)) { last = cl[i]; lastDay = d; }
  }
  if (usSession(sym) && lastDay < want) { const f = await fillClose(sym, r, want); if (f) { last = f.v; est = f.est; } else if (sym !== "^TNX") return null; } // 채권 휴장일은 국채 금리만 하루 빠질 수 있음
  if (prev == null || last == null) return null;
  return { prev, last, pct: ((last - prev) / prev) * 100, ...(est && { est }) };
}
async function pooled(items, n, fn) { const out = new Array(items.length); let k = 0; await Promise.all(Array.from({ length: n }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i]).catch(() => null); } })); return out; }
// ── 지난 마감·주간 정리 스냅샷 (Upstash Redis): 확정된 날의 데이터는 한 번 만들면 저장해 두고 다시 씀 ──
let _snapState = "off";
function setSnapState(v) { _snapState = v; } // 다른 파일에서 상태를 바꿀 때
async function snapGet(key) {
  if (!SNAP_URL || !SNAP_TOK) { _snapState = "off"; return null; }
  try { const v = await snapCmd(["GET", key], 1500); _snapState = v ? "hit" : "miss"; return v ? JSON.parse(v) : null; } catch { _snapState = "err"; return null; }
}
async function snapSet(key, d) {
  if (!SNAP_URL || !SNAP_TOK) return;
  const { names, ...rest } = d; // 종목 이름표는 매번 따로 불러오므로 빼고 저장
  try { await snapCmd(["SET", key, JSON.stringify(rest)], 3000); _snapState = "saved"; } catch { /* 저장 실패는 무시 */ }
}
// 거의 다 받은 자료만 저장: 3대 지수를 포함한 지수 8개·종목 90% 이상, 실적 일정도 받은 경우
const recapFull = (d, tks, earn) => d.assets.length >= 8 && ["^GSPC", "^IXIC", "^DJI"].every((s) => d.assets.some((x) => x.sym === s)) && d.stocks.length >= Math.max(100, tks.length * 0.9) && (!KEY || !!earn) && ![...d.assets, ...d.sectors, ...d.stocks].some((x) => x.m.est); // 잠정치가 있으면 곧 다시 받음
const estNote = (d, en) => { const l = d.assets.filter((a) => a.m.est).map((a) => (en ? a.en : a.ko)); if ([...d.sectors, ...d.stocks].some((x) => x.m.est)) l.push(en ? "some sectors and stocks" : "일부 섹터·종목"); return l.length ? `<p class="note">${en ? `Preliminary: the official close for ${escH(l.join(", "))} is not available yet, so the last intraday value is shown.` : `잠정치: ${escH(l.join(", "))}의 공식 종가가 아직 나오지 않아 장중 마지막 값을 표시했습니다.`}</p>` : ""; };
// 그 기간의 공식 발표. 2026-12-29 전에 저장한 주간 정리에는 비어 있으므로 채워서 다시 저장.
// 일부만 받았으면 저장하지 않고, 받은 일정이 그 기간까지 거슬러 올라가지 않는 곳이 하나라도 있으면(해가 바뀌면 지난해 일정을 내림) 빠진 목록이 되므로 비워 둠
async function addRel(d, from, to, key) {
  if (d.rel?.length) return d;
  const cal = await releaseCalendar(400).catch(() => []);
  d.rel = !(cal.since <= from) ? [] : cal.filter((e) => { const x = etDayOf(e.at); return x >= from && x <= to; });
  if (key && d.rel.length && !cal.partial) await snapSet(key, d);
  return d;
}
async function weeklyData(mon) {
  const hit = _wkCache.get(mon); if (hit && Date.now() - hit.t < 6 * 3600e3) return hit.d;
  const final = mon < latestWeekMonday(); // 지난 주 = 확정
  if (final) { const sn = await snapGet("snap:wk:" + mon); if (sn) { const d = await addRel({ ...sn, names: await stockNames() }, mon, addDays(mon, 4), "snap:wk:" + mon); _wkCache.set(mon, { t: Date.now(), d }); return d; } }
  else { const x = await shareGet("wk:" + mon, 6 * 3600); if (x) { const d = await addRel({ ...x.d, names: await stockNames() }, mon, addDays(mon, 4)); _wkCache.set(mon, { t: x.t, d }); _snapState = "live"; return d; } }
  const names = await stockNames(), tks = Object.keys(names.ko);
  const [assets, sectors, stocks, earn, cal] = await Promise.all([
    pooled(WK_ASSETS, 11, (a) => weekMove(a[0], mon)),
    pooled(SECTORS, 11, (s) => weekMove(s[0], mon)),
    pooled(tks, 24, (t) => weekMove(t, mon)),
    KEY ? earnCal(mon, addDays(mon, 4)).catch(() => null) : null,
    addRel({}, mon, addDays(mon, 4)),
  ]);
  const d = {
    assets: WK_ASSETS.map((a, i) => ({ sym: a[0], ko: a[1], en: a[2], m: assets[i] })).filter((x) => x.m),
    sectors: SECTORS.map((s, i) => ({ sym: s[0], ko: s[1], en: SECTOR_EN[s[0]] || s[1], m: sectors[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    stocks: tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, m: stocks[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    earn: (earn || []).filter((r) => r && typeof r.epsActual === "number" && (names.ko[r.symbol] || (r.revenueEstimate || 0) >= 10e9))
      .sort((a, b) => (b.revenueEstimate || 0) - (a.revenueEstimate || 0)).slice(0, 24),
    rel: cal.rel,
    names,
  };
  const full = recapFull(d, tks, earn); if (!full) d.partial = true;
  if (d.assets.length) { if (_wkCache.size > 60) _wkCache.clear(); _wkCache.set(mon, { t: full ? Date.now() : Date.now() - 6 * 3600e3 + 300e3, d }); } // 덜 받은 자료는 5분만
  if (full) { if (final) await snapSet("snap:wk:" + mon, d); else { const { names: _n, ...rest } = d; await shareSet("wk:" + mon, 6 * 3600, rest); } }
  return d;
}
async function weeklyPage(en, monArg) {
  const latest = latestWeekMonday(), mon = monArg || latest;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mon) || new Date(mon + "T12:00:00Z").getUTCDay() !== 1 || mon < WEEKLY_START || mon > latest) return null;
  const d = await weeklyData(mon), fri = addDays(mon, 4);
  const sgn = (v, digits = 2) => (v >= 0 ? "+" : "") + v.toFixed(digits) + "%";
  const cls = (v) => (v >= 0 ? "up" : "dn");
  const rangeL = en
    ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(mon + "T12:00:00Z")) + "–" + new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(new Date(fri + "T12:00:00Z"))
    : new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(new Date(mon + "T12:00:00Z")) + "~" + new Intl.DateTimeFormat("ko-KR", mon.slice(5, 7) === fri.slice(5, 7) ? { timeZone: "UTC", day: "numeric" } : { timeZone: "UTC", month: "long", day: "numeric" }).format(new Date(fri + "T12:00:00Z"));
  const A = Object.fromEntries(d.assets.map((a) => [a.sym, a]));
  const nm = (x) => (en ? x.en : x.ko);
  const level = (a) => { const v = a.m.last; if (a.sym === "^TNX") return (v > 20 ? v / 10 : v).toFixed(2) + "%"; if (a.sym === "KRW=X") return v.toLocaleString("en-US", { maximumFractionDigits: 1 }) + (en ? " KRW" : "원"); if (a.sym === "^VIX") return v.toFixed(2); return (/^\^|DX-Y/.test(a.sym) ? "" : "$") + v.toLocaleString("en-US", { maximumFractionDigits: 2 }); };
  const chg = (a) => { if (a.sym === "^TNX") { const k = a.m.last > 20 ? 10 : 1; const bp = Math.round(((a.m.last - a.m.prev) / k) * 100); return (bp >= 0 ? "+" : "") + bp + "bp"; } return sgn(a.m.pct); };
  // 요약 문단 (데이터 기반 문장)
  const S = [];
  const idx = ["^GSPC", "^IXIC", "^DJI"].map((s) => A[s]).filter(Boolean);
  if (idx.length) S.push(en ? `For the week of ${rangeL}, ${idx.map((a) => `the ${a.en} ${a.m.pct >= 0 ? "rose" : "fell"} ${Math.abs(a.m.pct).toFixed(2)}%`).join(", ")}.`
                            : `${rangeL} 주간 미국 증시는 ${idx.map((a) => `${a.ko} ${sgn(a.m.pct)}`).join(", ")}로 마감했습니다.`);
  if (d.sectors.length > 1) { const b = d.sectors[0], w = d.sectors[d.sectors.length - 1];
    S.push(en ? `${b.en} (${b.sym}) led the sectors at ${sgn(b.m.pct)}, while ${w.en} (${w.sym}) lagged at ${sgn(w.m.pct)}.` : `섹터별로는 ${b.ko}(${b.sym}) ${sgn(b.m.pct)}가 가장 강했고 ${w.ko}(${w.sym}) ${sgn(w.m.pct)}가 가장 약했습니다.`); }
  if (A["^TNX"]) S.push(en ? `The 10-year Treasury yield ended at ${level(A["^TNX"])} (${chg(A["^TNX"])}).` : `미 국채 10년 금리는 ${level(A["^TNX"])}(${chg(A["^TNX"])})로 마감했습니다.`);
  if (A["^VIX"]) S.push(en ? `The VIX closed at ${level(A["^VIX"])}.` : `변동성 지수(VIX)는 ${level(A["^VIX"])}입니다.`);
  if (d.stocks.length > 2) { const t = d.stocks[0], b = d.stocks[d.stocks.length - 1];
    S.push(en ? `Among the ${d.stocks.length} stocks we track, ${t.en} gained the most (${sgn(t.m.pct, 1)}) and ${b.en} lost the most (${sgn(b.m.pct, 1)}).` : `ASTRO IRON 종목 ${d.stocks.length}개 중 ${t.ko}(${sgn(t.m.pct, 1)})${josa(t.ko, "이", "가").slice(t.ko.length)} 가장 많이 올랐고 ${b.ko}(${sgn(b.m.pct, 1)})${josa(b.ko, "이", "가").slice(b.ko.length)} 가장 많이 내렸습니다.`); }
  if (d.earn.length) { const beat = d.earn.filter((r) => typeof r.epsEstimate === "number" && r.epsActual > r.epsEstimate).length;
    S.push(en ? `${beat} of ${d.earn.length} major companies that reported beat EPS estimates.` : `실적을 발표한 주요 기업 ${d.earn.length}곳 중 ${beat}곳이 EPS 예상치를 웃돌았습니다.`); }
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}.bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}.bar .l{flex:0 0 118px}.bar .t{flex:1;height:10px;background:var(--soft);border-radius:6px;position:relative;overflow:hidden}.bar .t i{position:absolute;top:0;bottom:0;border-radius:6px}.bar .v{flex:0 0 64px;text-align:right;font-variant-numeric:tabular-nums}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.arch a{display:inline-block;margin:4px 10px 4px 0;font-weight:600}</style>`;
  if (!d.assets.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  body += estNote(d, en);
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (d.assets.length) body += `<h2>${en ? "Indexes & assets" : "주요 지수·자산"}</h2><table class="wt"><tr><th>${en ? "Asset" : "구분"}</th><th>${en ? "Close" : "종가"}</th><th>${en ? "Week" : "주간"}</th></tr>`
    + d.assets.map((a) => `<tr><td>${escH(nm(a))}</td><td>${escH(level(a))}</td><td class="${cls(a.m.last - a.m.prev)}">${escH(chg(a))}</td></tr>`).join("") + `</table>`;
  if (d.sectors.length) { const mx = Math.max(...d.sectors.map((s) => Math.abs(s.m.pct)), 1);
    body += `<h2>${en ? "Sector performance (SPDR ETFs)" : "섹터별 주간 등락 (섹터 ETF)"}</h2>` + d.sectors.map((s) => { const w = Math.round((Math.abs(s.m.pct) / mx) * 50);
      return `<div class="bar"><span class="l">${escH(nm(s))} <span class="meta">${s.sym}</span></span><span class="t"><i style="${s.m.pct >= 0 ? `left:50%;width:${w}%;background:var(--up)` : `right:50%;width:${w}%;background:var(--down)`}"></i></span><span class="v ${cls(s.m.pct)}">${escH(sgn(s.m.pct))}</span></div>`; }).join(""); }
  if (d.stocks.length > 9) {
    const li = (x) => `<li><a href="${en ? "/en" : ""}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta" style="min-width:0">${x.sym}</span> <span class="${cls(x.m.pct)}" style="min-width:0;margin-left:auto">${escH(sgn(x.m.pct, 1))}</span></li>`;
    body += `<h2>${en ? "Biggest movers among our stock pages" : "ASTRO IRON 종목 주간 상승·하락 TOP 5"}</h2><div class="two"><div class="card"><b>${en ? "Top gainers" : "많이 오른 종목"}</b><ul class="past">${d.stocks.slice(0, 5).map(li).join("")}</ul></div><div class="card"><b>${en ? "Top losers" : "많이 내린 종목"}</b><ul class="past">${d.stocks.slice(-5).reverse().map(li).join("")}</ul></div></div>`;
  }
  if (d.earn.length) {
    body += `<h2>${en ? "Earnings results" : "실적 발표 결과"}</h2><table class="wt"><tr><th>${en ? "Company" : "기업"}</th><th>EPS</th><th>${en ? "Est." : "예상"}</th><th>${en ? "Surprise" : "서프라이즈"}</th></tr>`
      + d.earn.map((r) => { const n = (en ? d.names.en[r.symbol] : d.names.ko[r.symbol]); const sp = typeof r.epsEstimate === "number" && r.epsEstimate !== 0 ? ((r.epsActual - r.epsEstimate) / Math.abs(r.epsEstimate)) * 100 : null;
        const label = n ? `<a href="${en ? "/en" : ""}/stocks/${r.symbol.toLowerCase()}.html">${escH(n)}</a> <span class="meta">${r.symbol}</span>` : escH(r.symbol);
        return `<tr><td>${label}</td><td>${usd2(r.epsActual)}</td><td>${typeof r.epsEstimate === "number" ? usd2(r.epsEstimate) : "–"}</td><td class="${sp == null ? "" : cls(sp)}">${sp == null ? "–" : escH(sgn(sp, 1))}</td></tr>`; }).join("") + `</table>`;
  }
  if (d.rel.length) {
    body += `<h2>${en ? "Economic releases" : "경제지표 발표"}</h2><ul class="past">` + d.rel.map((e) => {
      const kind = e.id.startsWith("fomc-") ? "fomc" : e.id.split("-")[1], K = CAL_KIND[kind];
      const name = en ? (K ? K.en : e.note) : e.t.replace(/^\S+\s/, "");
      const href = K && K.page ? (en ? "/en/" : "/") + K.page : "";
      return `<li><span>${escH(fmtWhen(e.at, en, false))}</span>${href ? `<a href="${href}">${escH(name)}</a>` : escH(name)}</li>`;
    }).join("") + `</ul>`;
  }
  // 지난 주간 정리 목록
  const arch = []; for (let m = latest, i = 0; m >= WEEKLY_START && i < 12; m = addDays(m, -7), i++) if (m !== mon) arch.push(m);
  body += `<div class="rel"><div class="rt">${en ? "Previous weekly recaps" : "지난 주간 정리"}</div><div class="arch">` + arch.map((m) => `<a href="${en ? "/en" : ""}/weekly/${m}">${escH(en ? m : m.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (x, y, mo, dd) => `${+mo}월 ${+dd}일 주`))}</a>`).join("") + `</div>`
    + `<a href="${en ? "/en/" : "/"}earnings">${en ? "Earnings calendar this week" : "이번 주 실적 발표 일정"}</a><a href="${en ? "/en/" : "/"}calendar">${en ? "Economic calendar" : "경제지표 발표 일정"}</a></div>`;
  const isLatest = mon === latest, base = "https://astroiron.com";
  const path = `weekly/${mon}`, url = `${base}${en ? "/en/" : "/"}${path}`;
  const title = (en ? `US Stock Market Weekly Recap — ${rangeL}` : `미국 증시 주간 정리 (${rangeL}) · 지수·섹터·실적`) + " | ASTRO IRON";
  const desc = padDesc(S.slice(0, 2).join(" "), en ? "Weekly recap of the S&P 500, Nasdaq and Dow, sector moves, top gainers and losers, and earnings." : "S&P 500·나스닥·다우 주간 등락과 섹터, 많이 오르고 내린 종목, 실적 발표를 정리했습니다.");
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: title.replace(" | ASTRO IRON", ""), datePublished: addDays(mon, 5) + "T09:00:00+09:00", dateModified: addDays(mon, 5) + "T09:00:00+09:00", inLanguage: en ? "en" : "ko", author: { "@type": "Organization", name: "ASTRO IRON" }, publisher: { "@type": "Organization", name: "ASTRO IRON" }, mainEntityOfPage: url },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Weekly recap" : "주간 정리", item: url }] },
  ];
  const html = relShell({ en, k: path, title, desc, url, ld, ogImage: `${base}/og/weekly/${mon}${en ? "-en" : ""}.png`,
    kw: en ? "stock market weekly recap,stock market this week,S&P 500 weekly,Nasdaq weekly,sector performance" : "미국 증시 주간 정리,미국주식 이번주,나스닥 주간,S&P500 주간,섹터 등락,미국 증시 요약",
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? "Weekly recap" : "주간 정리",
    h1: en ? `US Stock Market Weekly Recap · ${rangeL}` : `미국 증시 주간 정리 · ${rangeL}`,
    lead: en ? "Index, sector and stock moves for the week, with earnings results and economic releases. Built automatically from market data." : "한 주 동안의 지수·섹터·종목 등락과 실적 결과, 경제지표 발표를 시장 데이터로 자동 정리했습니다.",
    body, disc: en ? "Not investment advice. Weekly changes compare the week's last close with the previous week's last close; data may be delayed or revised." : "투자 권유가 아닙니다. 주간 등락은 그 주 마지막 종가와 직전 주 마지막 종가를 비교한 값이며, 데이터는 지연·수정될 수 있습니다." });
  const complete = d.assets.length >= 8 && d.stocks.length >= 100;
  return { ttl: !complete || d.partial ? 600 : isLatest ? 21600 : 2592000, html, mon, empty: !d.assets.length };
}
// ── 미국 증시 월간 정리 (/monthly = 지난달, /monthly/YYYY-MM) ── 그달 마지막 종가 vs 전달 마지막 종가
const MONTHLY_START = "2026-01";
const _moCache = new Map();
const ymAdd = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
function latestMonth() { return ymAdd(etDayOf(Date.now()).slice(0, 7), -1); } // 끝난 달 중 가장 최근
async function monthMove(sym, ym) {
  const first = ym + "-01", nextFirst = ymAdd(ym, 1) + "-01";
  const p1 = Math.floor(Date.parse(addDays(first, -12) + "T00:00:00Z") / 1000), p2 = Math.floor(Date.parse(addDays(nextFirst, 1) + "T00:00:00Z") / 1000);
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=${p1}&period2=${p2}&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || [];
  let prev = null, last = null, lastDay = "", est, hi = -Infinity, lo = Infinity; const want = prevTradeDay(nextFirst);
  for (let i = 0; i < ts.length; i++) {
    if (cl[i] == null) continue;
    const d = etDayOf(ts[i] * 1000);
    if (d < first) prev = cl[i]; else if (d < nextFirst) { last = cl[i]; lastDay = d; hi = Math.max(hi, cl[i]); lo = Math.min(lo, cl[i]); }
  }
  if (usSession(sym) && lastDay < want) { const f = await fillClose(sym, r, want); if (f) { last = f.v; est = f.est; hi = Math.max(hi, last); lo = Math.min(lo, last); } else if (sym !== "^TNX") return null; }
  if (prev == null || last == null) return null;
  return { prev, last, hi, lo, pct: ((last - prev) / prev) * 100, ...(est && { est }) };
}
async function monthlyData(ym) {
  const hit = _moCache.get(ym); if (hit && Date.now() - hit.t < 6 * 3600e3) return hit.d;
  const sn = await snapGet("snap:mo:" + ym); if (sn) { const d = { ...sn, names: await stockNames() }; _moCache.set(ym, { t: Date.now(), d }); return d; }
  const names = await stockNames(), tks = Object.keys(names.ko);
  const [assets, sectors, stocks] = await Promise.all([
    pooled(WK_ASSETS, 11, (a) => monthMove(a[0], ym)),
    pooled(SECTORS, 11, (s) => monthMove(s[0], ym)),
    pooled(tks, 24, (t) => monthMove(t, ym)),
  ]);
  const d = {
    assets: WK_ASSETS.map((a, i) => ({ sym: a[0], ko: a[1], en: a[2], m: assets[i] })).filter((x) => x.m),
    sectors: SECTORS.map((s, i) => ({ sym: s[0], ko: s[1], en: SECTOR_EN[s[0]] || s[1], m: sectors[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    stocks: tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, m: stocks[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    names,
  };
  const full = recapFull(d, tks, true); if (!full) d.partial = true;
  if (d.assets.length) { if (_moCache.size > 30) _moCache.clear(); _moCache.set(ym, { t: full ? Date.now() : Date.now() - 6 * 3600e3 + 300e3, d }); }
  if (full) await snapSet("snap:mo:" + ym, d);
  return d;
}
async function monthlyPage(en, ymArg) {
  const latest = latestMonth(), ym = ymArg || latest;
  if (!/^\d{4}-\d{2}$/.test(ym) || ym < MONTHLY_START || ym > latest) return null;
  const d = await monthlyData(ym);
  const sgn = (v, digits = 2) => (v >= 0 ? "+" : "") + v.toFixed(digits) + "%", cls = (v) => (v >= 0 ? "up" : "dn");
  const mL = (x) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", year: "numeric", month: "long" }).format(new Date(x + "-15T12:00:00Z"));
  const label = mL(ym), A = Object.fromEntries(d.assets.map((a) => [a.sym, a])), nm = (x) => (en ? x.en : x.ko);
  const level = (a) => { const v = a.m.last; if (a.sym === "^TNX") return (v > 20 ? v / 10 : v).toFixed(2) + "%"; if (a.sym === "KRW=X") return v.toLocaleString("en-US", { maximumFractionDigits: 1 }) + (en ? " KRW" : "원"); if (a.sym === "^VIX") return v.toFixed(2); return (/^\^|DX-Y/.test(a.sym) ? "" : "$") + v.toLocaleString("en-US", { maximumFractionDigits: 2 }); };
  const chg = (a) => { if (a.sym === "^TNX") { const k = a.m.last > 20 ? 10 : 1; const bp = Math.round(((a.m.last - a.m.prev) / k) * 100); return (bp >= 0 ? "+" : "") + bp + "bp"; } return sgn(a.m.pct); };
  const S = [], idx = ["^GSPC", "^IXIC", "^DJI"].map((s) => A[s]).filter(Boolean);
  if (idx.length) S.push(en ? `In ${label}, ${idx.map((a) => `the ${a.en} ${a.m.pct >= 0 ? "rose" : "fell"} ${Math.abs(a.m.pct).toFixed(2)}%`).join(", ")}.` : `${label} 미국 증시는 한 달 동안 ${idx.map((a) => `${a.ko} ${sgn(a.m.pct)}`).join(", ")}를 기록했습니다.`);
  if (d.sectors.length > 1) { const b = d.sectors[0], w = d.sectors[d.sectors.length - 1];
    S.push(en ? `${b.en} (${b.sym}) was the best sector at ${sgn(b.m.pct)} and ${w.en} (${w.sym}) the weakest at ${sgn(w.m.pct)}.` : `섹터별로는 ${b.ko}(${b.sym}) ${sgn(b.m.pct)}가 가장 강했고 ${w.ko}(${w.sym}) ${sgn(w.m.pct)}가 가장 약했습니다.`); }
  if (A["^TNX"]) S.push(en ? `The 10-year Treasury yield ended the month at ${level(A["^TNX"])} (${chg(A["^TNX"])}).` : `미 국채 10년 금리는 ${level(A["^TNX"])}(${chg(A["^TNX"])})로 마감했습니다.`);
  if (A["BTC-USD"]) S.push(en ? `Bitcoin moved ${sgn(A["BTC-USD"].m.pct)} and gold ${A["GC=F"] ? sgn(A["GC=F"].m.pct) : "n/a"}.` : `비트코인은 ${sgn(A["BTC-USD"].m.pct)}${A["GC=F"] ? `, 금은 ${sgn(A["GC=F"].m.pct)}` : ""} 움직였습니다.`);
  if (d.stocks.length > 2) { const t = d.stocks[0], b = d.stocks[d.stocks.length - 1], ups = d.stocks.filter((x) => x.m.pct > 0).length;
    S.push(en ? `${ups} of the ${d.stocks.length} stocks we track rose; ${t.en} gained the most (${sgn(t.m.pct, 1)}) and ${b.en} fell the most (${sgn(b.m.pct, 1)}).` : `ASTRO IRON 종목 ${d.stocks.length}개 중 ${ups}개가 올랐고, ${t.ko}(${sgn(t.m.pct, 1)})${josa(t.ko, "이", "가").slice(t.ko.length)} 가장 많이 올랐으며 ${b.ko}(${sgn(b.m.pct, 1)})${josa(b.ko, "이", "가").slice(b.ko.length)} 가장 많이 내렸습니다.`); }
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}.bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}.bar .l{flex:0 0 118px}.bar .t{flex:1;height:10px;background:var(--soft);border-radius:6px;position:relative;overflow:hidden}.bar .t i{position:absolute;top:0;bottom:0;border-radius:6px}.bar .v{flex:0 0 64px;text-align:right;font-variant-numeric:tabular-nums}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.arch a{display:inline-block;margin:4px 10px 4px 0;font-weight:600}</style>`;
  if (!d.assets.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  body += estNote(d, en);
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (d.assets.length) body += `<h2>${en ? "Indexes & assets" : "주요 지수·자산"}</h2><table class="wt"><tr><th>${en ? "Asset" : "구분"}</th><th>${en ? "Month-end" : "월말 종가"}</th><th>${en ? "Month" : "월간"}</th></tr>`
    + d.assets.map((a) => `<tr><td>${escH(nm(a))}</td><td>${escH(level(a))}</td><td class="${cls(a.m.last - a.m.prev)}">${escH(chg(a))}</td></tr>`).join("") + `</table>`;
  const UPC = en ? "#16A34A" : "#E5484D", DNC = en ? "#DC2626" : "#3B6FE0";
  if (d.sectors.length) { const mx = Math.max(...d.sectors.map((s) => Math.abs(s.m.pct)), 1);
    body += `<h2>${en ? "Sector performance (SPDR ETFs)" : "섹터별 월간 등락 (섹터 ETF)"}</h2>` + d.sectors.map((s) => { const w = Math.round((Math.abs(s.m.pct) / mx) * 50);
      return `<div class="bar"><span class="l">${escH(nm(s))} <span class="meta">${s.sym}</span></span><span class="t"><i style="${s.m.pct >= 0 ? `left:50%;width:${w}%;background:${UPC}` : `right:50%;width:${w}%;background:${DNC}`}"></i></span><span class="v ${cls(s.m.pct)}">${escH(sgn(s.m.pct))}</span></div>`; }).join(""); }
  if (d.stocks.length > 19) {
    const li = (x) => `<li><a href="${en ? "/en" : ""}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta" style="min-width:0">${x.sym}</span> <span class="${cls(x.m.pct)}" style="min-width:0;margin-left:auto">${escH(sgn(x.m.pct, 1))}</span></li>`;
    body += `<h2>${en ? "Biggest movers of the month" : "월간 상승·하락 TOP 10"}</h2><div class="two"><div class="card"><b>${en ? "Top gainers" : "많이 오른 종목"}</b><ul class="past">${d.stocks.slice(0, 10).map(li).join("")}</ul></div><div class="card"><b>${en ? "Top losers" : "많이 내린 종목"}</b><ul class="past">${d.stocks.slice(-10).reverse().map(li).join("")}</ul></div></div>`;
  }
  // 그달의 주간 정리 + 지난 월간 정리
  const L = en ? "/en" : "", wk = [];
  for (let m = latestWeekMonday(), i = 0; m >= WEEKLY_START && i < 60; m = addDays(m, -7), i++) if (addDays(m, 4).slice(0, 7) === ym) wk.push(m);
  const arch = []; for (let m = latest, i = 0; m >= MONTHLY_START && i < 12; m = ymAdd(m, -1), i++) if (m !== ym) arch.push(m);
  body += `<div class="rel">${wk.length ? `<div class="rt">${en ? "Weekly recaps this month" : "이달의 주간 정리"}</div><div class="arch">${wk.reverse().map((m) => `<a href="${L}/weekly/${m}">${escH(en ? m : m.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (x, y, mo, dd) => `${+mo}월 ${+dd}일 주`))}</a>`).join("")}</div>` : ""}`
    + `<div class="rt">${en ? "Previous monthly recaps" : "지난 월간 정리"}</div><div class="arch">${arch.map((m) => `<a href="${L}/monthly/${m}">${escH(mL(m))}</a>`).join("")}</div>`
    + `<a href="${L}/daily">${en ? "Latest daily close recap" : "최근 일일 마감 정리"}</a><a href="${L}/52-week-highs">${en ? "52-week highs & lows" : "52주 신고가·신저가"}</a></div>`;
  const base = "https://astroiron.com", path = `monthly/${ym}`, url = `${base}${en ? "/en/" : "/"}${path}`;
  const title = (en ? `US Stock Market Monthly Recap — ${label}` : `미국 증시 월간 정리 (${label}) · 지수·섹터·종목`) + " | ASTRO IRON";
  const desc = padDesc(S.slice(0, 2).join(" "), en ? "Monthly recap of the S&P 500, Nasdaq and Dow, sector moves and the month's biggest gainers and losers." : "S&P 500·나스닥·다우 월간 등락과 섹터, 한 달 동안 많이 오르고 내린 종목을 정리했습니다.");
  const pub = ymAdd(ym, 1) + "-01";
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: title.replace(" | ASTRO IRON", ""), datePublished: pub + "T09:00:00+09:00", dateModified: pub + "T09:00:00+09:00", inLanguage: en ? "en" : "ko", author: { "@type": "Organization", name: "ASTRO IRON" }, publisher: { "@type": "Organization", name: "ASTRO IRON" }, mainEntityOfPage: url },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Monthly recap" : "월간 정리", item: url }] },
  ];
  const html = relShell({ en, k: path, title, desc, url, ld,
    kw: en ? "stock market monthly recap,stock market this month,S&P 500 monthly return,Nasdaq monthly,sector performance" : "미국 증시 월간 정리,미국주식 이번달,나스닥 월간,S&P500 월간 수익률,섹터 등락",
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? "Monthly recap" : "월간 정리",
    h1: en ? `US Stock Market Monthly Recap · ${label}` : `미국 증시 월간 정리 · ${label}`,
    lead: en ? "Index, sector and stock moves for the month, built automatically from market data." : "한 달 동안의 지수·섹터·종목 등락을 시장 데이터로 자동 정리했습니다.",
    body, disc: en ? "Not investment advice. Monthly changes compare the month's last close with the previous month's last close; data may be delayed or revised." : "투자 권유가 아닙니다. 월간 등락은 그달 마지막 종가와 전달 마지막 종가를 비교한 값이며, 데이터는 지연·수정될 수 있습니다." });
  const complete = d.assets.length >= 8 && d.stocks.length >= 100;
  return { ttl: !complete || d.partial ? 600 : ym === latest ? 86400 : 2592000, html, ym, empty: !d.assets.length };
}
// ── 미국 증시 일일 마감 정리 (/daily = 가장 최근 마감일, /daily/YYYY-MM-DD) ──
// 그날 종가 vs 직전 거래일 종가. 휴장일·주말은 페이지 없음(404). 주간 정리와 같은 데이터·문장 규칙.
const DAILY_START = "2026-07-01";
const isTradeDay = (d) => globalThis.nyClock.isOpen(d); // 휴장일 계산: js/market-clock.js
const prevTradeDay = (d) => { let x = addDays(d, -1); while (!isTradeDay(x)) x = addDays(x, -1); return x; };
const nextTradeDay = (d) => { let x = addDays(d, 1); while (!isTradeDay(x)) x = addDays(x, 1); return x; };
function latestTradeDay() { // 장 마감(동부 16:30) 뒤면 오늘, 아니면 직전 거래일
  const now = Date.now(), today = etDayOf(now);
  const hm = new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(now)).replace(":", "");
  return isTradeDay(today) && +hm >= 1630 ? today : prevTradeDay(today);
}
async function dayMove(sym, day) { // 그날 종가 vs 직전 거래일 종가
  const p1 = Math.floor(Date.parse(addDays(day, -10) + "T00:00:00Z") / 1000), p2 = Math.floor(Date.parse(addDays(day, 2) + "T00:00:00Z") / 1000);
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=${p1}&period2=${p2}&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || [];
  let prev = null, last = null, prevDay = "", est;
  for (let i = 0; i < ts.length; i++) { if (cl[i] == null) continue; const d = etDayOf(ts[i] * 1000); if (d < day) { prev = cl[i]; prevDay = d; } else if (d === day) last = cl[i]; }
  if (usSession(sym)) {
    if (last == null) { const f = await fillClose(sym, r, day); if (f) { last = f.v; est = f.est; } }
    if (prevDay && prevDay < prevTradeDay(day)) { const f = await fillClose(sym, r, prevTradeDay(day)); if (f) { prev = f.v; est = est || f.est; } } // 직전 거래일이 비면 이틀 치 등락이 하루 등락처럼 나옴
  }
  if (prev == null || last == null) return null;
  return { prev, last, pct: ((last - prev) / prev) * 100, ...(est && { est }) };
}
const _dyCache = new Map();
async function dailyData(day) {
  const hit = _dyCache.get(day); if (hit && Date.now() - hit.t < 3600e3) return hit.d;
  const final = day < latestTradeDay(); // 지난 거래일 = 확정
  if (final) { const sn = await snapGet("snap:dy:" + day); if (sn) { const d = await addRel({ ...sn, names: await stockNames() }, day, day, "snap:dy:" + day); _dyCache.set(day, { t: Date.now(), d }); return d; } }
  else { const x = await shareGet("dy:" + day, 3600); if (x) { const d = { ...x.d, names: await stockNames() }; _dyCache.set(day, { t: x.t, d }); _snapState = "live"; return d; } }
  const names = await stockNames(), tks = Object.keys(names.ko);
  const [assets, sectors, stocks, earn, cal] = await Promise.all([
    pooled(WK_ASSETS, 11, (a) => dayMove(a[0], day)),
    pooled(SECTORS, 11, (s) => dayMove(s[0], day)),
    pooled(tks, 24, (t) => dayMove(t, day)),
    KEY ? earnCal(day, day).catch(() => null) : null,
    addRel({}, day, day),
  ]);
  const d = {
    assets: WK_ASSETS.map((a, i) => ({ sym: a[0], ko: a[1], en: a[2], m: assets[i] })).filter((x) => x.m),
    sectors: SECTORS.map((s, i) => ({ sym: s[0], ko: s[1], en: SECTOR_EN[s[0]] || s[1], m: sectors[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    stocks: tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, m: stocks[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    earn: (earn || []).filter((r) => r && typeof r.epsActual === "number" && (names.ko[r.symbol] || (r.revenueEstimate || 0) >= 10e9))
      .sort((a, b) => (b.revenueEstimate || 0) - (a.revenueEstimate || 0)).slice(0, 20),
    rel: cal.rel,
    names,
  };
  const full = recapFull(d, tks, earn); if (!full) d.partial = true;
  if (d.assets.length) { if (_dyCache.size > 60) _dyCache.clear(); _dyCache.set(day, { t: full ? Date.now() : Date.now() - 3600e3 + 300e3, d }); }
  if (full) { if (final) await snapSet("snap:dy:" + day, d); else { const { names: _n, ...rest } = d; await shareSet("dy:" + day, 3600, rest); } }
  return d;
}
async function dailyPage(en, dayArg, late = "") { // late: 종가가 아직 안 들어온 최신 거래일(이때 day는 그 직전 거래일)
  const latest = latestTradeDay(), day = dayArg || latest;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !isTradeDay(day) || day < DAILY_START || day > latest) return null;
  const d = await dailyData(day);
  if (!d.assets.some((a) => a.sym === "^GSPC") && d.assets.length && d.stocks.length < 100) return day === latest && !late ? dailyPage(en, prevTradeDay(day), day) : null; // 최신 거래일이면 종가가 늦는 것 → 직전 거래일 표시, 지난 날이면 휴장
  const sgn = (v, digits = 2) => (v >= 0 ? "+" : "") + v.toFixed(digits) + "%";
  const cls = (v) => (v >= 0 ? "up" : "dn");
  const dt = new Date(day + "T12:00:00Z");
  const dayL = en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(dt)
                  : new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(dt);
  const A = Object.fromEntries(d.assets.map((a) => [a.sym, a]));
  const nm = (x) => (en ? x.en : x.ko);
  const level = (a) => { const v = a.m.last; if (a.sym === "^TNX") return (v > 20 ? v / 10 : v).toFixed(2) + "%"; if (a.sym === "KRW=X") return v.toLocaleString("en-US", { maximumFractionDigits: 1 }) + (en ? " KRW" : "원"); if (a.sym === "^VIX") return v.toFixed(2); return (/^\^|DX-Y/.test(a.sym) ? "" : "$") + v.toLocaleString("en-US", { maximumFractionDigits: 2 }); };
  const chg = (a) => { if (a.sym === "^TNX") { const k = a.m.last > 20 ? 10 : 1; const bp = Math.round(((a.m.last - a.m.prev) / k) * 100); return (bp >= 0 ? "+" : "") + bp + "bp"; } return sgn(a.m.pct); };
  const S = [];
  const idx = ["^GSPC", "^IXIC", "^DJI"].map((s) => A[s]).filter(Boolean);
  if (idx.length) S.push(en ? `On ${dayL}, ${idx.map((a) => `the ${a.en} ${a.m.pct >= 0 ? "rose" : "fell"} ${Math.abs(a.m.pct).toFixed(2)}%`).join(", ")}.`
                            : `${dayL} 미국 증시는 ${idx.map((a) => `${a.ko} ${sgn(a.m.pct)}`).join(", ")}로 마감했습니다.`);
  if (d.sectors.length > 1) { const b = d.sectors[0], w = d.sectors[d.sectors.length - 1];
    S.push(en ? `${b.en} (${b.sym}) was the strongest sector at ${sgn(b.m.pct)}, and ${w.en} (${w.sym}) the weakest at ${sgn(w.m.pct)}.` : `가장 강한 섹터는 ${b.ko}(${b.sym}, ${sgn(b.m.pct)}), 가장 약한 섹터는 ${w.ko}(${w.sym}, ${sgn(w.m.pct)})였습니다.`); }
  if (A["^TNX"]) S.push(en ? `The 10-year Treasury yield closed at ${level(A["^TNX"])} (${chg(A["^TNX"])}).` : `미 국채 10년 금리는 ${level(A["^TNX"])}(${chg(A["^TNX"])})입니다.`);
  if (A["^VIX"]) S.push(en ? `The VIX ended at ${level(A["^VIX"])} (${sgn(A["^VIX"].m.pct, 1)}).` : `변동성 지수(VIX)는 ${level(A["^VIX"])}(${sgn(A["^VIX"].m.pct, 1)})입니다.`);
  const mv = d.stocks.filter((x) => !/\d배|인버스|레버리지/.test(x.ko)); // 레버리지·인버스 ETF는 상승·하락 순위에서 제외
  if (mv.length > 2) { const t = mv[0], b = mv[mv.length - 1], up = d.stocks.filter((x) => x.m.pct > 0).length;
    S.push(en ? `${up} of the ${d.stocks.length} stocks we track closed higher; ${t.en} led (${sgn(t.m.pct, 1)}) and ${b.en} lagged (${sgn(b.m.pct, 1)}).` : `ASTRO IRON 종목 ${d.stocks.length}개 중 ${up}개가 올랐습니다. 가장 많이 오른 종목은 ${t.ko}(${sgn(t.m.pct, 1)}), 가장 많이 내린 종목은 ${b.ko}(${sgn(b.m.pct, 1)})입니다.`); }
  if (d.earn.length) { const beat = d.earn.filter((r) => typeof r.epsEstimate === "number" && r.epsActual > r.epsEstimate).length;
    S.push(en ? `${beat} of ${d.earn.length} major companies reporting beat EPS estimates.` : `실적을 발표한 주요 기업 ${d.earn.length}곳 중 ${beat}곳이 EPS 예상치를 웃돌았습니다.`); }
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}.bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}.bar .l{flex:0 0 118px}.bar .t{flex:1;height:10px;background:var(--soft);border-radius:6px;position:relative;overflow:hidden}.bar .t i{position:absolute;top:0;bottom:0;border-radius:6px}.bar .v{flex:0 0 64px;text-align:right;font-variant-numeric:tabular-nums}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.arch a{display:inline-block;margin:4px 10px 4px 0;font-weight:600}.pn{display:flex;justify-content:space-between;margin:18px 0 4px;font-weight:600}</style>`;
  if (late) { const n = (x) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: en ? "short" : "long", day: "numeric" }).format(new Date(x + "T12:00:00Z"));
    body += `<p class="note" role="status">${en ? `Closing prices for ${n(late)} are not in yet, so this is the recap for ${n(day)}. It will update once they arrive.` : `${n(late)} 종가가 아직 들어오지 않아 ${n(day)} 정리를 보여 드려요. 종가가 들어오면 바뀝니다.`}</p>`; }
  if (!d.assets.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  body += estNote(d, en);
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (d.assets.length) body += `<h2>${en ? "Indexes & assets" : "주요 지수·자산"}</h2><table class="wt"><tr><th>${en ? "Asset" : "구분"}</th><th>${en ? "Close" : "종가"}</th><th>${en ? "Day" : "전일 대비"}</th></tr>`
    + d.assets.map((a) => `<tr><td>${escH(nm(a))}</td><td>${escH(level(a))}</td><td class="${cls(a.m.last - a.m.prev)}">${escH(chg(a))}</td></tr>`).join("") + `</table>`;
  if (d.sectors.length) { const mx = Math.max(...d.sectors.map((s) => Math.abs(s.m.pct)), 0.5);
    body += `<h2>${en ? "Sector performance (SPDR ETFs)" : "섹터별 등락 (섹터 ETF)"}</h2>` + d.sectors.map((s) => { const w = Math.round((Math.abs(s.m.pct) / mx) * 50);
      return `<div class="bar"><span class="l">${escH(nm(s))} <span class="meta">${s.sym}</span></span><span class="t"><i style="${s.m.pct >= 0 ? `left:50%;width:${w}%;background:var(--up)` : `right:50%;width:${w}%;background:var(--down)`}"></i></span><span class="v ${cls(s.m.pct)}">${escH(sgn(s.m.pct))}</span></div>`; }).join(""); }
  if (mv.length > 9) {
    const li = (x) => `<li><a href="${en ? "/en" : ""}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta" style="min-width:0">${x.sym}</span> <span class="${cls(x.m.pct)}" style="min-width:0;margin-left:auto">${escH(sgn(x.m.pct, 1))}</span></li>`;
    body += `<h2>${en ? "Biggest movers among our stock pages" : "ASTRO IRON 종목 상승·하락 TOP 5"}</h2><div class="two"><div class="card"><b>${en ? "Top gainers" : "많이 오른 종목"}</b><ul class="past">${mv.slice(0, 5).map(li).join("")}</ul></div><div class="card"><b>${en ? "Top losers" : "많이 내린 종목"}</b><ul class="past">${mv.slice(-5).reverse().map(li).join("")}</ul></div></div>`;
  }
  if (d.earn.length) {
    body += `<h2>${en ? "Earnings results" : "실적 발표 결과"}</h2><table class="wt"><tr><th>${en ? "Company" : "기업"}</th><th>EPS</th><th>${en ? "Est." : "예상"}</th><th>${en ? "Surprise" : "서프라이즈"}</th></tr>`
      + d.earn.map((r) => { const n = (en ? d.names.en[r.symbol] : d.names.ko[r.symbol]); const sp = typeof r.epsEstimate === "number" && r.epsEstimate !== 0 ? ((r.epsActual - r.epsEstimate) / Math.abs(r.epsEstimate)) * 100 : null;
        const label = n ? `<a href="${en ? "/en" : ""}/stocks/${r.symbol.toLowerCase()}.html">${escH(n)}</a> <span class="meta">${r.symbol}</span>` : escH(r.symbol);
        return `<tr><td>${label}</td><td>${usd2(r.epsActual)}</td><td>${typeof r.epsEstimate === "number" ? usd2(r.epsEstimate) : "–"}</td><td class="${sp == null ? "" : cls(sp)}">${sp == null ? "–" : escH(sgn(sp, 1))}</td></tr>`; }).join("") + `</table>`;
  }
  if (d.rel.length) {
    body += `<h2>${en ? "Economic releases" : "경제지표 발표"}</h2><ul class="past">` + d.rel.map((e) => {
      const kind = e.id.startsWith("fomc-") ? "fomc" : e.id.split("-")[1], K = CAL_KIND[kind];
      const name = en ? (K ? K.en : e.note) : e.t.replace(/^\S+\s/, "");
      const href = K && K.page ? (en ? "/en/" : "/") + K.page : "";
      return `<li><span>${escH(fmtWhen(e.at, en, false))}</span>${href ? `<a href="${href}">${escH(name)}</a>` : escH(name)}</li>`;
    }).join("") + `</ul>`;
  }
  const L = en ? "/en" : "", pv = prevTradeDay(day), nx = day < latest && !late ? nextTradeDay(day) : null;
  const short = (x) => (en ? x : x.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (m, y, mo, dd) => `${+mo}월 ${+dd}일`));
  body += `<div class="pn">${pv >= DAILY_START ? `<a href="${L}/daily/${pv}">← ${escH(short(pv))}</a>` : "<span></span>"}${nx ? `<a href="${L}/daily/${nx}">${escH(short(nx))} →</a>` : ""}</div>`;
  const arch = []; for (let x = latest, i = 0; x >= DAILY_START && i < 10; x = prevTradeDay(x), i++) if (x !== day && x !== late) arch.push(x);
  const wk = addDays(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7)), wkDone = wk <= latestWeekMonday() && wk >= WEEKLY_START;
  body += `<div class="rel"><div class="rt">${en ? "Recent daily recaps" : "최근 일일 마감 정리"}</div><div class="arch">` + arch.map((x) => `<a href="${L}/daily/${x}">${escH(short(x))}</a>`).join("") + `</div>`
    + (wkDone ? `<a href="${L}/weekly/${wk}">${en ? "Weekly recap for this week" : "이 주의 주간 정리"}</a>` : `<a href="${L}/weekly">${en ? "Latest weekly recap" : "최근 주간 정리"}</a>`)
    + `<a href="${en ? "/en/" : "/"}earnings">${en ? "Earnings calendar" : "실적 발표 일정"}</a><a href="${en ? "/en/" : "/"}calendar">${en ? "Economic calendar" : "경제지표 발표 일정"}</a></div>`;
  const base = "https://astroiron.com", path = `daily/${day}`, url = `${base}${en ? "/en/" : "/"}${path}`;
  const title = (en ? `US Stock Market Today — Close Recap ${dayL}` : `미국 증시 마감 정리 ${dayL} · 지수·섹터·종목`) + " | ASTRO IRON";
  const desc = padDesc(S.slice(0, 2).join(" "), en ? "Close recap of the S&P 500, Nasdaq and Dow, sector moves and the biggest gainers and losers." : "S&P 500·나스닥·다우 마감과 섹터 등락, 많이 오르고 내린 종목을 정리했습니다.");
  const pub = addDays(day, 1);
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: title.replace(" | ASTRO IRON", ""), datePublished: pub + "T07:00:00+09:00", dateModified: pub + "T07:00:00+09:00", inLanguage: en ? "en" : "ko", author: { "@type": "Organization", name: "ASTRO IRON" }, publisher: { "@type": "Organization", name: "ASTRO IRON" }, mainEntityOfPage: url },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Daily recap" : "마감 정리", item: url }] },
  ];
  const html = relShell({ en, k: path, title, desc, url, ld, ogImage: `${base}/og/daily/${day}${en ? "-en" : ""}.png`,
    kw: en ? "stock market today,stock market close,S&P 500 today,Nasdaq today,Dow today,market recap" : "미국 증시 마감,미국증시 오늘,나스닥 마감,S&P500 마감,다우 마감,미국 증시 요약,뉴욕증시",
    ogTitle: title.replace(" | ASTRO IRON", ""), name: en ? "Daily recap" : "마감 정리",
    h1: en ? `US Stock Market Close · ${dayL}` : `미국 증시 마감 정리 · ${dayL}`,
    lead: en ? "Index, sector and stock moves for the session, with earnings results and economic releases. Built automatically from market data." : "그날 미국 증시의 지수·섹터·종목 등락과 실적 결과, 경제지표 발표를 시장 데이터로 자동 정리했습니다.",
    body, disc: en ? "Not investment advice. Changes compare the day's close with the previous trading day's close; data may be delayed or revised." : "투자 권유가 아닙니다. 등락은 그날 종가와 직전 거래일 종가를 비교한 값이며, 데이터는 지연·수정될 수 있습니다." });
  const complete = d.assets.length >= 8 && d.stocks.length >= 100, isLatest = day === latest;
  return { ttl: !complete || d.partial || late ? 600 : isLatest ? 3600 : 2592000, html, day, empty: !d.assets.length };
}
function dailySitemap() { // 일일 시황은 noindex(얇은 자동 페이지) → 빈 사이트맵
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n`;
}
function weeklySitemap() {
  const latest = latestWeekMonday(), urls = [];
  for (let m = latest, i = 0; m >= WEEKLY_START && i < 104; m = addDays(m, -7), i++) for (const p of ["/", "/en/"]) urls.push(`<url><loc>https://astroiron.com${p}weekly/${m}</loc><lastmod>${addDays(m, 5)}</lastmod></url>`);
  for (let m = latestMonth(), i = 0; m >= MONTHLY_START && i < 36; m = ymAdd(m, -1), i++) for (const p of ["/", "/en/"]) urls.push(`<url><loc>https://astroiron.com${p}monthly/${m}</loc><lastmod>${ymAdd(m, 1)}-01</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

export { DAILY_START, SNAP_TOK, SNAP_URL, WEEKLY_START, _snapState, addDays, addRel, dailyData, dailyPage, dailySitemap, etDayOf, isTradeDay, latestTradeDay, latestWeekMonday, monthlyPage, pooled, prevTradeDay, recapFull, setSnapState, snapCmd, weeklyData, weeklyPage, weeklySitemap };
