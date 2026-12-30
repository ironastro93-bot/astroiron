// ASTRO IRON — 금융 데이터 서버의 입구: 요청 종류(type)에 따라 기능별 파일(_fin_*.js)로 나눠 보냄
// 서버 함수 수를 늘리지 않으려고 주소는 /api/finance 하나로 유지. '_'로 시작하는 파일은 주소가 되지 않음
import "../js/market-clock.js";
import { liveAffiliate, sponsorBox } from "./_monetize.js";
import { KEY, caller, checkedQuote, divHist, divTtm, earnCal, fh, yahooJson, yahooQuote, yahooSearch, yahooSpark } from "./_fin_core.js";
import { isClickbait, keywordNews, newsCategory, newsSentiment, worldHeat, worldNews } from "./_fin_news.js";
import { worldCalendar } from "./_cb_dates.js";
import { OFFICIAL_HOST, officialDetail, officialNews, releaseCalendar } from "./_fin_official.js";
import { applyShell, goTarget, notFoundHtml } from "./_fin_html.js";
import { REL_PAGES, calendarPage, releasePage } from "./_fin_release.js";
import { extQuote, extQuotes, CRYPTO, IDX, MOVERS, SECTORS, chartEvents, getCandles, getFilings, heatList, popularRanking, spacexStats, stockNames } from "./_fin_market.js";
import { dividendsPage, earningsPage, upcomingEarnList } from "./_fin_calendar.js";
import { compareIndexPage, comparePage } from "./_fin_compare.js";
import { SNAP_TOK, SNAP_URL, _snapState, addDays, dailyPage, dailySitemap, etDayOf, monthlyPage, pooled, setSnapState, snapCmd, weeklyPage, weeklySitemap } from "./_fin_recap.js";
import { fundFor, etfPage, hl52Page, screenerPage } from "./_fin_screens.js";
import { breadth } from "./_fin_live.js";
import { bigMoves, dayNews } from "./_fin_moves.js";
import { valuation } from "./_metrics.js";
import { adrCapUsd, earnPage, fxToUsd, listCurrency, nextDiv, nextEarn, stockPage, usdRange } from "./_fin_stock.js";
import { whatIfJson, whatIfPage } from "./_fin_whatif.js";
import { compareOgPng, recapOgPng, stockOgPng } from "./_fin_og.js";
import { allowRead, clientIp, memIncr, secretOk } from "./_ratelimit.js";
import { cleanErr, errKey, readErr, saveErr } from "./_errlog.js";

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
// 동적 페이지(시황·일정) 상단에 진행 중인 영역 후원 한 줄. 정적 페이지(apply-shell)에는 넣지 않아 기간이 끝나면 바로 사라짐
function withSponsor(b, slot, en) {
  if (!slot || typeof b !== "string") return b;
  const box = sponsorBox(slot, en); if (!box) return b;
  const i = b.indexOf("</header>", b.indexOf('<header class="sh" data-shell>'));
  return i > 0 ? b.slice(0, i + 9) + box + b.slice(i + 9) : b;
}
// 같은 요청을 CDN이 잠시 나눠 주게 함(브라우저에는 저장하지 않음). 제대로 받은 답에만 붙임 — 오류·빈 답은 vercel.json의 no-store 그대로
const edge = (res, sec, stale) => res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${sec}, stale-while-revalidate=${stale}`);
const symList = (req) => [...new Set(String(req.query.symbols || "").toUpperCase().split(",").map((x) => x.trim()).filter((x) => /^[A-Z0-9.\-]{1,7}$/.test(x)))].slice(0, 30); // symbols=A,B,… 최대 30개
const most = (rows, k) => rows.length > 0 && rows.filter((x) => x && x[k] != null).length >= rows.length * 0.8;

// 한 사람(IP)이 1분에 쓸 수 있는 양. CDN이 대신 답한 요청은 여기까지 오지 않아 세지 않음.
// 화면용 자료 3점(300번), 검색엔진도 읽는 페이지·사이트맵 1점(900번), 그리는 데 오래 걸리는 공유 이미지 15점(60번)
const READ_LIMIT = 900, isPage = (t) => /_(page|og|sitemap)$/.test(t) || t === "aff" || t === "go";
export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  const type = String((req.query && req.query.type) || ""), ip = clientIp(req), page = isPage(type);
  if (type !== "indexnow_cron" && !(await allowRead("fin:" + ip, READ_LIMIT, 60, /_og$/.test(type) ? 15 : page ? 1 : 3))) {
    res.setHeader("Retry-After", "60"); res.setHeader("Cache-Control", "no-store");
    return page ? res.status(429).send("Too many requests. Please try again in a minute.") : res.status(429).json({ error: "요청이 너무 많아요. 1분쯤 뒤에 다시 시도해 주세요.", limited: true });
  }
  return caller.run(ip, () => serve(req, res));
}
async function serve(req, res) {
  { const q = req.query || {}, slot = q.type === "weekly_page" ? "weekly" : q.type === "daily_page" ? "daily" : q.type === "release_page" && (q.k === "calendar" || q.k === "earnings") ? q.k : "";
    const _send = res.send.bind(res); res.send = (b) => _send(withSponsor(applyShell(b), slot, q.lang === "en")); } // HTML 페이지에 공통 상단바·하단바 + 영역 후원
  const { type, symbol, query, resolution, country, from, to } = req.query;
  const sym = String(symbol || "").toUpperCase();
  const notFound = () => { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.setHeader("Cache-Control", "public, s-maxage=300"); return res.status(404).send(notFoundHtml(req.query.lang === "en")); };

  try {
    // ── Finnhub 키 없이도 되는 것들 (Yahoo/SEC) ──
    switch (type) {
      case "filings":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "잘못된 티커" });
        const filings = await getFilings(sym);
        if (!filings) { res.setHeader("Cache-Control", "no-store"); return res.status(503).json({ error: "SEC 공시 서버가 잠시 응답하지 않아요." }); }
        if (filings.length) edge(res, 1800, 3600);
        return res.status(200).json({ filings });
      case "candle":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커를 확인해 주세요." });
        { const candles = await getCandles(sym, resolution); if (candles && candles.length && !candles.raw) edge(res, 60, 60); return res.status(200).json({ candles }); }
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
      case "err": { // 화면 오류: POST는 한 건 세기, GET은 합계만. 종류까지 보려면 관리용 비밀값
        res.setHeader("Cache-Control", "no-store");
        const store = SNAP_URL && SNAP_TOK ? (c) => snapCmd(c, 1500) : null;
        if (req.method === "POST") {
          const site = String(req.headers["sec-fetch-site"] || "same-origin"), line = site === "same-origin" ? cleanErr(req.body) : null;
          if (line && memIncr("err:" + clientIp(req), 3600) <= 20) { if (store) await saveErr(line, store).catch(() => {}); else console.warn("[화면 오류] " + line); } // 한 사람이 한 시간에 20건까지(IP는 이 서버의 메모리에서만 쓰고 저장하지 않음)
          return res.status(204).end();
        }
        if (!store) return res.status(503).json({ error: "no store" });
        const day = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.day || "")) ? String(req.query.day) : errKey().slice(4), r = await readErr(day, store);
        return res.status(200).json(secretOk(req) ? r : { day: r.day, total: r.total, kinds: r.kinds });
      }
      case "aff_stats": { // curl -H "Authorization: Bearer $CRON_SECRET" "https://astroiron.com/api/finance?type=aff_stats&m=2027-01"
        res.setHeader("Cache-Control", "no-store");
        if (!secretOk(req)) return res.status(401).json({ error: "unauthorized" });
        if (!SNAP_URL || !SNAP_TOK) return res.status(503).json({ error: "no store" });
        const ym = /^\d{4}-\d{2}$/.test(String(req.query.m || "")) ? String(req.query.m) : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
        const pair = (arr) => { const o = {}; for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = +arr[i + 1]; return o; };
        const [byProg, byPage] = await Promise.all([snapCmd(["HGETALL", "aff:" + ym], 3000), snapCmd(["HGETALL", "affpg:" + ym], 3000)]);
        return res.status(200).json({ month: ym, clicks: pair(byProg), byPage: pair(byPage) });
      }
      case "go": { res.setHeader("Cache-Control", "no-store"); return res.redirect(302, await goTarget(req.query.q, req.query.lang === "en")); }
      case "watch_events": { // 캘린더용: 관심종목 실적(추정)·배당락일
        const list = String(req.query.symbols || "").toUpperCase().split(",").filter((x) => /^[A-Z0-9.]{1,6}$/.test(x)).slice(0, 40);
        // 공급자 예정일이 있으면 그 날짜, 없으면 지난 주기로 추정(실적 일정 화면과 같은 자료)
        const up = await stockNames().then(upcomingEarnList).catch(() => null), listed = {}; let failed = !up || up.partial ? 1 : 0; for (const x of up || []) if (!x.est) listed[x.t] = x.day;
        const out = await pooled(list, 8, async (s) => {
          const ev = await chartEvents(s).catch(() => null); if (!ev || ev.partial) failed++; if (!ev) return null;
          const today = etDayOf(Date.now()), d = { ev, next: listed[s] || null };
          return { s, ne: nextEarn(d), nd: nextDiv(d), divs: (ev.div || []).filter((x) => x.d > addDays(today, -400)) };
        });
        res.setHeader("Cache-Control", failed ? "public, s-maxage=60" : "public, s-maxage=21600, stale-while-revalidate=86400"); // 덜 받은 답은 오래 두지 않음
        return res.status(200).json({ items: out.filter(Boolean), failed: failed || undefined });
      }
      case "chart_events":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커를 확인해 주세요." });
        { const ev = await chartEvents(sym); res.setHeader("Cache-Control", ev.partial ? "public, s-maxage=300" : "public, s-maxage=21600, stale-while-revalidate=86400"); return res.status(200).json(ev); }
      case "big_moves": {
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커를 확인해 주세요." });
        const b = await bigMoves(sym), today = b.last && b.last.d === new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
        if (b.partial || b.few) edge(res, 120, 1800); else if (today) edge(res, 300, 600); else edge(res, 900, 1800); // 거래 당일은 값이 계속 바뀜
        return res.status(200).json(b);
      }
      case "sparkline":
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커를 확인해 주세요." });
        return res.status(200).json({ spark: (await getCandles(sym, "1M")).map((x) => x.c).slice(-20) });
      case "official_news":
        res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=1800");
        return res.status(200).json({ news: await officialNews(), license: "Public domain (U.S. Government / Federal Reserve Board). Source links included." });
      case "release_cal": {
        const ev = await releaseCalendar(); res.setHeader("Cache-Control", ev.partial ? "public, s-maxage=300" : "public, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).json({ events: ev, partial: ev.partial || undefined, world: worldCalendar(), source: "BLS · BEA release schedules, Federal Reserve FOMC calendar; ECB, Bank of England, Bank of Japan, Bank of Korea, NIFC (China LPR)" });
      }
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
        const { html, partial } = await stockPage(t, en);
        if (!html) return notFound();
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", partial ? "public, s-maxage=60, stale-while-revalidate=60" : "public, s-maxage=3600, stale-while-revalidate=86400"); // 시세·재무 일부를 못 받은 페이지는 1분만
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
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=${out.ttl >= 3600 ? 86400 : 60}`);
        return res.status(200).send(out.html);
      }
      case "monthly_page": {
        const en = req.query.lang === "en", dq = req.query.d ? String(req.query.d) : "";
        setSnapState("mem");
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
        setSnapState("mem");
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
        setSnapState("mem");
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
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=${out.ttl >= 3600 ? 86400 : 60}`);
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
      case "whatif_page": {
        const out = await whatIfPage(req.query.lang === "en");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", `public, s-maxage=${out.ttl}, stale-while-revalidate=${out.ttl >= 3600 ? 86400 : 60}`);
        return res.status(200).send(out.html);
      }
      case "whatif": { // '그때 샀다면' 계산기용 월별 가격
        const j = await whatIfJson();
        res.setHeader("Cache-Control", j.ok ? "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" : "no-store");
        return res.status(200).json(j);
      }
      case "daily_sitemap":
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, s-maxage=21600, stale-while-revalidate=86400");
        return res.status(200).send(dailySitemap());
      case "indexnow_cron": { // Vercel Cron 전용 (Authorization: Bearer CRON_SECRET)
        res.setHeader("Cache-Control", "no-store");
        if (!secretOk(req)) return res.status(401).json({ error: "unauthorized" });
        return res.status(200).json(await indexNowRun(req.query.dry === "1"));
      }
      case "weekly_sitemap":
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
        return res.status(200).send(weeklySitemap());
      case "keyword_news":
        return res.status(200).json({ news: await keywordNews(String(query || "SpaceX").trim().slice(0, 60)) });
      case "worldnews":
        { const w = await worldNews(country || "US"); res.setHeader("Cache-Control", !w.news.length ? "no-store" : w.partial ? "public, max-age=60, s-maxage=60" : "public, max-age=120, s-maxage=300, stale-while-revalidate=900"); return res.status(200).json({ news: w.news, country: String(country || "US").toUpperCase(), partial: w.partial || undefined }); }
      case "worldheat": {
        const h = await worldHeat();
        res.setHeader("Cache-Control", h.failed ? "public, max-age=60, s-maxage=60" : "public, max-age=300, s-maxage=480");
        return res.status(200).json(h);
      }
      case "earnings_cal": {
        const esyms = String(query || "").split(",").map((x) => x.trim().toUpperCase()).filter((x) => /^[A-Z0-9.]{1,6}$/.test(x)).slice(0, 25);
        const ef = /^\d{4}-\d{2}-\d{2}$/.test(from || "") ? from : "", et = /^\d{4}-\d{2}-\d{2}$/.test(to || "") ? to : "";
        const days = (Date.parse(et) - Date.parse(ef)) / 86400e3; // 화면은 한 달씩 물음
        if (!KEY || !esyms.length || !(days >= 0 && days <= 100)) return res.status(200).json({ earnings: [] });
        // 종목마다 묻지 않고 그 기간의 전체 일정을 한 번 받아 고름(실적 일정 화면과 같은 자료, 모두가 나눠 씀)
        let rows; try { rows = await earnCal(ef, et); } catch { return res.status(200).json({ earnings: [], failed: 1 }); }
        const eout = rows.filter((e) => e && esyms.includes(e.symbol)).map((e) => ({ ticker: e.symbol, date: e.date, hour: e.hour || "", epsEst: e.epsEstimate }));
        if (eout.length) edge(res, 1800, 3600);
        return res.status(200).json({ earnings: eout, failed: 0 });
      }
      case "watch_news": {
        const wsyms = String(query || "").split(",").map((x) => x.trim().toUpperCase()).filter((x) => /^[A-Z0-9.]{1,6}$/.test(x)).slice(0, 20);
        if (!KEY || !wsyms.length) return res.status(200).json({ news: [] });
        const wto = new Date().toISOString().slice(0, 10), wfrom = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
        const wall = []; let failed = 0;
        await Promise.all(wsyms.map(async (sm) => {
          try { const n = await fh(`/company-news?symbol=${sm}&from=${wfrom}&to=${wto}`); (n || []).slice(0, 6).forEach((x) => { if (x.headline && x.url) wall.push({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime, image: x.image || "", related: [sm], category: sm }); }); } catch { failed++; }
        }));
        wall.sort((a, b) => (b.datetime || 0) - (a.datetime || 0));
        const wseen = new Set(); const wout = [];
        for (const it of wall) { const k = (it.url || it.title || "").slice(0, 60); if (!k || wseen.has(k)) continue; wseen.add(k); wout.push(it); }
        if (wout.length) { if (failed) edge(res, 30, 30); else edge(res, 300, 600); }
        return res.status(200).json({ news: wout.slice(0, 50), failed: failed || undefined });
      }
      case "market_news": {
        let items = [], part = !KEY, source = "Finnhub"; // part: 일부 분류를 못 받았거나 다른 출처로 대신함
        if (KEY) {
          try {
            const cats = ["general", "forex", "merger"];
            const results = await Promise.all(cats.map((c) => fh(`/news?category=${c}`).catch(() => { part = true; return []; })));
            const merged = [].concat(...results.map((r) => r || []));
            items = merged.map((x) => ({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime, related: String(x.related || "").split(",").filter(Boolean).slice(0, 4), image: x.image || "" }));
          } catch { /* Yahoo 폴백 */ }
        }
        if (!items.length) {
          part = true; source = "Yahoo Finance";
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
        if (out.length) { if (part) edge(res, 20, 30); else edge(res, 60, 120); }
        return res.status(200).json({ news: out.slice(0, 60), source });
      }
      case "spacex_stats":
        return res.status(200).json(await spacexStats());
      case "search": {
        const sq = String(query || "").trim().slice(0, 40).toLowerCase(); // 같은 말은 같은 답을 나눠 쓰게 맞춤
        if (!sq) return res.status(200).json({ results: [] });
        // Finnhub 우선(키 있을 때) → Yahoo 폴백
        if (KEY) {
          try {
            const r = await fh(`/search?q=${encodeURIComponent(sq)}`);
            const OK = ["Common Stock", "ETP", "ETF", "ADR", "REIT", "Preferred Stock"];
            const seen = new Set();
            const results = (r.result || [])
              .filter((x) => x.symbol && !x.symbol.includes(".") && !x.symbol.includes(":") && /^[A-Z0-9-]{1,7}$/.test(x.symbol) && (!x.type || OK.includes(x.type)))
              .filter((x) => (seen.has(x.symbol) ? false : (seen.add(x.symbol), true)))
              .slice(0, 10).map((x) => ({ symbol: x.symbol, name: x.description }));
            if (results.length) { edge(res, 86400, 86400); return res.status(200).json({ results }); }
          } catch { /* Yahoo로 폴백 */ }
        }
        return res.status(200).json({ results: await yahooSearch(sq) });
      }
      case "quotes": { // 여러 종목 현재가를 한 번에(검색 추천·관심종목·알림). 최대 30개
        const qs = symList(req);
        if (!qs.length) return res.status(400).json({ error: "티커를 확인해 주세요." });
        const y = (s) => s.replace(".", "-"), sp = await yahooSpark(qs.map(y)), quotes = {};
        for (const s of qs) { const v = sp[y(s)]; if (v && v.price != null) quotes[s] = { price: v.price, changePercent: v.changePercent ?? null }; }
        if (Object.keys(quotes).length) edge(res, 30, 60);
        return res.status(200).json({ quotes });
      }
      case "quote": {
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커는 영문·숫자 1~6자로 입력해 주세요." });
        if (KEY) { try { let q = await fh(`/quote?symbol=${sym}`); if (q.c) { q = await checkedQuote(q, sym); edge(res, 10, 10); return res.status(200).json({ symbol: sym, price: q.c, change: q.d, changePercent: q.dp, high: q.h, low: q.l, open: q.o, prevClose: q.pc, t: q.t ? nyClock.regT(q.t * 1000) : null }); } } catch { /* fallback */ } }
        const y = await yahooQuote(sym);
        if (y && y.price != null) edge(res, 10, 10);
        if (y) return res.status(200).json({ symbol: sym, price: y.price, change: y.change, changePercent: y.changePercent, high: y.high, low: y.low, open: y.open, prevClose: y.prevClose, t: y.t });
        return res.status(200).json({ symbol: sym, price: null });
      }
      case "ext": { // 프리마켓·애프터마켓의 마지막 거래가. 그 시간대가 아니면 price null. symbols=A,B,…이면 {ext: {종목: 값}}(값이 있는 종목만)
        if (req.query.symbols) { const x = await extQuotes(symList(req)); edge(res, 15, 30); return res.status(200).json({ ext: x }); }
        if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커는 영문·숫자 1~6자로 입력해 주세요." });
        const x = await extQuote(sym); edge(res, 15, 30);
        return res.status(200).json(x ? { symbol: sym, ...x } : { symbol: sym, price: null });
      }
      case "profile": {
        if (KEY) { try { const [p, fund, y0] = await Promise.all([fh(`/stock/profile2?symbol=${sym}`), fundFor(sym), yahooQuote(sym).catch(() => null)]), v = valuation(fund, y0?.price);
          if (p && p.name && v?.cap) { p.marketCapitalization = v.cap / 1e6; return res.status(200).json(p); }
          if (p && p.name) { if (p.currency && p.currency !== "USD" && typeof p.marketCapitalization === "number") { const [fx, yq] = await Promise.all([fxToUsd(p.currency).catch(() => null), yahooQuote(sym).catch(() => null)]); p.marketCapitalizationLocal = p.marketCapitalization; p.marketCapitalization = adrCapUsd(p.marketCapitalization, fx, p.shareOutstanding, yq && yq.price); } return res.status(200).json(p); } } catch { /* fallback */ } }
        const y = await yahooQuote(sym);
        return res.status(200).json({ name: y?.name || sym, finnhubIndustry: "", marketCapitalization: null, country: "US" });
      }
      case "indices": { const indices = await heatList(IDX); if (most(indices, "price")) edge(res, 10, 20); return res.status(200).json({ indices }); }
      case "movers": { const rows = await heatList(MOVERS); rows.sort((a, b) => (b.changePercent ?? -999) - (a.changePercent ?? -999)); if (most(rows, "changePercent")) edge(res, 30, 60); return res.status(200).json({ movers: rows }); }
      case "ranking": {
        const rows = await popularRanking(); // 당일 거래량 순
        if (most(rows, "changePercent")) edge(res, 30, 60);
        return res.status(200).json({ ranking: rows, source: "Yahoo Finance", sortBy: "volume", count: rows.length });
      }
      case "sectors": { const rows = await heatList(SECTORS); rows.sort((a, b) => (b.changePercent ?? -999) - (a.changePercent ?? -999)); if (most(rows, "changePercent")) edge(res, 30, 60); return res.status(200).json({ sectors: rows }); }
      case "breadth": { const b = await breadth(); if (!b) return res.status(503).json({ error: "상승·하락 종목 수를 불러오지 못했어요." }); edge(res, 60, 120); return res.status(200).json(b); }
      case "crypto": {
        const sparks = await yahooSpark(CRYPTO.map((x) => x[0]));
        if (CRYPTO.every((x) => sparks[x[0]]?.price != null)) edge(res, 10, 20);
        return res.status(200).json({ crypto: CRYPTO.map(([s, name, tk]) => ({ name, symbol: tk, price: sparks[s]?.price ?? null, changePercent: sparks[s]?.changePercent ?? null, spark: sparks[s]?.spark || [] })) });
      }
      case "fx": {
        const y = await yahooQuote("KRW=X");
        if (y && y.price != null) edge(res, 60, 120);
        return res.status(200).json({ usdkrw: y?.price ?? null, usdkrwChg: y?.changePercent ?? null, t: y?.t ?? null }); // t = 그 환율의 시각(가끔 몇 시간씩 멈춤)
      }
    }

    // ── 여기부터는 Finnhub 전용 (뉴스·재무·투자의견·실적·피어) ──
    if (!KEY) return res.status(503).json({ error: "이 데이터는 FINNHUB_API_KEY 등록 후 표시됩니다. (시세·차트·검색·대시보드는 키 없이도 작동)", noKey: true });
    if (!/^[A-Z0-9.]{1,6}$/.test(sym)) return res.status(400).json({ error: "티커는 영문·숫자 1~6자로 입력해 주세요." });

    switch (type) {
      case "news": {
        const to = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
        const n = await fh(`/company-news?symbol=${sym}&from=${from}&to=${to}`);
        if (n && n.length) edge(res, 300, 600);
        return res.status(200).json({ news: (n || []).slice(0, 10).map((x) => ({ title: x.headline, source: x.source, url: x.url, datetime: x.datetime, image: x.image || "" })) });
      }
      case "day_news": { // 그날(직전 마감~그날 마감) 나온 회사 뉴스
        const d = String(req.query.d || ""); if (d !== "last" && !/^20\d\d-\d\d-\d\d$/.test(d)) return res.status(400).json({ error: "날짜를 확인해 주세요." });
        const x = await dayNews(sym, d); if (!x) return res.status(404).json({ error: "거래일이 아니거나 1년보다 오래된 날짜예요." });
        edge(res, x.old && d !== "last" ? 86400 : 300, 600); return res.status(200).json(x);
      }
      case "financials": {
        const [f, dh, lc, fund] = await Promise.all([fh(`/stock/metric?symbol=${sym}&metric=all`), divHist(sym).catch(() => null), listCurrency(sym).catch(() => null), fundFor(sym)]); const m = f.metric || {}, y1 = dh && divTtm(dh.divs, dh.price);
        const cur = lc?.cur || "USD", rg = await usdRange(sym, m, cur, dh?.price), v = valuation(fund, dh?.price); // PER·EPS는 종목 페이지와 같은 정의(api/_metrics.js). 못 받으면 Finnhub 값(해외 기업의 Finnhub PER은 본국 주가 기준이라 뺌)
        const eps = v?.etf ? null : v?.eps ?? m.epsTTM, epsCur = v?.eps != null ? "USD" : cur;
        if (Object.keys(m).length && dh && v && lc && !lc.err && (cur === "USD" || rg.hi)) edge(res, 3600, 3600); // 배당 이력·통화를 못 받은 답은 저장하지 않음
        return res.status(200).json({ metrics: { per: v ? v.per : cur === "USD" ? m.peTTM : null, pbr: m.pbQuarterly, roe: m.roeTTM, eps, epsCurrency: epsCur, epsUsShare: cur !== "USD" && epsCur === "USD", etf: !!v?.etf,
          revenueGrowth: m.revenueGrowthTTMYoy, margin: m.netProfitMarginTTM, high52: rg.hi, low52: rg.lo,
          beta: m.beta, dividendYield: y1?.yld, dividendPerShare: y1?.ttm, payoutRatio: m.payoutRatioTTM, dividendGrowth: m.dividendGrowthRate5Y } });
      }
      case "recommend": {
        const r = await fh(`/stock/recommendation?symbol=${sym}`);
        if (r && r.length) edge(res, 3600, 3600);
        return res.status(200).json({ recommend: (r || []).slice(0, 4).map((x) => ({ period: x.period, strongBuy: x.strongBuy, buy: x.buy, hold: x.hold, sell: x.sell, strongSell: x.strongSell })) });
      }
      case "earnings": {
        const e = await fh(`/stock/earnings?symbol=${sym}`);
        if (e && e.length) edge(res, 1800, 3600);
        return res.status(200).json({ earnings: (e || []).slice(0, 6).map((x) => ({ period: x.period, quarter: x.quarter, year: x.year, actual: x.actual, estimate: x.estimate, surprise: x.surprise, surprisePercent: x.surprisePercent })) });
      }
      case "peers": { const p = (await fh(`/stock/peers?symbol=${sym}`)) || []; if (p.length) edge(res, 86400, 86400); return res.status(200).json({ peers: p.slice(0, 6) }); }
      default: return res.status(400).json({ error: "지원하지 않는 데이터 유형입니다." });
    }
  } catch (e) { if (process.env.DEBUG_FIN) console.error(e);
    const c = e && e.code, late = e && /^(Timeout|Abort)Error$/.test(e.name); // 시간 초과 예외의 code(20·23)는 응답 번호가 아님
    return res.status(late ? 504 : Number.isInteger(c) && c >= 400 && c <= 599 ? c : 500).json({ error: (e && e.msg) || "금융 데이터를 불러오지 못했어요." });
  }
}
