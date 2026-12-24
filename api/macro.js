// ASTRO IRON — 거시 데이터 서버 (FRED: 국채금리·달러인덱스·원자재)
// FRED = 미국 연준 경제데이터. 무료, 신뢰도 최상.
// [필수] Vercel 환경변수: FRED_API_KEY (https://fred.stlouisfed.org/docs/api/api_key.html)
// 키 없으면 503 + 안내. 앱은 죽지 않음.

import { yQuotes } from "./_fin_live.js";
import { allowRead, clientIp } from "./_ratelimit.js";

const FRED = "https://api.stlouisfed.org/fred/series/observations";
const KEY = process.env.FRED_API_KEY;
const TIMEOUT = 8000;

// FRED 시리즈 ID 매핑
const SERIES = {
  treasury: [
    ["DGS2", "미국 2년물", "%"],
    ["DGS10", "미국 10년물", "%"],
    ["DGS30", "미국 30년물", "%"],
  ],
  dollar: [
    ["DTWEXBGS", "달러인덱스(광의)", ""],
  ],
  commodity: [
    // FRED의 LBMA 금·은 시세(GOLDAMGBD228NLBM·SLVPRUSD)는 2022년 제공 중단 → COMEX 선물 일봉(Yahoo)
    ["GC=F", "금 ($/oz)", "$", "yahoo"],
    ["SI=F", "은 ($/oz)", "$", "yahoo"],
    // FRED의 유가·가스 현물은 일주일쯤 늦게 올라옴 → NYMEX 선물
    ["CL=F", "WTI 유가 ($/bbl)", "$", "yahoo"],
    ["NG=F", "천연가스 ($/MMBtu)", "$", "yahoo"],
  ],
  fx: [
    ["KRW=X", "원/달러", "", "yahoo"],
    ["DX-Y.NYB", "달러인덱스", "", "yahoo"],
    ["EURUSD=X", "유로/달러", "", "yahoo"],
    ["JPY=X", "엔/달러", "", "yahoo"],
  ],
  vol: [["^VIX", "변동성 지수(VIX)", "", "yahoo"]],
};

async function fetchSeries(id) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    // 최근 40개 관측치 (스파크라인용), 최신순
    const url = `${FRED}?series_id=${id}&api_key=${KEY}&file_type=json&sort_order=desc&limit=40`;
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) return null;
    const j = await r.json();
    const obs = (j.observations || []).filter((o) => o.value !== ".").reverse(); // 오래된→최신
    if (obs.length < 2) return null;
    const vals = obs.map((o) => parseFloat(o.value));
    const latest = vals[vals.length - 1];
    const prev = vals[vals.length - 2];
    const change = latest - prev;
    const changePercent = prev ? (change / prev) * 100 : 0;
    // 스파크라인용 최근 20포인트
    const spark = vals.slice(-20);
    return { latest, change, changePercent, spark, date: obs[obs.length - 1].date };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYahoo(sym) {
  for (const host of ["query1", "query2"]) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
    try {
      const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2mo&interval=1d`, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 ASTRO IRON" } });
      if (!r.ok) continue;
      const y = (await r.json())?.chart?.result?.[0];
      const ts = y?.timestamp || [], cl = y?.indicators?.quote?.[0]?.close || [];
      const pts = ts.map((t, i) => [t, cl[i]]).filter((p) => p[1] != null);
      if (pts.length < 2) continue;
      const vals = pts.map((p) => Math.round(p[1] * 1e4) / 1e4);
      const latest = vals[vals.length - 1], prev = vals[vals.length - 2], change = latest - prev;
      const at = y?.meta?.regularMarketTime || pts[pts.length - 1][0];
      const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(at * 1000));
      return { latest, change, changePercent: prev ? (change / prev) * 100 : 0, spark: vals.slice(-20), date, at: at * 1000 };
    } catch { /* 다음 호스트로 */ } finally { clearTimeout(timer); }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!(await allowRead("macro:" + clientIp(req), 120, 60))) {
    res.setHeader("Retry-After", "60"); res.setHeader("Cache-Control", "no-store");
    return res.status(429).json({ error: "요청이 너무 많아요. 1분쯤 뒤에 다시 시도해 주세요.", limited: true });
  }
  const { group } = req.query;
  if (!KEY && !(SERIES[group] || []).every((x) => x[3] === "yahoo")) return res.status(503).json({ error: "거시 데이터 서버가 설정되지 않았어요. 운영자: FRED_API_KEY를 등록해 주세요.", noKey: true });

  const list = SERIES[group];
  if (!list) return res.status(400).json({ error: "지원하지 않는 그룹입니다. (treasury|dollar|commodity|fx|vol)" });

  try {
    // 시리즈를 동시에 받아 응답 시간 단축, 일별 데이터라 엣지에서 15분 캐시
    const ys = list.filter((x) => x[3] === "yahoo").map((x) => x[0]), live = ys.length ? yQuotes(ys).catch(() => ({})) : {};
    const out = await Promise.all(list.map(async ([id, name, unit, src]) => {
      let d = src === "yahoo" ? await fetchYahoo(id) : await fetchSeries(id);
      if (src === "yahoo") {
        const q = (await live)[id];
        if (q) d = { spark: [], ...d, ...q, ...(q.at ? { date: new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(q.at)) } : {}) };
        else if (d && id.endsWith("=F")) d = { ...d, change: null, changePercent: null }; // 월물이 바뀐 날의 가짜 등락률을 보여 주지 않음
      }
      return { id, name, unit, ...(d || { latest: null, change: null, changePercent: null, spark: [] }) };
    }));
    if (out.some((x) => x.latest != null)) res.setHeader("Cache-Control", ys.length ? "public, max-age=60, s-maxage=120, stale-while-revalidate=300" : "public, max-age=300, s-maxage=900, stale-while-revalidate=3600");
    return res.status(200).json({ group, items: out });
  } catch (e) {
    return res.status(500).json({ error: "거시 데이터를 불러오지 못했어요." });
  }
}
