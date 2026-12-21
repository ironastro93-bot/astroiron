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


// ── 세계 뉴스: Google News RSS (무료·무키) · 나라별 국내(NATION)+경제(BUSINESS), 최근 24시간 ──
const GNEWS_ED = {
  US:["en-US","US","US:en"], KR:["ko","KR","KR:ko"], JP:["ja","JP","JP:ja"],
  CN:["zh-CN","CN","CN:zh-Hans"], GB:["en-GB","GB","GB:en"], DE:["de","DE","DE:de"],
  FR:["fr","FR","FR:fr"], IN:["en-IN","IN","IN:en"], TW:["zh-TW","TW","TW:zh-Hant"],
  CA:["en-CA","CA","CA:en"], AU:["en-AU","AU","AU:en"], BR:["pt-BR","BR","BR:pt-419"],
  MX:["es-419","MX","MX:es-419"], IT:["it","IT","IT:it"], ES:["es","ES","ES:es"],
  NL:["nl","NL","NL:nl"], SE:["sv","SE","SE:sv"], CH:["de","CH","CH:de"], PL:["pl","PL","PL:pl"],
  RU:["ru","RU","RU:ru"], TR:["tr","TR","TR:tr"], SA:["ar","SA","SA:ar"], AE:["ar","AE","AE:ar"],
  ZA:["en-ZA","ZA","ZA:en"], HK:["zh-HK","HK","HK:zh-Hant"], SG:["en-SG","SG","SG:en"],
  VN:["vi","VN","VN:vi"], ID:["id","ID","ID:id"], TH:["th","TH","TH:th"], MY:["en-MY","MY","MY:en"], PH:["en-PH","PH","PH:en"]
};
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
function parseGNews(xml, category, limit = 25) {
  const out = []; const chunks = String(xml || "").split("<item>").slice(1);
  for (const c of chunks) {
    const g = (re) => { const m = c.match(re); return m ? decodeEnt(m[1]) : ""; };
    let title = g(/<title>([\s\S]*?)<\/title>/);
    const link = g(/<link>([\s\S]*?)<\/link>/);
    const pub = g(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const source = g(/<source[^>]*>([\s\S]*?)<\/source>/);
    if (!title || !link) continue;
    if (source && title.endsWith(" - " + source)) title = title.slice(0, -(source.length + 3)).trim();
    const dt = pub ? Math.floor(Date.parse(pub) / 1000) : Math.floor(Date.now() / 1000);
    out.push({ title, source: source || "Google News", url: link, datetime: dt || Math.floor(Date.now()/1000), category });
    if (out.length >= limit) break;
  }
  return out;
}
let _heatCache = null, _heatTs = 0, _heatTtl = 0, _heatFailed = 0;
const HEAT_HOURS = 12; // 지도 밝기 = 최근 12시간 경제 기사 수 (피드는 나라마다 최대 ~70건이라 전체 개수로는 차이가 안 남)
// 구글 뉴스가 잠시 막히면(302·빈 응답) 직전에 성공한 피드를 6시간까지 재사용 → 지도·나라별 뉴스가 갑자기 비지 않게
const _gnLast = new Map();
async function gnewsFeed(topic, cc) {
  const ed = GNEWS_ED[cc] || GNEWS_ED.US;
  const url = `https://news.google.com/rss/headlines/section/topic/${topic}?hl=${ed[0]}&gl=${ed[1]}&ceid=${ed[2]}`;
  const xml = await fetchText(url);
  if (xml.includes("<item>")) { _gnLast.delete(url); _gnLast.set(url, { t: Date.now(), xml }); if (_gnLast.size > 300) _gnLast.delete(_gnLast.keys().next().value); return { xml, ok: true }; }
  const last = _gnLast.get(url);
  return { xml: last && Date.now() - last.t < 6 * 3600e3 ? last.xml : "", ok: false };
}
async function worldHeat() {
  const now = Date.now();
  if (_heatCache && now - _heatTs < _heatTtl) return { counts: _heatCache, hours: HEAT_HOURS, cached: true, failed: _heatFailed };
  const since = Math.floor(now / 1000) - HEAT_HOURS * 3600;
  const MK = ["US","KR","JP","CN","GB","DE","FR","IN","CA","AU","BR","TW","HK","SG","IT","ES","MX","TR"];
  const counts = {}; let failed = 0;
  await Promise.allSettled(MK.map(async (cc) => {
    const f = await gnewsFeed("BUSINESS", cc);
    if (!f.ok) failed++;
    if (f.xml) counts[cc] = parseGNews(f.xml, "경제", 200).filter((x) => x.datetime >= since).length; // 못 받은 나라는 빼서 '뉴스 없음'으로 보이지 않게
  }));
  _heatCache = counts; _heatTs = now; _heatFailed = failed; _heatTtl = failed ? 2 * 60 * 1000 : 8 * 60 * 1000;
  return { counts, hours: HEAT_HOURS, cached: false, failed };
}
async function worldNews(country) {
  const cc = String(country || "US").toUpperCase();
  const [biz, nat] = await Promise.all([gnewsFeed("BUSINESS", cc), gnewsFeed("NATION", cc)]);
  // '오늘 뉴스' = 최근 24시간: 관련도 순 상위 25건씩. 24시간 기사가 5건 미만인 나라는 최신순으로 5건까지 보충
  const since = Math.floor(Date.now() / 1000) - 86400;
  const fresh = (arr) => { const f = arr.filter((x) => x.datetime >= since); return (f.length >= 5 ? f : f.concat(arr.filter((x) => x.datetime < since).sort((a, b) => b.datetime - a.datetime).slice(0, 5 - f.length))).slice(0, 25); };
  let items = [...fresh(parseGNews(biz.xml, "경제", 70)), ...fresh(parseGNews(nat.xml, "국내", 70))];
  const seen = new Set(); const outp = [];
  for (const it of items) {
    const k = it.title.toLowerCase().replace(/[^a-z0-9가-힣]/g, "").slice(0, 40);
    if (!k || seen.has(k)) continue; seen.add(k); outp.push(it);
  }
  outp.sort((a, b) => b.datetime - a.datetime);
  return { news: outp.slice(0, 50), partial: !biz.ok || !nat.ok };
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

// ── AI 뉴스 센터: 분류·감성·중복제거 헬퍼 ──
function newsCategory(t) {
  const s = (t || "").toLowerCase();
  if (/earnings|eps|revenue|guidance|quarter|results|profit forecast/.test(s)) return "Earnings";
  if (/\bai\b|artificial intelligence|chatgpt|openai|llm|nvidia|generative/.test(s)) return "AI";
  if (/bitcoin|crypto|ethereum|blockchain|\bcoin\b|token/.test(s)) return "Crypto";
  if (/\bfed\b|inflation|\bcpi\b|\bppi\b|\bgdp\b|jobs|unemployment|rate cut|rate hike|treasury|tariff|economy/.test(s)) return "Economy";
  if (/chip|semiconductor|software|cloud|apple|microsoft|google|meta|tech\b/.test(s)) return "Technology";
  if (/forex|currency|dollar index|\beuro\b|\byuan\b|\byen\b|\bchina\b|europe|\bopec\b|\boil\b|geopolit|\bwar\b|election|sanction|trade deal|\bimf\b|\bg7\b|global|overseas|emerging market/.test(s)) return "글로벌";
  return "Market";
}
const NEWS_POS = ["surge","surges","jump","jumps","beat","beats","soar","rally","record","gains","upgrade","growth","strong","profit","wins","rise","rises","boost","tops","outperform"];
const NEWS_NEG = ["fall","falls","drop","drops","plunge","miss","misses","cut","cuts","downgrade","loss","weak","lawsuit","probe","decline","slump","warn","warns","layoff","recall","slides","tumble"];
function newsSentiment(t) {
  const s = (t || "").toLowerCase(); let p = 0, n = 0;
  NEWS_POS.forEach((w) => { if (s.includes(w)) p++; });
  NEWS_NEG.forEach((w) => { if (s.includes(w)) n++; });
  return p > n ? "positive" : n > p ? "negative" : "neutral";
}
function isClickbait(t) { return !t || t.length < 24 || /you won'?t believe|shocking|this one|click here|top \d+ stocks to buy now/i.test(t); }

// ── 키워드 뉴스 (비상장 기업 등): Finnhub 일반뉴스 필터 → Yahoo 폴백 ──
// ── 공식 발표 (미국 정부·연준 — 공공 저작물, 출처 표기) ─────────────
// Federal Reserve Board: "information on Board's website is in the public domain" (federalreserve.gov/disclaimer.htm)
// BEA · BLS: 미국 연방정부 저작물(17 U.S.C. §105). 원문 링크와 출처를 항상 함께 표시한다.
const OFFICIAL_FEEDS = [
  { url: "https://www.federalreserve.gov/feeds/press_all.xml", source: "Federal Reserve", kind: "fed" },
  { url: "https://www.federalreserve.gov/feeds/press_monetary.xml", source: "Federal Reserve", kind: "fed" },
  { url: "https://www.federalreserve.gov/feeds/speeches.xml", source: "Federal Reserve", kind: "fed_speech" },
  { url: "https://apps.bea.gov/rss/rss.xml", source: "BEA", kind: "bea" },
  { url: "https://www.bls.gov/feed/empsit.rss", source: "BLS", kind: "bls" },
  { url: "https://www.bls.gov/feed/cpi.rss", source: "BLS", kind: "bls" },
  { url: "https://www.bls.gov/feed/ppi.rss", source: "BLS", kind: "bls" },
  { url: "https://www.bls.gov/feed/jolts.rss", source: "BLS", kind: "bls" },
];
const OFFICIAL_UA = { "User-Agent": "Mozilla/5.0 (compatible; ASTROIRON/1.0; +https://astroiron.com)" };
function parseFeed(xml, f) {
  const out = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/g) || [];
  for (const b of blocks) {
    const ent = (x) => x.replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/&reg;/g, "®").replace(/&trade;/g, "™").replace(/&copy;/g, "©").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"').replace(/&hellip;/g, "…").replace(/&amp;/g, "&");
    const tag = (n) => { const m = b.match(new RegExp("<" + n + "[^>]*>([\\s\\S]*?)<\\/" + n + ">")); return m ? ent(decodeEnt(m[1])) : ""; };
    let link = tag("link"); if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/); link = m ? m[1] : ""; }
    const title = tag("title").replace(/\s+/g, " ").trim();
    const when = Date.parse(tag("pubDate") || tag("updated") || tag("published") || tag("dc:date"));
    if (!title || !/^https:\/\//.test(link)) continue;
    const sum = tag("description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    out.push({ title, url: link, source: f.source, kind: f.kind, datetime: when ? Math.floor(when / 1000) : 0, summary: sum && sum !== title ? sum.slice(0, 280) : "" });
  }
  return out;
}
let _offCache = null, _offTs = 0;
async function officialNews() {
  if (_offCache && Date.now() - _offTs < 10 * 60 * 1000) return _offCache;
  const lists = await Promise.all(OFFICIAL_FEEDS.map(async (f) => {
    const t = withTimeout();
    try { const r = await fetch(f.url, { signal: t.signal, headers: OFFICIAL_UA }); if (!r.ok) return []; return parseFeed(await r.text(), f); }
    catch { return []; } finally { t.done(); }
  }));
  const seen = new Set(), items = [];
  for (const it of [].concat(...lists)) { if (seen.has(it.url)) continue; seen.add(it.url); items.push(it); }
  items.sort((a, b) => b.datetime - a.datetime);
  // 가장 최근 FOMC 성명은 항상 맨 위에 고정 (시장 영향이 가장 큰 발표)
  const fi = items.findIndex((x) => /FOMC statement/i.test(x.title));
  if (fi > 0) items.unshift(Object.assign(items.splice(fi, 1)[0], { pinned: true }));
  else if (fi === 0) items[0].pinned = true;
  const out = items.slice(0, 40);
  if (out.length) { _offCache = out; _offTs = Date.now(); }
  return out;
}

// ── 주요 발표 일정 (BLS·BEA 공식 ICS + 연준 FOMC 일정 페이지) ──
// 발표 시각은 미 동부시간 기준 → UTC ms로 변환해 내려주고, 화면에서 사용자 시간대로 표시한다.
function etToMs(y, mo, d, h, mi) {
  let guess = Date.UTC(y, mo - 1, d, h + 5, mi);
  for (let k = 0; k < 2; k++) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
    const shown = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    guess += Date.UTC(y, mo - 1, d, h, mi) - shown;
  }
  return guess;
}
const REL_RULES = [
  { src: "bls", re: /^Employment Situation$/i, id: "jobs", t: "🇺🇸 고용보고서 (비농업·실업률)", c: "고용", match: "Employment Situation|payroll" },
  { src: "bls", re: /^Consumer Price Index$/i, id: "cpi", t: "🇺🇸 CPI 소비자물가", c: "물가", match: "\\bCPI\\b|Consumer Price" },
  { src: "bls", re: /^Producer Price Index$/i, id: "ppi", t: "🇺🇸 PPI 생산자물가", c: "물가", match: "\\bPPI\\b|Producer Price" },
  { src: "bls", re: /^Job Openings and Labor Turnover Survey$/i, id: "jolts", t: "🇺🇸 JOLTS 구인건수", c: "고용", match: "Job Openings|JOLTS" },
  { src: "bea", re: /^Personal Income and Outlays/i, id: "pce", t: "🇺🇸 PCE 물가·개인소득지출", c: "물가", match: "Personal Income and Outlays" },
  { src: "bea", re: /^GDP\b/i, id: "gdp", t: "🇺🇸 GDP 성장률", c: "성장", match: "^GDP" },
];
function parseIcs(txt, src) {
  const out = [];
  const s = txt.replace(/\r?\n[ \t]/g, "");
  for (const ev of s.split("BEGIN:VEVENT").slice(1)) {
    const sum = ((ev.match(/\nSUMMARY[^:]*:(.*)/) || [])[1] || "").replace(/\\,/g, ",").trim();
    const dm = ev.match(/\nDTSTART([^:]*):(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})\d{0,2}(Z?)/);
    if (!sum || !dm) continue;
    const rule = REL_RULES.find((r) => r.src === src && r.re.test(sum));
    if (!rule) continue;
    const [, , y, mo, d, h, mi, z] = dm;
    const at = z ? Date.UTC(+y, +mo - 1, +d, +h, +mi) : etToMs(+y, +mo, +d, +h, +mi);
    let t = rule.t;
    if (rule.id === "gdp") t += /Advance/i.test(sum) ? " (속보치)" : /Second/i.test(sum) ? " (잠정치)" : /Third/i.test(sum) ? " (확정치)" : "";
    out.push({ id: src + "-" + rule.id + "-" + y + mo + d, at, t, c: rule.c, note: sum, src, match: rule.match });
  }
  return out;
}
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
function parseFomcCalendar(html) {
  const out = [];
  const parts = html.split(/(\d{4}) FOMC Meetings/).slice(1);
  for (let i = 0; i < parts.length; i += 2) {
    const year = +parts[i], seg = parts[i + 1].split(/\d{4} FOMC Meetings/)[0];
    const re = /fomc-meeting__month[^>]*>\s*<strong>([^<]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>([^<]+)</g;
    let m;
    while ((m = re.exec(seg))) {
      const mon = m[1].trim().toLowerCase(), dt = m[2].trim();
      if (/notation|unscheduled|cancel/i.test(dt)) continue;
      const days = dt.match(/\d+/g); if (!days) continue;
      const months = mon.split("/").map((x) => MONTHS.indexOf(x.trim())).filter((x) => x >= 0);
      if (!months.length) continue;
      const endDay = +days[days.length - 1], startDay = +days[0];
      const mi = months.length > 1 && endDay < startDay ? months[1] : months[0];
      const yy = mi < months[0] ? year + 1 : year;
      const at = etToMs(yy, mi + 1, endDay, 14, 0);
      const sep = /\*/.test(dt);
      out.push({ id: "fomc-" + yy + String(mi + 1).padStart(2, "0") + String(endDay).padStart(2, "0"), at, t: "🇺🇸 FOMC 기준금리 결정", c: "통화정책",
        note: sep ? "성명 + 경제전망(SEP)·점도표" : "성명 발표 후 의장 기자회견", src: "fed", match: "FOMC statement" });
    }
  }
  return out;
}
let _relCache = null, _relTs = 0;
async function releaseCalendar() {
  if (_relCache && Date.now() - _relTs < 6 * 60 * 60 * 1000) return _relCache;
  const get = async (u) => { const t = withTimeout(); try { const r = await fetch(u, { signal: t.signal, headers: OFFICIAL_UA }); return r.ok ? await r.text() : ""; } catch { return ""; } finally { t.done(); } };
  const [bls, bea, fomc] = await Promise.all([
    get("https://www.bls.gov/schedule/news_release/bls.ics"),
    get("https://www.bea.gov/news/schedule/ics/online-calendar-subscription.ics"),
    get("https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"),
  ]);
  const from = Date.now() - 3 * 86400000, to = Date.now() + 150 * 86400000;
  const seen = new Set();
  const all = [].concat(parseIcs(bls, "bls"), parseIcs(bea, "bea"), parseFomcCalendar(fomc))
    .filter((e) => e.at >= from && e.at <= to && !seen.has(e.id) && seen.add(e.id))
    .sort((a, b) => a.at - b.at);
  if (all.length) { _relCache = all; _relTs = Date.now(); }
  return all;
}

// ── 공식 발표 원문 → 핵심 문단 추출 (+ FOMC 성명은 직전 성명과 문장 단위 비교) ──
// AI 요약 없이 원문 문장을 그대로 뽑아 번역만 하므로 비용 0원·왜곡 없음.
const OFFICIAL_HOST = /^https:\/\/(www\.|apps\.)?(federalreserve\.gov|bls\.gov|bea\.gov)\/[\w\-./%]*$/;
function htmlText(s) {
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&hellip;/g, "…").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}
function extractParas(html, url) {
  let body = html;
  const cut = (startRe, endRe) => {
    const s = body.search(startRe); if (s >= 0) body = body.slice(s);
    const e = body.search(endRe); if (e > 0) body = body.slice(0, e);
  };
  const isBls = /bls\.gov/.test(url) && /<pre/i.test(html);
  if (/federalreserve\.gov/.test(url)) cut(/id="article"/, /Implementation Note issued|id="lastUpdate"|<footer/);
  else if (isBls) { cut(/<pre[^>]*>/i, /<\/pre>/i); body = body.replace(/^<pre[^>]*>/i, ""); }
  else cut(/<main|field--name-body/, /<footer|NEXT RELEASE|Next release:/);
  body = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<table[\s\S]*?<\/table>/gi, " ");
  const raw = isBls
    ? body.replace(/<[^>]+>/g, "").split(/\r?\n\s*\r?\n/).map(htmlText)
    : (body.match(/<p[\s>][\s\S]*?<\/p>/gi) || []).map((p) => { let t = htmlText(p); if (/^For release/i.test(t) && t.includes("-->")) t = t.slice(t.lastIndexOf("-->") + 3).trim(); return t; });
  return raw.filter((p) => p.length >= 60 && !/^(For release|For media inquiries|Note:|Implementation Note|Last Update|Share\b)/i.test(p)
    && !/embargoed|Technical information|Media contact|This news release presents|\* {0,2}\w+@bls\.gov|-{6,}/i.test(p)).map((p) => p.slice(0, 900));
}
const sentences = (paras) => [].concat(...paras.map((p) => p.split(/(?<=[.;])(?<!\b[A-Z]\.)\s+(?=[A-Z])/))).map((s) => s.trim()).filter((s) => s.length > 20);
let _monCache = null, _monTs = 0;
async function fomcStatementUrls() {
  if (_monCache && Date.now() - _monTs < 60 * 60 * 1000) return _monCache;
  const t = withTimeout();
  try {
    const r = await fetch("https://www.federalreserve.gov/feeds/press_monetary.xml", { signal: t.signal, headers: OFFICIAL_UA });
    if (!r.ok) return [];
    const xml = await r.text();
    const urls = (xml.match(/<item[\s>][\s\S]*?<\/item>/g) || []).filter((b) => /FOMC statement/i.test(b))
      .map((b) => { const m = b.match(/<link>\s*(?:<!\[CDATA\[)?\s*(https:[^\s<\]]+)/); return m ? m[1] : ""; }).filter(Boolean);
    if (urls.length) { _monCache = urls; _monTs = Date.now(); }
    return urls;
  } catch { return []; } finally { t.done(); }
}
async function fetchOfficialPage(url) {
  const t = withTimeout();
  try { const r = await fetch(url, { signal: t.signal, headers: OFFICIAL_UA }); return r.ok ? await r.text() : ""; }
  catch { return ""; } finally { t.done(); }
}
const _detailCache = new Map();
async function officialDetail(url) {
  if (_detailCache.has(url)) return _detailCache.get(url);
  const html = await fetchOfficialPage(url);
  if (!html) return null;
  const paras = extractParas(html, url);
  const out = { url, paras: paras.slice(0, 5), diff: null };
  if (/federalreserve\.gov\/newsevents\/pressreleases\/monetary/.test(url) && /FOMC statement/i.test(html.slice(0, 120000))) {
    const list = await fomcStatementUrls();
    const i = list.indexOf(url), prevUrl = i >= 0 ? list[i + 1] : list.find((u) => u !== url && u < url);
    if (prevUrl) {
      const prevParas = extractParas(await fetchOfficialPage(prevUrl), prevUrl);
      if (prevParas.length) {
        const cur = sentences(paras), prev = sentences(prevParas);
        const ps = new Set(prev), cs = new Set(cur);
        out.paras = paras.slice(0, 8);
        out.diff = { prevUrl, added: cur.filter((s) => !ps.has(s)).slice(0, 8), removed: prev.filter((s) => !cs.has(s)).slice(0, 8) };
      }
    }
  }
  if (out.paras.length) { if (_detailCache.size > 200) _detailCache.clear(); _detailCache.set(url, out); }
  return out;
}

// ── 발표별 검색용 페이지 (/fomc · /cpi · /jobs, /en/…) ──
// 검색엔진이 바로 읽을 수 있게 서버에서 HTML을 완성해 내려준다. 원문 문장 그대로 + Azure 번역(한국어판만).
const AZ_KEY = process.env.AZURE_TRANSLATOR_KEY || "", AZ_REGION = process.env.AZURE_TRANSLATOR_REGION || "";
const _koMemo = new Map();
async function toKo(texts) {
  const src = texts.map((x) => String(x || "").slice(0, 1000).trim());
  const need = [...new Set(src.filter((s) => s && !_koMemo.has(s)))];
  if (need.length && AZ_KEY) {
    for (let i = 0; i < need.length; i += 80) {
      const part = need.slice(i, i + 80), t = withTimeout();
      try {
        const h = { "Ocp-Apim-Subscription-Key": AZ_KEY, "Content-Type": "application/json" };
        if (AZ_REGION) h["Ocp-Apim-Subscription-Region"] = AZ_REGION;
        const r = await fetch("https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=ko", { method: "POST", headers: h, signal: t.signal, body: JSON.stringify(part.map((x) => ({ Text: x }))) });
        if (r.ok) { const j = await r.json(); part.forEach((s, k) => { const o = j?.[k]?.translations?.[0]?.text; if (o) _koMemo.set(s, String(o).trim()); }); }
      } catch { /* 번역 실패 → 원문 유지 */ } finally { t.done(); }
    }
    if (_koMemo.size > 4000) _koMemo.clear();
  }
  return src.map((s) => _koMemo.get(s) || "");
}
const splitS = (p) => p.split(/(?<=[.;])(?<!\b[A-Z]\.)\s+(?=[A-Z])/).map((s) => s.trim()).filter(Boolean);
const usd2 = (v) => (v < 0 ? "-$" : "$") + Math.abs(v).toFixed(2); // 음수는 -$0.09 형식
const escH = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const REL_PAGES = {
  fomc: {
    feed: "https://www.federalreserve.gov/feeds/press_monetary.xml", src: { source: "Federal Reserve", kind: "fed" }, pick: /FOMC statement/i, cal: /^fomc-/,
    ko: { h1: "FOMC 성명 한국어 번역 · 직전 성명과 달라진 문장", title: "FOMC 성명 한국어 번역·변화 비교", name: "FOMC 성명", kw: "FOMC 성명,FOMC 번역,연준 금리 결정,FOMC 결과,미국 기준금리,파월",
      lead: "미국 연준(Fed)이 기준금리를 결정한 뒤 내는 FOMC 성명을 원문 그대로 한국어로 옮기고, 직전 성명과 비교해 새로 들어간 문장과 빠진 문장을 보여 줍니다.",
      faq: [["FOMC는 언제 열리나요?", "1년에 8번 정례회의가 열리고, 마지막 날 미 동부시간 오후 2시(한국 시간 다음 날 새벽 3~4시)에 성명이 나옵니다."], ["성명에서 무엇을 봐야 하나요?", "금리 결정 자체보다 '직전 성명과 달라진 표현'이 시장을 움직입니다. 경기·물가 평가 문구, 향후 정책 방향, 반대표 여부를 확인하세요."], ["번역은 정확한가요?", "연준 원문 문장을 요약 없이 그대로 기계 번역(Microsoft Translator)했습니다. 중요한 판단 전에는 원문 링크를 함께 확인하세요."]] },
    en: { h1: "FOMC Statement — What Changed vs. the Previous Statement", title: "FOMC Statement Changes, Line by Line", name: "FOMC statement", kw: "FOMC statement,FOMC statement changes,Fed rate decision,FOMC redline,Federal Reserve",
      lead: "The latest Federal Reserve FOMC statement, quoted verbatim, with every sentence that was added or removed compared with the previous statement.",
      faq: [["When does the FOMC meet?", "Eight scheduled meetings a year; the statement is released at 2:00 p.m. ET on the final day."], ["What matters most in the statement?", "Markets react to wording changes more than to the decision itself: the assessment of growth and inflation, forward guidance and dissents."], ["Where does the text come from?", "Directly from federalreserve.gov, quoted without summarisation. The source link is always shown."]] },
  },
  cpi: {
    feed: "https://www.bls.gov/feed/cpi.rss", src: { source: "BLS", kind: "bls" }, pick: /./, cal: /-cpi-/,
    ko: { h1: "미국 CPI(소비자물가) 발표 결과 한국어 정리", title: "미국 CPI 발표 결과 한국어 정리", name: "CPI", kw: "미국 CPI,CPI 발표,미국 소비자물가,CPI 결과,CPI 발표일,근원 CPI",
      lead: "미국 노동통계국(BLS)이 매달 발표하는 소비자물가지수(CPI) 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. 다음 발표 일정과 지난 발표 결과도 함께 확인하세요.",
      faq: [["CPI는 언제 발표되나요?", "보통 매달 둘째 주에 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 발표됩니다."], ["CPI가 주식에 왜 중요한가요?", "물가가 예상보다 높으면 금리 인하가 늦어질 수 있어 성장주에 부담이 되고, 낮으면 반대로 안도 랠리가 나오기도 합니다."], ["근원 CPI는 무엇인가요?", "변동이 큰 식품·에너지를 뺀 물가로, 연준이 추세를 볼 때 중요하게 봅니다."]] },
    en: { h1: "US CPI Report — Latest Release, Key Paragraphs", title: "US CPI Report: Latest Results", name: "CPI", kw: "CPI report,US CPI,CPI release date,core CPI,inflation report",
      lead: "Key paragraphs from the latest US Consumer Price Index release by the Bureau of Labor Statistics, the next release date and recent headlines.",
      faq: [["When is CPI released?", "Usually in the second week of each month at 8:30 a.m. ET."], ["Why does CPI move stocks?", "A hotter-than-expected print can delay rate cuts and weigh on growth stocks; a cooler print often does the opposite."], ["What is core CPI?", "CPI excluding food and energy, which the Fed watches for the underlying trend."]] },
  },
  jobs: {
    feed: "https://www.bls.gov/feed/empsit.rss", src: { source: "BLS", kind: "bls" }, pick: /./, cal: /-jobs-/,
    ko: { h1: "미국 고용보고서(비농업 고용·실업률) 발표 결과 한국어 정리", title: "미국 고용보고서·비농업 고용 결과 한국어 정리", name: "고용보고서", kw: "미국 고용보고서,비농업 고용,미국 실업률,고용지표 발표,NFP",
      lead: "미국 노동통계국(BLS)이 매달 발표하는 고용보고서(Employment Situation)의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. 비농업 고용과 실업률, 다음 발표 일정을 확인하세요.",
      faq: [["고용보고서는 언제 발표되나요?", "보통 매달 첫째 금요일 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 발표됩니다."], ["무엇을 봐야 하나요?", "비농업 고용 증가 수, 실업률, 평균 시간당 임금이 핵심입니다. 임금이 빠르게 오르면 물가 압력으로 해석됩니다."], ["주식에는 어떤 영향이 있나요?", "고용이 너무 강하면 금리 인하 기대가 줄고, 너무 약하면 경기 둔화 우려가 커집니다. 예상치와의 차이가 중요합니다."]] },
    en: { h1: "US Jobs Report (Nonfarm Payrolls) — Latest Release", title: "US Jobs Report: Latest Nonfarm Payrolls", name: "jobs report", kw: "jobs report,nonfarm payrolls,unemployment rate,Employment Situation,NFP release date",
      lead: "Key paragraphs from the latest BLS Employment Situation release — payrolls, the unemployment rate and wages — plus the next release date.",
      faq: [["When is the jobs report released?", "Usually on the first Friday of each month at 8:30 a.m. ET."], ["What are the key numbers?", "Nonfarm payroll growth, the unemployment rate and average hourly earnings."], ["How does it affect stocks?", "Very strong hiring can push back rate-cut hopes; very weak hiring raises growth worries. The surprise versus expectations matters most."]] },
  },
  ppi: {
    feed: "https://www.bls.gov/feed/ppi.rss", src: { source: "BLS", kind: "bls" }, pick: /./, cal: /-ppi-/,
    ko: { h1: "미국 PPI(생산자물가) 발표 결과 한국어 정리", title: "미국 PPI 생산자물가 발표 결과 한국어 정리", name: "PPI", kw: "미국 PPI,PPI 발표,생산자물가지수,PPI 결과,PPI 발표일",
      lead: "미국 노동통계국(BLS)이 매달 발표하는 생산자물가지수(PPI) 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. CPI보다 먼저 물가 흐름을 보여 주는 지표입니다.",
      faq: [["PPI는 언제 발표되나요?", "보통 CPI 발표 전후로 매달 중순, 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 발표됩니다."], ["PPI와 CPI는 무엇이 다른가요?", "PPI는 기업이 받는 판매 가격, CPI는 소비자가 내는 가격입니다. PPI가 오르면 시간이 지나 소비자물가로 옮겨 갈 수 있습니다."], ["시장은 PPI를 어떻게 보나요?", "예상보다 높으면 물가 압력이 남아 있다는 신호로, 금리 인하 기대를 낮출 수 있습니다."]] },
    en: { h1: "US PPI Report — Latest Producer Prices", title: "US PPI Report: Latest Results", name: "PPI", kw: "PPI report,producer price index,PPI release date,PPI final demand",
      lead: "Key paragraphs from the latest US Producer Price Index release by the Bureau of Labor Statistics, the next release date and recent headlines.",
      faq: [["When is PPI released?", "Monthly, usually mid-month around the CPI release, at 8:30 a.m. ET."], ["How is PPI different from CPI?", "PPI measures prices received by producers; CPI measures prices paid by consumers. Producer price changes can pass through to consumers later."], ["How do markets read PPI?", "A hotter print signals lingering inflation pressure and can trim rate-cut expectations."]] },
  },
  pce: {
    feed: "https://apps.bea.gov/rss/rss.xml", src: { source: "BEA", kind: "bea" }, pick: /^Personal Income and Outlays/i, cal: /-pce-/,
    ko: { h1: "미국 PCE 물가(개인소득·지출) 발표 결과 한국어 정리", title: "미국 PCE 물가 발표 결과 한국어 정리", name: "PCE 물가", kw: "미국 PCE,PCE 물가,근원 PCE,PCE 발표,개인소비지출",
      lead: "연준이 가장 중요하게 보는 물가 지표인 PCE 가격지수가 담긴 미국 경제분석국(BEA) 개인소득·지출 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다.",
      faq: [["PCE는 언제 발표되나요?", "보통 매달 말, 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 개인소득·지출 보고서와 함께 발표됩니다."], ["왜 연준은 PCE를 중시하나요?", "연준의 2% 물가 목표가 PCE 기준입니다. 특히 식품·에너지를 뺀 근원 PCE를 추세 판단에 씁니다."], ["CPI와 무엇이 다른가요?", "PCE는 소비 범위가 더 넓고 소비자의 대체 행동을 반영해, 보통 CPI보다 조금 낮게 나옵니다."]] },
    en: { h1: "US PCE Inflation — Personal Income and Outlays", title: "US PCE Inflation Report: Latest Results", name: "PCE", kw: "PCE inflation,core PCE,PCE release date,personal income and outlays",
      lead: "Key paragraphs from the latest BEA Personal Income and Outlays release, which includes the PCE price index — the Fed's preferred inflation gauge.",
      faq: [["When is PCE released?", "Usually near the end of each month at 8:30 a.m. ET, in the Personal Income and Outlays report."], ["Why does the Fed focus on PCE?", "The Fed's 2% inflation target is defined in PCE terms, and core PCE is its key trend measure."], ["How is it different from CPI?", "PCE covers a broader basket and reflects substitution, so it usually runs a bit below CPI."]] },
  },
  gdp: {
    feed: "https://apps.bea.gov/rss/rss.xml", src: { source: "BEA", kind: "bea" }, pick: /^GDP(?! by)|^Gross Domestic Product/i, cal: /-gdp-/,
    ko: { h1: "미국 GDP 성장률 발표 결과 한국어 정리", title: "미국 GDP 성장률 발표 결과 한국어 정리", name: "GDP", kw: "미국 GDP,GDP 성장률,GDP 발표,GDP 속보치,미국 경제성장률",
      lead: "미국 경제분석국(BEA)이 발표하는 분기 GDP(국내총생산) 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. 속보치·잠정치·확정치 순으로 세 번 발표됩니다.",
      faq: [["미국 GDP는 언제 발표되나요?", "분기마다 속보치(분기 종료 약 1달 뒤), 잠정치, 확정치가 차례로 미 동부시간 오전 8시 30분에 발표됩니다."], ["성장률 숫자는 무엇을 뜻하나요?", "미국 GDP 성장률은 전 분기 대비 성장을 1년 기준으로 환산한 연율입니다."], ["주식에는 어떤 영향이 있나요?", "예상보다 강하면 경기 자신감이 커지지만 금리 인하 기대가 줄 수 있고, 약하면 경기 둔화 우려가 커집니다."]] },
    en: { h1: "US GDP Report — Latest Growth Estimate", title: "US GDP Report: Latest Results", name: "GDP", kw: "US GDP,GDP report,GDP release date,advance GDP estimate,GDP growth",
      lead: "Key paragraphs from the latest BEA GDP release — advance, second or third estimate — and the next release date.",
      faq: [["When is US GDP released?", "Each quarter in three estimates — advance, second and third — at 8:30 a.m. ET."], ["What does the headline rate mean?", "It is the quarter-over-quarter change expressed at an annual rate."], ["How does it affect stocks?", "Stronger growth boosts confidence but can trim rate-cut hopes; weaker growth raises slowdown concerns."]] },
  },
};
async function feedItems(cfg) {
  const t = withTimeout();
  try { const r = await fetch(cfg.feed, { signal: t.signal, headers: OFFICIAL_UA }); if (!r.ok) return []; return parseFeed(await r.text(), cfg.src).filter((x) => cfg.pick.test(x.title)).sort((a, b) => b.datetime - a.datetime); }
  catch { return []; } finally { t.done(); }
}
function fmtWhen(ms, en, withTime) {
  const o = en ? { timeZone: "America/New_York", year: "numeric", month: "short", day: "numeric", weekday: "short" } : { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "short" };
  if (withTime) { o.hour = "numeric"; o.minute = "2-digit"; }
  return new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", o).format(new Date(ms)) + (withTime ? (en ? " ET" : " (한국 시간)") : "");
}
// 설명이 너무 짧으면 보충 문장을 붙여 검색 결과 설명을 채움
function padDesc(s, tail) { s = String(s || "").trim(); return (s.length < 90 ? (s ? s + " " : "") + tail : s).slice(0, 158); }
// ── 사이트 공통 틀: 상단바(로고·종목 검색·메뉴)·하단바·GA4 — API 페이지는 응답 때, 정적 페이지는 _tools/apply-shell.mjs로 넣음 ──
const GA4 = "G-9GQYWQ2GEQ";
const AD_CLIENT = "ca-pub-9617531470345660", AD_SLOT = /^\d{10}$/.test(process.env.ADSENSE_SLOT_ID || "") ? process.env.ADSENSE_SLOT_ID : ""; // AdSense 본문 광고 단위 ID — Vercel 환경변수 ADSENSE_SLOT_ID(숫자 10자리). 없거나 형식이 틀리면 자동 광고만
const SHELL_CSS = '<style data-shell>.sh{position:sticky;top:0;z-index:50;background:color-mix(in srgb,var(--bg,#fff) 92%,transparent);backdrop-filter:saturate(1.4) blur(10px);-webkit-backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid var(--line,#E5E8ED)}.sh-in{max-width:1080px;margin:0 auto;padding:10px 16px 4px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}.sh-logo{display:flex;align-items:center;gap:7px;font-weight:900;letter-spacing:.02em;color:var(--ink,#0F172A)!important;text-decoration:none!important;font-size:15px;white-space:nowrap}.sh-logo img{border-radius:6px}.sh-q{flex:1 1 220px;position:relative;display:flex;max-width:520px}.sh-q input{flex:1;min-width:0;height:38px;border:1px solid var(--line-d,#D3D8E0);border-radius:10px 0 0 10px;padding:0 12px;font:500 14px var(--font,system-ui,sans-serif);background:var(--soft,#F5F7FA);color:var(--ink,#0F172A);outline:none}.sh-q input:focus{border-color:var(--accent,#2563EB);background:var(--card,#fff)}.sh-q button{height:38px;border:0;border-radius:0 10px 10px 0;padding:0 14px;background:var(--accent,#2563EB);color:#fff;font:700 13.5px var(--font,system-ui,sans-serif);cursor:pointer}.sh-sug{position:absolute;top:42px;left:0;right:0;background:var(--card,#fff);border:1px solid var(--line,#E5E8ED);border-radius:12px;box-shadow:var(--sh-3,0 8px 28px rgba(15,23,42,.12));list-style:none;margin:0;padding:6px;display:none;max-height:340px;overflow:auto}.sh-sug.on{display:block}.sh-sug a{display:flex;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;color:var(--ink,#0F172A)!important;text-decoration:none!important;font-size:14px}.sh-sug a:hover,.sh-sug a.act{background:var(--accent-soft,#EFF4FF)}.sh-sug b{font-weight:700}.sh-sug span{color:var(--faint,#677284);font-size:12.5px;font-weight:700}.sh-nav{order:4;flex-basis:100%;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;white-space:nowrap;margin:0 -6px}.sh-nav::-webkit-scrollbar{display:none}.sh-nav a{margin:0;padding:7px 10px;border-radius:9px;font-size:13.5px;font-weight:700;color:var(--sub,#4B5565)!important;text-decoration:none!important}.sh-nav a:hover{background:var(--soft,#F5F7FA);color:var(--ink,#0F172A)!important}.sh-cta{margin-left:auto;padding:8px 14px;border-radius:10px;font-size:13.5px;font-weight:800;background:var(--ink,#0F172A);color:var(--bg,#fff)!important;text-decoration:none!important;white-space:nowrap}@media(max-width:720px){.sh-in{gap:8px 10px}.sh-q{order:3;flex-basis:100%;max-width:none}}.sf{margin-top:48px;border-top:1px solid var(--line,#E5E8ED);background:var(--soft,#F5F7FA)}.sf-in{max-width:1080px;margin:0 auto;padding:28px 16px 36px;display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:22px;font-size:13.5px}.sf h4{margin:0 0 8px;font-size:13px;color:var(--ink,#0F172A)}.sf a{display:block;padding:4px 0;color:var(--sub,#4B5565)!important;text-decoration:none!important}.sf a:hover{color:var(--accent,#2563EB)!important}.sf p{margin:6px 0;color:var(--faint,#677284);font-size:12.5px;line-height:1.6}@media(max-width:720px){.sf-in{grid-template-columns:1fr 1fr}.sf-in>div:first-child{grid-column:1/-1}}.ad-box{margin:22px 0;min-height:120px}.ad-box .ad-l{font-size:11px;color:var(--faint,#677284);margin-bottom:4px}</style>';
function shellParts(en) {
  const L = en ? "/en" : "";
  const nav = en
    ? [["/en/stocks/", "Stocks"], ["/en/screener", "Screener"], ["/en/etf", "ETFs"], ["/en/earnings", "Earnings"], ["/en/calendar", "Calendar"], ["/en/daily", "Recaps"], ["/en/compare", "Compare"]]
    : [["/stocks/", "종목"], ["/screener", "종목 찾기"], ["/etf", "ETF"], ["/earnings", "실적 일정"], ["/calendar", "경제지표"], ["/daily", "마감 시황"], ["/compare", "비교"]];
  const links = nav.map(([h, t]) => '<a href="' + h + '">' + t + "</a>").join("");
  const head = SHELL_CSS + '<script async src="https://www.googletagmanager.com/gtag/js?id=' + GA4 + '"></script><script data-shell>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' + GA4 + '");</script>';
  const header = '<header class="sh" data-shell><div class="sh-in"><a class="sh-logo" href="' + (en ? "/en/" : "/") + '"><img src="/favicon.svg" alt="" width="22" height="22">ASTRO IRON</a>'
    + '<form class="sh-q" action="' + L + '/go" method="get" role="search" autocomplete="off"><input name="q" type="search" placeholder="' + (en ? "Search stocks (e.g. Nvidia, TSLA)" : "종목 검색 (예: 엔비디아, TSLA)") + '" aria-label="' + (en ? "Search stocks" : "종목 검색") + '" maxlength="40"><button type="submit">' + (en ? "Search" : "검색") + '</button><ul class="sh-sug" role="listbox"></ul></form>'
    + '<a class="sh-cta" href="' + (en ? "/en/" : "/") + '">' + (en ? "Open app" : "앱 열기") + "</a>"
    + '<nav class="sh-nav" aria-label="' + (en ? "Main" : "주요 메뉴") + '">' + links + "</nav></div></header>";
  const col = (t, a) => "<div><h4>" + t + "</h4>" + a.map(([h, x]) => '<a href="' + h + '">' + x + "</a>").join("") + "</div>";
  const footer = '<footer class="sf" data-shell><div class="sf-in"><div><a class="sh-logo" href="' + (en ? "/en/" : "/") + '"><img src="/favicon.svg" alt="" width="22" height="22">ASTRO IRON</a>'
    + (en ? "<p>US stock prices, charts, earnings and market recaps with AI summaries. Data may be delayed. Nothing on this site is investment advice.</p>" : "<p>미국 주식 시세·차트·실적·시황 정리와 AI 요약을 한국어로 제공합니다. 데이터는 지연될 수 있으며, 이 사이트의 어떤 내용도 투자 권유가 아닙니다.</p>")
    + '<p>© ASTRO IRON · <a href="mailto:ironastro93@gmail.com" style="display:inline">ironastro93@gmail.com</a></p></div>'
    + (en
      ? col("Markets", [["/en/daily", "Daily recap"], ["/en/weekly", "Weekly recap"], ["/en/monthly", "Monthly recap"], ["/en/calendar", "Economic calendar"], ["/en/earnings", "Earnings calendar"], ["/en/dividends", "Dividends"]])
        + col("Stocks", [["/en/stocks/", "All stock pages"], ["/en/screener", "Stock screener"], ["/en/etf", "ETF comparison"], ["/en/compare", "Compare stocks"], ["/en/52-week-highs", "52-week highs & lows"], ["/en/market-hours", "Market hours"], ["/en/exchange", "Exchange rates"]])
        + col("About", [["/en/about.html", "About"], ["/en/data-sources.html", "Data sources & editorial policy"], ["/en/faq.html", "FAQ"], ["/en/contact.html", "Contact"], ["/en/advertise.html", "Advertise"], ["/en/terms.html", "Terms"], ["/en/privacy.html", "Privacy"], ["/", "한국어"]])
      : col("시장", [["/daily", "마감 시황"], ["/weekly", "주간 정리"], ["/monthly", "월간 정리"], ["/calendar", "경제지표 일정"], ["/earnings", "실적 발표 일정"], ["/dividends", "배당 일정"]])
        + col("종목", [["/stocks/", "전체 종목"], ["/screener", "종목 찾기"], ["/etf", "ETF 비교"], ["/compare", "종목 비교"], ["/52-week-highs", "52주 신고가·신저가"], ["/market-hours", "미국 장 시간"], ["/exchange", "환율"]])
        + col("정보", [["/about.html", "서비스 소개"], ["/data-sources.html", "데이터 출처·편집 원칙"], ["/faq.html", "자주 묻는 질문"], ["/contact.html", "문의"], ["/advertise.html", "광고·제휴"], ["/terms.html", "이용약관"], ["/privacy.html", "개인정보처리방침"], ["/en/", "English"]]))
    + "</div></footer>"
    + '<script data-shell>(function(){var f=document.querySelector(".sh-q");if(!f)return;var i=f.querySelector("input"),u=f.querySelector(".sh-sug"),D=null,en=' + (en ? "true" : "false") + ',k=-1;'
    + 'function load(){if(D)return Promise.resolve(D);return fetch("/api/finance?type=search_index").then(function(r){return r.json()}).then(function(j){D=j.items||[];return D}).catch(function(){D=[];return D})}'
    + 'function esc(s){return String(s).replace(/[&<>]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;"}[c]})}'
    + 'function show(){var q=i.value.trim().toLowerCase();k=-1;if(!q){u.classList.remove("on");return}load().then(function(d){var a=[],b=[];d.forEach(function(x){var t=x[0].toLowerCase(),n=(en?x[2]:x[1]).toLowerCase(),o=(en?x[1]:x[2]).toLowerCase();if(t===q||n.indexOf(q)===0||t.indexOf(q)===0)a.push(x);else if(n.indexOf(q)>=0||o.indexOf(q)>=0)b.push(x)});var r=a.concat(b).slice(0,8);'
    + 'u.innerHTML=r.map(function(x){return\'<li><a href="\'+(en?"/en":"")+"/stocks/"+x[0].toLowerCase()+\'.html"><b>\'+esc(en?x[2]:x[1])+"</b><span>"+x[0]+"</span></a></li>"}).join("");u.classList.toggle("on",r.length>0)})}'
    + 'i.addEventListener("input",show);i.addEventListener("focus",function(){load();show()});'
    + 'i.addEventListener("keydown",function(e){var a=u.querySelectorAll("a");if(!a.length)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();k=(k+(e.key==="ArrowDown"?1:-1)+a.length)%a.length;a.forEach(function(x,j){x.classList.toggle("act",j===k)})}else if(e.key==="Enter"&&k>=0){e.preventDefault();location.href=a[k].href}else if(e.key==="Escape"){u.classList.remove("on")}});'
    + 'document.addEventListener("click",function(e){if(!f.contains(e.target))u.classList.remove("on")})})();</script>';
  return { head, header, footer };
}
function adBox(en) {
  if (!AD_SLOT) return "";
  return '<div class="ad-box" data-shell><div class="ad-l">' + (en ? "Advertisement" : "광고") + '</div><ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="' + AD_SLOT + '" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>';
}
// HTML 문서에 공통 틀을 입힘 (이미 입혀져 있으면 그대로). 앱 화면(index.html)에는 쓰지 않음.
export function applyShell(html) {
  if (typeof html !== "string" || !/^\s*<!doctype html/i.test(html) || html.includes("data-shell")) return html;
  if (!/<body[^>]*class="[^"]*ds-page/.test(html)) return html;
  const en = /<html[^>]*lang="en"/i.test(html), p = shellParts(en);
  // 본문 폭을 body에 직접 건 옛 페이지: 그 규칙을 본문 감싸개(.sh-main)로 옮겨 상단바·하단바는 화면 전체 폭으로
  let s = html, wrapMain = false;
  s = s.replace(/(<style[^>]*>[^<]*?)\bbody\{([^}]*max-width[^}]*)\}/, (m0, pre, rule) => { wrapMain = true; return pre + "body{margin:0;padding:0;max-width:none}.sh-main{" + rule + "}"; });
  s = s.replace("</head>", p.head + "</head>").replace(/<body([^>]*)>/, (m) => m + p.header + (wrapMain ? "<div class=\"sh-main\">" : ""));
  if (wrapMain) { const ci = s.lastIndexOf("</body>"); s = s.slice(0, ci) + "</div>" + s.slice(ci); }
  const fi = s.indexOf('<div class="foot">'); const ad = adBox(en);
  if (ad && fi > 0) s = s.slice(0, fi) + ad + s.slice(fi);
  const bi = s.lastIndexOf("</body>");
  return bi > 0 ? s.slice(0, bi) + p.footer + s.slice(bi) : s + p.footer;
}
// 종목 검색: 이름·티커로 정적 종목 페이지로 보내고, 목록에 없는 티커는 앱 종목 화면으로
async function goTarget(q, en) {
  const L = en ? "/en" : "", s = String(q || "").trim().slice(0, 40);
  if (!s) return L + "/stocks/";
  const names = await stockNames(), T = Object.keys(names.ko), up = s.toUpperCase().replace(/\s+/g, ""), lo = s.toLowerCase().replace(/\s+/g, "");
  const norm = (x) => String(x || "").toLowerCase().replace(/\s+/g, "").replace(/&amp;/g, "&");
  let hit = T.find((t) => t === up) || T.find((t) => norm(names.ko[t]) === lo || norm(names.en[t]) === lo)
    || T.find((t) => norm(names.ko[t]).startsWith(lo) || norm(names.en[t]).startsWith(lo)) || T.find((t) => norm(names.ko[t]).includes(lo) || norm(names.en[t]).includes(lo));
  if (hit) return L + "/stocks/" + hit.toLowerCase() + ".html";
  if (/^[A-Z][A-Z0-9.]{0,5}$/.test(up)) return L + "/stock/" + up;
  return L + "/stocks/";
}
// 없는 페이지: 공통 상단바(검색창)·하단바가 붙는 404 화면, 검색 색인 제외
function notFoundHtml(en) {
  const links = en
    ? [["/en/stocks/", "All stocks"], ["/en/screener", "Stock screener"], ["/en/etf", "ETF comparison"], ["/en/earnings", "Earnings calendar"], ["/en/", "Home"]]
    : [["/stocks/", "전체 종목"], ["/screener", "종목 찾기"], ["/etf", "ETF 비교"], ["/earnings", "실적 일정"], ["/", "홈"]];
  return `<!doctype html><html lang="${en ? "en" : "ko"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${en ? "Page not found (404) | ASTRO IRON" : "페이지를 찾을 수 없어요 (404) | ASTRO IRON"}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/ds.css">
<script>try{var m=localStorage.getItem("theme");if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-theme","dark")}catch(e){}</script>
<style>.nf{max-width:640px;margin:48px auto 64px;padding:0 20px}.nf h1{font-size:24px;margin:0 0 10px}.nf p{color:var(--sub,#667085);line-height:1.6}.nf ul{list-style:none;padding:0;margin:18px 0 0;display:flex;flex-wrap:wrap;gap:8px}.nf li a{display:inline-block;padding:8px 14px;border:1px solid var(--line,#e4e7ec);border-radius:999px;text-decoration:none;font-weight:600}</style>
</head><body class="ds-page"><main class="nf"><h1>${en ? "We couldn't find that page" : "찾는 페이지가 없어요"}</h1><p>${en ? "The ticker or address may be wrong, or the page isn't available yet. Search for a stock above, or try one of these:" : "티커나 주소가 틀렸거나 아직 준비되지 않은 페이지예요. 위 검색창에서 종목을 찾거나 아래로 이동해 보세요."}</p><ul>${links.map(([h, t]) => '<li><a href="' + h + '">' + t + "</a></li>").join("")}</ul></main></body></html>`;
}
function relShell(o) {
  const { en, k, title, desc, url, ld, body } = o, base = "https://astroiron.com";
  const ldS = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="${en ? "en" : "ko"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escH(title.length > 70 ? title.replace(/ \| ASTRO IRON$/, "") : title)}</title>
<meta name="description" content="${escH(desc)}">
<meta name="keywords" content="${escH(o.kw)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="ko" href="${base}/${k}"><link rel="alternate" hreflang="en" href="${base}/en/${k}"><link rel="alternate" hreflang="x-default" href="${base}/en/${k}">
<meta property="og:type" content="article"><meta property="og:site_name" content="ASTRO IRON"><meta property="og:title" content="${escH(o.ogTitle)}"><meta property="og:description" content="${escH(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${o.ogImage || base + (en ? "/og-v2-en.png" : "/og-v2.png")}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/icon-180.png">
${ld.map((o) => `<script type="application/ld+json">${ldS(o)}</script>`).join("\n")}
<link rel="stylesheet" href="/ds.css">
<script>try{var m=localStorage.getItem("theme");if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-theme","dark")}catch(e){}</script>
<style>.ds-page h1{font-size:25px;line-height:1.35;margin:6px 0 10px;letter-spacing:-.02em}.lead{color:var(--sub);margin:0 0 18px}.ds-page h2{font-size:18px;margin:28px 0 10px}.card{border:1px solid var(--line);border-radius:14px;padding:16px 18px;background:var(--card);box-shadow:var(--sh-1)}.meta{font-size:12.5px;color:var(--faint)}.pill{display:inline-block;background:var(--accent-soft);color:var(--accent);font-weight:800;border-radius:999px;padding:2px 9px;margin-right:4px}.ds-page h2.hl{margin:10px 0 4px;font-size:19px}.orig{color:var(--faint);font-size:13px;margin:-4px 0 10px}.src{font-size:13px;font-weight:700}.share{display:flex;gap:8px;margin-top:14px}.share button{flex:1;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:700 14px var(--font);padding:11px 8px;border-radius:12px;cursor:pointer}.share button:hover{border-color:var(--accent);color:var(--accent)}.share button:disabled{opacity:.5}.diff>div{border-radius:12px;padding:10px 14px;margin:8px 0}.diff b{font-size:12px}.diff p{margin:4px 0}.add{background:rgba(22,163,74,.09);border-left:3px solid #16A34A}.add b{color:#16A34A}.del{background:rgba(220,38,38,.07);border-left:3px solid #DC2626}.del b{color:#DC2626}.del p:first-of-type{text-decoration:line-through;text-decoration-color:rgba(220,38,38,.5)}.note{font-size:13px;color:var(--faint)}.paras p{margin:0 0 10px}.next b{font-size:17px}.cta{display:inline-block;background:linear-gradient(135deg,#2F6BFF,#4F46E5);color:#fff!important;font-weight:800;padding:13px 22px;border-radius:13px;margin:22px 0 4px;box-shadow:0 8px 22px rgba(47,107,255,.28)}.past{list-style:none;padding:0;margin:0}.past li{display:flex;gap:12px;padding:9px 0;border-bottom:1px solid var(--line);font-size:14px}.past span{flex:0 0 auto;color:var(--faint);min-width:118px}details{border-top:1px solid var(--line);padding:12px 0}summary{font-weight:700;cursor:pointer}details p{color:var(--sub);margin:8px 0 0}.rel{border-top:1px solid var(--line);margin-top:26px;padding-top:14px}.rel .rt{font-weight:800;margin-bottom:4px}.rel a{display:block;padding:7px 0;font-weight:600}.cal-day{margin:22px 0 6px;font-weight:800;font-size:15px}.cal-day.today{color:var(--accent)}.cal-row{display:flex;gap:12px;align-items:flex-start;padding:11px 14px;border:1px solid var(--line);border-radius:12px;margin:6px 0;background:var(--card)}.cal-row.done{opacity:.62}.cal-row .tm{flex:0 0 auto;min-width:74px;font-weight:800;font-variant-numeric:tabular-nums}.cal-row .nm{flex:1}.cal-row .st{color:#F59E0B;font-size:12px;letter-spacing:1px;margin-left:4px}.cal-row .sub{display:block;font-size:12.5px;color:var(--faint)}.cal-row a.go{flex:0 0 auto;font-size:13px;font-weight:700}.foot{margin-top:24px;padding-top:14px;border-top:1px solid var(--line);font-size:12px;color:var(--faint)}</style>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9617531470345660" crossorigin="anonymous"></script></head><body class="ds-page"><div class="wrap">
<div class="top"><a href="${en ? "/en/" : "/"}"><img src="/favicon.svg" alt="" width="20" height="20" style="border-radius:5px;vertical-align:-4px;margin-right:6px">ASTRO IRON</a> › <span>${escH(o.name)}</span> · <a href="${en ? "/" + k : "/en/" + k}" style="font-weight:600">${en ? "한국어" : "English"}</a></div>
<h1>${escH(o.h1)}</h1>
<p class="lead">${escH(o.lead)}</p>
${body}
<div class="foot">${o.disc}</div>
</div></body></html>`;
}
// ── 이번 주 미국 경제지표 발표 일정 (/calendar) ──
const CAL_KIND = {
  fomc: { en: "FOMC rate decision", page: "fomc", star: 3 }, jobs: { en: "Jobs report (nonfarm payrolls)", page: "jobs", star: 3 },
  cpi: { en: "CPI inflation", page: "cpi", star: 3 }, ppi: { en: "PPI producer prices", page: "ppi", star: 2 },
  pce: { en: "PCE inflation (personal income & outlays)", page: "pce", star: 2 }, gdp: { en: "GDP", page: "gdp", star: 2 },
  jolts: { en: "JOLTS job openings", page: "", star: 1 },
};
async function calendarPage(en) {
  const cal = await releaseCalendar().catch(() => []);
  const now = Date.now(), tz = en ? "America/New_York" : "Asia/Seoul";
  const dayKey = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  const dayLabel = (ms) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: tz, month: "long", day: "numeric", weekday: "short" }).format(new Date(ms));
  const tm = (ms) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(ms));
  const today = dayKey(now), horizon = now + 35 * 86400e3;
  const evs = cal.filter((e) => e.at <= horizon).map((e) => {
    const kind = e.id.startsWith("fomc-") ? "fomc" : e.id.split("-")[1], K = CAL_KIND[kind] || { en: e.note, page: "", star: 1 };
    let name = en ? K.en : e.t.replace(/^\S+\s/, "");
    if (en && kind === "gdp") name += /Advance/i.test(e.note) ? " (advance)" : /Second/i.test(e.note) ? " (second)" : /Third/i.test(e.note) ? " (third)" : "";
    return { ...e, kind, K, name };
  });
  let body = "", last = "";
  if (!evs.length) body += `<p class="note">${en ? "The official schedules could not be reached right now." : "지금 공식 일정에 연결하지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  for (const e of evs) {
    const d = dayKey(e.at);
    if (d !== last) { body += `<div class="cal-day${d === today ? " today" : ""}">${escH(dayLabel(e.at))}${d === today ? (en ? " · Today" : " · 오늘") : ""}</div>`; last = d; }
    const done = e.at < now, href = e.K.page ? (en ? "/en/" : "/") + e.K.page : "";
    const sub = en ? (e.src === "fed" ? "Federal Reserve" : e.src.toUpperCase()) : (e.kind === "fomc" ? e.note : e.c + " · " + (e.src === "bls" ? "노동통계국(BLS)" : "경제분석국(BEA)"));
    body += `<div class="cal-row${done ? " done" : ""}"><span class="tm">${escH(tm(e.at))}</span><span class="nm"><b>${escH(e.name)}</b><span class="st">${"★".repeat(e.K.star)}</span><span class="sub">${escH(sub)}</span></span>`
      + (href ? `<a class="go" href="${href}">${done ? (en ? "Results →" : "결과 보기 →") : (en ? "Details →" : "자세히 →")}</a>` : "") + `</div>`;
  }
  body += `<a class="cta" href="${en ? "/en/" : "/"}#news">🔔 ${en ? "Get an alert when they're released →" : "발표되면 바로 알림 받기 →"}</a>`;
  const faq = en
    ? [["What time zone are these times in?", "US Eastern Time (ET), the time zone in which the agencies publish their schedules."], ["Where does the schedule come from?", "Directly from the official BLS and BEA release calendars and the Federal Reserve's FOMC meeting calendar, refreshed automatically."], ["Which releases move markets most?", "The FOMC decision, CPI and the jobs report (★★★) usually cause the biggest moves, followed by PCE, PPI and GDP."]]
    : [["시간은 어느 기준인가요?", "모두 한국 시간입니다. 미국 서머타임(3월~11월)이 끝나면 같은 발표도 한국 시간으로 1시간 늦어집니다."], ["일정은 어디서 가져오나요?", "미국 노동통계국(BLS)·경제분석국(BEA) 공식 발표 일정과 연준 FOMC 회의 일정을 자동으로 가져와 보여 줍니다."], ["어떤 발표가 가장 중요한가요?", "FOMC 금리 결정, CPI, 고용보고서(★★★)가 보통 시장을 가장 크게 움직이고, 그다음이 PCE·PPI·GDP입니다."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Latest releases" : "최신 발표 결과"}</div><a href="${en ? "/en/" : "/"}earnings">${en ? "US earnings calendar this week" : "이번 주 미국 실적 발표 일정"}</a>` + Object.keys(REL_PAGES).map((x) => `<a href="${en ? "/en/" : "/"}${x}">${escH((en ? REL_PAGES[x].en : REL_PAGES[x].ko).title)}</a>`).join("") + `</div>`;
  const nextE = evs.find((e) => e.at > now);
  const title = (en ? "US Economic Calendar This Week — CPI, Jobs, FOMC Release Times" : "이번 주 미국 경제지표 발표 일정 (한국 시간) · FOMC·CPI·고용") + " | ASTRO IRON";
  const desc = (nextE ? (en ? `Next: ${nextE.name}, ${dayLabel(nextE.at)} ${tm(nextE.at)} ET. ` : `다음 발표: ${nextE.name} ${dayLabel(nextE.at)} ${tm(nextE.at)}. `) : "")
    + (en ? "FOMC, CPI, jobs, PPI, PCE and GDP release times from official US schedules." : "FOMC·CPI·고용·PPI·PCE·GDP 미국 공식 발표 일정을 한국 시간으로 정리했습니다.");
  const base = "https://astroiron.com", url = base + (en ? "/en/" : "/") + "calendar";
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "US economic calendar" : "미국 경제지표 일정", item: url }] },
  ];
  let ttl = 21600;
  if (nextE) ttl = Math.min(ttl, Math.max(300, Math.round((nextE.at - now) / 1000) + 60));
  return { ttl, html: relShell({ en, k: "calendar", title, desc: desc.slice(0, 158), url, ld,
    kw: en ? "US economic calendar,CPI release date,jobs report date,FOMC schedule,economic events this week" : "미국 경제지표 일정,이번주 경제지표,CPI 발표일,고용지표 발표일,FOMC 일정,미국 경제 캘린더",
    ogTitle: en ? "US economic calendar this week" : "이번 주 미국 경제지표 발표 일정", name: en ? "Economic calendar" : "경제지표 일정",
    h1: en ? "US Economic Calendar — Release Times (ET)" : "미국 경제지표 발표 일정 (한국 시간)",
    lead: en ? "Official release times for the FOMC decision, CPI, jobs report, PPI, PCE and GDP, pulled automatically from US government schedules." : "FOMC 금리 결정, CPI, 고용보고서, PPI, PCE, GDP 등 미국 증시를 움직이는 공식 발표 시각을 미국 정부 일정에서 자동으로 가져와 한국 시간으로 보여 줍니다.",
    body, disc: en ? "Schedules from BLS, BEA and the Federal Reserve. For information only — not investment advice." : "일정 출처: 미국 노동통계국(BLS)·경제분석국(BEA)·연준. 정보 제공용이며 투자 권유가 아닙니다." }) };
}
async function releasePage(k, en) {
  const cfg = REL_PAGES[k], L = en ? cfg.en : cfg.ko;
  const [items, cal] = await Promise.all([feedItems(cfg), releaseCalendar().catch(() => [])]);
  const latest = items[0] || null;
  const det = latest ? await officialDetail(latest.url) : null;
  let paras = (det && det.paras || []).slice(0, k === "fomc" ? 8 : 4), diff = det && det.diff;
  const past = items.slice(0, 8);
  let parasKo = [], addKo = [], delKo = [], pastKo = [];
  if (!en) {
    const units = [].concat(...paras.map(splitS), diff ? diff.added.concat(diff.removed) : [], past.map((x) => x.title));
    const tr = await toKo(units), m = new Map(units.map((u, i) => [u, tr[i]]));
    const ko = (s) => m.get(s) || "";
    parasKo = paras.map((p) => { const ss = splitS(p); return ss.every((s) => ko(s)) ? ss.map(ko).join(" ") : ""; });
    if (diff) { addKo = diff.added.map(ko); delKo = diff.removed.map(ko); }
    pastKo = past.map((x) => ko(x.title));
  }
  const now = Date.now(), mine = cal.filter((e) => cfg.cal.test(e.id)), next = mine.find((e) => e.at > now);
  // 캐시 수명: 평소 6시간. 다음 발표 시각을 넘기지 않게 자르고, 발표 후 6시간은 짧게(반영 전 3분·반영 후 15분)
  let ttl = 21600;
  if (next) ttl = Math.min(ttl, Math.max(60, Math.round((next.at - now) / 1000) + 60));
  const recent = mine.filter((e) => e.at <= now && now - e.at < 6 * 3600e3).pop();
  if (recent) ttl = Math.min(ttl, latest && latest.datetime * 1000 >= recent.at - 12 * 3600e3 ? 900 : 180);
  const base = "https://astroiron.com", path = (en ? "/en/" : "/") + k, url = base + path;
  const relDate = latest ? fmtWhen(latest.datetime * 1000, en, false) : "";
  const title = L.title + (relDate ? (en ? " (" + relDate + ")" : " (" + relDate + " 발표)") : "") + " | ASTRO IRON";
  const head = latest && k !== "fomc" ? (en ? latest.title : pastKo[0] || "") : "";
  const desc = ((head ? (en ? "Latest: " : "최신 발표: ") + head + " — " : "") + L.lead).slice(0, 158);
  const S = en
    ? { home: "Home", latest: "Latest release", released: "Released", src: "Source", orig: "Read the original", changed: "What changed vs. the previous statement", added: "Added", removed: "Removed", nochg: "No sentence-level changes found.", prev: "Previous statement", key: "Key paragraphs (verbatim)", next: "Next release", nextNone: "The next date has not been published yet.", pastH: "Recent releases", faqH: "FAQ", cta: "Get an alert when it's released →", other: "Other releases", tr: "", none: "The official source could not be reached right now. Please try again shortly.", disc: "Text quoted verbatim from U.S. government / Federal Reserve public-domain sources. For information only — not investment advice." }
    : { home: "홈", latest: "최신 발표", released: "발표일", src: "출처", orig: "원문 보기", changed: "직전 성명과 달라진 문장", added: "새로 들어감", removed: "빠짐", nochg: "문장 단위로 바뀐 내용이 없습니다.", prev: "직전 성명", key: "핵심 문단 (원문 번역)", next: "다음 발표", nextNone: "다음 일정이 아직 공개되지 않았습니다.", pastH: "지난 발표", faqH: "자주 묻는 질문", cta: "발표되면 바로 알림 받기 →", other: "다른 발표 보기", tr: "자동 번역: Microsoft Translator · 원문 문장을 요약 없이 옮겼습니다.", none: "지금 공식 출처에 연결하지 못했습니다. 잠시 후 다시 확인해 주세요.", disc: "미국 정부·연준 공공 저작물 원문을 인용했습니다. 정보 제공용이며 투자 권유가 아닙니다." };
  const pair = (enTxt, koTxt) => en || !koTxt ? `<p>${escH(enTxt)}</p>` : `<p>${escH(koTxt)}</p><p class="orig">${escH(enTxt)}</p>`;
  let body = "";
  if (latest) {
    body += `<div class="card"><div class="meta"><span class="pill">${S.latest}</span> ${S.released} ${escH(relDate)} · ${S.src} ${escH(latest.source === "BLS" ? (en ? "U.S. Bureau of Labor Statistics" : "미국 노동통계국(BLS)") : latest.source === "BEA" ? (en ? "U.S. Bureau of Economic Analysis" : "미국 경제분석국(BEA)") : (en ? "Federal Reserve Board" : "미국 연준(Federal Reserve)"))}</div>`;
    body += `<h2 class="hl">${escH(en ? latest.title : pastKo[0] || latest.title)}</h2>${!en && pastKo[0] ? `<p class="orig">${escH(latest.title)}</p>` : ""}<a class="src" href="${escH(latest.url)}" rel="noopener" target="_blank">${S.orig} ↗</a>`
      + `<div class="share"><button type="button" onclick="shareRelease()">📤 ${en ? "Share" : "공유하기"}</button><button type="button" id="cardBtn" onclick="saveReleaseCard()">🖼 ${en ? "Image card" : "이미지 카드"}</button></div></div>`;
    const pick = (arr, ko) => arr.map((s, i) => (en ? s : ko[i] || s));
    const adds = diff ? pick(diff.added, addKo) : [], dels = diff ? pick(diff.removed, delKo) : [], lines = [];
    if (k === "fomc" && diff) for (let i = 0; i < Math.max(adds.length, dels.length); i++) { if (adds[i]) lines.push({ t: "add", s: adds[i] }); if (dels[i]) lines.push({ t: "del", s: dels[i] }); }
    else pick(paras.slice(0, 3), parasKo).forEach((s) => lines.push({ t: "p", s }));
    const share = { k, lang: en ? "en" : "ko", url, date: relDate, lines,
      tag: k === "fomc" ? (en ? "FOMC statement · vs. previous" : "FOMC 성명 · 직전 대비") : (en ? "US " : "미국 ") + L.name,
      title: k === "fomc" ? (en ? "FOMC statement: what changed" : "FOMC 성명, 이렇게 바뀌었다") : (en ? latest.title : pastKo[0] || latest.title) };
    body += `<script id="share-data" type="application/json">${JSON.stringify(share).replace(/</g, "\\u003c")}</script><script src="/share-card.js" defer></script>`;
    if (k === "fomc") {
      body += `<h2>${S.changed}</h2>`;
      if (diff && (diff.added.length || diff.removed.length)) {
        body += `<div class="diff">` + diff.added.map((s, i) => `<div class="add"><b>+ ${S.added}</b>${pair(s, addKo[i])}</div>`).join("") + diff.removed.map((s, i) => `<div class="del"><b>− ${S.removed}</b>${pair(s, delKo[i])}</div>`).join("") + `</div>`;
        body += `<p class="note">${S.prev}: <a href="${escH(diff.prevUrl)}" rel="noopener" target="_blank">${escH(diff.prevUrl.replace(/^https:\/\/www\./, ""))}</a></p>`;
      } else body += `<p class="note">${S.nochg}</p>`;
    }
    const hasKo = !en && parasKo.some(Boolean);
    if (paras.length) body += `<h2>${en || hasKo ? S.key : "핵심 문단 (원문)"}</h2><div class="paras">` + paras.map((p, i) => pair(p, parasKo[i])).join("") + `</div>` + (hasKo ? `<p class="note">${S.tr}</p>` : "");
  } else body += `<p class="note">${S.none}</p>`;
  body += `<h2>${S.next}</h2><div class="card next">` + (next ? `<b>${escH(fmtWhen(next.at, en, true))}</b>${next.note && !en ? `<div class="note">${escH(next.note)}</div>` : ""}` : `<span class="note">${S.nextNone}</span>`) + `<div class="note" style="margin-top:6px"><a href="${en ? "/en/" : "/"}calendar">📅 ${en ? "Full release calendar →" : "전체 발표 일정 보기 →"}</a></div></div>`;
  body += `<a class="cta" href="${en ? "/en/" : "/"}#news">🔔 ${S.cta}</a>`;
  if (past.length > 1) body += `<h2>${S.pastH}</h2><ul class="past">` + past.map((x, i) => `<li><span>${escH(fmtWhen(x.datetime * 1000, en, false))}</span><a href="${escH(x.url)}" rel="noopener" target="_blank">${escH(en ? x.title : pastKo[i] || x.title)}</a></li>`).join("") + `</ul>`;
  body += `<h2>${S.faqH}</h2>` + L.faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  const others = Object.keys(REL_PAGES).filter((x) => x !== k).map((x) => `<a href="${en ? "/en/" : "/"}${x}">${escH((en ? REL_PAGES[x].en : REL_PAGES[x].ko).title)}</a>`).join("");
  body += `<div class="rel"><div class="rt">${S.other}</div><a href="${en ? "/en/" : "/"}calendar">📅 ${en ? "This week's US economic calendar" : "이번 주 미국 경제지표 발표 일정"}</a>${others}</div>`;
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: L.h1, description: desc, inLanguage: en ? "en" : "ko", mainEntityOfPage: url, image: base + (en ? "/og-v2-en.png" : "/og-v2.png"),
      ...(latest ? { datePublished: new Date(latest.datetime * 1000).toISOString(), dateModified: new Date(latest.datetime * 1000).toISOString(), isBasedOn: latest.url } : {}),
      author: { "@type": "Organization", name: "ASTRO IRON", url: base }, publisher: { "@type": "Organization", name: "ASTRO IRON", logo: { "@type": "ImageObject", url: base + "/icon-512.png" } } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: L.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: L.title, item: url }] },
  ];
  return { ttl, html: relShell({ en, k, title, desc, url, ld, kw: L.kw, ogTitle: L.title, name: L.name, h1: L.h1, lead: L.lead, body, disc: S.disc }) };
}

async function keywordNews(q) {
  const kw = (q || "").toLowerCase();
  const terms = kw.includes("spacex")
    ? ["spacex", "starship", "starlink", "falcon", "elon musk"]
    : [kw];
  if (KEY) {
    try {
      const n = await fh(`/news?category=general`);
      const hit = (n || [])
        .filter((x) => { const t = ((x.headline || "") + " " + (x.summary || "")).toLowerCase(); return terms.some((k) => t.includes(k)); })
        .slice(0, 6).map((x) => ({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime }));
      if (hit.length) return hit;
    } catch { /* Yahoo 폴백 */ }
  }
  const j = await yahooJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&newsCount=6&quotesCount=0`);
  return (j?.news || []).slice(0, 6).map((x) => ({ title: x.title, source: x.publisher, url: x.link, datetime: x.providerPublishTime }));
}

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
async function yahooCandles(sym, period) {
  const map = {
    "1m": ["1d", "1m"], "5m": ["5d", "5m"], "15m": ["1mo", "15m"], "1h": ["3mo", "60m"],
    "1d": ["1y", "1d"], "1w": ["5y", "1wk"], "1mo": ["10y", "1mo"],
    // legacy(스파크라인/구버전 호환)
    "1D": ["1d", "5m"], "1M": ["1mo", "1d"], "3M": ["3mo", "1d"], "1Y": ["1y", "1d"], "5Y": ["5y", "1wk"],
  };
  const [range, interval] = map[period] || map["1d"];
  const mins = interval.endsWith("m");
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=${interval}`);
  const res = j?.chart?.result?.[0];
  const ts = res?.timestamp || [];
  const q = res?.indicators?.quote?.[0] || {};
  const op = q.open || [], hi = q.high || [], lo = q.low || [], cl = q.close || [], vol = q.volume || [];
  let rows = ts.map((t, i) => ({ t, o: op[i], h: hi[i], l: lo[i], c: cl[i], v: vol[i] })).filter((x) => x.c != null && !isNaN(x.c));
  if (!rows.length) return [];
  if (rows.length > 500) rows = rows.slice(rows.length - 500); // 지표 정확도 위해 다운샘플 대신 최근 500개
  const intradayLabel = ["1m", "5m", "15m"].includes(interval);
  return rows.map((x) => {
    const dt = new Date(x.t * 1000);
    const p2 = (n) => String(n).padStart(2, "0");
    let d;
    if (intradayLabel) d = p2(dt.getHours()) + ":" + p2(dt.getMinutes());
    else if (interval === "60m") d = (dt.getMonth() + 1) + "/" + dt.getDate() + " " + p2(dt.getHours()) + "시";
    else if (interval === "1mo") d = String(dt.getFullYear()).slice(2) + "/" + p2(dt.getMonth() + 1);
    else d = (dt.getMonth() + 1) + "/" + dt.getDate();
    return { d, t: x.t, o: x.o, h: x.h, l: x.l, c: x.c, v: x.v || 0 };
  });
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
  const r = await fetch("https://www.sec.gov/files/company_tickers.json", { headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" } });
  const j = await r.json();
  tickerCikMap = {};
  for (const k in j) tickerCikMap[j[k].ticker] = String(j[k].cik_str).padStart(10, "0");
  return tickerCikMap;
}
async function getFilings(ticker) {
  try {
    const map = await loadCikMap(); const cik = map[ticker];
    if (!cik) return [];
    const r = await fetch(`https://data.sec.gov/submissions/CIK${cik}.json`, { headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" } });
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
  } catch { return []; }
}

// ── 차트 이벤트: 실적 발표일(SEC 8-K 2.02 "실적 공시" 제출일) + 배당락일(Yahoo) ──
// 외국 기업(6-K 제출)·ETF는 실적 표시 없음. 인스턴스별 12시간 캐시.
const _evCache = new Map();
async function chartEvents(sym) {
  const hit = _evCache.get(sym); if (hit && Date.now() - hit.t < 12 * 3600e3) return hit.d;
  const earnP = (async () => {
    const map = await loadCikMap(), cik = map[sym]; if (!cik) return [];
    const t = withTimeout();
    try {
      const r = await fetch(`https://data.sec.gov/submissions/CIK${cik}.json`, { signal: t.signal, headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com" } });
      if (!r.ok) return [];
      const rec = (await r.json()).filings?.recent; if (!rec) return [];
      const out = []; const since = addDays(etDayOf(Date.now()), -800);
      for (let i = 0; i < rec.form.length; i++) if (rec.form[i] === "8-K" && /(^|,)2.02(,|$)/.test(rec.items?.[i] || "") && rec.filingDate[i] >= since && !out.includes(rec.filingDate[i])) out.push(rec.filingDate[i]);
      return out.sort();
    } finally { t.done(); }
  })().catch(() => []);
  const [earn, dh] = await Promise.all([earnP, divHist(sym).catch(() => null)]);
  const d = { earn, div: (dh?.divs || []).map((x) => ({ d: x.d, a: x.a })) };
  if (_evCache.size > 500) _evCache.clear();
  _evCache.set(sym, { t: Date.now(), d });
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
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=1d`);
  const m = j?.chart?.result?.[0]?.meta;
  if (!m || m.regularMarketPrice == null) return null;
  const prev = m.chartPreviousClose ?? m.previousClose ?? null;
  return { price: m.regularMarketPrice, changePercent: prev ? ((m.regularMarketPrice - prev) / prev) * 100 : null, volume: m.regularMarketVolume ?? null };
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
// 종목별 다음 실적 발표일 (실적 페이지가 있는 종목 전체): Finnhub 확정일 → 없으면 지난 발표 주기로 추정
let _upEarn = null;
async function upcomingEarnList(names) {
  if (_upEarn && Date.now() - _upEarn.t < 6 * 3600e3) return _upEarn.d;
  const today = etDayOf(Date.now()), tks = Object.keys(names.ko);
  let conf = {};
  if (KEY) { try { const j = await fh(`/calendar/earnings?from=${today}&to=${addDays(today, 100)}`); for (const r of (j && j.earningsCalendar) || []) if (r && names.ko[r.symbol] && (!conf[r.symbol] || r.date < conf[r.symbol])) conf[r.symbol] = r.date; } catch { conf = {}; } }
  const list = (await pooled(tks, 12, async (t) => {
    const ev = await chartEvents(t).catch(() => null); if (!ev || !(ev.earn || []).length) return null; // 실적 페이지가 없는 종목(ETF 등) 제외
    const ne = nextEarn({ ev, next: conf[t] || null }); return ne ? { t, day: ne.day, est: ne.est } : null;
  })).filter(Boolean).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.t < b.t ? -1 : 1));
  if (list.length) _upEarn = { t: Date.now(), d: list };
  return list;
}
async function earningsPage(en) {
  const now = Date.now(), etDay = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  const today = etDay(now), dow = new Date(today + "T12:00:00Z").getUTCDay();
  const mon = new Date(Date.parse(today + "T12:00:00Z") - ((dow + 6) % 7) * 86400e3), sun2 = new Date(mon.getTime() + 13 * 86400e3);
  const iso = (d) => d.toISOString().slice(0, 10);
  const names = await stockNames();
  let rows = [];
  if (KEY) { try { const j = await fh(`/calendar/earnings?from=${iso(mon)}&to=${iso(sun2)}`); rows = (j && j.earningsCalendar) || []; } catch { rows = []; } }
  const has = (s) => !!names.ko[s];
  rows = rows.filter((r) => r && r.symbol && /^[A-Z.]{1,6}$/.test(r.symbol) && (has(r.symbol) || (r.revenueEstimate || 0) >= 3e9))
    .sort((a, b) => (a.date === b.date ? (has(b.symbol) - has(a.symbol)) || (b.revenueEstimate || 0) - (a.revenueEstimate || 0) : a.date < b.date ? -1 : 1)).slice(0, 120);
  const dayLabel = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "short" }).format(new Date(d + "T12:00:00Z"));
  const hourL = (h) => en ? ({ bmo: "Before open", amc: "After close", dmh: "During market" }[h] || "Time TBA")
                          : ({ bmo: "장 시작 전 · 한국 밤", amc: "장 마감 후 · 한국 새벽", dmh: "장중" }[h] || "시간 미정");
  const money = (v) => (typeof v !== "number" ? "–" : en ? (v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + "B" : "$" + Math.round(v / 1e6) + "M")
    : v >= 1e8 ? Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러" : Math.round(v / 1e6).toLocaleString("ko-KR") + "백만 달러");
  const eps = (v) => (typeof v === "number" ? usd2(v) : "–");
  let body = "", last = "", nReported = 0, nNext = 0;
  const thisWeekEnd = iso(new Date(mon.getTime() + 6 * 86400e3));
  if (!rows.length) body += `<p class="note">${en ? "The earnings calendar could not be loaded right now. Please check back shortly." : "지금 실적 일정을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  for (const r of rows) {
    if (r.date !== last) {
      if (last <= thisWeekEnd && r.date > thisWeekEnd) body += `<h2>${en ? "Next week" : "다음 주"}</h2>`;
      else if (!last) body += `<h2>${en ? "This week" : "이번 주"}</h2>`;
      body += `<div class="cal-day${r.date === today ? " today" : ""}">${escH(dayLabel(r.date))}${r.date === today ? (en ? " · Today" : " · 오늘") : ""}</div>`; last = r.date;
    }
    const done = typeof r.epsActual === "number";
    if (done) nReported++; else if (r.date >= today) nNext++;
    const nm = (en ? names.en[r.symbol] : names.ko[r.symbol]) || "";
    const link = has(r.symbol) ? `${en ? "/en" : ""}/stocks/${r.symbol.toLowerCase()}.html` : "";
    const sur = done && typeof r.epsEstimate === "number" && r.epsEstimate !== 0 ? ((r.epsActual - r.epsEstimate) / Math.abs(r.epsEstimate)) * 100 : null;
    const sub = done
      ? `EPS ${eps(r.epsActual)} (${en ? "est." : "예상"} ${eps(r.epsEstimate)}${sur != null ? `, ${sur >= 0 ? "+" : ""}${sur.toFixed(1)}%` : ""})` + (r.revenueActual ? ` · ${en ? "Revenue" : "매출"} ${money(r.revenueActual)}` : "")
      : `${en ? "EPS est." : "EPS 예상"} ${eps(r.epsEstimate)}` + (r.revenueEstimate ? ` · ${en ? "Revenue est." : "매출 예상"} ${money(r.revenueEstimate)}` : "");
    body += `<div class="cal-row${done ? " done" : ""}"><span class="tm">${escH(r.symbol)}</span><span class="nm">${nm ? `<b>${escH(nm)}</b> ` : ""}<span class="sub">${escH(hourL(r.hour))} · ${escH(r.year + " Q" + r.quarter)}</span><span class="sub">${escH(sub)}${done && sur != null ? (sur >= 0 ? (en ? " ✅ beat" : " ✅ 예상 상회") : (en ? " ⚠️ miss" : " ⚠️ 예상 하회")) : ""}</span></span>`
      + (link ? `<a class="go" href="${link}">${en ? "Stock →" : "종목 →"}</a>` : "") + `</div>`;
  }
  // 종목별 다음 실적 발표일 (달별)
  try {
    const up = await upcomingEarnList(names);
    if (up.length) {
      const mL = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", year: "numeric", month: "long" }).format(new Date(d + "T12:00:00Z"));
      const dL = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: "short", day: "numeric", weekday: "short" }).format(new Date(d + "T12:00:00Z"));
      body += `<h2 id="by-stock">${en ? `Next earnings date by stock (${up.length})` : `종목별 다음 실적 발표일 (${up.length}개)`}</h2><p class="note">${en ? "“Est.” = estimated from the company's past report dates, not yet confirmed. Tap a stock for its earnings history and how the stock reacted." : "‘추정’은 회사가 아직 확정하지 않아 지난 발표 주기로 계산한 날짜입니다. 종목을 누르면 지난 실적과 발표 후 주가 반응을 볼 수 있습니다."}</p>`;
      let lm = "";
      for (const x of up) {
        const m = x.day.slice(0, 7); if (m !== lm) { body += `<div class="cal-day">${escH(mL(x.day))}</div>`; lm = m; }
        const nm = (en ? names.en[x.t.toUpperCase()] : names.ko[x.t.toUpperCase()]) || x.t;
        body += `<div class="cal-row"><span class="tm">${escH(dL(x.day))}</span><span class="nm"><b>${escH(nm)}</b> <span class="sub">${escH(x.t)}${x.est ? (en ? " · est." : " · 추정") : ""}</span></span><a class="go" href="${en ? "/en" : ""}/earnings/${x.t.toLowerCase()}">${en ? "Earnings →" : "실적 →"}</a></div>`;
      }
    }
  } catch (e) { if (process.env.DEBUG_FIN) console.error(e); }
  body += `<a class="cta" href="${en ? "/en/" : "/"}">📈 ${en ? "Open live quotes & AI analysis →" : "실시간 시세·AI 분석 열기 →"}</a>`;
  const faq = en
    ? [["What do 'before open' and 'after close' mean?", "Most US companies report either before the 9:30 a.m. ET open or after the 4:00 p.m. ET close. The stock usually reacts in pre-market or after-hours trading."], ["What is an EPS surprise?", "The difference between reported earnings per share and the analyst consensus estimate. A beat or miss often moves the stock more than the absolute number."], ["Where does the schedule come from?", "From a market-data earnings calendar (Finnhub), refreshed hourly. Companies can change dates; check investor-relations pages before trading."]]
    : [["'장 시작 전/장 마감 후'는 한국 시간으로 언제인가요?", "미국 장 시작 전 발표는 한국 시간 밤 10시 무렵(미국 서머타임 기간엔 9시 무렵), 장 마감 후 발표는 한국 시간 다음 날 새벽 6시 무렵(서머타임 기간엔 5시 무렵)입니다. 주가는 프리마켓·애프터마켓에서 먼저 반응합니다."], ["EPS 서프라이즈가 뭔가요?", "실제 주당순이익(EPS)이 애널리스트 예상치보다 얼마나 높거나 낮은지입니다. 숫자 자체보다 예상 대비 상회·하회 여부가 주가를 더 크게 움직이는 경우가 많습니다."], ["일정은 어디서 가져오나요?", "시장 데이터 제공사(Finnhub)의 실적 캘린더를 1시간마다 자동으로 가져옵니다. 기업 사정으로 날짜가 바뀔 수 있으니 중요한 판단 전에는 기업 IR 공지를 함께 확인하세요."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${en ? "/en/" : "/"}calendar">${en ? "US economic calendar (CPI, jobs, FOMC)" : "미국 경제지표 발표 일정 (CPI·고용·FOMC)"}</a><a href="${en ? "/en" : ""}/stocks/">${en ? "All US stock pages" : "미국주식 종목 전체 보기"}</a><a href="${en ? "/en" : ""}/weekly">${en ? "Last week's market recap" : "지난주 미국 증시 주간 정리"}</a><a href="${en ? "/en/" : "/"}dividends">${en ? "US dividend calendar" : "미국 배당 일정 (배당락일)"}</a></div>`;
  const big = rows.filter((r) => r.date >= today && typeof r.epsActual !== "number" && has(r.symbol)).slice(0, 4).map((r) => (en ? names.en[r.symbol] : names.ko[r.symbol]) || r.symbol);
  const title = (en ? "US Earnings Calendar This Week — Dates, EPS Estimates & Results" : "이번 주 미국 실적 발표 일정 · EPS 예상치와 결과") + " | ASTRO IRON";
  const desc = (big.length ? (en ? `Coming up: ${big.join(", ")}. ` : `발표 예정: ${big.join("·")}. `) : "")
    + (en ? "This week's and next week's US earnings dates with EPS estimates, results and surprises." : "이번 주·다음 주 미국 기업 실적 발표일과 EPS 예상치, 발표 결과와 서프라이즈를 한국어로 정리했습니다.");
  const base = "https://astroiron.com", url = base + (en ? "/en/" : "/") + "earnings";
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "US earnings calendar" : "미국 실적 발표 일정", item: url }] },
  ];
  return { ttl: 3600, html: relShell({ en, k: "earnings", title, desc: desc.slice(0, 158), url, ld,
    kw: en ? "earnings calendar,earnings this week,earnings dates,EPS estimates,earnings results" : "미국 실적 발표 일정,이번주 실적발표,미국주식 실적,실적 발표일,EPS 예상치,어닝 서프라이즈",
    ogTitle: en ? "US earnings calendar this week" : "이번 주 미국 실적 발표 일정", name: en ? "Earnings calendar" : "실적 발표 일정",
    h1: en ? "US Earnings Calendar — This Week & Next" : "미국 기업 실적 발표 일정 (이번 주·다음 주)",
    lead: en ? `Dates are US dates. ${nReported ? nReported + (nReported === 1 ? " company has" : " companies have") + " already reported; " : ""}${nNext} more are scheduled. Updated hourly.` : `날짜는 미국 현지 날짜 기준입니다. ${nReported ? "이미 발표한 기업 " + nReported + "곳, " : ""}발표 예정 ${nNext}곳 · 1시간마다 갱신됩니다.`,
    body, disc: en ? "Not investment advice. Dates and estimates come from third-party data and may change." : "투자 권유가 아닙니다. 날짜와 예상치는 외부 데이터 기준이며 바뀔 수 있습니다." }) };
}
// ── 미국 배당 일정 (/dividends): 종목 페이지가 있는 종목의 배당 이력(Yahoo)으로 다음 배당락일 추정·배당수익률 정리 ──
let _divCache = null, _divTs = 0;
async function divHist(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2y&interval=1mo&events=div`);
  const r = j?.chart?.result?.[0]; if (!r) return null;
  const divs = Object.values(r.events?.dividends || {}).filter((x) => x && x.amount > 0 && x.date).map((x) => ({ d: etDayOf(x.date * 1000), a: +x.amount })).sort((a, b) => (a.d < b.d ? -1 : 1));
  return { price: r.meta?.regularMarketPrice ?? null, divs };
}
async function dividendData() {
  if (_divCache && Date.now() - _divTs < 6 * 3600e3) return _divCache;
  const names = await stockNames(), tks = Object.keys(names.ko), today = etDayOf(Date.now());
  const res = await pooled(tks, 24, (t) => divHist(t));
  const out = [];
  tks.forEach((t, i) => {
    const h = res[i]; if (!h || !h.divs.length || !h.price) return;
    const yearAgo = addDays(today, -365), last12 = h.divs.filter((x) => x.d > yearAgo);
    if (!last12.length) return; // 최근 1년 배당 없음 → 제외
    const n = last12.length, freq = n >= 10 ? 12 : n >= 3 ? 4 : n === 2 ? 2 : 1;
    const gaps = []; for (let k = 1; k < h.divs.length; k++) gaps.push((Date.parse(h.divs[k].d) - Date.parse(h.divs[k - 1].d)) / 86400e3);
    const recent = gaps.slice(-6).sort((a, b) => a - b), med = recent.length ? recent[Math.floor(recent.length / 2)] : 365 / freq;
    const gap = Math.round(Math.min(400, Math.max(25, med)));
    const lastDiv = h.divs[h.divs.length - 1];
    let next = addDays(lastDiv.d, gap); while (next < today) next = addDays(next, gap);
    for (let k = 0; k < 4; k++) { const wd = new Date(next + "T12:00:00Z").getUTCDay(); if (wd === 0 || wd === 6 || /-(01-01|12-25|07-04)$/.test(next)) next = addDays(next, 1); else break; } // 주말·휴장일 → 다음 평일
    const ttm = last12.reduce((s, x) => s + x.a, 0);
    out.push({ sym: t, ko: names.ko[t], en: names.en[t] || t, price: h.price, freq, last: lastDiv, next, ttm, yld: (ttm / h.price) * 100, hist: h.divs.slice(-8) });
  });
  if (out.length) { _divCache = out; _divTs = Date.now(); }
  return out;
}
async function dividendsPage(en) {
  const rows = await dividendData(), today = etDayOf(Date.now()), in45 = addDays(today, 45), ago30 = addDays(today, -30);
  const nm = (r) => (en ? r.en : r.ko);
  const link = (r) => `${en ? "/en" : ""}/stocks/${r.sym.toLowerCase()}.html`;
  const dL = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: "short", day: "numeric", weekday: "short" }).format(new Date(d + "T12:00:00Z"));
  const fL = (f) => en ? ({ 12: "Monthly", 4: "Quarterly", 2: "Semiannual", 1: "Annual" }[f]) : ({ 12: "월배당", 4: "분기배당", 2: "반기배당", 1: "연배당" }[f]);
  const a4 = (v) => "$" + (v >= 1 ? v.toFixed(2) : v.toFixed(4).replace(/0+$/, "").replace(/\.$/, ""));
  const up = rows.filter((r) => r.next <= in45).sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : b.yld - a.yld));
  const past = rows.filter((r) => r.last.d >= ago30 && r.last.d <= today).sort((a, b) => (a.last.d < b.last.d ? 1 : -1));
  const rank = rows.slice().sort((a, b) => b.yld - a.yld);
  let body = "";
  if (!rows.length) body += `<p class="note">${en ? "Dividend data could not be loaded right now. Please check back shortly." : "지금 배당 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  if (up.length) {
    body += `<h2>${en ? "Expected ex-dividend dates (next 45 days)" : "다가오는 배당락일 (45일 이내, 예상)"}</h2><p class="note" style="margin:0 0 6px">${en ? "Estimated from each stock's past dividend schedule. To receive the dividend you must own the shares before the ex-dividend date." : "지난 배당 주기로 추정한 날짜입니다. 배당을 받으려면 배당락일 전날까지 주식을 보유해야 합니다."}</p>`;
    let lastD = "";
    for (const r of up) {
      if (r.next !== lastD) { body += `<div class="cal-day${r.next === today ? " today" : ""}">${escH(dL(r.next))}${r.next === today ? (en ? " · Today" : " · 오늘") : ""}</div>`; lastD = r.next; }
      body += `<div class="cal-row"><span class="tm">${escH(r.sym)}</span><span class="nm"><b>${escH(nm(r))}</b><span class="sub">${escH(fL(r.freq))} · ${en ? "last" : "직전"} ${escH(a4(r.last.a))}/${en ? "share" : "주"} · ${en ? "yield" : "배당수익률"} ${r.yld.toFixed(2)}%</span></span><a class="go" href="${link(r)}">${en ? "Stock →" : "종목 →"}</a></div>`;
    }
  }
  if (past.length) {
    body += `<h2>${en ? "Recent ex-dividend dates (last 30 days)" : "최근 배당락 (지난 30일)"}</h2><ul class="past">` + past.map((r) => `<li><span>${escH(dL(r.last.d))}</span><a href="${link(r)}">${escH(nm(r))}</a>&nbsp;<span class="meta" style="min-width:0">${escH(r.sym)} · ${escH(a4(r.last.a))}</span></li>`).join("") + `</ul>`;
  }
  if (rank.length) {
    body += `<h2>${en ? "Dividend yield ranking (trailing 12 months)" : "배당수익률 순위 (최근 12개월 배당 기준)"}</h2><table class="wt"><tr><th>${en ? "Stock / ETF" : "종목"}</th><th>${en ? "Yield" : "수익률"}</th><th>${en ? "12M div." : "연 배당"}</th><th>${en ? "Freq." : "주기"}</th></tr>`
      + rank.map((r) => `<tr><td><a href="${link(r)}">${escH(nm(r))}</a> <span class="meta">${escH(r.sym)}</span></td><td><b>${r.yld.toFixed(2)}%</b></td><td>${escH(a4(r.ttm))}</td><td>${escH(fL(r.freq))}</td></tr>`).join("") + `</table>`;
  }
  body += `<a class="cta" href="${en ? "/en/" : "/"}">📈 ${en ? "Open live quotes & AI analysis →" : "실시간 시세·AI 분석 열기 →"}</a>`;
  const faq = en
    ? [["What is the ex-dividend date?", "The first trading day on which a stock trades without its upcoming dividend. You must own the shares at the close of the trading day before the ex-dividend date to receive the payment."], ["How are the dates on this page estimated?", "From each stock's own dividend history: we take the most recent ex-dividend date and add its usual interval (about 30 days for monthly payers, about 91 days for quarterly). Companies announce the official dates a few weeks ahead, so always check the issuer's announcement."], ["How is the dividend yield calculated?", "Dividends paid over the last 12 months divided by the latest share price. Future dividends can be higher or lower."]]
    : [["배당락일이 뭔가요? 언제까지 사야 배당을 받나요?", "배당락일은 그 회차 배당을 받을 권리가 사라진 채로 거래되는 첫날입니다. 배당을 받으려면 배당락일 전 거래일 장 마감까지 주식을 보유하고 있어야 합니다. 한국 시간으로는 배당락일 전날 밤 미국 장 마감(한국 시간 다음 날 새벽 6시, 서머타임 기간 5시)까지입니다."], ["이 페이지의 날짜는 어떻게 정해지나요?", "종목별 과거 배당 이력에서 가장 최근 배당락일에 평소 배당 간격(월배당 약 30일, 분기배당 약 91일)을 더해 추정한 날짜입니다. 공식 날짜는 보통 몇 주 전에 회사·운용사가 발표하므로 매수 전에 꼭 공지를 확인하세요."], ["배당수익률은 어떻게 계산하나요? 세금은요?", "최근 12개월 동안 지급된 주당 배당금 합계를 현재 주가로 나눈 값입니다. 한국 투자자는 미국 배당에 대해 보통 15%가 원천징수된 금액을 받습니다."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${en ? "/en/" : "/"}earnings">${en ? "Earnings calendar this week" : "이번 주 실적 발표 일정"}</a><a href="${en ? "/en/" : "/"}calendar">${en ? "US economic calendar" : "미국 경제지표 발표 일정"}</a><a href="${en ? "/en" : ""}/weekly">${en ? "Last week's market recap" : "지난주 미국 증시 주간 정리"}</a><a href="${en ? "/en" : ""}/stocks/">${en ? "All US stock pages" : "미국주식 종목 전체 보기"}</a></div>`;
  body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}</style>` + body;
  const PRI = ["SCHD", "JEPI", "JEPQ", "O", "KO", "PG", "JNJ", "PEP", "ABBV", "MRK", "VOO", "SPY", "MSFT", "AAPL"];
  const big = up.slice().sort((a, b) => ((PRI.indexOf(a.sym) + 1 || 99) - (PRI.indexOf(b.sym) + 1 || 99))).slice(0, 4).map((r) => (/ETF/.test(nm(r)) ? r.sym : nm(r)));
  const title = (en ? "US Dividend Calendar — Upcoming Ex-Dividend Dates & Yields" : "미국 배당 일정 · 배당락일·배당수익률 (SCHD·JEPI·배당주)") + " | ASTRO IRON";
  const desc = (big.length ? (en ? `Coming up: ${big.join(", ")}. ` : `배당락 예정: ${big.join("·")}. `) : "")
    + (en ? "Expected ex-dividend dates, dividend per share, payout frequency and yield for popular US stocks and ETFs." : "인기 미국 배당주·ETF의 다가오는 배당락일, 주당 배당금, 배당 주기와 배당수익률을 한국어로 정리했습니다.");
  const base = "https://astroiron.com", url = base + (en ? "/en/" : "/") + "dividends";
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "US dividend calendar" : "미국 배당 일정", item: url }] },
  ];
  return { ttl: rows.length ? 21600 : 600, html: relShell({ en, k: "dividends", title, desc: desc.slice(0, 158), url, ld,
    kw: en ? "dividend calendar,ex-dividend date,dividend yield,monthly dividend ETF,SCHD ex-dividend date" : "미국 배당 일정,배당락일,미국 배당주,배당수익률,월배당 ETF,SCHD 배당락일,JEPI 배당",
    ogTitle: en ? "US dividend calendar" : "미국 배당 일정 · 배당락일", name: en ? "Dividend calendar" : "배당 일정",
    h1: en ? "US Dividend Calendar — Ex-Dividend Dates & Yields" : "미국 배당 일정 · 배당락일과 배당수익률",
    lead: en ? `${rows.length} dividend-paying stocks and ETFs from our stock pages. ${up.length} expected to go ex-dividend in the next 45 days. Dates are US dates.` : `ASTRO IRON 종목 중 배당을 주는 ${rows.length}개 종목·ETF를 정리했습니다. 45일 안에 배당락 예정 ${up.length}개 · 날짜는 미국 현지 기준입니다.`,
    body, disc: en ? "Not investment advice. Upcoming dates are estimates based on past schedules; dividends and yields come from third-party data and may change." : "투자 권유가 아닙니다. 다가오는 날짜는 과거 주기로 추정한 값이며, 배당금·수익률은 외부 데이터 기준으로 바뀔 수 있습니다." }) };
}
// ── 종목 비교 페이지 (/compare/{a}-vs-{b}, /compare) : 많이 찾는 비교 쌍을 데이터로 자동 생성 ──
const CMP_PAIRS = [
  ["반도체·AI", "AI & chips", ["nvda-amd", "nvda-avgo", "amd-intc", "tsm-intc", "nvda-tsm", "avgo-mrvl", "arm-qcom", "asml-amat", "amat-lrcx", "mu-amd", "smci-dell", "amd-avgo", "nvda-mu", "avgo-qcom", "txn-intc", "anet-csco", "vrt-anet", "crwv-nbis", "tsm-asml", "nvda-intc"]],
  ["빅테크", "Big Tech", ["aapl-msft", "msft-googl", "googl-meta", "amzn-msft", "aapl-googl", "nflx-dis", "now-crm", "adbe-crm", "aapl-amzn", "meta-amzn", "msft-orcl", "orcl-crm", "ibm-msft", "msft-nvda", "googl-amzn", "spot-nflx", "intu-adbe", "aapl-nvda"]],
  ["소프트웨어·보안·데이터", "Software & security", ["pltr-snow", "crwd-panw", "net-crwd", "ddog-snow", "shop-amzn", "pltr-crwd", "app-pltr", "rddt-meta", "soun-bbai", "panw-net"]],
  ["전기차·모빌리티", "EVs & mobility", ["tsla-rivn", "rivn-lcid", "tsla-nio", "f-gm", "joby-achr", "uber-tsla", "tsla-gm", "tsla-lcid", "rivn-nio", "tsll-tsla"]],
  ["양자컴퓨터·우주·원전", "Quantum, space & nuclear", ["ionq-rgti", "rgti-qbts", "ionq-qbts", "rklb-asts", "oklo-smr", "ceg-vst", "oklo-ceg", "gev-vst", "ionq-ibm"]],
  ["금융·핀테크·코인", "Finance, fintech & crypto", ["v-ma", "jpm-bac", "jpm-gs", "coin-hood", "hood-sofi", "pypl-v", "mstr-coin", "ibit-mstr", "gld-ibit", "v-axp", "ma-axp", "mara-mstr", "crcl-coin", "afrm-pypl", "sofi-upst"]],
  ["소비재·헬스케어·에너지", "Consumer, health & energy", ["ko-pep", "wmt-cost", "amzn-wmt", "mcd-sbux", "lly-nvo", "pfe-mrk", "jnj-pg", "xom-cvx", "baba-pdd", "cpng-amzn", "abbv-lly", "mrk-lly", "jnj-pfe", "hims-nvo", "xom-oxy", "cvx-oxy", "pg-ko"]],
  ["산업·방산", "Industrials & defense", ["lmt-rtx", "ba-rtx", "lmt-ba", "cat-gev"]],
  ["ETF", "ETFs", ["spy-voo", "voo-vti", "qqq-qqqm", "spy-qqq", "schd-jepi", "jepi-jepq", "schd-voo", "tqqq-soxl", "soxx-smh", "qqq-tqqq", "qqq-voo", "vti-qqq", "spy-iwm", "spy-dia", "tqqq-sqqq", "soxl-soxx", "arkk-qqq", "gld-tlt", "schd-jepq", "schd-qqq", "nvdl-nvda", "schd-vym", "schd-dgro", "vig-dgro", "schd-vig", "vym-hdv", "spyd-schd", "nobl-vig", "jepi-divo", "qyld-jepq", "jepi-qyld"]],
];
for (const g of CMP_PAIRS) g[2] = g[2].map((s) => s.replace("-", "-vs-"));
const CMP_ALL = CMP_PAIRS.flatMap((g) => g[2]);
// 한국어 조사: 마지막 글자 받침 유무로 선택 (한글이 아니면 받침 없음으로 처리)
function josa(w, withB, noB) { const c = String(w).trim().slice(-1).charCodeAt(0); const has = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; return w + (has ? withB : noB); }
async function cmpTplInfo(t, en) {
  const tpl = await stockTemplate(t, en); if (!tpl) return null;
  const full = ((tpl.match(/<h1>([^<]+?)\s*<span/) || [])[1] || t.toUpperCase()).trim().replace(/&amp;/g, "&");
  const name = /ETF|Trust/.test(full) ? t.toUpperCase() : full; // ETF는 티커로 부르는 경우가 많음 (SCHD vs JEPI)
  const about = ((tpl.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
  return { name, full, about };
}
async function comparePage(slug, en) {
  const mm = /^([a-z0-9-]{1,8})-vs-([a-z0-9-]{1,8})$/.exec(slug); if (!mm) return null;
  const [a, b] = [mm[1], mm[2]];
  if (!CMP_ALL.includes(slug)) return CMP_ALL.includes(`${b}-vs-${a}`) ? { redirect: `${en ? "/en" : ""}/compare/${b}-vs-${a}` } : null;
  const [ia, ib] = await Promise.all([cmpTplInfo(a, en), cmpTplInfo(b, en)]); if (!ia || !ib) return null;
  const A = a.toUpperCase(), B = b.toUpperCase();
  const [da, db] = await Promise.all([stockData(A).catch(() => null), stockData(B).catch(() => null)]);
  const X = [{ t: a, sym: A, ...ia, d: da || {} }, { t: b, sym: B, ...ib, d: db || {} }];
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  for (const x of X) {
    const m = x.d.m || {}, q = x.d.q || {}, h = x.d.hist || [];
    x.price = num(q.price); x.cp = num(q.changePercent);
    x.r3 = h.length >= 5 ? ((h[h.length - 1][1] - h[0][1]) / h[0][1]) * 100 : null;
    x.cap = num(m.marketCapitalization); x.pe = num(m.peTTM) > 0 ? m.peTTM : null; x.pb = num(m.pbQuarterly) > 0 ? m.pbQuarterly : null;
    x.roe = num(m.roeTTM); x.eps = num(m.epsTTM); x.dy = num(m.dividendYieldIndicatedAnnual) > 0 ? m.dividendYieldIndicatedAnnual : null; x.beta = num(m.beta);
    x.off = num(m["52WeekHigh"]) && x.price ? ((x.price - m["52WeekHigh"]) / m["52WeekHigh"]) * 100 : null;
    const r = x.d.rec; const tot = r ? (r.strongBuy || 0) + (r.buy || 0) + (r.hold || 0) + (r.sell || 0) + (r.strongSell || 0) : 0;
    x.buyPct = tot ? (((r.strongBuy || 0) + (r.buy || 0)) / tot) * 100 : null; x.nAn = tot;
    x.beat = (x.d.earn || []).length ? `${x.d.earn.filter((e) => num(e.actual) != null && num(e.estimate) != null && e.actual > e.estimate).length}/${x.d.earn.length}` : null;
    x.next = x.d.next || null;
  }
  // 배당: Yahoo 배당 이력으로 최근 12개월 배당금·수익률·주기 (ETF는 Finnhub 지표에 배당이 없음)
  const dh = await Promise.all(X.map((x) => divHist(x.sym).catch(() => null)));
  const yearAgo = addDays(etDayOf(Date.now()), -365);
  X.forEach((x, i) => {
    const h = dh[i], last12 = h ? h.divs.filter((v) => v.d > yearAgo) : [];
    if (!last12.length) return;
    const n = last12.length, px = x.price || h.price;
    x.ttmDiv = last12.reduce((s, v) => s + v.a, 0); x.freq = n >= 10 ? 12 : n >= 3 ? 4 : n === 2 ? 2 : 1;
    if (px) x.dy = (x.ttmDiv / px) * 100; // 연 배당금과 같은 출처로 맞춤 (배당 일정 페이지와 동일 기준)
  });
  const fd = await Promise.all(X.map((x) => fundOne(x.sym).catch(() => null))); // ETF 총보수·운용자산·보유 종목
  X.forEach((x, i) => { x.f = fd[i] || {}; });
  const fL = (f) => (!f ? "–" : en ? { 12: "Monthly", 4: "Quarterly", 2: "Semiannual", 1: "Annual" }[f] : { 12: "월배당", 4: "분기배당", 2: "반기배당", 1: "연배당" }[f]);
  const [P, Q] = X, nmP = P.name, nmQ = Q.name;
  const pct = (v, s = true, dg = 2) => (v == null ? "–" : (s && v > 0 ? "+" : "") + v.toFixed(dg) + "%");
  const capS = (mil) => { if (mil == null) return "–"; const v = mil * 1e6; return en ? (v >= 1e12 ? "$" + (v / 1e12).toFixed(2) + "T" : "$" + (v / 1e9).toFixed(1) + "B") : v >= 1e12 ? (v / 1e12).toFixed(2) + "조 달러" : Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러"; };
  const xS = (v) => (v == null ? "–" : v.toFixed(1) + (en ? "x" : "배"));
  // 요약 문장
  const S = [];
  if (P.r3 != null && Q.r3 != null) { const w = P.r3 >= Q.r3 ? P : Q, l = w === P ? Q : P;
    S.push(en ? `Over the last three months ${w.name} returned ${pct(w.r3, true, 1)} versus ${pct(l.r3, true, 1)} for ${l.name}.` : `최근 3개월 주가는 ${w.name} ${pct(w.r3, true, 1)}, ${l.name} ${pct(l.r3, true, 1)}로 ${w.name} 쪽이 더 좋았습니다.`); }
  if (P.cap && Q.cap) { const big = P.cap >= Q.cap ? P : Q, sm = big === P ? Q : P, k = big.cap / sm.cap;
    S.push(en ? `${big.name} is the larger company, with a market cap about ${k >= 10 ? Math.round(k) : k.toFixed(1)} times ${sm.name}'s.` : `시가총액은 ${josa(big.name, "이", "가")} ${sm.name}의 약 ${k >= 10 ? Math.round(k) : k.toFixed(1)}배입니다.`); }
  if (P.pe && Q.pe) { const ch = P.pe <= Q.pe ? P : Q, ex = ch === P ? Q : P;
    S.push(en ? `On trailing earnings, ${ch.name} looks cheaper at ${xS(ch.pe)} P/E versus ${xS(ex.pe)}.` : `PER로 보면 ${ch.name} ${xS(ch.pe)}, ${ex.name} ${xS(ex.pe)}로 ${ch.name} 쪽이 이익 대비 주가가 낮습니다.`); }
  else if (P.pe || Q.pe) { const has = P.pe ? P : Q, no = has === P ? Q : P; S.push(en ? `${has.name} trades at ${xS(has.pe)} trailing earnings; ${no.name} has no meaningful P/E (losses or an ETF).` : `${has.name}의 PER은 ${xS(has.pe)}이고, ${josa(no.name, "은", "는")} 적자이거나 ETF라 PER을 비교하기 어렵습니다.`); }
  const dvS = (x) => (x.dy ? pct(x.dy, false) + (x.freq ? (en ? ` (${fL(x.freq).toLowerCase()})` : ` (${fL(x.freq)})`) : "") : en ? "none" : "없음");
  if (P.dy || Q.dy) S.push(en ? `Dividend yield: ${nmP} ${dvS(P)}, ${nmQ} ${dvS(Q)}.` : `배당수익률은 ${nmP} ${dvS(P)}, ${nmQ} ${dvS(Q)}입니다.`);
  if (P.buyPct != null && Q.buyPct != null) S.push(en ? `Analysts rating it a buy: ${nmP} ${Math.round(P.buyPct)}%, ${nmQ} ${Math.round(Q.buyPct)}%.` : `애널리스트 매수 의견 비율은 ${nmP} ${Math.round(P.buyPct)}%, ${nmQ} ${Math.round(Q.buyPct)}%입니다.`);
  // 3개월 상대 수익률 차트 (시작=0%)
  let chart = "";
  const ha = P.d.hist || [], hb = Q.d.hist || [];
  if (ha.length >= 5 && hb.length >= 5) {
    const days = ha.map((x) => x[0]).filter((d) => hb.some((y) => y[0] === d));
    if (days.length >= 5) {
      const ma = new Map(ha), mb = new Map(hb), a0 = ma.get(days[0]), b0 = mb.get(days[0]);
      const va = days.map((d) => (ma.get(d) / a0 - 1) * 100), vb = days.map((d) => (mb.get(d) / b0 - 1) * 100);
      const mn = Math.min(0, ...va, ...vb), mx = Math.max(0, ...va, ...vb), rg = mx - mn || 1, W = 600, H = 180, pad = 8;
      const Y = (v) => (pad + (1 - (v - mn) / rg) * (H - 2 * pad)).toFixed(1), Xp = (i) => ((i / (days.length - 1)) * W).toFixed(1);
      const path = (vs) => vs.map((v, i) => `${i ? "L" : "M"}${Xp(i)} ${Y(v)}`).join(" ");
      const md = (iso) => (en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(iso + "T12:00:00Z")) : `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`);
      chart = `<div class="card"><div class="cmp-lg"><span><i style="background:#2F6BFF"></i>${escH(nmP)} ${escH(pct(va[va.length - 1], true, 1))}</span><span><i style="background:#F59E0B"></i>${escH(nmQ)} ${escH(pct(vb[vb.length - 1], true, 1))}</span></div>`
        + `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="cmp-svg" role="img" aria-label="${en ? "3-month relative performance" : "3개월 수익률 비교 차트"}"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/><path d="${path(va)}" fill="none" stroke="#2F6BFF" stroke-width="2.4" vector-effect="non-scaling-stroke"/><path d="${path(vb)}" fill="none" stroke="#F59E0B" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>`
        + `<div class="spk-x"><span>${md(days[0])}</span><span>${en ? "Return since start (0%)" : "시작일 대비 수익률(0% 기준)"}</span><span>${md(days[days.length - 1])}</span></div></div>`;
    }
  }
  const rows = [
    [en ? "Price" : "현재가", (x) => (x.price == null ? "–" : usd2(x.price))], [en ? "Day change" : "전일 대비", (x) => pct(x.cp)],
    [en ? "3-month return" : "3개월 수익률", (x) => pct(x.r3, true, 1)], [en ? "vs. 52-week high" : "52주 최고가 대비", (x) => pct(x.off, true, 1)],
    [en ? "Market cap" : "시가총액", (x) => capS(x.cap)], [en ? "P/E (TTM)" : "PER(TTM)", (x) => xS(x.pe)], [en ? "P/B" : "PBR", (x) => xS(x.pb)],
    [en ? "ROE (TTM)" : "ROE(TTM)", (x) => pct(x.roe, false, 1)], [en ? "EPS (TTM)" : "EPS(TTM)", (x) => (x.eps == null ? "–" : curMoney(x.eps, x.d.cur))],
    [en ? "Dividend yield" : "배당수익률", (x) => (x.dy ? pct(x.dy, false) : "–")],
    [en ? "Dividends (12M)" : "연 배당금(12개월)", (x) => (x.ttmDiv ? usd2(x.ttmDiv) : "–")], [en ? "Payout frequency" : "배당 주기", (x) => fL(x.freq)], [en ? "Beta" : "베타", (x) => (x.beta == null ? "–" : x.beta.toFixed(2))],
    [en ? "Buy ratings" : "매수 의견 비율", (x) => (x.buyPct == null ? "–" : Math.round(x.buyPct) + "% (" + x.nAn + (en ? ")" : "명)"))],
    [en ? "EPS beats (last 4 qtrs)" : "최근 실적 예상 상회", (x) => x.beat || "–"], [en ? "Next earnings" : "다음 실적 발표", (x) => x.next || "–"],
    [en ? "Expense ratio" : "총보수", (x) => (x.f.etf && x.f.er != null ? (x.f.er * 100).toFixed(2) + "%" : "–")], [en ? "Fund assets" : "운용자산", (x) => (x.f.etf ? capFmt(x.f.ta, en) : "–")],
    [en ? "Issuer" : "운용사", (x) => (x.f.etf && x.f.fam ? x.f.fam : "–")], [en ? "Category" : "유형", (x) => (x.f.etf && x.f.cat ? x.f.cat : "–")],
    [en ? "3-year avg. return" : "3년 연평균 수익률", (x) => (x.f.etf && x.f.y3 != null ? pctF(x.f.y3 * 100, true) : "–")], [en ? "5-year avg. return" : "5년 연평균 수익률", (x) => (x.f.etf && x.f.y5 != null ? pctF(x.f.y5 * 100, true) : "–")],
  ].filter(([, f]) => f(P) !== "–" || f(Q) !== "–");
  const lnk = (x) => `${en ? "/en" : ""}/stocks/${x.t}.html`;
  let body = `<style>.ct{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.ct th,.ct td{padding:9px 6px;border-bottom:1px solid var(--line);text-align:right}.ct th:first-child,.ct td:first-child{text-align:left;color:var(--sub);font-weight:600}.ct th{font-size:14.5px}.cmp-lg{display:flex;flex-wrap:wrap;gap:14px;font-weight:700;font-size:14px;margin-bottom:8px}.cmp-lg i{display:inline-block;width:12px;height:4px;border-radius:2px;margin-right:6px;vertical-align:middle}.cmp-svg{display:block;width:100%;height:170px;color:var(--ink)}.spk-x{display:flex;justify-content:space-between;font-size:11.5px;color:var(--faint);margin-top:4px}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.two p{margin:6px 0 0;color:var(--sub);font-size:13.5px;line-height:1.65}</style>`;
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8"><b>${en ? "In short" : "한눈에 보기"}</b> — ${escH(S.join(" "))}</p></div>`;
  if (chart) body += `<h2>${en ? "3-month performance" : "최근 3개월 주가 흐름"}</h2>` + chart;
  if (rows.length) body += `<h2>${en ? "Side-by-side numbers" : "주요 지표 비교"}</h2><table class="ct"><tr><th></th><th><a href="${lnk(P)}">${escH(nmP)}</a></th><th><a href="${lnk(Q)}">${escH(nmQ)}</a></th></tr>`
    + rows.map(([k, f]) => `<tr><td>${escH(k)}</td><td>${escH(f(P))}</td><td>${escH(f(Q))}</td></tr>`).join("") + `</table><p class="note">${en ? "Updated automatically; data may be delayed." : "수치는 자동으로 갱신되며 지연될 수 있습니다."} ${escH(fmtWhen(Math.max(P.d.at || 0, Q.d.at || 0) || Date.now(), en, true))}</p>`;
  if ((P.f.hold || []).length || (Q.f.hold || []).length) { // ETF 상위 보유 종목 + 겹치는 종목
    const hp = P.f.hold || [], hq = Q.f.hold || [], sq = new Map(hq.map((h) => [h[0], h[2]]));
    const both = hp.filter((h) => h[0] && sq.has(h[0])), ov = both.reduce((s, h) => s + Math.min(h[2] || 0, sq.get(h[0]) || 0), 0) * 100;
    const hl = (list) => list.length ? "<ol class=\"hl\">" + list.map((h) => "<li><span>" + escH(h[1] || h[0]) + (h[0] ? " <span class=\"meta\">" + escH(h[0]) + "</span>" : "") + "</span><b>" + (h[2] != null ? (h[2] * 100).toFixed(1) + "%" : "–") + "</b></li>").join("") + "</ol>" : "<p class=\"note\">" + (en ? "Not a fund." : "ETF가 아닙니다.") + "</p>";
    body += "<style>.hl{margin:6px 0 0;padding-left:20px;font-size:13.5px}.hl li{padding:4px 0;border-bottom:1px solid var(--line)}.hl li>span{display:inline-block;max-width:75%}.hl b{float:right;font-variant-numeric:tabular-nums}</style>";
    body += "<h2>" + (en ? "Top holdings" : "상위 보유 종목") + "</h2>";
    if (hp.length && hq.length) body += "<p>" + escH(en ? both.length + " of the top " + hp.length + " holdings overlap, about " + ov.toFixed(0) + "% of " + nmP + "'s top-holding weight in common." : "두 ETF의 상위 보유 종목 중 " + both.length + "개가 겹치며, 겹치는 비중은 약 " + ov.toFixed(0) + "%입니다.") + "</p>";
    body += "<div class=\"two\">" + X.map((x) => "<div class=\"card\"><b>" + escH(x.name) + "</b>" + hl(x.f.hold || []) + "</div>").join("") + "</div>";
  }
  body += `<h2>${en ? "About each" : "어떤 회사(상품)인가요?"}</h2><div class="two">` + X.map((x) => `<div class="card"><b><a href="${lnk(x)}">${escH(x.full)} (${x.sym})</a></b><p>${escH(x.about)}</p></div>`).join("") + `</div>`;
  const faq = [];
  if (P.r3 != null && Q.r3 != null) faq.push(en ? [`Which has performed better lately, ${nmP} or ${nmQ}?`, `Over the last three months ${nmP} returned ${pct(P.r3, true, 1)} and ${nmQ} ${pct(Q.r3, true, 1)}. Past performance does not predict future returns.`] : [`${josa(nmP, "과", "와")} ${nmQ} 중 최근 어느 쪽이 더 올랐나요?`, `최근 3개월 기준 ${nmP} ${pct(P.r3, true, 1)}, ${nmQ} ${pct(Q.r3, true, 1)}입니다. 과거 수익률이 미래 수익을 보장하지는 않습니다.`]);
  if (P.pe && Q.pe) faq.push(en ? [`Which is cheaper on valuation?`, `By trailing P/E, ${nmP} trades at ${xS(P.pe)} and ${nmQ} at ${xS(Q.pe)}. A lower P/E is not automatically better: growth expectations differ.`] : [`밸류에이션은 어느 쪽이 더 싼가요?`, `최근 12개월 이익 기준 PER은 ${nmP} ${xS(P.pe)}, ${nmQ} ${xS(Q.pe)}입니다. PER이 낮다고 무조건 좋은 것은 아니며 성장 기대치 차이를 함께 봐야 합니다.`]);
  faq.push(en ? [`Should I buy ${nmP} or ${nmQ}?`, "This page compares public data only and is not a recommendation. Consider your goals, time horizon and diversification, and check each company's filings."] : [`${josa(nmP, "과", "와")} ${nmQ} 중 무엇을 사야 하나요?`, "이 페이지는 공개 데이터를 나란히 비교한 것으로 매수·매도 추천이 아닙니다. 투자 목적과 기간, 분산을 고려하고 각 회사 공시를 함께 확인하세요."]);
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a2]) => `<details><summary>${escH(q)}</summary><p>${escH(a2)}</p></details>`).join("");
  const others = CMP_ALL.filter((s) => s !== slug && (s.split("-vs-").includes(a) || s.split("-vs-").includes(b))).slice(0, 8);
  const pairName = async (s) => { const [x, y] = s.split("-vs-"); const [nx, ny] = await Promise.all([cmpTplInfo(x, en), cmpTplInfo(y, en)]); return `${nx ? nx.name : x.toUpperCase()} vs ${ny ? ny.name : y.toUpperCase()}`; };
  const oNames = await Promise.all(others.map(pairName));
  body += `<div class="rel"><div class="rt">${en ? "More comparisons" : "다른 비교 보기"}</div>` + others.map((s, i) => `<a href="${en ? "/en" : ""}/compare/${s}">${escH(oNames[i])}</a>`).join("")
    + `<a href="${en ? "/en" : ""}/compare">${en ? "All stock comparisons →" : "종목 비교 전체 보기 →"}</a><a href="${lnk(P)}">${escH(nmP)} ${en ? "stock page" : "종목 페이지"}</a><a href="${lnk(Q)}">${escH(nmQ)} ${en ? "stock page" : "종목 페이지"}</a></div>`;
  const base = "https://astroiron.com", k = `compare/${slug}`, url = `${base}${en ? "/en/" : "/"}${k}`;
  const tk = nmP === A && nmQ === B ? "" : ` (${A} vs ${B})`;
  const title = (en ? (tk ? `${A} vs ${B} Stock Comparison — ${nmP} vs ${nmQ}` : `${nmP} vs ${nmQ} — Stock Comparison`) : `${nmP} vs ${nmQ} 비교${tk} · 주가·실적·PER`) + " | ASTRO IRON";
  const desc = padDesc(S.slice(0, 2).join(" "), en ? `Compare ${nmP} and ${nmQ}: price, returns, valuation, dividends and analyst ratings.` : `${josa(nmP, "과", "와")} ${nmQ}의 주가·수익률·PER·배당·애널리스트 의견을 비교합니다.`);
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a2]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a2 } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Stock comparisons" : "종목 비교", item: `${base}${en ? "/en/" : "/"}compare` }, { "@type": "ListItem", position: 3, name: `${nmP} vs ${nmQ}`, item: url }] },
  ];
  const complete = P.price != null && Q.price != null;
  return { ttl: complete ? 3600 : 300, html: relShell({ en, k, title, desc, url, ld, ogImage: "https://astroiron.com/og/compare/" + slug + (en ? "-en" : "") + ".png",
    kw: en ? `${A} vs ${B},${nmP} vs ${nmQ},${A} or ${B},${A} ${B} comparison` : `${nmP} vs ${nmQ},${nmP} ${nmQ} 비교,${A} ${B} 비교,${A} vs ${B},${nmP} ${nmQ} 뭐 살까`,
    ogTitle: `${nmP} vs ${nmQ}`, name: en ? "Comparison" : "종목 비교",
    h1: en ? `${nmP} vs ${nmQ}: Stock Comparison` : `${nmP} vs ${nmQ} 비교`,
    lead: en ? `${A} and ${B} side by side: recent returns, valuation, dividends, earnings and analyst views, from live market data.` : `${A}, ${B}의 최근 주가 흐름, 밸류에이션, 배당, 실적, 애널리스트 의견을 실시간 데이터로 나란히 비교했습니다.`,
    body, disc: en ? "Not investment advice. Data from third-party providers may be delayed or revised." : "투자 권유가 아닙니다. 외부 데이터 기준이며 지연·수정될 수 있습니다." }) };
}
async function compareIndexPage(en) {
  const names = await stockNames(), nm = (t) => { const n = (en ? names.en : names.ko)[t.toUpperCase()] || t.toUpperCase(); return /ETF|Trust/.test(n) ? t.toUpperCase() : n; };
  let body = "";
  for (const [ko, enL, list] of CMP_PAIRS) {
    body += `<h2>${escH(en ? enL : ko)}</h2><ul class="past">` + list.map((s) => { const [x, y] = s.split("-vs-"); return `<li><a href="${en ? "/en" : ""}/compare/${s}">${escH(nm(x))} vs ${escH(nm(y))}</a>&nbsp;<span class="meta" style="min-width:0">${x.toUpperCase()} · ${y.toUpperCase()}</span></li>`; }).join("") + `</ul>`;
  }
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${en ? "/en" : ""}/stocks/">${en ? "All US stock pages" : "미국주식 종목 전체 보기"}</a><a href="${en ? "/en/" : "/"}dividends">${en ? "US dividend calendar" : "미국 배당 일정"}</a><a href="${en ? "/en/" : "/"}earnings">${en ? "Earnings calendar this week" : "이번 주 실적 발표 일정"}</a></div>`;
  const base = "https://astroiron.com", url = `${base}${en ? "/en/" : "/"}compare`;
  const title = (en ? "US Stock Comparisons — NVDA vs AMD, AAPL vs MSFT and more" : "미국주식 종목 비교 · 엔비디아 vs AMD, 애플 vs 마이크로소프트 등") + " | ASTRO IRON";
  const desc = en ? `${CMP_ALL.length} side-by-side comparisons of popular US stocks and ETFs: returns, valuation, dividends and analyst ratings.` : `많이 비교하는 미국 주식·ETF ${CMP_ALL.length}쌍을 주가 흐름·PER·배당·애널리스트 의견으로 나란히 비교합니다.`;
  return { ttl: 86400, html: relShell({ en, k: "compare", title, desc, url, ld: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Stock comparisons" : "종목 비교", item: url }] }],
    kw: en ? "stock comparison,compare stocks,NVDA vs AMD,AAPL vs MSFT,SPY vs VOO" : "미국주식 비교,종목 비교,엔비디아 AMD 비교,SPY VOO 비교,SCHD JEPI 비교",
    ogTitle: en ? "US stock comparisons" : "미국주식 종목 비교", name: en ? "Comparisons" : "종목 비교",
    h1: en ? "US Stock & ETF Comparisons" : "미국 주식·ETF 종목 비교", lead: en ? "Pick a pair to compare live numbers side by side." : "비교하고 싶은 쌍을 고르면 실시간 데이터로 나란히 비교해 드립니다.",
    body, disc: en ? "Not investment advice." : "투자 권유가 아닙니다." }) };
}
// ETF 종목 페이지: 총보수·운용자산·분배율·수익률·상위 보유 종목 + 데이터로 채운 FAQ
async function etfInfoBlock(sym, en) {
  const [f, names] = await Promise.all([fundOne(sym).catch(() => null), stockNames()]);
  if (!f || !f.etf) return { html: "", faq: [] };
  const L = en ? "/en" : "", pc = (v, dg = 2) => (v == null ? null : (v * 100).toFixed(dg) + "%");
  const rows = [
    [en ? "Issuer" : "운용사", f.fam], [en ? "Category" : "유형", f.cat], [en ? "Expense ratio" : "총보수(연)", pc(f.er)], [en ? "Fund assets" : "운용자산", f.ta ? capFmt(f.ta, en) : null],
    [en ? "Distribution yield (12M)" : "분배율(최근 12개월)", f.dy != null && f.dy > 0 ? pc(f.dy) : null], [en ? "3-year avg. return" : "3년 연평균 수익률", f.y3 != null ? pctF(f.y3 * 100, true) : null], [en ? "5-year avg. return" : "5년 연평균 수익률", f.y5 != null ? pctF(f.y5 * 100, true) : null],
  ].filter(([, v]) => v);
  const hold = (f.hold || []).filter((h) => h[1] || h[0]);
  const link = (h) => (h[0] && names.ko[h[0].toUpperCase()] ? '<a href="' + L + "/stocks/" + h[0].toLowerCase() + '.html">' + escH(en ? names.en[h[0].toUpperCase()] || h[1] : names.ko[h[0].toUpperCase()]) + "</a>" : escH(h[1] || h[0]));
  let html = '<div class="card"><h2>' + (en ? "ETF facts" : "ETF 기본 정보") + "</h2>";
  if (rows.length) html += '<table class="pt" style="width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums">' + rows.map(([k, v]) => '<tr><td style="color:var(--sub)">' + escH(k) + "</td><td>" + escH(String(v)) + "</td></tr>").join("") + "</table>";
  if (hold.length) {
    const sum = hold.reduce((s, h) => s + (h[2] || 0), 0);
    html += '<h3 style="font-size:15px;margin:16px 0 6px">' + (en ? "Top " + hold.length + " holdings" : "상위 보유 종목 " + hold.length + "개") + (sum > 0 ? ' <span class="meta">(' + (en ? "together " : "합계 ") + (sum * 100).toFixed(1) + "%)</span>" : "") + "</h3>"
      + '<ol style="margin:0;padding-left:20px;font-size:14px">' + hold.map((h) => '<li style="padding:4px 0;border-bottom:1px solid var(--line)">' + link(h) + (h[0] ? ' <span class="meta">' + escH(h[0]) + "</span>" : "") + '<b style="float:right;font-variant-numeric:tabular-nums">' + (h[2] != null ? (h[2] * 100).toFixed(2) + "%" : "–") + "</b></li>").join("") + "</ol>";
  }
  html += '<p style="margin:12px 0 0"><a href="' + L + '/etf" style="font-weight:700">' + (en ? "Compare with other ETFs →" : "다른 ETF와 총보수·분배율 비교하기 →") + '</a></p><p class="meta" style="margin:6px 0 0">' + (en ? "Fund data: Yahoo Finance, refreshed every few days." : "펀드 데이터: Yahoo Finance, 며칠마다 갱신.") + "</p>"
    + "<style>.pt td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.pt td:first-child{text-align:left}</style></div>";
  const faq = [];
  if (f.er != null) faq.push(en ? ["What is " + sym + "'s expense ratio?", sym + " charges " + pc(f.er) + " a year" + (f.fam ? " (" + f.fam + ")" : "") + ", or about $" + (f.er * 10000).toFixed(f.er * 10000 < 10 ? 1 : 0) + " per $10,000 invested."] : [sym + " 총보수는 얼마인가요?", sym + "의 총보수는 연 " + pc(f.er) + "입니다" + (f.fam ? "(운용사 " + f.fam + ")" : "") + ". 1,000만 원을 1년 맡기면 약 " + Math.round(f.er * 1e7).toLocaleString("ko-KR") + "원입니다."]);
  if (hold.length >= 3) faq.push(en ? ["What are " + sym + "'s top holdings?", hold.slice(0, 5).map((h) => (h[1] || h[0]) + (h[2] != null ? " " + (h[2] * 100).toFixed(1) + "%" : "")).join(", ") + "."] : [sym + " 상위 보유 종목은 무엇인가요?", hold.slice(0, 5).map((h) => (h[0] && names.ko[h[0].toUpperCase()] ? names.ko[h[0].toUpperCase()] : h[1] || h[0]) + (h[2] != null ? " " + (h[2] * 100).toFixed(1) + "%" : "")).join(", ") + " 순입니다."]);
  if (f.dy != null && f.dy > 0) faq.push(en ? ["What is " + sym + "'s yield?", "Its distribution yield over the past 12 months is about " + pc(f.dy) + "."] : [sym + " 분배율(배당수익률)은?", "최근 12개월 분배율은 약 " + pc(f.dy) + "입니다."]);
  return { html, faq };
}
// 종목 페이지: 같은 섹터 종목 (시가총액 큰 순) — 저장된 상세 데이터만 사용(추가 요청 없음)
async function sectorPeersHtml(sym, en) {
  const [m, names] = await Promise.all([fundMap(), stockNames()]), me = m[sym];
  if (!me || me.etf || !me.sec) return "";
  const L = en ? "/en" : "", secN = en ? me.sec : SECTOR_KO[me.sec] || me.sec;
  const peers = Object.keys(m).filter((s) => s !== sym && names.ko[s] && m[s] && !m[s].etf && m[s].sec === me.sec && m[s].mc).sort((a, b) => m[b].mc - m[a].mc).slice(0, 8);
  if (peers.length < 2) return "";
  const row = (s) => { const f = m[s]; return "<tr><td><a href=\"" + L + "/stocks/" + s.toLowerCase() + ".html\">" + escH(en ? names.en[s] || s : names.ko[s]) + "</a> <span class=\"meta\">" + s + "</span></td><td>" + escH(capFmt(f.mc, en)) + "</td><td>" + (f.pe > 0 ? f.pe.toFixed(1) + (en ? "x" : "배") : "–") + "</td><td>" + (f.dy > 0 ? (f.dy * 100).toFixed(2) + "%" : "–") + "</td></tr>"; };
  return "<div class=\"card\"><h2>" + escH(en ? "Other " + secN + " stocks" : secN + " 섹터의 다른 종목") + "</h2><table class=\"pt\" style=\"width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums\"><tr><th style=\"text-align:left\">" + (en ? "Stock" : "종목") + "</th><th>" + (en ? "Market cap" : "시가총액") + "</th><th>PER</th><th>" + (en ? "Yield" : "배당") + "</th></tr>"
    + row(sym).replace("<tr>", "<tr style=\"font-weight:700;background:var(--soft)\">") + peers.map(row).join("") + "</table><p style=\"margin:10px 0 0\"><a href=\"" + L + "/screener?t=stock&amp;sec=" + encodeURIComponent(secN) + "\" style=\"font-weight:700\">" + escH(en ? "See all " + secN + " stocks in the screener →" : secN + " 섹터 전체를 종목 찾기에서 보기 →") + "</a></p>"
    + "<style>.pt th,.pt td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.pt td:first-child{text-align:left}.pt th{font-size:12.5px;color:var(--sub)}</style></div>";
}
function compareLinksHtml(t, en) {
  const list = CMP_ALL.filter((s) => s.split("-vs-").includes(t)); if (!list.length) return "";
  return `<div class="card"><h2>${en ? "Compare" : "비교해 보기"}</h2><p style="margin:0;line-height:2">` + list.map((s) => { const [x, y] = s.split("-vs-"); return `<a href="${en ? "/en" : ""}/compare/${s}" style="margin-right:14px;font-weight:700">${x.toUpperCase()} vs ${y.toUpperCase()}</a>`; }).join("") + `</p></div>`;
}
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
async function weekMove(sym, mon) { // 그 주 마지막 종가 vs 직전 주 마지막 종가
  const p1 = Math.floor(Date.parse(addDays(mon, -12) + "T00:00:00Z") / 1000), p2 = Math.floor(Date.parse(addDays(mon, 6) + "T00:00:00Z") / 1000);
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?period1=${p1}&period2=${p2}&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || [];
  let prev = null, last = null; const fri = addDays(mon, 4), sun = addDays(mon, 6);
  for (let i = 0; i < ts.length; i++) {
    if (cl[i] == null) continue;
    const d = etDayOf(ts[i] * 1000);
    if (d < mon) prev = cl[i]; else if (d <= (sym === "BTC-USD" ? sun : fri)) last = cl[i];
  }
  if (prev == null || last == null) return null;
  return { prev, last, pct: ((last - prev) / prev) * 100 };
}
async function pooled(items, n, fn) { const out = new Array(items.length); let k = 0; await Promise.all(Array.from({ length: n }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i]).catch(() => null); } })); return out; }
// ── 지난 마감·주간 정리 스냅샷 (Upstash Redis): 확정된 날의 데이터는 한 번 만들면 저장해 두고 다시 씀 ──
const SNAP_URL = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || ""), SNAP_TOK = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "");
let _snapState = "off";
async function snapCmd(cmd, ms) {
  const r = await fetch(SNAP_URL, { method: "POST", headers: { Authorization: "Bearer " + SNAP_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("snap " + r.status);
  return (await r.json()).result;
}
async function snapGet(key) {
  if (!SNAP_URL || !SNAP_TOK) { _snapState = "off"; return null; }
  try { const v = await snapCmd(["GET", key], 1500); _snapState = v ? "hit" : "miss"; return v ? JSON.parse(v) : null; } catch { _snapState = "err"; return null; }
}
async function snapSet(key, d) {
  if (!SNAP_URL || !SNAP_TOK) return;
  const { names, ...rest } = d; // 종목 이름표는 매번 따로 불러오므로 빼고 저장
  try { await snapCmd(["SET", key, JSON.stringify(rest)], 3000); _snapState = "saved"; } catch { /* 저장 실패는 무시 */ }
}
async function weeklyData(mon) {
  const hit = _wkCache.get(mon); if (hit && Date.now() - hit.t < 6 * 3600e3) return hit.d;
  const final = mon < latestWeekMonday(); // 지난 주 = 확정
  if (final) { const sn = await snapGet("snap:wk:" + mon); if (sn) { const d = { ...sn, names: await stockNames() }; _wkCache.set(mon, { t: Date.now(), d }); return d; } }
  const names = await stockNames(), tks = Object.keys(names.ko);
  const [assets, sectors, stocks, earn, cal] = await Promise.all([
    pooled(WK_ASSETS, 11, (a) => weekMove(a[0], mon)),
    pooled(SECTORS, 11, (s) => weekMove(s[0], mon)),
    pooled(tks, 24, (t) => weekMove(t, mon)),
    KEY ? fh(`/calendar/earnings?from=${mon}&to=${addDays(mon, 4)}`).catch(() => null) : null,
    releaseCalendar().catch(() => []),
  ]);
  const d = {
    assets: WK_ASSETS.map((a, i) => ({ sym: a[0], ko: a[1], en: a[2], m: assets[i] })).filter((x) => x.m),
    sectors: SECTORS.map((s, i) => ({ sym: s[0], ko: s[1], en: SECTOR_EN[s[0]] || s[1], m: sectors[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    stocks: tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, m: stocks[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    earn: ((earn && earn.earningsCalendar) || []).filter((r) => r && typeof r.epsActual === "number" && (names.ko[r.symbol] || (r.revenueEstimate || 0) >= 10e9))
      .sort((a, b) => (b.revenueEstimate || 0) - (a.revenueEstimate || 0)).slice(0, 24),
    rel: (cal || []).filter((e) => { const dd = etDayOf(e.at); return dd >= mon && dd <= addDays(mon, 4); }).sort((a, b) => a.at - b.at),
    names,
  };
  if (d.assets.length) { if (_wkCache.size > 60) _wkCache.clear(); _wkCache.set(mon, { t: Date.now(), d }); }
  if (final && d.assets.length >= 8 && d.stocks.length >= 100) await snapSet("snap:wk:" + mon, d);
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
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:#16A34A;font-weight:700}.dn{color:#DC2626;font-weight:700}.bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}.bar .l{flex:0 0 118px}.bar .t{flex:1;height:10px;background:var(--soft);border-radius:6px;position:relative;overflow:hidden}.bar .t i{position:absolute;top:0;bottom:0;border-radius:6px}.bar .v{flex:0 0 64px;text-align:right;font-variant-numeric:tabular-nums}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.arch a{display:inline-block;margin:4px 10px 4px 0;font-weight:600}</style>`;
  if (!d.assets.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (d.assets.length) body += `<h2>${en ? "Indexes & assets" : "주요 지수·자산"}</h2><table class="wt"><tr><th>${en ? "Asset" : "구분"}</th><th>${en ? "Close" : "종가"}</th><th>${en ? "Week" : "주간"}</th></tr>`
    + d.assets.map((a) => `<tr><td>${escH(nm(a))}</td><td>${escH(level(a))}</td><td class="${cls(a.m.last - a.m.prev)}">${escH(chg(a))}</td></tr>`).join("") + `</table>`;
  if (d.sectors.length) { const mx = Math.max(...d.sectors.map((s) => Math.abs(s.m.pct)), 1);
    body += `<h2>${en ? "Sector performance (SPDR ETFs)" : "섹터별 주간 등락 (섹터 ETF)"}</h2>` + d.sectors.map((s) => { const w = Math.round((Math.abs(s.m.pct) / mx) * 50);
      return `<div class="bar"><span class="l">${escH(nm(s))} <span class="meta">${s.sym}</span></span><span class="t"><i style="${s.m.pct >= 0 ? `left:50%;width:${w}%;background:#16A34A` : `right:50%;width:${w}%;background:#DC2626`}"></i></span><span class="v ${cls(s.m.pct)}">${escH(sgn(s.m.pct))}</span></div>`; }).join(""); }
  if (d.stocks.length > 9) {
    const li = (x) => `<li><a href="${en ? "/en" : ""}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta">${x.sym}</span> <span class="${cls(x.m.pct)}" style="float:right">${escH(sgn(x.m.pct, 1))}</span></li>`;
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
  return { ttl: !complete ? 600 : isLatest ? 21600 : 2592000, html, mon, empty: !d.assets.length };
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
  let prev = null, last = null, hi = -Infinity, lo = Infinity;
  for (let i = 0; i < ts.length; i++) {
    if (cl[i] == null) continue;
    const d = etDayOf(ts[i] * 1000);
    if (d < first) prev = cl[i]; else if (d < nextFirst) { last = cl[i]; hi = Math.max(hi, cl[i]); lo = Math.min(lo, cl[i]); }
  }
  if (prev == null || last == null) return null;
  return { prev, last, hi, lo, pct: ((last - prev) / prev) * 100 };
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
  if (d.assets.length) { if (_moCache.size > 30) _moCache.clear(); _moCache.set(ym, { t: Date.now(), d }); }
  if (d.assets.length >= 8 && d.stocks.length >= 100) await snapSet("snap:mo:" + ym, d);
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
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:${en ? "#16A34A" : "#E5484D"};font-weight:700}.dn{color:${en ? "#DC2626" : "#3B6FE0"};font-weight:700}.bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}.bar .l{flex:0 0 118px}.bar .t{flex:1;height:10px;background:var(--soft);border-radius:6px;position:relative;overflow:hidden}.bar .t i{position:absolute;top:0;bottom:0;border-radius:6px}.bar .v{flex:0 0 64px;text-align:right;font-variant-numeric:tabular-nums}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.arch a{display:inline-block;margin:4px 10px 4px 0;font-weight:600}</style>`;
  if (!d.assets.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (d.assets.length) body += `<h2>${en ? "Indexes & assets" : "주요 지수·자산"}</h2><table class="wt"><tr><th>${en ? "Asset" : "구분"}</th><th>${en ? "Month-end" : "월말 종가"}</th><th>${en ? "Month" : "월간"}</th></tr>`
    + d.assets.map((a) => `<tr><td>${escH(nm(a))}</td><td>${escH(level(a))}</td><td class="${cls(a.m.last - a.m.prev)}">${escH(chg(a))}</td></tr>`).join("") + `</table>`;
  const UPC = en ? "#16A34A" : "#E5484D", DNC = en ? "#DC2626" : "#3B6FE0";
  if (d.sectors.length) { const mx = Math.max(...d.sectors.map((s) => Math.abs(s.m.pct)), 1);
    body += `<h2>${en ? "Sector performance (SPDR ETFs)" : "섹터별 월간 등락 (섹터 ETF)"}</h2>` + d.sectors.map((s) => { const w = Math.round((Math.abs(s.m.pct) / mx) * 50);
      return `<div class="bar"><span class="l">${escH(nm(s))} <span class="meta">${s.sym}</span></span><span class="t"><i style="${s.m.pct >= 0 ? `left:50%;width:${w}%;background:${UPC}` : `right:50%;width:${w}%;background:${DNC}`}"></i></span><span class="v ${cls(s.m.pct)}">${escH(sgn(s.m.pct))}</span></div>`; }).join(""); }
  if (d.stocks.length > 19) {
    const li = (x) => `<li><a href="${en ? "/en" : ""}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta">${x.sym}</span> <span class="${cls(x.m.pct)}" style="float:right">${escH(sgn(x.m.pct, 1))}</span></li>`;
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
  return { ttl: !complete ? 600 : ym === latest ? 86400 : 2592000, html, ym, empty: !d.assets.length };
}
// ── 미국 증시 일일 마감 정리 (/daily = 가장 최근 마감일, /daily/YYYY-MM-DD) ──
// 그날 종가 vs 직전 거래일 종가. 휴장일·주말은 페이지 없음(404). 주간 정리와 같은 데이터·문장 규칙.
const DAILY_START = "2026-07-01";
const NYSE_HOLI = new Set(["2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25",
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24",
  "2028-01-17", "2028-02-21", "2028-04-14", "2028-05-29", "2028-06-19", "2028-07-04", "2028-09-04", "2028-11-23", "2028-12-25"]);
const isTradeDay = (d) => { const w = new Date(d + "T12:00:00Z").getUTCDay(); return w !== 0 && w !== 6 && !NYSE_HOLI.has(d); };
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
  let prev = null, last = null;
  for (let i = 0; i < ts.length; i++) { if (cl[i] == null) continue; const d = etDayOf(ts[i] * 1000); if (d < day) prev = cl[i]; else if (d === day) last = cl[i]; }
  if (prev == null || last == null) return null;
  return { prev, last, pct: ((last - prev) / prev) * 100 };
}
const _dyCache = new Map();
async function dailyData(day) {
  const hit = _dyCache.get(day); if (hit && Date.now() - hit.t < 3600e3) return hit.d;
  const final = day < latestTradeDay(); // 지난 거래일 = 확정
  if (final) { const sn = await snapGet("snap:dy:" + day); if (sn) { const d = { ...sn, names: await stockNames() }; _dyCache.set(day, { t: Date.now(), d }); return d; } }
  const names = await stockNames(), tks = Object.keys(names.ko);
  const [assets, sectors, stocks, earn, cal] = await Promise.all([
    pooled(WK_ASSETS, 11, (a) => dayMove(a[0], day)),
    pooled(SECTORS, 11, (s) => dayMove(s[0], day)),
    pooled(tks, 24, (t) => dayMove(t, day)),
    KEY ? fh(`/calendar/earnings?from=${day}&to=${day}`).catch(() => null) : null,
    releaseCalendar().catch(() => []),
  ]);
  const d = {
    assets: WK_ASSETS.map((a, i) => ({ sym: a[0], ko: a[1], en: a[2], m: assets[i] })).filter((x) => x.m),
    sectors: SECTORS.map((s, i) => ({ sym: s[0], ko: s[1], en: SECTOR_EN[s[0]] || s[1], m: sectors[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    stocks: tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, m: stocks[i] })).filter((x) => x.m).sort((a, b) => b.m.pct - a.m.pct),
    earn: ((earn && earn.earningsCalendar) || []).filter((r) => r && typeof r.epsActual === "number" && (names.ko[r.symbol] || (r.revenueEstimate || 0) >= 10e9))
      .sort((a, b) => (b.revenueEstimate || 0) - (a.revenueEstimate || 0)).slice(0, 20),
    rel: (cal || []).filter((e) => etDayOf(e.at) === day).sort((a, b) => a.at - b.at),
    names,
  };
  if (d.assets.length) { if (_dyCache.size > 60) _dyCache.clear(); _dyCache.set(day, { t: Date.now(), d }); }
  if (final && d.assets.length >= 8 && d.stocks.length >= 100) await snapSet("snap:dy:" + day, d);
  return d;
}
async function dailyPage(en, dayArg) {
  const latest = latestTradeDay(), day = dayArg || latest;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !isTradeDay(day) || day < DAILY_START || day > latest) return null;
  const d = await dailyData(day);
  if (!d.assets.some((a) => a.sym === "^GSPC") && d.assets.length) return null; // 그날 S&P 거래 없음 → 휴장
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
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:#16A34A;font-weight:700}.dn{color:#DC2626;font-weight:700}.bar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13.5px}.bar .l{flex:0 0 118px}.bar .t{flex:1;height:10px;background:var(--soft);border-radius:6px;position:relative;overflow:hidden}.bar .t i{position:absolute;top:0;bottom:0;border-radius:6px}.bar .v{flex:0 0 64px;text-align:right;font-variant-numeric:tabular-nums}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.arch a{display:inline-block;margin:4px 10px 4px 0;font-weight:600}.pn{display:flex;justify-content:space-between;margin:18px 0 4px;font-weight:600}</style>`;
  if (!d.assets.length) body += `<p class="note">${en ? "Market data could not be loaded right now. Please check back shortly." : "지금 시장 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8">${escH(S.join(" "))}</p></div>`;
  if (d.assets.length) body += `<h2>${en ? "Indexes & assets" : "주요 지수·자산"}</h2><table class="wt"><tr><th>${en ? "Asset" : "구분"}</th><th>${en ? "Close" : "종가"}</th><th>${en ? "Day" : "전일 대비"}</th></tr>`
    + d.assets.map((a) => `<tr><td>${escH(nm(a))}</td><td>${escH(level(a))}</td><td class="${cls(a.m.last - a.m.prev)}">${escH(chg(a))}</td></tr>`).join("") + `</table>`;
  if (d.sectors.length) { const mx = Math.max(...d.sectors.map((s) => Math.abs(s.m.pct)), 0.5);
    body += `<h2>${en ? "Sector performance (SPDR ETFs)" : "섹터별 등락 (섹터 ETF)"}</h2>` + d.sectors.map((s) => { const w = Math.round((Math.abs(s.m.pct) / mx) * 50);
      return `<div class="bar"><span class="l">${escH(nm(s))} <span class="meta">${s.sym}</span></span><span class="t"><i style="${s.m.pct >= 0 ? `left:50%;width:${w}%;background:#16A34A` : `right:50%;width:${w}%;background:#DC2626`}"></i></span><span class="v ${cls(s.m.pct)}">${escH(sgn(s.m.pct))}</span></div>`; }).join(""); }
  if (mv.length > 9) {
    const li = (x) => `<li><a href="${en ? "/en" : ""}/stocks/${x.sym.toLowerCase()}.html">${escH(nm(x))}</a> <span class="meta">${x.sym}</span> <span class="${cls(x.m.pct)}" style="float:right">${escH(sgn(x.m.pct, 1))}</span></li>`;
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
  const L = en ? "/en" : "", pv = prevTradeDay(day), nx = day < latest ? nextTradeDay(day) : null;
  const short = (x) => (en ? x : x.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (m, y, mo, dd) => `${+mo}월 ${+dd}일`));
  body += `<div class="pn">${pv >= DAILY_START ? `<a href="${L}/daily/${pv}">← ${escH(short(pv))}</a>` : "<span></span>"}${nx ? `<a href="${L}/daily/${nx}">${escH(short(nx))} →</a>` : ""}</div>`;
  const arch = []; for (let x = latest, i = 0; x >= DAILY_START && i < 10; x = prevTradeDay(x), i++) if (x !== day) arch.push(x);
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
  return { ttl: !complete ? 600 : isLatest ? 3600 : 2592000, html, day, empty: !d.assets.length };
}
// ── 52주 신고가·신저가 (/52-week-highs): 종목 페이지가 있는 종목의 1년 일봉으로 계산 ──
let _hlCache = null, _hlTs = 0;
async function hl52One(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d`);
  const r = j?.chart?.result?.[0], ts = r?.timestamp || [], q = r?.indicators?.quote?.[0] || {};
  const rows = []; for (let i = 0; i < ts.length; i++) { const c = q.close?.[i]; if (typeof c === "number" && isFinite(c)) rows.push({ t: ts[i], c, h: q.high?.[i] ?? c, l: q.low?.[i] ?? c }); }
  if (rows.length < 120) return null; // 상장 1년 미만 등은 제외
  const last = rows[rows.length - 1], prev = rows.slice(0, -1), prevC = prev[prev.length - 1].c;
  const prevHi = Math.max(...prev.map((x) => x.h)), prevLo = Math.min(...prev.map((x) => x.l));
  const price = r.meta?.regularMarketPrice ?? last.c, hi = Math.max(prevHi, last.h), lo = Math.min(prevLo, last.l);
  return { r1y: ((price - rows[0].c) / rows[0].c) * 100, price, cp: ((price - prevC) / prevC) * 100, hi, lo, offHi: ((price - hi) / hi) * 100, offLo: ((price - lo) / lo) * 100,
    newHi: last.h >= prevHi, newLo: last.l <= prevLo, day: etDayOf(last.t * 1000) };
}
async function hl52Data() {
  if (_hlCache && Date.now() - _hlTs < 30 * 60e3) return _hlCache;
  const names = await stockNames(), tks = Object.keys(names.ko); // 레버리지·인버스 ETF는 lev 표시 (신고가 페이지에서는 뺌)
  const res = await pooled(tks, 24, (t) => hl52One(t));
  const rows = tks.map((t, i) => ({ sym: t, ko: names.ko[t], en: names.en[t] || t, lev: /\d배|인버스|레버리지/.test(names.ko[t]), ...res[i] })).filter((x) => x.price);
  const out = { rows, at: Date.now() };
  if (rows.length >= 50) { _hlCache = out; _hlTs = Date.now(); }
  return out;
}
async function hl52Page(en) {
  const d = await hl52Data(), R = d.rows.filter((x) => !x.lev), L = en ? "/en" : "";
  const day = R.reduce((m, x) => (x.day > m ? x.day : m), "");
  const sgn = (v, g = 1) => (v >= 0 ? "+" : "") + v.toFixed(g) + "%", cls = (v) => (v >= 0 ? "up" : "dn");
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
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}.wt td:first-child,.wt th:first-child{text-align:left}.wt .meta{font-size:11.5px}.up{color:#E5484D;font-weight:700}.dn{color:#3B6FE0;font-weight:700}</style>`;
  if (en) body = body.replace("#E5484D", "#16A34A").replace("#3B6FE0", "#DC2626");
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
  const r = await ySummary(sym, "summaryDetail,assetProfile,defaultKeyStatistics,fundProfile,topHoldings,quoteType");
  if (!r) return null;
  const sd = r.summaryDetail || {}, ap = r.assetProfile || {}, ks = r.defaultKeyStatistics || {}, fp = r.fundProfile || {}, th = r.topHoldings || {}, fe = fp.feesExpensesInvestment || {};
  const etf = (r.quoteType && r.quoteType.quoteType) === "ETF";
  return { etf, mc: rawN(sd.marketCap), pe: rawN(sd.trailingPE), dy: rawN(sd.dividendYield) ?? rawN(sd.yield), beta: rawN(sd.beta) ?? rawN(ks.beta3Year),
    sec: ap.sector || null, ind: ap.industry || null, er: rawN(fe.annualReportExpenseRatio) ?? rawN(fe.netExpRatio), ta: rawN(sd.totalAssets),
    cat: fp.categoryName || null, fam: fp.family || null, y3: rawN(ks.threeYearAverageReturn), y5: rawN(ks.fiveYearAverageReturn),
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
const fundStale = (x) => !x || Date.now() - x.t > (x.etf ? 3 : 1) * 86400e3;
async function fundAll(syms, maxFetch) {
  const m = await fundMap();
  const need = syms.filter((s) => fundStale(m[s])).sort((a, b) => (m[a] ? 1 : 0) - (m[b] ? 1 : 0)).slice(0, maxFetch);
  if (need.length) {
    const got = await pooled(need, 8, (s) => fundFetch(s));
    let n = 0; need.forEach((s, i) => { if (got[i]) { m[s] = got[i]; n++; } });
    if (n) await fundSave();
  }
  return m;
}
async function fundOne(sym) { const m = await fundAll([sym], 1); return m[sym] || null; }
const SECTOR_KO = { "Technology": "기술", "Communication Services": "커뮤니케이션", "Consumer Cyclical": "경기소비재", "Consumer Defensive": "필수소비재", "Healthcare": "헬스케어", "Financial Services": "금융", "Industrials": "산업재", "Energy": "에너지", "Utilities": "유틸리티", "Real Estate": "부동산", "Basic Materials": "소재" };
function capFmt(v, en) { // v = 달러
  if (v == null || !(v > 0)) return "–";
  if (en) return v >= 1e12 ? "$" + (v / 1e12).toFixed(2) + "T" : v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + "B" : "$" + Math.round(v / 1e6) + "M";
  return v >= 1e12 ? (v / 1e12).toFixed(2) + "조 달러" : v >= 1e8 ? Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러" : Math.round(v / 1e6) + "백만 달러";
}
const pctF = (v, sign, dg = 1) => (v == null || !isFinite(v) ? "–" : (sign && v > 0 ? "+" : "") + v.toFixed(dg) + "%");
// 표 정렬·필터 (종목 찾기·ETF 페이지 공용). 데이터는 <script type="application/json" id="tbl-data">
const TBL_CSS = '<style>.flt{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}.flt select,.flt input{height:36px;border:1px solid var(--line-d);border-radius:10px;padding:0 10px;font:600 13.5px var(--font);background:var(--card);color:var(--ink)}.flt input{flex:1 1 160px;min-width:0}.pre{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.pre button{border:1px solid var(--line);background:var(--soft);color:var(--ink);font:700 13px var(--font);padding:7px 12px;border-radius:999px;cursor:pointer}.pre button.on,.pre button:hover{border-color:var(--accent);color:var(--accent)}.cnt{font-size:13px;color:var(--faint);margin:0 0 6px}.tw{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--card)}.st{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:13.5px;white-space:nowrap}.st th,.st td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:right}.st th{position:sticky;top:0;background:var(--soft);font-size:12.5px;color:var(--sub);cursor:pointer;user-select:none}.st th[data-k]:hover{color:var(--accent)}.st th.on{color:var(--accent)}.st td:first-child,.st th:first-child{text-align:left;position:sticky;left:0;background:var(--card);z-index:1}.st th:first-child{background:var(--soft);z-index:2}.st td:nth-child(2),.st th:nth-child(2){text-align:left}.st .tk{font-size:11.5px;color:var(--faint);margin-left:4px}.st tr:last-child td{border-bottom:0}.up{color:#E5484D;font-weight:700}.dn{color:#3B6FE0;font-weight:700}</style>';
const TBL_JS = String.raw`<script>(function(){var D=JSON.parse(document.getElementById("tbl-data").textContent),C=D.cols,R=D.rows,en=D.en,sk=D.sort,sd=-1,F={};var tb=document.querySelector(".st tbody"),cnt=document.querySelector(".cnt");
function fmt(c,v){if(v==null)return"–";if(c.f==="cap"){if(en)return v>=1e12?"$"+(v/1e12).toFixed(2)+"T":v>=1e9?"$"+(v/1e9).toFixed(1)+"B":"$"+Math.round(v/1e6)+"M";return v>=1e12?(v/1e12).toFixed(2)+"조 달러":v>=1e8?Math.round(v/1e8).toLocaleString("ko-KR")+"억 달러":Math.round(v/1e6)+"백만 달러"}if(c.f==="usd")return"$"+v.toFixed(2);if(c.f==="x")return v.toFixed(1)+(en?"x":"배");if(c.f==="pct")return v.toFixed(2)+"%";if(c.f==="chg")return(v>0?"+":"")+v.toFixed(c.d==null?1:c.d)+"%";return String(v)}
function esc(s){return String(s).replace(/[&<>]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;"}[c]})}
function ok(r){for(var k in F){var f=F[k];if(f==null||f==="")continue;var v=r[k];if(k==="q"){var q=f.toLowerCase();if((r.n+" "+r.s).toLowerCase().indexOf(q)<0)return false}else if(typeof f==="function"){if(!f(v,r))return false}else if(v!==f)return false}return true}
function draw(){var L=R.filter(ok).sort(function(a,b){var x=a[sk],y=b[sk];if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return typeof x==="string"?x.localeCompare(y)*sd:(x-y)*sd});
tb.innerHTML=L.map(function(r){return"<tr>"+C.map(function(c,i){var v=r[c.k];if(i===0)return'<td><a href="'+r.u+'">'+esc(r.n)+'</a><span class="tk">'+r.s+"</span></td>";var cl=c.f==="chg"&&v!=null?(v>=0?' class="up"':' class="dn"'):"";return"<td"+cl+">"+esc(c.f?fmt(c,v):(v==null?"–":v))+"</td>"}).join("")+"</tr>"}).join("");
cnt.textContent=(en?L.length+" of "+R.length+" shown":R.length+"개 중 "+L.length+"개");document.querySelectorAll(".st th[data-k]").forEach(function(th){th.classList.toggle("on",th.dataset.k===sk)})}
document.querySelectorAll(".st th[data-k]").forEach(function(th){th.addEventListener("click",function(){var k=th.dataset.k;if(sk===k)sd=-sd;else{sk=k;sd=(th.dataset.asc?1:-1)}draw()})});
document.querySelectorAll(".flt [data-f]").forEach(function(el){el.addEventListener("input",function(){set(el.dataset.f,el.value);draw()})});
function set(k,v){var spec=(D.filters||{})[k];if(spec&&v!==""){var p=v.split(":"),op=p[0],n=parseFloat(p[1]);F[k]=op===">="?function(x){return x!=null&&x>=n}:op==="<="?function(x){return x!=null&&x>0&&x<=n}:op===">"?function(x){return x!=null&&x>n}:op==="<"?function(x){return x!=null&&x<n}:p[0]}else F[k]=v}
document.querySelectorAll(".pre button").forEach(function(b){b.addEventListener("click",function(){var on=!b.classList.contains("on");document.querySelectorAll(".pre button").forEach(function(x){x.classList.remove("on")});document.querySelectorAll(".flt [data-f]").forEach(function(el){el.value="";F[el.dataset.f]=""});if(on){b.classList.add("on");var p=JSON.parse(b.dataset.p);for(var k in p){var el=document.querySelector('.flt [data-f="'+k+'"]');if(el)el.value=p[k];set(k,p[k])}if(b.dataset.sort){sk=b.dataset.sort;sd=b.dataset.asc?1:-1}}draw()})});
try{new URLSearchParams(location.search).forEach(function(v,k){var el=document.querySelector('.flt [data-f="'+k+'"]');if(el){el.value=v;if(el.value===v)set(k,v)}})}catch(e){}
draw();
})();</script>`;
function tblHtml(cols, rows, en, sortKey) { // 서버에서 미리 그린 표 (검색 로봇·JS 꺼진 환경용) + 데이터
  const L = [...rows].sort((a, b) => (b[sortKey] ?? -Infinity) - (a[sortKey] ?? -Infinity));
  const td = (c, r) => { const v = r[c.k]; if (!c.f) return escH(v == null ? "–" : String(v));
    return escH(c.f === "cap" ? capFmt(v, en) : c.f === "usd" ? (v == null ? "–" : usd2(v)) : c.f === "x" ? (v == null ? "–" : v.toFixed(1) + (en ? "x" : "배")) : c.f === "pct" ? (v == null ? "–" : v.toFixed(2) + "%") : pctF(v, true, c.d == null ? 1 : c.d)); };
  return '<div class="tw"><table class="st"><thead><tr>' + cols.map((c, i) => "<th" + (i ? ' data-k="' + c.k + '"' + (c.asc ? ' data-asc="1"' : "") : "") + ">" + escH(c.h) + "</th>").join("") + "</tr></thead><tbody>"
    + L.map((r) => "<tr>" + cols.map((c, i) => i === 0 ? '<td><a href="' + r.u + '">' + escH(r.n) + '</a><span class="tk">' + r.s + "</span></td>" : "<td" + (c.f === "chg" && r[c.k] != null ? (r[c.k] >= 0 ? ' class="up"' : ' class="dn"') : "") + ">" + td(c, r) + "</td>").join("") + "</tr>").join("")
    + "</tbody></table></div>"
    + '<script type="application/json" id="tbl-data">' + JSON.stringify({ cols: cols.map(({ k, f, d }) => ({ k, f, d })), rows, en, sort: sortKey, filters: { mc: 1, pe: 1, dy: 1, off: 1, er: 1, ta: 1 } }).replace(/</g, "\\u003c") + "</script>" + TBL_JS;
}
const pageUpDn = (html, en) => (en ? html.replace(".up{color:#E5484D", ".up{color:#16A34A").replace(".dn{color:#3B6FE0", ".dn{color:#DC2626") : html);
// ── 종목 찾기 (/screener) ──
async function screenerPage(en) {
  const [d, names] = await Promise.all([hl52Data(), stockNames()]);
  const fm = await fundAll(Object.keys(names.ko), 60);
  const L = en ? "/en" : "";
  const rows = d.rows.map((x) => { const f = fm[x.sym] || {}, etf = f.etf || /ETF|Trust|Fund/.test(names.en[x.sym] || "") || x.lev;
    const sec = etf ? (en ? "ETF" : "ETF") : f.sec ? (en ? f.sec : SECTOR_KO[f.sec] || f.sec) : "–";
    return { s: x.sym, n: en ? x.en : x.ko, u: L + "/stocks/" + x.sym.toLowerCase() + ".html", t: etf ? "etf" : "stock", sec, p: x.price, cp: x.cp != null ? +x.cp.toFixed(2) : null,
      mc: etf ? (f.ta || null) : f.mc || null, pe: f.pe > 0 ? +f.pe.toFixed(1) : null, dy: f.dy != null ? +(f.dy * 100).toFixed(2) : null, r1: x.r1y != null ? +x.r1y.toFixed(1) : null, off: x.offHi != null ? +x.offHi.toFixed(1) : null }; });
  const secs = [...new Set(rows.filter((r) => r.t === "stock" && r.sec !== "–").map((r) => r.sec))].sort();
  const cols = [{ k: "n", h: en ? "Stock" : "종목" }, { k: "sec", h: en ? "Sector" : "섹터", asc: 1 }, { k: "p", h: en ? "Price" : "현재가", f: "usd" }, { k: "cp", h: en ? "Day" : "전일 대비", f: "chg", d: 2 },
    { k: "mc", h: en ? "Market cap*" : "시가총액*", f: "cap" }, { k: "pe", h: "PER", f: "x", asc: 1 }, { k: "dy", h: en ? "Div. yield" : "배당수익률", f: "pct" }, { k: "r1", h: en ? "1Y return" : "1년 수익률", f: "chg" }, { k: "off", h: en ? "vs 52w high" : "52주 고점 대비", f: "chg" }];
  const opt = (k, list) => '<select data-f="' + k + '" aria-label="' + k + '">' + list.map(([v, t]) => '<option value="' + escH(v) + '">' + escH(t) + "</option>").join("") + "</select>";
  const flt = '<div class="flt"><input data-f="q" type="search" aria-label="' + (en ? "Filter" : "거르기") + '" placeholder="' + (en ? "Filter by name or ticker" : "이름·티커로 거르기") + '">'
    + opt("t", [["", en ? "Stocks & ETFs" : "주식·ETF 전체"], ["stock", en ? "Stocks only" : "주식만"], ["etf", en ? "ETFs only" : "ETF만"]])
    + opt("sec", [["", en ? "All sectors" : "모든 섹터"], ...secs.map((s) => [s, s])])
    + opt("mc", [["", en ? "Any size" : "시가총액 전체"], [">=:1e12", en ? "$1T+" : "1조 달러 이상"], [">=:1e11", en ? "$100B+" : "1,000억 달러 이상"], [">=:1e10", en ? "$10B+" : "100억 달러 이상"], ["<:1e10", en ? "Under $10B" : "100억 달러 미만"]])
    + opt("pe", [["", en ? "Any P/E" : "PER 전체"], ["<=:15", en ? "P/E ≤ 15" : "PER 15배 이하"], ["<=:25", en ? "P/E ≤ 25" : "PER 25배 이하"], ["<=:40", en ? "P/E ≤ 40" : "PER 40배 이하"]])
    + opt("dy", [["", en ? "Any yield" : "배당 전체"], [">=:1", en ? "Yield ≥ 1%" : "배당 1% 이상"], [">=:2", en ? "Yield ≥ 2%" : "배당 2% 이상"], [">=:3", en ? "Yield ≥ 3%" : "배당 3% 이상"], [">=:5", en ? "Yield ≥ 5%" : "배당 5% 이상"]])
    + opt("off", [["", en ? "Any vs high" : "고점 대비 전체"], [">=:-3", en ? "Within 3% of high" : "신고가 3% 이내"], ["<=:-20", en ? "20%+ below high" : "고점 대비 20% 이상 하락"], ["<=:-40", en ? "40%+ below high" : "고점 대비 40% 이상 하락"]]) + "</div>";
  const pre = [[en ? "Dividend stocks" : "배당주", { t: "stock", dy: ">=:3" }, "dy"], [en ? "Low P/E large caps" : "저PER 대형주", { t: "stock", mc: ">=:1e11", pe: "<=:15" }, "pe", 1], [en ? "Near 52w highs" : "신고가 근접", { off: ">=:-3" }, "off"], [en ? "Beaten down" : "고점 대비 급락", { t: "stock", off: "<=:-40" }, "off", 1], [en ? "Mega caps" : "초대형주", { mc: ">=:1e12" }, "mc"], [en ? "High-yield ETFs" : "고배당 ETF", { t: "etf", dy: ">=:3" }, "dy"]];
  const preH = '<div class="pre">' + pre.map(([t, p, s, asc]) => "<button type=\"button\" data-p='" + JSON.stringify(p) + "' data-sort=\"" + s + '"' + (asc ? ' data-asc="1"' : "") + ">" + escH(t) + "</button>").join("") + "</div>";
  const nFund = rows.filter((r) => r.mc != null).length;
  let body = TBL_CSS + preH + flt + '<p class="cnt"></p>' + tblHtml(cols, rows, en, "mc");
  body += '<p class="note">' + (en ? "*For ETFs the market-cap column shows assets under management. Prices may be delayed; P/E is trailing 12 months. Fundamentals refresh daily (" + nFund + " of " + rows.length + " loaded)." : "*ETF는 시가총액 칸에 운용자산(AUM)을 표시합니다. 시세는 지연될 수 있고, PER은 최근 12개월 실적 기준입니다. 재무 데이터는 하루 한 번 갱신됩니다(" + rows.length + "개 중 " + nFund + "개 불러옴).") + "</p>";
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
    body: pageUpDn(body, en), disc: en ? "Not investment advice. Data may be delayed or incomplete." : "투자 권유가 아닙니다. 데이터는 지연되거나 빠질 수 있습니다." });
  return { ttl: nFund >= rows.length * 0.9 ? 1800 : 300, html };
}
// ── ETF 비교 (/etf) ──
async function etfPage(en) {
  const [d, names] = await Promise.all([hl52Data(), stockNames()]);
  const L = en ? "/en" : "";
  const cand = d.rows.filter((x) => x.lev || /ETF|Trust|Fund/.test(names.en[x.sym] || "") || /ETF/.test(names.ko[x.sym] || ""));
  const fm = await fundAll(cand.map((x) => x.sym), 60);
  const rows = cand.filter((x) => !fm[x.sym] || fm[x.sym].etf).map((x) => { const f = fm[x.sym] || {};
    return { s: en ? x.en : x.ko, n: x.sym, u: L + "/stocks/" + x.sym.toLowerCase() + ".html", cat: f.cat || "–", fam: f.fam || "–", er: f.er != null ? +(f.er * 100).toFixed(2) : null, ta: f.ta || null,
      dy: f.dy != null ? +(f.dy * 100).toFixed(2) : null, r1: x.r1y != null ? +x.r1y.toFixed(1) : null, y3: f.y3 != null ? +(f.y3 * 100).toFixed(1) : null, off: x.offHi != null ? +x.offHi.toFixed(1) : null, p: x.price }; });
  const cols = [{ k: "n", h: "ETF" }, { k: "cat", h: en ? "Category" : "유형", asc: 1 }, { k: "er", h: en ? "Expense ratio" : "총보수", f: "pct", asc: 1 }, { k: "ta", h: en ? "Assets" : "운용자산", f: "cap" },
    { k: "dy", h: en ? "Yield" : "분배율", f: "pct" }, { k: "r1", h: en ? "1Y return" : "1년 수익률", f: "chg" }, { k: "y3", h: en ? "3Y avg/yr" : "3년 연평균", f: "chg" }, { k: "off", h: en ? "vs 52w high" : "52주 고점 대비", f: "chg" }];
  const cats = [...new Set(rows.map((r) => r.cat).filter((c) => c !== "–"))].sort();
  const flt = '<div class="flt"><input data-f="q" type="search" aria-label="' + (en ? "Filter" : "거르기") + '" placeholder="' + (en ? "Filter by ticker" : "티커로 거르기") + '"><select data-f="cat" aria-label="category"><option value="">' + (en ? "All categories" : "모든 유형") + "</option>" + cats.map((c) => '<option value="' + escH(c) + '">' + escH(c) + "</option>").join("") + "</select>"
    + '<select data-f="er" aria-label="fee"><option value="">' + (en ? "Any fee" : "총보수 전체") + '</option><option value="<=:0.1">' + (en ? "≤ 0.10%" : "0.10% 이하") + '</option><option value="<=:0.3">' + (en ? "≤ 0.30%" : "0.30% 이하") + "</option></select>"
    + '<select data-f="dy" aria-label="yield"><option value="">' + (en ? "Any yield" : "분배율 전체") + '</option><option value=">=:2">' + (en ? "≥ 2%" : "2% 이상") + '</option><option value=">=:4">' + (en ? "≥ 4%" : "4% 이상") + "</option></select></div>";
  const pre = [[en ? "Lowest fees" : "보수 낮은 순", {}, "er", 1], [en ? "Largest" : "규모 큰 순", {}, "ta"], [en ? "Income ETFs" : "고배당 ETF", { dy: ">=:3" }, "dy"], [en ? "Best 1-year" : "1년 수익률 순", {}, "r1"]];
  const preH = '<div class="pre">' + pre.map(([t, p, s, asc]) => "<button type=\"button\" data-p='" + JSON.stringify(p) + "' data-sort=\"" + s + '"' + (asc ? ' data-asc="1"' : "") + ">" + escH(t) + "</button>").join("") + "</div>";
  let body = TBL_CSS + preH + flt + '<p class="cnt"></p>' + tblHtml(cols, rows, en, "ta");
  body += '<p class="note">' + (en ? "Expense ratio, assets, yield and 3-year average return come from Yahoo Finance fund data (refreshed every few days); 1-year return and distance from high are computed from daily prices. Leveraged and inverse ETFs reset daily and can lose value quickly over long periods." : "총보수·운용자산·분배율·3년 연평균 수익률은 Yahoo Finance 펀드 데이터(며칠마다 갱신), 1년 수익률·고점 대비는 일봉 시세로 계산합니다. 레버리지·인버스 ETF는 매일 배율이 초기화돼 오래 들고 있으면 기초지수와 수익률이 크게 달라질 수 있습니다.") + "</p>";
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
    body: pageUpDn(body, en), disc: en ? "Not investment advice. Fund data may be delayed; check the issuer's documents before investing." : "투자 권유가 아닙니다. 펀드 데이터는 지연될 수 있으니 투자 전 운용사 자료를 확인하세요." });
  return { ttl: rows.every((r) => r.er != null) ? 3600 : 300, html };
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
// 한글 글꼴: Google Fonts에서 필요한 글자만 담은 TTF를 받아 씀 (전체 글꼴은 수 MB라 함수에 넣지 않음)
const _koFont = new Map();
async function koFont(text) {
  const key = [...new Set(text.replace(/[^가-힣]/g, ""))].sort().join(""); // 한글 글자만 (영문·숫자는 기본 글꼴 유지)
  if (_koFont.has(key)) return _koFont.get(key);
  const t = withTimeout();
  try {
    // 오래된 브라우저 UA로 요청하면 woff2 대신 woff/TTF 주소를 줌 (이미지 렌더러는 woff2를 못 읽음)
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500&text=${encodeURIComponent(key)}`, { signal: t.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1; rv:2.0) Gecko/20100101 Firefox/4.0" } })).text();
    const src = (css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype|woff)'\)/) || [])[1];
    if (!src) return null;
    const r = await fetch(src, { signal: t.signal });
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    if (_koFont.size > 300) _koFont.clear();
    _koFont.set(key, buf);
    return buf;
  } catch { return null; }
  finally { t.done(); }
}
let _ogLatin = null;
async function ogLatinFont() {
  if (_ogLatin) return _ogLatin;
  const [{ readFile }, { fileURLToPath }, path] = await Promise.all([import("fs/promises"), import("url"), import("path")]);
  const dir = path.dirname(fileURLToPath(import.meta.resolve("@vercel/og")));
  const b = await readFile(path.join(dir, "noto-sans-v27-latin-regular.ttf"));
  return (_ogLatin = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
// 종목 공유 이미지 (1200×630 PNG). 한국어 페이지용은 한글 이름(글꼴을 못 받으면 영문 이름), 영어 페이지용(-en)은 영문 이름
async function stockOgPng(t, en) {
  const sym = t.toUpperCase(), names = await stockNames();
  if (!names.ko[sym]) return null;
  const [d, { ImageResponse }] = await Promise.all([stockData(sym), import("@vercel/og")]);
  const koName = String(names.ko[sym] || "");
  let kf = !en && /[가-힣]/.test(koName) ? await koFont(koName) : null;
  // 글꼴을 직접 넘기면 기본 라틴 글꼴이 빠지므로 @vercel/og에 들어 있는 Noto Sans를 첫 글꼴로 같이 넘긴다 (줄 높이·숫자 모양 유지)
  let latin = null;
  if (kf) { try { latin = await ogLatinFont(); } catch { kf = null; } }
  const q = d.q || {}, cp = typeof q.changePercent === "number" ? q.changePercent : null, up = cp == null || cp >= 0, col = up ? "#22c55e" : "#ef4444";
  const vals = (d.hist || []).map((x) => x[1]);
  const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
  const name = (kf ? koName.slice(0, 22) : String(names.en[sym] || sym).slice(0, 38));
  const chart = vals.length >= 5
    ? h("svg", { width: 1080, height: 230, viewBox: "0 0 1080 230", style: { marginTop: 18 } },
        h("path", { d: sparkPath(vals, 1080, 230, 8) + " L1080 230 L0 230 Z", fill: col, fillOpacity: 0.14 }),
        h("path", { d: sparkPath(vals, 1080, 230, 8), fill: "none", stroke: col, strokeWidth: 5 }))
    : h("div", { style: { height: 248 } });
  const el = h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", padding: "52px 60px", background: "linear-gradient(135deg,#0b1020 0%,#111a33 100%)", color: "#fff", fontFamily: "sans-serif" } },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, color: "#9fb0d0" } }, h("span", {}, "ASTRO IRON"), h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", alignItems: "baseline", marginTop: 26 } }, h("span", { style: { fontSize: 76, fontWeight: 800 } }, sym), h("span", { style: { fontSize: kf ? 38 : 36, color: "#c7d2fe", marginLeft: 22, ...(kf ? { fontFamily: "NotoKR" } : {}) } }, name)),
    h("div", { style: { display: "flex", alignItems: "baseline", marginTop: 6 } },
      h("span", { style: { fontSize: 64, fontWeight: 800 } }, typeof q.price === "number" ? usd2(q.price) : "—"),
      cp == null ? h("span", {}, "") : h("span", { style: { fontSize: 44, fontWeight: 800, color: col, marginLeft: 24 } }, (cp >= 0 ? "+" : "") + cp.toFixed(2) + "%"),
      vals.length >= 5 ? h("span", { style: { fontSize: 26, color: "#9fb0d0", marginLeft: 24 } }, "3M " + ((vals[vals.length - 1] - vals[0]) / vals[0] * 100 >= 0 ? "+" : "") + ((vals[vals.length - 1] - vals[0]) / vals[0] * 100).toFixed(1) + "%") : h("span", {}, "")),
    chart);
  const img = new ImageResponse(el, { width: 1200, height: 630, ...(kf ? { fonts: [{ name: "sans serif", data: latin, weight: 700, style: "normal" }, { name: "NotoKR", data: kf, weight: 400, style: "normal" }] } : {}) });
  return Buffer.from(await img.arrayBuffer());
}
// 종목 비교 공유 이미지 (1200×630): 두 티커, 3개월 수익률, 수익률 선 두 개
async function compareOgPng(slug, en) {
  if (!CMP_ALL.includes(slug)) return null;
  const [a, b] = slug.split("-vs-").map((x) => x.toUpperCase());
  const [ha, hb, { ImageResponse }] = await Promise.all([stockHist(a).catch(() => []), stockHist(b).catch(() => []), import("@vercel/og")]);
  if (ha.length < 5 || hb.length < 5) return null;
  const days = ha.map((x) => x[0]).filter((d) => hb.some((y) => y[0] === d)); if (days.length < 5) return null;
  const ma = new Map(ha), mb = new Map(hb), va = days.map((d) => (ma.get(d) / ma.get(days[0]) - 1) * 100), vb = days.map((d) => (mb.get(d) / mb.get(days[0]) - 1) * 100);
  const mn = Math.min(0, ...va, ...vb), mx = Math.max(0, ...va, ...vb), rg = mx - mn || 1, W = 1072, H = 250;
  const P = (vs) => vs.map((v, i) => (i ? "L" : "M") + ((i / (vs.length - 1)) * W).toFixed(1) + " " + (8 + (1 - (v - mn) / rg) * (H - 16)).toFixed(1)).join(" ");
  const y0 = (8 + (1 - (0 - mn) / rg) * (H - 16)).toFixed(1);
  const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
  const sg = (v) => (v >= 0 ? "+" : "") + v.toFixed(1) + "%";
  const tk = (sym, v, col) => h("div", { style: { display: "flex", alignItems: "center" } }, h("div", { style: { width: 22, height: 22, borderRadius: 6, background: col, marginRight: 14 } }, ""), h("span", { style: { fontSize: 72, fontWeight: 800 } }, sym), h("span", { style: { fontSize: 40, marginLeft: 18, color: v >= 0 ? (en ? "#22c55e" : "#f05252") : (en ? "#ef4444" : "#4f86f7"), fontWeight: 800 } }, sg(v)));
  const el = h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", padding: "48px 64px", background: "linear-gradient(135deg,#0b1020 0%,#111a33 100%)", color: "#fff" } },
    h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9fb0d0" } }, h("span", {}, "ASTRO IRON · " + (en ? "Compare" : "COMPARE")), h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", alignItems: "center", marginTop: 26 } }, tk(a, va[va.length - 1], "#2F6BFF"), h("span", { style: { fontSize: 40, color: "#9fb0d0", margin: "0 34px" } }, "vs"), tk(b, vb[vb.length - 1], "#F59E0B")),
    h("div", { style: { fontSize: 26, color: "#9fb0d0", marginTop: 6 } }, "3M return"),
    h("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, style: { marginTop: 18 } },
      h("line", { x1: 0, x2: W, y1: y0, y2: y0, stroke: "#3a4566", strokeWidth: 2, strokeDasharray: "6 6" }),
      h("path", { d: P(va), fill: "none", stroke: "#2F6BFF", strokeWidth: 6 }), h("path", { d: P(vb), fill: "none", stroke: "#F59E0B", strokeWidth: 6 })));
  const img = new ImageResponse(el, { width: 1200, height: 630 });
  return Buffer.from(await img.arrayBuffer());
}
// 마감·주간 정리 공유 이미지 (1200×630): 날짜, 3대 지수 등락, 가장 강한·약한 섹터
async function recapOgPng(kind, key, en) {
  let d, label;
  if (kind === "daily") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isTradeDay(key) || key < DAILY_START || key > latestTradeDay()) return null;
    d = await dailyData(key);
    label = en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(key + "T12:00:00Z")) : new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date(key + "T12:00:00Z"));
  } else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || new Date(key + "T12:00:00Z").getUTCDay() !== 1 || key < WEEKLY_START || key > latestWeekMonday()) return null;
    d = await weeklyData(key);
    const f = addDays(key, 4), fm = (iso, o) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", ...o }).format(new Date(iso + "T12:00:00Z"));
    label = en ? `${fm(key, { month: "short", day: "numeric" })} – ${fm(f, { month: "short", day: "numeric", year: "numeric" })}` : `${fm(key, { year: "numeric", month: "long", day: "numeric" })} ~ ${fm(f, { month: "long", day: "numeric" })}`;
  }
  const A = Object.fromEntries((d.assets || []).map((a) => [a.sym, a])), idx = ["^GSPC", "^IXIC", "^DJI"].map((s) => A[s]).filter(Boolean);
  if (!idx.length) return null;
  const UP = en ? "#22c55e" : "#f05252", DN = en ? "#ef4444" : "#4f86f7";
  const title = kind === "daily" ? (en ? "US Market Close" : "미국 증시 마감 정리") : (en ? "US Market Weekly Recap" : "미국 증시 주간 정리");
  const nm = (x) => (en ? x.en : x.ko), sg = (v) => (v >= 0 ? "+" : "") + v.toFixed(2) + "%";
  const sec = d.sectors || [], b = sec[0], w = sec[sec.length - 1];
  const secLine = b && w && sec.length > 1 ? (en ? `Best: ${b.en} ${sg(b.m.pct)}   ·   Worst: ${w.en} ${sg(w.m.pct)}` : `강세 ${b.ko} ${sg(b.m.pct)}   ·   약세 ${w.ko} ${sg(w.m.pct)}`) : "";
  const allText = title + label + idx.map(nm).join("") + secLine;
  const { ImageResponse } = await import("@vercel/og");
  let fonts;
  if (!en) { const kf = await koFont(allText), lat = kf ? await ogLatinFont().catch(() => null) : null; if (!kf || !lat) return null; fonts = [{ name: "sans serif", data: lat, weight: 700, style: "normal" }, { name: "NotoKR", data: kf, weight: 400, style: "normal" }]; }
  const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
  const ff = en ? {} : { fontFamily: "sans serif, NotoKR" };
  const row = (a) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "18px 0", borderTop: "1px solid #26304a" } },
    h("span", { style: { fontSize: 40, color: "#e5e9f5", ...ff } }, nm(a)),
    h("span", { style: { fontSize: 54, fontWeight: 800, color: a.m.pct >= 0 ? UP : DN } }, sg(a.m.pct)));
  const el = h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", padding: "46px 64px", background: "linear-gradient(135deg,#0b1020 0%,#111a33 100%)", color: "#fff", ...ff } },
    h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9fb0d0" } }, h("span", {}, "ASTRO IRON"), h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", alignItems: "baseline", marginTop: 20 } }, h("span", { style: { fontSize: 52, fontWeight: 800, ...ff } }, title), h("span", { style: { fontSize: 30, color: "#c7d2fe", marginLeft: 24, ...ff } }, label)),
    h("div", { style: { display: "flex", flexDirection: "column", marginTop: 22 } }, ...idx.map(row)),
    secLine ? h("div", { style: { display: "flex", marginTop: 14, fontSize: 28, color: "#9fb0d0", ...ff } }, secLine) : h("div", {}, ""));
  const img = new ImageResponse(el, { width: 1200, height: 630, ...(fonts ? { fonts } : {}) });
  return { png: Buffer.from(await img.arrayBuffer()), latest: kind === "daily" ? key === latestTradeDay() : key === latestWeekMonday() };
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
  let v = { cur: "USD", so: null }; if (KEY) { try { const p = await fh(`/stock/profile2?symbol=${sym}`); if (p && p.currency) v = { cur: String(p.currency).toUpperCase(), so: typeof p.shareOutstanding === "number" ? p.shareOutstanding : null }; } catch { return v; } }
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
async function stockData(sym) {
  const hit = _stockCache.get(sym);
  if (hit && Date.now() - hit.t < 20 * 60000) return hit.d;
  const safe = (p) => p.catch(() => null);
  const today = new Date(), iso = (d) => d.toISOString().slice(0, 10);
  const fq = async () => { // Finnhub 시세(앱과 같은 출처) → 실패 시 Yahoo
    if (KEY) { try { const x = await fh(`/quote?symbol=${sym}`); if (x && x.c) return { price: x.c, changePercent: x.dp, high: x.h, low: x.l, prevClose: x.pc }; } catch { /* fallback */ } }
    return yahooQuote(sym);
  };
  const [yq, met, earn, rec, news, cal, hist, ev, hl, cur] = await Promise.all([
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
  ]);
  let m = (met && met.metric) || {};
  if (cur && cur.cur !== "USD") { // 시가총액은 검산한 달러 값, 52주 범위는 Yahoo 달러 값, EPS는 통화 표시
    const fx = await fxToUsd(cur.cur).catch(() => null);
    m = { ...m, marketCapitalization: adrCapUsd(m.marketCapitalization, fx, cur.so, yq && yq.price), "52WeekHigh": hl ? hl.hi : null, "52WeekLow": hl ? hl.lo : null };
  }
  const seen = new Set();
  const d = {
    q: yq, m,
    earn: (Array.isArray(earn) ? earn : []).filter((x) => x && x.actual != null).slice(0, 4),
    earnErr: earn == null, // 실적 API 호출 자체가 실패(일시적) — 빈 배열([])은 원래 데이터 없음
    rec: Array.isArray(rec) && rec[0] ? rec[0] : null,
    news: (Array.isArray(news) ? news : []).filter((x) => { const k = String(x.headline || "").toLowerCase().slice(0, 50); if (!x.headline || !x.url || seen.has(k) || isClickbait(x.headline)) return false; seen.add(k); return true; }).slice(0, 5)
      .map((x) => ({ title: x.headline, url: x.url, source: x.source, dt: x.datetime })),
    next: ((cal && cal.earningsCalendar) || []).map((e) => e.date).filter(Boolean).sort()[0] || null,
    hist: hist || [], ev: ev || null, hl: hl || null, cur: (cur && cur.cur) || "USD",
    at: Date.now(),
  };
  if (_stockCache.size > 300) _stockCache.clear();
  _stockCache.set(sym, { t: Date.now(), d });
  return d;
}
function stockBlock(sym, name, d, en, koNews) {
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  const usd = (v) => (num(v) == null ? null : "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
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
    [L.roe, pct(m.roeTTM)], [L.eps, num(m.epsTTM) == null ? null : curMoney(m.epsTTM, d.cur)], [L.dy, num(m.dividendYieldIndicatedAnnual) && m.dividendYieldIndicatedAnnual > 0 ? pct(m.dividendYieldIndicatedAnnual) : null], [L.beta, num(m.beta) == null ? null : m.beta.toFixed(2)],
  ].filter((r) => r[1]);
  const when = fmtWhen(d.at, en, true);
  // 한눈에 보기: 데이터로 만든 문장 (종목마다 내용이 달라짐)
  const S = [];
  if (q && num(q.price) != null) {
    const cp = num(q.changePercent);
    S.push(en ? `${name} (${sym}) last traded at ${usd(q.price)}${cp != null ? `, ${cp >= 0 ? "up" : "down"} ${Math.abs(cp).toFixed(2)}% from the previous close` : ""}.`
              : `${name}(${sym}) 주가는 ${usd(q.price)}${cp != null ? `로 전일보다 ${Math.abs(cp).toFixed(2)}% ${cp >= 0 ? "올랐습니다" : "내렸습니다"}` : "입니다"}.`);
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
    h += `<div class="card"><h2>${L.news}</h2><ul class="nl">` + d.news.map((n, i) => {
      const t = (!en && koNews && koNews[i]) ? koNews[i] : n.title;
      return `<li><a href="${escH(n.url)}" target="_blank" rel="nofollow noopener">${escH(t)}</a> <span class="asof">${escH(n.source || "")} · ${escH(fmtWhen((n.dt || 0) * 1000, en, false))}</span></li>`;
    }).join("") + `</ul></div>`;
  }
  if (d.cur && d.cur !== "USD") h += `<p class="asof" style="margin:4px 2px 0">${en ? `Market cap is converted to US dollars. EPS figures are in ${d.cur} per local share and may differ from one US-listed (ADR) share.` : `시가총액은 달러로 환산한 값입니다. EPS는 본국 통화(${d.cur})·본국 주식 1주 기준이라 미국 상장(ADR) 1주와 다를 수 있습니다.`}</p>`;
  h += `<p class="asof" style="margin:4px 2px 0">${L.note}</p>`;
  return h;
}
const STOCK_CSS = `<style>.card.live .asof,.asof{color:var(--faint,#8a93a6);font-size:12px}.card .sum{line-height:1.75;margin:8px 0 12px}.kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}@media(min-width:640px){.kv{grid-template-columns:repeat(4,minmax(0,1fr))}}.kv div{border:1px solid var(--line,#2a3142);border-radius:10px;padding:8px 10px}.kv dt{font-size:12px;color:var(--faint,#8a93a6)}.kv dd{margin:2px 0 0;font-weight:800;font-variant-numeric:tabular-nums}.et{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.et th,.et td{text-align:right;padding:6px 4px;border-bottom:1px solid var(--line,#2a3142)}.et th:first-child,.et td:first-child{text-align:left}.et .up{color:#16a34a}.et .dn{color:#dc2626}.nl{margin:0;padding-left:18px;line-height:1.7}.nl li{margin:4px 0}.spk{margin:0 0 12px}.spk-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;font-size:13.5px;margin-bottom:6px}.spk-h .asof{margin-left:auto}.spk .up{color:#16a34a;font-weight:800}.spk .dn{color:#dc2626;font-weight:800}.spk svg{display:block;width:100%;height:auto}.up-k{display:grid;gap:8px;margin:0}.up-k div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;border-bottom:1px solid var(--line,#2a3142);padding:8px 0}.up-k div:last-child{border-bottom:0}.up-k dt{color:var(--faint,#8a93a6);font-size:13px}.up-k dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}.up-k a{font-weight:600;font-size:13px;margin-left:6px}.spk-n{font-size:11.5px;color:var(--faint,#8a93a6);margin-top:4px}.spk-x{display:flex;justify-content:space-between;font-size:11.5px;color:var(--faint,#8a93a6);margin-top:4px}</style>`;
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
  const n = last12.length, freq = n >= 10 ? 12 : n >= 3 ? 4 : n === 2 ? 2 : 1;
  return { day: toWeekday(x), amt: lastD.a, freq, ttm: last12.reduce((s, v) => s + v.a, 0) };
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
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:${en ? "#16A34A" : "#E5484D"};font-weight:700}.dn{color:${en ? "#DC2626" : "#3B6FE0"};font-weight:700}.next{font-size:15px}</style>`;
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
  return { html, ttl: 3600 };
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
async function stockPage(t, en) {
  const tpl = await stockTemplate(t, en);
  if (!tpl) return null;
  const sym = t.toUpperCase();
  const name = ((tpl.match(/<h1>([^<]+?)\s*<span/) || [])[1] || sym).trim().replace(/&amp;/g, "&"); // 템플릿의 &amp; → & (출력할 때 다시 이스케이프)
  let block = "", up = { html: "", faq: [] };
  try {
    const d = await stockData(sym);
    const koNews = !en && d.news.length ? await toKo(d.news.map((n) => n.title)) : null;
    block = stockBlock(sym, name, d, en, koNews);
    up = upcomingCard(sym, name, d, en);
  } catch (e) { if (process.env.DEBUG_FIN) console.error(e); }
  let html = tpl.replace(/<title>([^<]*)<\/title>/, (m0, t0) => { const len = (x) => x.replace(/&amp;/g, "&").length; if (len(t0) <= 70) return m0; let t1 = t0.replace(/ \| ASTRO IRON$/, ""); if (len(t1) > 70) t1 = t1.replace(" Stock Price, Chart &amp; Outlook ", " Price &amp; Outlook "); return `<title>${t1}</title>`; }).replace("</head>", STOCK_CSS + "</head>")
    .replace(/content="https:\/\/astroiron\.com\/og-v2(-en)?\.png"/, `content="https://astroiron.com/og/stock/${t}${en ? "-en" : ""}.png"`);
  const iN = html.indexOf('<div class="card note">'), i = iN > 0 ? iN : html.indexOf('<div class="card"><h2>'); // 시세·지표 → 직접 쓴 해설 순서
  const peersH = block ? await sectorPeersHtml(sym, en).catch(() => "") : "";
  const etfB = block ? await etfInfoBlock(sym, en).catch(() => ({ html: "", faq: [] })) : { html: "", faq: [] };
  if (etfB.faq.length) up.faq = [...etfB.faq, ...(up.faq || [])];
  if (block && i > 0) html = html.slice(0, i) + block + etfB.html + up.html + compareLinksHtml(t, en) + peersH + "\n" + html.slice(i);
  if (up.faq.length) { // 데이터로 채운 FAQ를 기존 FAQ 앞에 (화면 + 구조화 데이터)
    const fq = up.faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
    html = html.replace(/(<div class="card"><h2>(?:자주 묻는 질문|FAQ)<\/h2>)/, (m0) => m0 + fq);
    html = html.replace(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"FAQPage"[\s\S]*?)<\/script>/, (m0, js) => {
      try { const o = JSON.parse(js); o.mainEntity = [...up.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })), ...(o.mainEntity || [])]; return `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`; } catch { return m0; }
    });
  }
  { const sb = SHARE_BAR[en ? "en" : "ko"], fq = html.search(/<div class="card"><h2>(?:자주 묻는 질문|FAQ)<\/h2>/); html = fq > 0 ? html.slice(0, fq) + sb + html.slice(fq) : html.replace('<footer class="sf"', sb + '<footer class="sf"'); }
  return html;
}

const SHARE_BAR = { ko: "<div class=\"ax-share\" style=\"display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:20px 0;font-size:14px\"><b style=\"margin-right:2px\">공유하기</b><button type=\"button\" data-s=\"native\" hidden>카톡·앱으로 보내기</button><a data-s=\"naver\" target=\"_blank\" rel=\"noopener nofollow\">네이버</a><a data-s=\"x\" target=\"_blank\" rel=\"noopener nofollow\">X</a><a data-s=\"fb\" target=\"_blank\" rel=\"noopener nofollow\">페이스북</a><button type=\"button\" data-s=\"copy\">링크 복사</button></div><style>.ax-share a,.ax-share button{border:1px solid #E7EAF0;background:#fff;color:#1A1D24;border-radius:10px;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}.ax-share a:hover,.ax-share button:hover{border-color:#2F6BFF;color:#2F6BFF}</style><script>(function(){var b=document.currentScript.previousElementSibling.previousElementSibling,c=document.querySelector('link[rel=canonical]'),u=c?c.href:location.href.split('#')[0],t=document.title.replace(/ [|·] (ASTRO IRON|AstroIron)$/,''),E=encodeURIComponent,h={naver:'https://share.naver.com/web/shareView?url='+E(u)+'&title='+E(t),x:'https://twitter.com/intent/tweet?url='+E(u)+'&text='+E(t),fb:'https://www.facebook.com/sharer/sharer.php?u='+E(u)};function ev(v){try{window.va&&va('event',{name:'share',data:{via:v,page:location.pathname}})}catch(e){}}b.querySelectorAll('a[data-s]').forEach(function(a){a.href=h[a.dataset.s];a.addEventListener('click',function(){ev(a.dataset.s)})});var n=b.querySelector('[data-s=native]');if(navigator.share){n.hidden=false;n.onclick=function(){ev('native');navigator.share({title:t,url:u}).catch(function(){})}}var k=b.querySelector('[data-s=copy]');k.onclick=function(){ev('copy');var d=function(){var o=k.textContent;k.textContent='복사됨 ✓';setTimeout(function(){k.textContent=o},1600)};navigator.clipboard?navigator.clipboard.writeText(u).then(d,function(){prompt('',u)}):prompt('',u)}})();</script>", en: "<div class=\"ax-share\" style=\"display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:20px 0;font-size:14px\"><b style=\"margin-right:2px\">Share</b><button type=\"button\" data-s=\"native\" hidden>Share…</button><a data-s=\"naver\" target=\"_blank\" rel=\"noopener nofollow\">Naver</a><a data-s=\"x\" target=\"_blank\" rel=\"noopener nofollow\">X</a><a data-s=\"fb\" target=\"_blank\" rel=\"noopener nofollow\">Facebook</a><button type=\"button\" data-s=\"copy\">Copy link</button></div><style>.ax-share a,.ax-share button{border:1px solid #E7EAF0;background:#fff;color:#1A1D24;border-radius:10px;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}.ax-share a:hover,.ax-share button:hover{border-color:#2F6BFF;color:#2F6BFF}</style><script>(function(){var b=document.currentScript.previousElementSibling.previousElementSibling,c=document.querySelector('link[rel=canonical]'),u=c?c.href:location.href.split('#')[0],t=document.title.replace(/ [|·] (ASTRO IRON|AstroIron)$/,''),E=encodeURIComponent,h={naver:'https://share.naver.com/web/shareView?url='+E(u)+'&title='+E(t),x:'https://twitter.com/intent/tweet?url='+E(u)+'&text='+E(t),fb:'https://www.facebook.com/sharer/sharer.php?u='+E(u)};function ev(v){try{window.va&&va('event',{name:'share',data:{via:v,page:location.pathname}})}catch(e){}}b.querySelectorAll('a[data-s]').forEach(function(a){a.href=h[a.dataset.s];a.addEventListener('click',function(){ev(a.dataset.s)})});var n=b.querySelector('[data-s=native]');if(navigator.share){n.hidden=false;n.onclick=function(){ev('native');navigator.share({title:t,url:u}).catch(function(){})}}var k=b.querySelector('[data-s=copy]');k.onclick=function(){ev('copy');var d=function(){var o=k.textContent;k.textContent='Copied ✓';setTimeout(function(){k.textContent=o},1600)};navigator.clipboard?navigator.clipboard.writeText(u).then(d,function(){prompt('',u)}):prompt('',u)}})();</script>" }; // 종목 페이지 공유 버튼
// ── IndexNow 자동 알림 (Vercel Cron, 하루 1번) ──
// 사이트맵·주간/월간 사이트맵·RSS 주소 중 아직 안 보낸 것만 api.indexnow.org로 전송 → 참여 검색엔진(Bing·네이버 등)에 공유됨.
// 보낸 주소는 Redis 집합 inow:sent에 기록해 다음부터는 새 주소만 보냄. 키 파일: /38eb525d25f517fa30f2c68ccccc34e8.txt
const INDEXNOW_KEY = "38eb525d25f517fa30f2c68ccccc34e8";
async function indexNowRun(dry) {
  const get = (u) => fetch(u, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  const [sm, wk, rss] = await Promise.all(["sitemap.xml", "sitemap-weekly.xml", "rss.xml"].map((f) => get("https://astroiron.com/" + f)));
  const pick = (s, tag) => [...s.matchAll(new RegExp(`<${tag}>(https://astroiron\\.com[^<]*)</${tag}>`, "g"))].map((m) => m[1].replace(/&amp;/g, "&"));
  const urls = [...new Set([...pick(sm, "loc"), ...pick(wk, "loc"), ...pick(rss, "link")])];
  if (!urls.length) return { ok: false, error: "sitemap_empty" };
  if (!SNAP_URL || !SNAP_TOK) return { ok: false, error: "no_redis", candidates: urls.length };
  // 사이트맵 lastmod가 있는 주소는 '주소|날짜'로 기록 → 내용이 바뀌어 날짜가 달라지면 다시 보냄
  const lm = new Map([...(sm + wk).matchAll(/<loc>(https:\/\/astroiron\.com[^<]*)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1].replace(/&amp;/g, "&"), m[2]]));
  const keys = urls.map((u) => (lm.has(u) ? `${u}|${lm.get(u)}` : u));
  const seen = await snapCmd(["SMISMEMBER", "inow:sent", ...keys], 5000);
  const idx = urls.map((u, i) => i).filter((i) => !seen[i]).slice(0, 9000);
  const fresh = idx.map((i) => urls[i]);
  if (dry || !fresh.length) return { ok: true, dry: !!dry, candidates: urls.length, fresh: fresh.length, sample: fresh.slice(0, 15) };
  const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: "astroiron.com", key: INDEXNOW_KEY, keyLocation: `https://astroiron.com/${INDEXNOW_KEY}.txt`, urlList: fresh }), signal: AbortSignal.timeout(15000) });
  if (r.status !== 200 && r.status !== 202) return { ok: false, status: r.status, error: (await r.text()).slice(0, 200), fresh: fresh.length };
  await snapCmd(["SADD", "inow:sent", ...idx.map((i) => keys[i])], 8000);
  return { ok: true, status: r.status, candidates: urls.length, sent: fresh.length, sample: fresh.slice(0, 15) };
}
import { liveAffiliate, sponsorBox } from "./_monetize.js";
// 동적 페이지(시황·일정) 상단에 진행 중인 영역 후원 한 줄. 정적 페이지(apply-shell)에는 넣지 않아 기간이 끝나면 바로 사라짐
function withSponsor(b, slot, en) {
  if (!slot || typeof b !== "string") return b;
  const box = sponsorBox(slot, en); if (!box) return b;
  const i = b.indexOf("</header>", b.indexOf('<header class="sh" data-shell>'));
  return i > 0 ? b.slice(0, i + 9) + box + b.slice(i + 9) : b;
}
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Methods","GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","Content-Type");
  if(req.method==="OPTIONS")return res.status(204).end();
  { const q = req.query || {}, slot = q.type === "weekly_page" ? "weekly" : q.type === "daily_page" ? "daily" : q.type === "release_page" && (q.k === "calendar" || q.k === "earnings") ? q.k : "";
    const _send = res.send.bind(res); res.send = (b) => _send(withSponsor(applyShell(b), slot, q.lang === "en")); } // HTML 페이지에 공통 상단바·하단바 + 영역 후원
  const { type, symbol, query, resolution, country, from, to } = req.query;
  const sym = (symbol || "").toUpperCase();
  const notFound = () => { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.setHeader("Cache-Control", "public, s-maxage=300"); return res.status(404).send(notFoundHtml(req.query.lang === "en")); };

  try {
    // ── Finnhub 키 없이도 되는 것들 (Yahoo/SEC) ──
    switch (type) {
      case "filings":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "잘못된 티커" });
        return res.status(200).json({ filings: await getFilings(sym) });
      case "candle":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커를 확인해 주세요." });
        return res.status(200).json({ candles: await getCandles(sym, resolution) });
      case "search_index": { // 상단 검색창 자동완성용 [티커, 한글명, 영문명]
        const n = await stockNames(); res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
        return res.status(200).json({ items: Object.keys(n.ko).sort().map((t) => [t, String(n.ko[t]).replace(/&amp;/g, "&"), String(n.en[t] || t).replace(/&amp;/g, "&")]) });
      }
      case "aff": { // /out/<id> → 등록부의 활성 제휴 주소로만 이동(열린 리디렉션 아님). 쿠키·IP 없이 월별·페이지별 횟수만 셈
        res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex, nofollow");
        const a = liveAffiliate(String(req.query.p || ""));
        if (!a) return res.redirect(302, req.query.lang === "en" ? "/en/" : "/");
        let from = ""; try { const u = new URL(String(req.headers.referer || "")); if (/(^|\.)astroiron\.com$/.test(u.hostname)) from = u.pathname.slice(0, 80); } catch {}
        if (SNAP_URL && SNAP_TOK) { const ym = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
          await Promise.allSettled([snapCmd(["HINCRBY", "aff:" + ym, a.id, 1], 800), from && snapCmd(["HINCRBY", "affpg:" + ym, a.id + " " + from, 1], 800)]); }
        return res.redirect(302, a.url);
      }
      case "aff_stats": { // curl -H "Authorization: Bearer $CRON_SECRET" "https://astroiron.com/api/finance?type=aff_stats&m=2027-01"
        res.setHeader("Cache-Control", "no-store");
        const sec = process.env.CRON_SECRET || "";
        if (!sec || String(req.headers.authorization || "") !== "Bearer " + sec) return res.status(401).json({ error: "unauthorized" });
        if (!SNAP_URL || !SNAP_TOK) return res.status(503).json({ error: "no store" });
        const ym = /^\d{4}-\d{2}$/.test(String(req.query.m || "")) ? String(req.query.m) : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
        const pair = (arr) => { const o = {}; for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = +arr[i + 1]; return o; };
        const [byProg, byPage] = await Promise.all([snapCmd(["HGETALL", "aff:" + ym], 3000), snapCmd(["HGETALL", "affpg:" + ym], 3000)]);
        return res.status(200).json({ month: ym, clicks: pair(byProg), byPage: pair(byPage) });
      }
      case "go": { res.setHeader("Cache-Control", "no-store"); return res.redirect(302, await goTarget(req.query.q, req.query.lang === "en")); }
      case "watch_events": { // 캘린더용: 관심종목 실적(추정)·배당락일
        const list = String(req.query.symbols || "").toUpperCase().split(",").filter((x) => /^[A-Z0-9.]{1,6}$/.test(x)).slice(0, 40);
        const out = await pooled(list, 8, async (s) => {
          const ev = await chartEvents(s).catch(() => null); if (!ev) return null;
          const today = etDayOf(Date.now()), d = { ev, next: null };
          return { s, ne: nextEarn(d), nd: nextDiv(d), divs: (ev.div || []).filter((x) => x.d > addDays(today, -400)) };
        });
        res.setHeader("Cache-Control", "public, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).json({ items: out.filter(Boolean) });
      }
      case "chart_events":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커를 확인해 주세요." });
        res.setHeader("Cache-Control", "public, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).json(await chartEvents(sym));
      case "sparkline":
        return res.status(200).json({ spark: (await getCandles(sym, "1M")).map((x) => x.c).slice(-20) });
      case "official_news":
        res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=1800");
        return res.status(200).json({ news: await officialNews(), license: "Public domain (U.S. Government / Federal Reserve Board). Source links included." });
      case "release_cal":
        res.setHeader("Cache-Control", "public, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).json({ events: await releaseCalendar(), source: "BLS · BEA release schedules, Federal Reserve FOMC calendar" });
      case "official_detail": {
        const u = String(req.query.url || "");
        if (!OFFICIAL_HOST.test(u)) return res.status(400).json({ error: "허용되지 않은 주소" });
        const d = await officialDetail(u);
        if (!d || !d.paras.length) return res.status(200).json({ url: u, paras: [], diff: null });
        res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
        return res.status(200).json(d);
      }
      case "release_page": {
        const k = String(req.query.k || ""), en = req.query.lang === "en";
        if (!REL_PAGES[k] && k !== "calendar" && k !== "earnings" && k !== "dividends") return notFound();
        const { html, ttl } = k === "calendar" ? await calendarPage(en) : k === "earnings" ? await earningsPage(en) : k === "dividends" ? await dividendsPage(en) : await releasePage(k, en);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", `public, s-maxage=${ttl}, stale-while-revalidate=${ttl < 21600 ? 60 : 604800}`);
        return res.status(200).send(html);
      }
      case "stock_page": {
        const t = String(req.query.t || "").toLowerCase(), en = req.query.lang === "en";
        if (!/^[a-z0-9-]{1,8}$/.test(t)) return notFound();
        const html = await stockPage(t, en);
        if (!html) return notFound();
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
        return res.status(200).send(html);
      }
      case "stock_og": {
        const raw = String(req.query.t || "").toLowerCase(), en = raw.endsWith("-en"), t = en ? raw.slice(0, -3) : raw;
        if (!/^[a-z0-9-]{1,8}$/.test(t)) return res.status(404).send("Not found");
        let png = null;
        try { png = await stockOgPng(t, en); } catch (e) { if (process.env.DEBUG_FIN) console.error(e); }
        if (!png) { res.setHeader("Cache-Control", "public, s-maxage=300"); return res.redirect(302, en ? "/og-v2-en.png" : "/og-v2.png"); }
        res.setHeader("Content-Type", "image/png");
        res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400");
        return res.status(200).send(png);
      }
      case "compare_page": {
        const en = req.query.lang === "en", s = String(req.query.s || "").toLowerCase();
        const out = s ? await comparePage(s, en) : await compareIndexPage(en);
        if (!out) return notFound();
        if (out.redirect) return res.redirect(308, out.redirect);
        if (s) res.setHeader("X-Robots-Tag", "noindex, follow"); // 자동 생성 얇은 페이지: 검색 색인 제외(링크는 따라감)
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=86400`);
        return res.status(200).send(out.html);
      }
      case "monthly_page": {
        const en = req.query.lang === "en", dq = req.query.d ? String(req.query.d) : "";
        _snapState = "mem";
        const out = await monthlyPage(en, dq);
        if (!out) return notFound();
        res.setHeader("X-Snap", _snapState);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        if (out.empty) { res.setHeader("Cache-Control", "no-store"); res.setHeader("Retry-After", "300"); return res.status(503).send(out.html); }
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=${out.ttl >= 2592000 ? 31536000 : 86400}`);
        return res.status(200).send(out.html);
      }
      case "weekly_page": {
        const en = req.query.lang === "en", dq = req.query.d ? String(req.query.d) : "";
        _snapState = "mem";
        const out = await weeklyPage(en, dq);
        if (!out) return notFound();
        res.setHeader("X-Snap", _snapState);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        if (out.empty) { res.setHeader("Cache-Control", "no-store"); res.setHeader("Retry-After", "300"); return res.status(503).send(out.html); } // 데이터 실패: 빈 페이지가 검색에 저장되지 않게
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=${out.ttl >= 2592000 ? 31536000 : 86400}`);
        return res.status(200).send(out.html);
      }
      case "daily_page": {
        const en = req.query.lang === "en", dq = req.query.d ? String(req.query.d) : "";
        _snapState = "mem";
        const out = await dailyPage(en, dq);
        if (!out) return notFound();
        res.setHeader("X-Robots-Tag", "noindex, follow"); // 자동 생성 얇은 페이지: 검색 색인 제외(링크는 따라감)
        res.setHeader("X-Snap", _snapState);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        if (out.empty) { res.setHeader("Cache-Control", "no-store"); res.setHeader("Retry-After", "300"); return res.status(503).send(out.html); } // 데이터 실패: 빈 페이지가 검색에 저장되지 않게
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=${out.ttl >= 2592000 ? 31536000 : 3600}`);
        return res.status(200).send(out.html);
      }
      case "earn_page": {
        const t = String(req.query.t || "").toLowerCase();
        if (!/^[a-z0-9-]{1,8}$/.test(t)) return notFound();
        const out = await earnPage(t, req.query.lang === "en");
        if (!out) return notFound();
        if (out.retry) { res.setHeader("Retry-After", "600"); res.setHeader("Cache-Control", "no-store"); return res.status(503).send("Temporarily unavailable. Please try again shortly."); }
        res.setHeader("X-Robots-Tag", "noindex, follow"); // 자동 생성 얇은 페이지: 검색 색인 제외(링크는 따라감)
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=86400`);
        return res.status(200).send(out.html);
      }
      case "compare_og": {
        const raw = String(req.query.s || "").toLowerCase(), en = raw.endsWith("-en"), s = en ? raw.slice(0, -3) : raw;
        let png = null;
        try { png = await compareOgPng(s, en); } catch (e) { if (process.env.DEBUG_FIN) console.error(e); }
        if (!png) { res.setHeader("Cache-Control", "public, s-maxage=300"); return res.redirect(302, en ? "/og-v2-en.png" : "/og-v2.png"); }
        res.setHeader("Content-Type", "image/png");
        res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).send(png);
      }
      case "recap_og": {
        const kind = req.query.k === "weekly" ? "weekly" : "daily", raw = String(req.query.d || ""), en = raw.endsWith("-en"), key = en ? raw.slice(0, -3) : raw;
        let out = null;
        try { out = await recapOgPng(kind, key, en); } catch (e) { if (process.env.DEBUG_FIN) console.error(e); }
        if (!out) { res.setHeader("Cache-Control", "public, s-maxage=300"); return res.redirect(302, en ? "/og-v2-en.png" : "/og-v2.png"); }
        res.setHeader("Content-Type", "image/png");
        res.setHeader("Cache-Control", out.latest ? "public, max-age=3600, s-maxage=3600" : "public, max-age=86400, s-maxage=2592000");
        return res.status(200).send(out.png);
      }
      case "screener_page": case "etf_page": {
        const out = type === "etf_page" ? await etfPage(req.query.lang === "en") : await screenerPage(req.query.lang === "en");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=3600`);
        return res.status(200).send(out.html);
      }
      case "hl52_page": {
        const out = await hl52Page(req.query.lang === "en");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=3600`);
        return res.status(200).send(out.html);
      }
      case "daily_sitemap":
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).send(dailySitemap());
      case "indexnow_cron": { // Vercel Cron 전용 (Authorization: Bearer CRON_SECRET)
        res.setHeader("Cache-Control", "no-store");
        if (!process.env.CRON_SECRET || String(req.headers.authorization || "") !== "Bearer " + process.env.CRON_SECRET) return res.status(401).json({ error: "unauthorized" });
        return res.status(200).json(await indexNowRun(req.query.dry === "1"));
      }
      case "weekly_sitemap":
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
        return res.status(200).send(weeklySitemap());
      case "keyword_news":
        return res.status(200).json({ news: await keywordNews(query || "SpaceX") });
      case "worldnews":
        { const w = await worldNews(country || "US"); res.setHeader("Cache-Control", !w.news.length ? "no-store" : w.partial ? "public, max-age=60, s-maxage=60" : "public, max-age=120, s-maxage=300, stale-while-revalidate=900"); return res.status(200).json({ news: w.news, country: String(country || "US").toUpperCase() }); }
      case "worldheat": {
        const h = await worldHeat();
        res.setHeader("Cache-Control", h.failed ? "public, max-age=60, s-maxage=60" : "public, max-age=300, s-maxage=480");
        return res.status(200).json(h);
      }
      case "earnings_cal": {
        const esyms = String(query || "").split(",").map((x) => x.trim().toUpperCase()).filter((x) => /^[A-Z0-9.]{1,6}$/.test(x)).slice(0, 25);
        const ef = /^\d{4}-\d{2}-\d{2}$/.test(from || "") ? from : "", et = /^\d{4}-\d{2}-\d{2}$/.test(to || "") ? to : "";
        if (!KEY || !esyms.length || !ef || !et) return res.status(200).json({ earnings: [] });
        const eout = [];
        await Promise.all(esyms.map(async (sm) => {
          try { const j = await fh(`/calendar/earnings?from=${ef}&to=${et}&symbol=${sm}`); (j && j.earningsCalendar || []).forEach((e) => eout.push({ ticker: sm, date: e.date, hour: e.hour || "", epsEst: e.epsEstimate })); } catch { /* skip */ }
        }));
        return res.status(200).json({ earnings: eout });
      }
      case "watch_news": {
        const wsyms = String(query || "").split(",").map((x) => x.trim().toUpperCase()).filter((x) => /^[A-Z0-9.]{1,6}$/.test(x)).slice(0, 20);
        if (!KEY || !wsyms.length) return res.status(200).json({ news: [] });
        const wto = new Date().toISOString().slice(0, 10), wfrom = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
        const wall = [];
        await Promise.all(wsyms.map(async (sm) => {
          try { const n = await fh(`/company-news?symbol=${sm}&from=${wfrom}&to=${wto}`); (n || []).slice(0, 6).forEach((x) => { if (x.headline && x.url) wall.push({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime, image: x.image || "", related: [sm], category: sm }); }); } catch { /* skip */ }
        }));
        wall.sort((a, b) => (b.datetime || 0) - (a.datetime || 0));
        const wseen = new Set(); const wout = [];
        for (const it of wall) { const k = (it.url || it.title || "").slice(0, 60); if (!k || wseen.has(k)) continue; wseen.add(k); wout.push(it); }
        return res.status(200).json({ news: wout.slice(0, 50) });
      }
      case "market_news": {
        let items = [];
        if (KEY) {
          try {
            const cats = ["general", "forex", "merger"];
            const results = await Promise.all(cats.map((c) => fh(`/news?category=${c}`).catch(() => [])));
            const merged = [].concat(...results.map((r) => r || []));
            items = merged.map((x) => ({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime, related: String(x.related || "").split(",").filter(Boolean).slice(0, 4), image: x.image || "" }));
          } catch { /* Yahoo 폴백 */ }
        }
        if (!items.length) {
          const j = await yahooJson(`https://query1.finance.yahoo.com/v1/finance/search?q=stock%20market&newsCount=25&quotesCount=0`);
          items = (j?.news || []).map((x) => ({ title: x.title, source: x.publisher, url: x.link, datetime: x.providerPublishTime, related: (x.relatedTickers || []).slice(0, 4), image: "" }));
        }
        const seen = new Set(); const out = [];
        for (const it of items) {
          const key = (it.title || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 42);
          if (!key || seen.has(key) || isClickbait(it.title)) continue;
          if (/form 8\.[0-9]|form 8-|ordinary shares|\bRNS\b|transaction in own shares|total voting rights|net asset value|holding\(s\)? in|block ?listing|director\/pdmr|price monitoring extension|form 3\.|scheme of arrangement/i.test(it.title || "")) continue;
          seen.add(key);
          out.push({ ...it, category: newsCategory(it.title), sentiment: newsSentiment(it.title) });
        }
        out.sort((a, b) => (b.datetime || 0) - (a.datetime || 0));
        return res.status(200).json({ news: out.slice(0, 60), source: KEY ? "Finnhub" : "Yahoo Finance" });
      }
      case "spacex_stats":
        return res.status(200).json(await spacexStats());
      case "search": {
        if (!query || query.length < 1) return res.status(200).json({ results: [] });
        // Finnhub 우선(키 있을 때) → Yahoo 폴백
        if (KEY) {
          try {
            const r = await fh(`/search?q=${encodeURIComponent(query)}`);
            const OK = ["Common Stock", "ETP", "ETF", "ADR", "REIT", "Preferred Stock"];
            const seen = new Set();
            const results = (r.result || [])
              .filter((x) => x.symbol && !x.symbol.includes(".") && !x.symbol.includes(":") && /^[A-Z0-9-]{1,7}$/.test(x.symbol) && (!x.type || OK.includes(x.type)))
              .filter((x) => (seen.has(x.symbol) ? false : (seen.add(x.symbol), true)))
              .slice(0, 10).map((x) => ({ symbol: x.symbol, name: x.description }));
            if (results.length) return res.status(200).json({ results });
          } catch { /* Yahoo로 폴백 */ }
        }
        return res.status(200).json({ results: await yahooSearch(query) });
      }
      case "quote": {
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커는 영문·숫자 1~6자로 입력해 주세요." });
        if (KEY) { try { const q = await fh(`/quote?symbol=${sym}`); if (q.c) return res.status(200).json({ symbol: sym, price: q.c, change: q.d, changePercent: q.dp, high: q.h, low: q.l, open: q.o, prevClose: q.pc }); } catch { /* fallback */ } }
        const y = await yahooQuote(sym);
        if (y) return res.status(200).json({ symbol: sym, price: y.price, change: y.change, changePercent: y.changePercent, high: y.high, low: y.low, open: y.open, prevClose: y.prevClose });
        return res.status(200).json({ symbol: sym, price: null });
      }
      case "profile": {
        if (KEY) { try { const p = await fh(`/stock/profile2?symbol=${sym}`); if (p && p.name) { if (p.currency && p.currency !== "USD" && typeof p.marketCapitalization === "number") { const [fx, yq] = await Promise.all([fxToUsd(p.currency).catch(() => null), yahooQuote(sym).catch(() => null)]); p.marketCapitalizationLocal = p.marketCapitalization; p.marketCapitalization = adrCapUsd(p.marketCapitalization, fx, p.shareOutstanding, yq && yq.price); } return res.status(200).json(p); } } catch { /* fallback */ } }
        const y = await yahooQuote(sym);
        return res.status(200).json({ name: y?.name || sym, finnhubIndustry: "", marketCapitalization: null, country: "US" });
      }
      case "indices": return res.status(200).json({ indices: await heatList(IDX) });
      case "movers": { const rows = await heatList(MOVERS); rows.sort((a, b) => (b.changePercent ?? -999) - (a.changePercent ?? -999)); return res.status(200).json({ movers: rows }); }
      case "ranking": {
        const rows = await popularRanking(); // 당일 거래량 순
        return res.status(200).json({ ranking: rows, source: "Yahoo Finance", sortBy: "volume", count: rows.length });
      }
      case "sectors": { const rows = await heatList(SECTORS); rows.sort((a, b) => (b.changePercent ?? -999) - (a.changePercent ?? -999)); return res.status(200).json({ sectors: rows }); }
      case "crypto": {
        const sparks = await yahooSpark(CRYPTO.map((x) => x[0]));
        return res.status(200).json({ crypto: CRYPTO.map(([s, name, tk]) => ({ name, symbol: tk, price: sparks[s]?.price ?? null, changePercent: sparks[s]?.changePercent ?? null, spark: sparks[s]?.spark || [] })) });
      }
      case "fx": {
        const y = await yahooQuote("KRW=X");
        return res.status(200).json({ usdkrw: y?.price ?? null, usdkrwChg: y?.changePercent ?? null });
      }
    }

    // ── 여기부터는 Finnhub 전용 (뉴스·재무·투자의견·실적·피어) ──
    if (!KEY) return res.status(503).json({ error: "이 데이터는 FINNHUB_API_KEY 등록 후 표시됩니다. (시세·차트·검색·대시보드는 키 없이도 작동)", noKey: true });
    if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커는 영문·숫자 1~6자로 입력해 주세요." });

    switch (type) {
      case "news": {
        const to = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
        const n = await fh(`/company-news?symbol=${sym}&from=${from}&to=${to}`);
        return res.status(200).json({ news: (n || []).slice(0, 10).map((x) => ({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime, image: x.image || "" })) });
      }
      case "financials": {
        const f = await fh(`/stock/metric?symbol=${sym}&metric=all`); const m = f.metric || {};
        return res.status(200).json({ metrics: { per: m.peTTM, pbr: m.pbQuarterly, roe: m.roeTTM, eps: m.epsTTM,
          revenueGrowth: m.revenueGrowthTTMYoy, margin: m.netProfitMarginTTM, high52: m["52WeekHigh"], low52: m["52WeekLow"],
          beta: m.beta, dividendYield: m.dividendYieldIndicatedAnnual, dividendPerShare: m.dividendPerShareAnnual, payoutRatio: m.payoutRatioTTM, dividendGrowth: m.dividendGrowthRate5Y } });
      }
      case "recommend": {
        const r = await fh(`/stock/recommendation?symbol=${sym}`);
        return res.status(200).json({ recommend: (r || []).slice(0, 4).map((x) => ({ period: x.period, strongBuy: x.strongBuy, buy: x.buy, hold: x.hold, sell: x.sell, strongSell: x.strongSell })) });
      }
      case "earnings": {
        const e = await fh(`/stock/earnings?symbol=${sym}`);
        return res.status(200).json({ earnings: (e || []).slice(0, 6).map((x) => ({ period: x.period, quarter: x.quarter, year: x.year, actual: x.actual, estimate: x.estimate, surprise: x.surprise, surprisePercent: x.surprisePercent })) });
      }
      case "peers": return res.status(200).json({ peers: (await fh(`/stock/peers?symbol=${sym}`) || []).slice(0, 6) });
      default: return res.status(400).json({ error: "지원하지 않는 데이터 유형입니다." });
    }
  } catch (e) { if (process.env.DEBUG_FIN) console.error(e);
    return res.status(e.code || 500).json({ error: e.msg || "금융 데이터를 불러오지 못했어요." });
  }
}
