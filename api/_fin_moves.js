// 크게 움직인 날 ↔ 그날의 뉴스·공시 연결. 기준 구간은 '직전 거래일 마감 ~ 그날 마감'(동부 16:00)
import { fhLive, shareGet, shareSet, yahooJson } from "./_fin_core.js";
import { filingEvents, stockNames } from "./_fin_market.js";
import { bigMoveDays, closeMs, rankNews } from "./_metrics.js";

const dayOf = (t) => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
// [{d, c}] 최근 1년 일봉(액면분할 반영). 마지막 날 종가가 아직 비어 있으면 현재가로 채우고, 중간에 빈 날은 null로 둠(이틀치 변동을 하루로 세지 않게)
async function daily(sym) {
  const r = (await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym.replace(".", "-"))}?range=1y&interval=1d`))?.chart?.result?.[0];
  const cl = r?.indicators?.quote?.[0]?.close || [], by = new Map();
  (r?.timestamp || []).forEach((t, i) => { by.set(dayOf(t), cl[i] != null && isFinite(cl[i]) ? cl[i] : null); });
  const m = r?.meta, md = m?.regularMarketTime ? dayOf(m.regularMarketTime) : "", lastD = [...by.keys()].pop() || "";
  if (md && md >= lastD && m.regularMarketPrice > 0 && by.get(md) == null) by.set(md, m.regularMarketPrice);
  const rows = [...by].map(([d, c]) => ({ d, c })); while (rows.length && rows[rows.length - 1].c == null) rows.pop();
  return rows;
}
const inWin = (list, m) => list.filter((f) => f.at > closeMs(m.prev) && f.at <= closeMs(m.d)).slice(0, 4);

export async function bigMoves(sym) {
  const [rows, spy, fl] = await Promise.all([daily(sym), sym === "SPY" ? [] : daily("SPY"), filingEvents(sym.replace(".", "-")).catch(() => null)]);
  if (rows.length < 40) return { days: [], few: true };
  const mk = new Map(spy.map((x, i) => [x.d, i && x.c && spy[i - 1].c ? (x.c / spy[i - 1].c - 1) * 100 : null])), { days, min } = bigMoveDays(rows);
  const n = rows.length - 1, last = { d: rows[n].d, prev: rows[n - 1].d, pct: rows[n - 1].c ? (rows[n].c / rows[n - 1].c - 1) * 100 : null };
  const more = (m) => ({ ...m, mkt: mk.get(m.d) ?? null, filings: inWin(fl || [], m) });
  return { days: days.map(more), last: more(last), min, ...(fl && (spy.length || sym === "SPY") ? {} : { partial: true }) };
}

export async function dayNews(sym, want) {
  const rows = await daily(sym), i = want === "last" ? rows.length - 1 : rows.findIndex((x) => x.d === want);
  if (i < 1) return null; // 거래일이 아니거나 1년보다 오래됨
  const d = rows[i].d, prev = rows[i - 1].d, old = Date.now() - closeMs(d) > 2 * 86400e3, key = "daynews1:" + sym + ":" + d;
  const had = (await shareGet(key, old ? 30 * 86400 : 600))?.d; if (had && had.old === old) return had;
  // 기사가 많은 종목은 한 번에 받는 양이 잘리므로 당일과 그 전 구간을 나눠 받음
  const before = new Date(Date.parse(d) - 86400e3).toISOString().slice(0, 10), q = (a, b) => fhLive(`/company-news?symbol=${sym}&from=${a}&to=${b}`);
  const [a, b, names] = await Promise.all([q(d, d), q(prev, before), stockNames().catch(() => null)]);
  const from = closeMs(prev), to = closeMs(d), all = [...(a || []), ...(b || [])].filter((x) => x && x.datetime * 1000 > from && x.datetime * 1000 <= to);
  const out = { d, prev, old, seen: all.length, news: rankNews(all, sym, names?.en?.[sym] || "").slice(0, 5) };
  if (all.length) await shareSet(key, old ? 30 * 86400 : 600, out); // 빈 답은 저장하지 않음
  return out;
}
