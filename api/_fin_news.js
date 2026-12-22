// 뉴스: 구글 뉴스 피드·세계 지도 밝기·키워드 뉴스·감성 분류 (api/finance.js에서 분리)
import { KEY, SNAP_TOK, SNAP_URL, decodeEnt, fetchText, fh, snapCmd, yahooJson } from "./_fin_core.js";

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
// 나라별 기사 수를 따로 기억(서버끼리 공유): 8분이 지난 나라만 다시 묻고, 구글이 막은 나라는 마지막 값을 6시간까지 유지
const HEAT_MK = ["US","KR","JP","CN","GB","DE","FR","IN","CA","AU","BR","TW","HK","SG","IT","ES","MX","TR"], HEAT_FRESH = 8 * 60e3, HEAT_KEEP = 6 * 3600e3;
let _heat = {}, _heatBusy = null;
const heatOut = (now, cached) => { const counts = {}; for (const cc of HEAT_MK) if (_heat[cc] && now - _heat[cc].t < HEAT_KEEP) counts[cc] = _heat[cc].n; // 받은 적 없는 나라는 빼서 '뉴스 없음'으로 보이지 않게
  return { counts, hours: HEAT_HOURS, cached, failed: HEAT_MK.filter((cc) => !(cc in counts)).length, old: HEAT_MK.filter((cc) => cc in counts && now - _heat[cc].t >= HEAT_FRESH).length }; };
function worldHeat() { return _heatBusy || (_heatBusy = heatRefresh().finally(() => { _heatBusy = null; })); }
async function heatRefresh() {
  const now = Date.now(), redis = SNAP_URL && SNAP_TOK, due = () => HEAT_MK.filter((cc) => !_heat[cc] || now - _heat[cc].t >= HEAT_FRESH);
  if (!due().length) return heatOut(now, true);
  if (redis) { try { const v = JSON.parse((await snapCmd(["GET", "heat:v2"], 1000)) || "{}"); for (const cc of HEAT_MK) if (v[cc] && v[cc].t <= now && (!_heat[cc] || v[cc].t > _heat[cc].t)) _heat[cc] = v[cc]; } catch { /* 없으면 새로 받음 */ } }
  const list = due(); let got = 0, k = 0;
  if (!list.length) return heatOut(now, true);
  const since = Math.floor(now / 1000) - HEAT_HOURS * 3600;
  await Promise.all(Array.from({ length: 6 }, async () => { while (k < list.length) { const cc = list[k++]; // 한꺼번에 몰아서 묻지 않게 6개씩
    try { const f = await gnewsFeed("BUSINESS", cc); if (f.ok) { _heat[cc] = { t: now, n: parseGNews(f.xml, "경제", 200).filter((x) => x.datetime >= since).length }; got++; } } catch { /* 마지막 값 유지 */ } } }));
  if (got && redis) { try { await snapCmd(["SET", "heat:v2", JSON.stringify(_heat), "EX", "21600"], 1000); } catch { /* 저장 실패는 무시 */ } }
  return heatOut(now, false);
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

export { isClickbait, keywordNews, newsCategory, newsSentiment, worldHeat, worldNews };
