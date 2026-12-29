// 공식 발표: 연준·BLS·BEA 피드, 발표 일정, 원문 번역 (api/finance.js에서 분리)
import { decodeEnt, withTimeout } from "./_fin_core.js";
import { zoneToMs } from "./_metrics.js";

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
const etToMs = (...a) => zoneToMs("America/New_York", ...a);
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
// BLS 일정 파일(ics)은 그해 12월까지만 들어 있어 연말이면 CPI·고용이 통째로 빠짐 → 지표별 공식 일정 페이지(다음 해 12월까지)도 함께 읽음
const BLS_PAGES = { jobs: "empsit", cpi: "cpi", ppi: "ppi", jolts: "jolts" };
function parseBlsPage(html, id) {
  const rule = REL_RULES.find((r) => r.id === id), txt = htmlText(html.replace(/<script[\s\S]*?<\/script>/gi, " "));
  return [...txt.matchAll(/([A-Z][a-z]+ \d{4}) ([A-Z][a-z]{2})[a-z]*\.? (\d{2}), (\d{4}) (\d{2}):(\d{2}) (AM|PM)/g)].map(([, ref, mon, d, y, h, mi, ap]) => {
    const mo = MONTHS.findIndex((x) => x.startsWith(mon.toLowerCase())) + 1; if (!mo) return null;
    return { id: `bls-${id}-${y}${String(mo).padStart(2, "0")}${d}`, at: etToMs(+y, mo, +d, (+h % 12) + (ap === "PM" ? 12 : 0), +mi), t: rule.t, c: rule.c, note: ref, src: "bls", match: rule.match };
  }).filter(Boolean);
}
let _relCache = null, _relTs = 0; // 지난 400일부터 앞으로 150일까지
const _relPart = []; // 출처마다 마지막으로 제대로 받은 일정
async function releaseCalendar(back = 3) { // back일 전 발표부터(화면의 일정은 3일, 지난 기간의 정리는 400일)
  const cal = await relAll(), from = Date.now() - back * 864e5, out = cal.filter((e) => e.at >= from); out.partial = cal.partial; out.since = cal.since; return out;
}
async function relAll() {
  if (_relCache && Date.now() - _relTs < (_relCache.partial ? 5 : 360) * 60000) return _relCache;
  const get = async (u) => { const t = withTimeout(); try { const r = await fetch(u, { signal: t.signal, headers: OFFICIAL_UA }); return r.ok ? await r.text() : ""; } catch { return ""; } finally { t.done(); } };
  const ids = Object.keys(BLS_PAGES);
  const [bls, bea, fomc, ...pages] = await Promise.all([
    get("https://www.bls.gov/schedule/news_release/bls.ics"),
    get("https://www.bea.gov/news/schedule/ics/online-calendar-subscription.ics"),
    get("https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"),
    ...ids.map((k) => get(`https://www.bls.gov/schedule/news_release/${BLS_PAGES[k]}.htm`)),
  ]);
  const from = Date.now() - 400 * 86400000, to = Date.now() + 150 * 86400000;
  const seen = new Set();
  // 한 곳이라도 못 받으면(partial) 전에 받은 일정으로 채우고 5분 뒤 다시 받음. 빠진 목록을 6시간 동안 들고 있지 않게
  const got = [parseIcs(bls, "bls"), ...pages.map((h, i) => parseBlsPage(h, ids[i])), parseIcs(bea, "bea"), parseFomcCalendar(fomc)];
  got.forEach((x, i) => { if (x.length) _relPart[i] = x; });
  // 전에 받은 일정은 새로 받은 쪽에 그 발표가 하나도 없을 때만 씀(날짜가 바뀐 발표가 두 번 나오지 않게)
  const kind = (e) => e.id.replace(/-\d+$/, ""), fresh = new Set(got.flat().map(kind));
  const all = got.flatMap((x, i) => (x.length ? x : (_relPart[i] || []).filter((e) => !fresh.has(kind(e)))))
    .filter((e) => e.at >= from && e.at <= to && !seen.has(e.id) && seen.add(e.id))
    .sort((a, b) => a.at - b.at);
  all.partial = got.some((x) => !x.length);
  // 받은 기관의 일정이 모두 있는 첫 달(그 앞의 기간은 빠진 발표가 있을 수 있음). 발표가 매달 있으므로 달 단위로 봄
  all.since = [0, ids.length + 1, ids.length + 2].map((i) => got[i].map((e) => nyClock.at(e.at).date.slice(0, 8) + "01").sort()[0]).filter(Boolean).sort().at(-1);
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

export { OFFICIAL_HOST, OFFICIAL_UA, officialDetail, officialNews, parseFeed, releaseCalendar, splitS, toKo, usd2 };
