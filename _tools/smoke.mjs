// ASTRO IRON 스모크 테스트 — 배포 전후에 돌려 회귀를 잡는다. 추가 설치 없음(Node 22+ 기본 fetch·WebSocket, 이 PC의 Chrome).
//
//   node _tools/smoke.mjs                      운영(https://astroiron.com) HTTP 점검
//   node _tools/smoke.mjs --browser            + 실제 Chrome(헤드리스)으로 375px·1440px 화면 점검
//   node _tools/smoke.mjs --base http://localhost:5174 --sample 0
//
// 지키는 것
//  - 알림 발송 주소(/api/push-daily, /api/push-earnings)는 절대 부르지 않는다.
//  - 외부 시세 API 한도(Finnhub 분당 60회)를 넘지 않도록 요청을 순서대로, 간격을 두고 보낸다.
//  - 상태를 바꾸는 요청(결제·코드 입력·글쓰기)은 보내지 않는다.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const BASE = String(opt("--base", "https://astroiron.com")).replace(/\/$/, "");
const SAMPLE = +opt("--sample", 15);
const BROWSER = argv.includes("--browser");
const GAP = 250; // 요청 사이 간격(ms)

const results = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function record(group, name, ok, detail = "", warn = false) { results.push({ group, name, ok, warn, detail }); }
async function get(path, init = {}) {
  await sleep(GAP);
  const t0 = Date.now();
  const r = await fetch(BASE + path, { redirect: "manual", headers: { "User-Agent": "astroiron-smoke" }, ...init });
  const ms = Date.now() - t0;
  const ct = r.headers.get("content-type") || "";
  const body = r.status === 200 || r.status === 404 || r.status === 401 ? await r.text() : "";
  return { r, ms, ct, body };
}
const visibleText = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");

// ── 1. 페이지 ──
const PAGES = [
  "/", "/en/", "/stocks/", "/stocks/nvda.html", "/en/stocks/aapl.html", "/earnings/aapl",
  "/calendar", "/earnings", "/weekly", "/daily", "/screener", "/etf", "/compare", "/dividends",
  "/52-week-highs", "/market-hours", "/exchange", "/tour.html", "/blog/", "/about.html",
  "/contact.html", "/advertise.html", "/en/advertise.html", "/privacy.html", "/terms.html",
];
async function checkPage(p) {
  let x; try { x = await get(p); } catch (e) { return record("페이지", p, false, "요청 실패: " + e.message); }
  if (x.r.status === 503) { await sleep(65000); x = await get(p); } // 외부 데이터 한도로 인한 일시 503이면 1분 뒤 한 번 더
  const h = x.body, problems = [];
  if (x.r.status !== 200) problems.push("상태 " + x.r.status);
  if (!/text\/html/.test(x.ct)) problems.push("content-type " + x.ct);
  if (h) {
    if (!/<title>[^<]{3,}<\/title>/.test(h)) problems.push("title 없음");
    if (!/<html[^>]*\blang="(ko|en)"/.test(h)) problems.push("lang 없음");
    if (!/<link rel="canonical" href="https:\/\/astroiron\.com\//.test(h)) problems.push("canonical 없음");
    if (h.length < 2000) problems.push("본문이 너무 짧음(" + h.length + "B)");
    const bad = visibleText(h).match(/\b(undefined|NaN|\[object Object\])\b/);
    if (bad) problems.push("화면에 '" + bad[1] + "' 노출");
  }
  record("페이지", p, !problems.length, problems.join(", ") || x.ms + "ms");
}

// ── 2. API(읽기 전용) ──
async function checkJson(name, path, test) {
  try {
    const x = await get(path); let j = null; try { j = JSON.parse(x.body); } catch {}
    const why = x.r.status !== 200 ? "상태 " + x.r.status : !j ? "JSON 아님" : test(j);
    record("API", name, !why, why || x.ms + "ms");
  } catch (e) { record("API", name, false, e.message); }
}

// ── 3. 보안·설정 기대값 ──
async function expectStatus(name, path, want, init, locTest) {
  try {
    const x = await get(path, init); const loc = x.r.headers.get("location") || "";
    const ok = x.r.status === want && (!locTest || locTest(loc));
    record("보안·설정", name, ok, "상태 " + x.r.status + (loc ? " → " + loc : ""));
  } catch (e) { record("보안·설정", name, false, e.message); }
}

async function httpChecks() {
  for (const p of PAGES) await checkPage(p);
  { const x = await get("/this-page-does-not-exist-smoke"); record("페이지", "없는 주소는 404", x.r.status === 404, "상태 " + x.r.status); }

  await checkJson("지수(indices)", "/api/finance?type=indices", (j) => (Array.isArray(j.indices) && j.indices.length >= 4 && j.indices.every((i) => typeof i.price === "number") ? "" : "지수 4개·가격 숫자 아님"));
  await checkJson("검색 목록(search_index)", "/api/finance?type=search_index", (j) => (Array.isArray(j.items) && j.items.length >= 200 && j.items.every((x) => Array.isArray(x) && x.length >= 3 && x[0]) ? "" : "종목 수 부족 또는 형식 오류: " + (j.items || []).length));
  await checkJson("SPY 5분봉(candle)", "/api/finance?type=candle&symbol=SPY&resolution=5m", (j) => (Array.isArray(j.candles) && j.candles.length > 10 && j.candles.every((c) => c.c > 0) ? "" : "봉 데이터 부족"));
  await checkJson("세계 지도 밝기(worldheat)", "/api/finance?type=worldheat", (j) => { const v = Object.values(j.counts || {}); return v.length >= 10 && new Set(v).size > 1 ? "" : "나라 수 부족 또는 값이 모두 같음(밝기 차이 없음)"; });
  await checkJson("미 국채 금리(macro)", "/api/macro?group=treasury", (j) => (Array.isArray(j.items) && j.items.length && j.items.every((i) => typeof i.latest === "number") ? "" : "금리 값 없음"));

  await expectStatus("삭제한 유료 AI 주소(/api/analyze)는 404", "/api/analyze", 404, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  await expectStatus("미등록 제휴 이동(/out/…)은 홈으로", "/out/smoke-unknown", 302, undefined, (l) => /\/$/.test(l));
  await expectStatus("제휴 집계 조회는 인증 필요", "/api/finance?type=aff_stats", 401);
  await expectStatus("IndexNow Cron은 외부 호출 거부", "/cron/indexnow", 401);
  try {
    const x = await get("/"); const H = (k) => x.r.headers.get(k) || "";
    const miss = ["strict-transport-security", "content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy"].filter((k) => !H(k));
    record("보안·설정", "보안 헤더", !miss.length, miss.length ? "없음: " + miss.join(", ") : "5종 있음");
    // 홈이 참조하는 버전 붙은 자산이 모두 열리는지
    const refs = [...new Set([...x.body.matchAll(/(?:src|href)="(\/[^"?]+\?v=[a-z0-9]+)"/g)].map((m) => m[1]))];
    for (const a of refs) { const y = await get(a); record("자산", a, y.r.status === 200, "상태 " + y.r.status); }
    if (!refs.length) record("자산", "버전 붙은 JS·CSS", false, "홈에서 찾지 못함");
  } catch (e) { record("보안·설정", "보안 헤더", false, e.message); }
  { const x = await get("/robots.txt"); record("보안·설정", "robots.txt에 /out/ 제외", /Disallow: \/out\//.test(x.body), ""); }
  { const x = await get("/ads.txt"); record("보안·설정", "ads.txt 게시자 ID", /pub-\d{10,}/.test(x.body), ""); }

  // ── 4. 사이트맵 표본 ──
  try {
    const x = await get("/sitemap.xml");
    const urls = [...x.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    record("사이트맵", "주소 수", urls.length >= 500, urls.length + "개");
    const pick = urls.sort(() => Math.random() - 0.5).slice(0, SAMPLE);
    for (const u of pick) {
      const p = u.replace(/^https:\/\/astroiron\.com/, "");
      let y = await get(p); if (y.r.status === 503) { await sleep(65000); y = await get(p); }
      record("사이트맵", p, y.r.status === 200, "상태 " + y.r.status);
    }
  } catch (e) { record("사이트맵", "sitemap.xml", false, e.message); }
}

// ── 5. 실제 브라우저(Chrome 헤드리스, CDP 직접 제어) ──
const CHROME = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
const B_PAGES = ["/", "/en/", "/#map", "/stocks/nvda.html", "/calendar", "/tour.html", "/advertise.html"];
const THIRD = /googlesyndication|doubleclick|google-analytics|googletagmanager|adtrafficquality|fundingchoices|gstatic/;

function cdpConnect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url); let id = 0; const pend = new Map(), subs = [];
    ws.onerror = () => reject(new Error("CDP 연결 실패"));
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else subs.forEach((f) => f(m)); };
    ws.onopen = () => resolve({
      send: (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); }),
      on: (f) => subs.push(f), close: () => ws.close(),
    });
  });
}
async function browserChecks() {
  if (!CHROME) return record("브라우저", "Chrome", false, "Chrome을 찾지 못함(CHROME_PATH 환경변수로 지정)");
  const port = 9339 + Math.floor(Math.random() * 400), prof = mkdtempSync(join(tmpdir(), "ai-smoke-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio", "about:blank"], { stdio: "ignore" });
  try {
    let ver = null; for (let i = 0; i < 40 && !ver; i++) { await sleep(250); try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch {} }
    if (!ver) return record("브라우저", "Chrome 시작", false, "디버깅 포트 응답 없음");
    for (const width of [375, 1440]) for (const p of B_PAGES) {
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
      const c = await cdpConnect(t.webSocketDebuggerUrl);
      const errs = [], bad = [], warn = [];
      c.on((m) => {
        if (m.method === "Runtime.exceptionThrown") errs.push("예외: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0].slice(0, 140));
        if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push("console.error: " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 140));
        if (m.method === "Network.responseReceived" && m.params.response.status >= 400) {
          const u = m.params.response.url; (THIRD.test(u) ? warn : bad).push(m.params.response.status + " " + u.slice(0, 110));
        }
      });
      await c.send("Runtime.enable"); await c.send("Network.enable"); await c.send("Page.enable");
      await c.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      const loaded = new Promise((r) => c.on((m) => m.method === "Page.loadEventFired" && r()));
      await c.send("Page.navigate", { url: BASE + p });
      await Promise.race([loaded, sleep(20000)]); await sleep(4500);
      const { result } = await c.send("Runtime.evaluate", { returnByValue: true, awaitPromise: true, expression: `(async()=>{
        const W=document.documentElement.clientWidth, sW=document.documentElement.scrollWidth;
        const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.right>W+2&&s.position!=='fixed'&&!e.closest('[style*="overflow"],.tick,.ticker,[class*="scroll"],[class*="marquee"]')}).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,30));
        const broken=[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.src).map(i=>i.src.slice(0,100));
        let sw=null; if(location.pathname==='/'&&'serviceWorker' in navigator){await new Promise(r=>setTimeout(r,1500)); sw=(await navigator.serviceWorker.getRegistrations()).length}
        const h1=document.querySelectorAll('h1').length;
        return {W,sW,over,broken,sw,h1,title:document.title};
      })()` });
      const v = result.value || {}, problems = [];
      if (v.sW > v.W + 1) problems.push(`가로 넘침 ${v.sW}>${v.W} ${(v.over || []).join(" ")}`);
      if ((v.broken || []).length) problems.push("깨진 이미지 " + v.broken.join(", "));
      if (errs.length) problems.push(...errs.slice(0, 3));
      if (bad.length) problems.push(...bad.slice(0, 3).map((b) => "응답 " + b));
      if (v.h1 === 0) problems.push("h1 없음");
      record("브라우저", `${width}px ${p}`, !problems.length, problems.join(" | ") || (v.title || "").slice(0, 40) + (v.sw != null ? ` · 서비스워커 ${v.sw}개` : ""));
      if (warn.length) record("브라우저", `${width}px ${p} 외부 스크립트`, true, warn.length + "건 4xx(광고·분석, 참고용)", true);
      c.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => {});
    }
  } finally { proc.kill(); await sleep(500); try { rmSync(prof, { recursive: true, force: true }); } catch {} }
}

// ── 실행 ──
console.log(`ASTRO IRON 스모크 테스트 · ${BASE} · ${new Date().toISOString()}`);
await httpChecks();
if (BROWSER) await browserChecks();
let fail = 0, lastGroup = "";
for (const x of results) {
  if (x.group !== lastGroup) { console.log("\n[" + x.group + "]"); lastGroup = x.group; }
  console.log(`  ${x.warn ? "△" : x.ok ? "✓" : "✗"} ${x.name}${x.detail ? "  — " + x.detail : ""}`);
  if (!x.ok) fail++;
}
console.log(`\n결과: ${results.length - fail}/${results.length} 통과${fail ? ` · 실패 ${fail}` : ""}`);
process.exit(fail ? 1 : 0);
