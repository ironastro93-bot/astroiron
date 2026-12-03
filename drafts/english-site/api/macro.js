// ASTRO IRON — 거시 데이터 서버 (FRED: 국채금리·달러인덱스·원자재)
// FRED = 미국 연준 경제데이터. 무료, 신뢰도 최상.
// [필수] Vercel 환경변수: FRED_API_KEY (https://fred.stlouisfed.org/docs/api/api_key.html)
// 키 없으면 503 + 안내. 앱은 죽지 않음.

const FRED = "https://api.stlouisfed.org/fred/series/observations";
const KEY = process.env.FRED_API_KEY;
const TIMEOUT = 8000;

// FRED 시리즈 ID 매핑
const SERIES = {
  treasury: [
    ["DGS2", "US 2Y", "%"],
    ["DGS10", "US 10Y", "%"],
    ["DGS30", "US 30Y", "%"],
  ],
  dollar: [
    ["DTWEXBGS", "Dollar Index (broad)", ""],
  ],
  commodity: [
    ["GOLDAMGBD228NLBM", "Gold ($/oz)", "$"],
    ["SLVPRUSD", "Silver ($/oz)", "$"],
    ["DCOILWTICO", "WTI Crude ($/bbl)", "$"],
    ["DHHNGSP", "Natural Gas ($/MMBtu)", "$"],
  ],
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
    return { latest, change, changePercent, spark };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Methods","GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","Content-Type");
  if(req.method==="OPTIONS")return res.status(204).end();
  const { group } = req.query;
  if (!KEY) return res.status(503).json({ error: "Macro data server not configured. Admin: set FRED_API_KEY.", noKey: true });

  const list = SERIES[group];
  if (!list) return res.status(400).json({ error: "Unsupported group. (treasury|dollar|commodity)" });

  try {
    const out = [];
    for (const [id, name, unit] of list) {
      const d = await fetchSeries(id);
      out.push({ id, name, unit, ...(d || { latest: null, change: null, changePercent: null, spark: [] }) });
    }
    return res.status(200).json({ group, items: out });
  } catch (e) {
    return res.status(500).json({ error: "Could not load macro data." });
  }
}
