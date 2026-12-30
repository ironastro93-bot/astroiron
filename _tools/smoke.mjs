// ASTRO IRON 스모크 테스트 — 배포 전후에 돌려 회귀를 잡는다. 추가 설치 없음(Node 22+ 기본 fetch·WebSocket, 이 PC의 Chrome).
//
//   node _tools/smoke.mjs                      운영(https://astroiron.com) HTTP 점검
//   node _tools/smoke.mjs --browser            + 실제 Chrome(헤드리스)으로 375px·1440px 화면 점검
//   node _tools/smoke.mjs --flows              + 관심종목·알림·포트폴리오·모의투자 실제 조작(한·영, 새 프로필, 로그인 없음)
//   node _tools/smoke.mjs --no-http --flows    기능 흐름만
//   node _tools/smoke.mjs --no-http --flows --lang ko   한 언어만(en과 동시에 돌리면 절반 시간). --part 1/2 · 2/2로 더 나눌 수 있음
//   node _tools/smoke.mjs --no-http --flows --only 뒤로가기   이름에 그 글이 있는 흐름만
//   node _tools/smoke.mjs --base http://localhost:5174 --sample 0
//
// 지키는 것
//  - 알림 발송 주소(/api/push-daily, /api/push-earnings)는 절대 부르지 않는다.
//  - 외부 시세 API 한도(Finnhub 분당 60회)를 넘지 않도록 요청을 순서대로, 간격을 두고 보낸다.
//  - 상태를 바꾸는 요청(결제·코드 입력·글쓰기)은 보내지 않는다.
//  - AI를 부르지 않고(바로 가짜 답), 광고·통계 코드도 불러오지 않는다(quiet). 한국어 뉴스 화면은 열기만 해도 제목 번역을 AI에 맡긴다.
import { spawn } from "node:child_process";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const BASE = String(opt("--base", "https://astroiron.com")).replace(/\/$/, "");
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE);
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
  "/52-week-highs", "/what-if", "/en/what-if", "/market-hours", "/exchange", "/tax-calculator", "/en/tax-calculator", "/tour.html", "/blog/", "/about.html",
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
    for (const a of refs) { const y = await get(a), age = +((y.r.headers.get("cache-control") || "").match(/max-age=(\d+)/) || [])[1] || 0;
      // 배포가 바뀌는 순간 옛 파일을 받은 브라우저가 오래 붙들지 않도록 JS·CSS 저장 기간은 하루 이하
      const long = /\.(js|css)\?/.test(a) && age > 86400; record("자산", a, y.r.status === 200 && !long, "상태 " + y.r.status + (long ? " · 저장 기간이 너무 김(" + age + "초)" : "")); }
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
const NOPE = /\/no-such-page/, B_PAGES = ["/", "/en/", "/#map", "/stocks/nvda.html", "/calendar", "/tour.html", "/advertise.html", "/no-such-page", "/en/no-such-page"];
const THIRD = /googlesyndication|doubleclick|google-analytics|googletagmanager|adtrafficquality|fundingchoices|gstatic/;

// 시험 방문이 운영의 AI 무료 횟수·성공 기록, 광고, 방문 통계에 섞이지 않게. AI를 쓰지 않는 요청(규칙으로 계산한 지표, 저장된 답)은 그대로 보냄
const NO_ADS = ["*googlesyndication*", "*doubleclick*", "*google-analytics*", "*googletagmanager*", "*coupa.ng*", "*coupang*"];
const NO_AI = Buffer.from(JSON.stringify({ aiUnavailable: true, error: "시험 중에는 AI를 부르지 않아요." })).toString("base64");
async function quiet(c) {
  c.on(async (m) => {
    if (m.method !== "Fetch.requestPaused") return;
    if (c.held && m.params.request.url.includes("/js/app-")) await c.held; // 앱 파일이 늦게 오는 상황을 만들 때
    const { requestId, request: q } = m.params, asks = q.method === "POST" && !/"(dataOnly|cacheOnly)":true/.test(q.postData || "");
    c.send(asks ? "Fetch.fulfillRequest" : "Fetch.continueRequest", asks ? { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: NO_AI } : { requestId }).catch(() => {});
  });
  await c.send("Network.enable"); await c.send("Network.setBlockedURLs", { urls: NO_ADS }); await c.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/ai*" }, { urlPattern: "*/js/app-*" }] });
}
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
// 포트를 무작위로 고르면 동시에 도는 다른 검사의 브라우저에 붙어 데이터가 섞일 수 있음 → Chrome이 자기 프로필 폴더에 적어 둔 번호만 씀
async function ownPort(prof) {
  for (let i = 0; i < 80; i++) { await sleep(250); try { const p = +readFileSync(join(prof, "DevToolsActivePort"), "utf8").split("\n")[0]; if (p && (await fetch(`http://127.0.0.1:${p}/json/version`)).ok) return p; } catch {} }
  return null;
}
async function browserChecks() {
  if (!CHROME) return record("브라우저", "Chrome", false, "Chrome을 찾지 못함(CHROME_PATH 환경변수로 지정)");
  const prof = mkdtempSync(join(tmpdir(), "ai-smoke-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio", "about:blank"], { stdio: "ignore" });
  try {
    const port = await ownPort(prof), ver = port;
    if (!ver) return record("브라우저", "Chrome 시작", false, "디버깅 포트 응답 없음");
    const [pi, pn] = opt("--part", "1/1").split("/").map(Number); let n = 0;
    for (const width of [375, 1440]) for (const p of B_PAGES) {
      if (n++ % pn !== pi - 1) continue; // --part 1/2: 나눠서 동시에 돌릴 때
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
      const c = await cdpConnect(t.webSocketDebuggerUrl);
      const errs = [], bad = [], warn = [];
      c.on((m) => {
        if (m.method === "Runtime.exceptionThrown") errs.push("예외: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0].slice(0, 140));
        if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push("console.error: " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 140));
        if (m.method === "Network.responseReceived" && m.params.response.status >= 400) {
          const u = m.params.response.url; if (NOPE.test(u)) return; (THIRD.test(u) ? warn : bad).push(m.params.response.status + " " + u.slice(0, 110));
        }
      });
      await c.send("Runtime.enable"); await quiet(c); await c.send("Page.enable");
      await c.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      const loaded = new Promise((r) => c.on((m) => m.method === "Page.loadEventFired" && r()));
      const went = await c.send("Page.navigate", { url: BASE + p });
      await Promise.race([loaded, sleep(20000)]); await sleep(4500);
      const { result } = await c.send("Runtime.evaluate", { returnByValue: true, awaitPromise: true, expression: `(async()=>{
        const W=document.documentElement.clientWidth, sW=document.documentElement.scrollWidth;
        const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.right>W+2&&s.position!=='fixed'&&!e.closest('[style*="overflow"],.tick,.ticker,[class*="scroll"],[class*="marquee"]')}).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,30));
        const broken=[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.src).map(i=>i.src.slice(0,100));
        let sw=null; if(location.pathname==='/'&&'serviceWorker' in navigator){await new Promise(r=>setTimeout(r,1500)); sw=(await navigator.serviceWorker.getRegistrations()).length}
        const h1=document.querySelectorAll('h1').length;
        const bar=['.sh','.sf'].map(s=>document.querySelector(s)).filter(e=>e&&Math.abs(e.offsetWidth-W)>1).map(e=>e.className+' '+e.offsetWidth+'px');
        return {W,sW,over,broken,sw,h1,bar,lang:document.documentElement.lang,path:location.pathname,title:document.title};
      })()` });
      const v = result.value || {}, problems = [];
      if (went.errorText) problems.push("접속 실패 " + went.errorText); // 오류 페이지를 정상으로 세지 않게
      if (v.sW > v.W + 1) problems.push(`가로 넘침 ${v.sW}>${v.W} ${(v.over || []).join(" ")}`);
      if ((v.broken || []).length) problems.push("깨진 이미지 " + v.broken.join(", "));
      if (errs.length) problems.push(...errs.slice(0, 3));
      if (bad.length) problems.push(...bad.slice(0, 3).map((b) => "응답 " + b));
      if (v.h1 === 0) problems.push("h1 없음");
      if ((v.bar || []).length) problems.push("상단·하단이 화면 폭과 다름: " + v.bar.join(", ")); // 틀이 가로로 나란히 놓이면(2026-12 없는 주소 화면)
      if (NOPE.test(p) && (v.lang !== (p.startsWith("/en") ? "en" : "ko") || v.path !== p)) problems.push("없는 주소의 안내가 다른 언어이거나 주소가 바뀜: " + v.lang + " " + v.path);
      record("브라우저", `${width}px ${p}`, !problems.length, problems.join(" | ") || (v.title || "").slice(0, 40) + (v.sw != null ? ` · 서비스워커 ${v.sw}개` : ""));
      if (warn.length) record("브라우저", `${width}px ${p} 외부 스크립트`, true, warn.length + "건 4xx(광고·분석, 참고용)", true);
      c.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => {});
    }
  } finally { proc.kill(); await sleep(500); try { rmSync(prof, { recursive: true, force: true }); } catch {} }
}

// ── 6. 기능 흐름(--flows): 로그인 없이 쓰는 관심종목·알림·포트폴리오·모의투자. 새 프로필이라 실제 계정·데이터와 무관 ──
async function flowChecks() {
  if (!CHROME) return record("기능", "Chrome", false, "Chrome을 찾지 못함");
  const prof = mkdtempSync(join(tmpdir(), "ai-flow-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio", "about:blank"], { stdio: "ignore" });
  try {
    const port = await ownPort(prof), ver = port;
    if (!ver) return record("기능", "Chrome 시작", false, "디버깅 포트 응답 없음");
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const c = await cdpConnect(t.webSocketDebuggerUrl); const errs = [];
    c.on((m) => { if (m.method === "Runtime.exceptionThrown") errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0].slice(0, 120)); });
    await c.send("Runtime.enable"); await quiet(c); await c.send("Page.enable");
    await c.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const ev = async (expression) => { const r = await c.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]); return r.result.value; };
    // 같은 문서에서 #만 바뀌면 불러오기 신호가 오지 않으므로 기다리지 않음
    const nav = async (path) => { const same = path.includes("#") && String(await ev("location.href").catch(() => "")).split("#")[0] === BASE + path.split("#")[0]; const l = new Promise((r) => c.on((m) => m.method === "Page.loadEventFired" && r())); await c.send("Page.navigate", { url: BASE + path }); if (!same) await Promise.race([l, sleep(20000)]); await sleep(1200); };
    const waitFor = async (expr, ms = 20000) => { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await ev(expr); if (v) return v; } catch {} await sleep(400); } return null; };
    const LS = (k) => ev(`JSON.parse(localStorage.getItem(${JSON.stringify(k)})||"null")`);
    const setIn = (id, v) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return 1})()`);
    // 실제 마우스로 누름: 그 자리를 다른 것이 가리고 있으면 이유를 돌려줌(정상은 빈 글)
    const click = async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await c.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(350); };
    const tap = async (sel) => {
      let p, was = ""; // 창이 올라오는 중이면 멈출 때까지 기다림
      for (let i = 0; i < 15; i++) {
        p = await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.getClientRects().length);if(!e)return null;e.scrollIntoView({block:"nearest",behavior:"instant"});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return [x,y,e.contains(t),t?t.id||t.className||t.tagName:"화면 밖"]})()`);
        const now = p ? Math.round(p[0]) + "," + Math.round(p[1]) : ""; if (p && p[2] && now === was) { await click(p[0], p[1]); return ""; } was = now; await sleep(200);
      }
      return sel + (p ? " 단추를 누를 수 없음(그 자리: " + p[3] + ")" : " 단추가 없음");
    };
    const key = async (k, code, text) => { for (const type of [text ? "keyDown" : "rawKeyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, ...(type === "keyDown" ? { text } : {}) }); await sleep(200); };
    const slowApi = (ms) => ev(`window._fin=window._fin||finApi;window.finApi=(...x)=>new Promise(r=>setTimeout(r,${ms})).then(()=>_fin(...x));1`); // 서버 자료가 늦게 올 때
    const clickOn = (prefix) => ev(`(()=>{const e=[...document.querySelectorAll("[onclick]")].find(x=>x.getAttribute("onclick").startsWith(${JSON.stringify(prefix)}));if(!e)return false;e.click();return true})()`);
    const appText = () => ev(`(document.getElementById("app")||document.body).innerText`);
    const quote = (s) => ev(`fetch("/api/finance?type=quote&symbol=${s}").then(r=>r.json()).then(j=>j.price)`);
    const BAD = /\bNaN\b|undefined|\[object Object\]/;
    const [pi, pn] = opt("--part", "1/1").split("/").map(Number); let fi = 0; // --part 1/2: 나눠서 동시에 돌릴 때
    async function flow(name, fn) {
      if (argv.includes("--only") ? !opt("--only").split("|").some((s) => name.includes(s)) : fi++ % pn !== pi - 1) return; // --only "글|글": 이름에 그 글이 있는 흐름만
      errs.length = 0; let why = "";
      try { why = (await fn()) || ""; } catch (e) { why = "실행 오류: " + e.message; }
      if (!why && errs.length) why = "스크립트 예외: " + errs.slice(0, 2).join(" | ");
      record("기능", name, !why, why || "정상");
    }
    const num = (s) => +String(s).replace(/[^0-9.-]/g, "");

    const only = argv.includes("--lang") ? argv[argv.indexOf("--lang") + 1] : ""; // --lang ko|en: 두 언어를 나눠 동시에 돌릴 때
    for (const [lang, pre] of [["한국어", ""], ["영어", "/en"]].filter((x) => !only || (only === "en") === !!x[1])) {
      await nav(pre + "/");
      await ev(`localStorage.clear()`);
      await flow(`${lang} 관심종목 추가·표시·삭제(NVDA)`, async () => {
        await nav(pre + "/stock/NVDA");
        if (!(await waitFor(`!!document.querySelector(".sd-actions .sbtn")`))) return "종목 화면의 관심 버튼이 안 보임";
        await clickOn("toggleWatch('NVDA'"); await sleep(400);
        if (!((await LS("watchlist")) || []).some((x) => x.ticker === "NVDA")) return "눌러도 저장되지 않음";
        await nav(pre + "/#watchlist");
        const txt = await waitFor(`(()=>{const t=document.getElementById("app").innerText;return /NVDA/.test(t)&&/\\$\\s?[0-9]/.test(t)?t:""})()`);
        if (!txt) return "관심종목 화면에 NVDA·가격이 안 나옴";
        const un = await ev(`(()=>{const e=document.getElementById("wq_NVDA");paintWatchCell("NVDA",{price:1.5,changePercent:null});const a=e.innerText;paintWatchCell("NVDA",{price:1.5,changePercent:-2});const b=e.innerText;paintWatchCell("NVDA",{price:1.5,changePercent:-.004});const c=e.innerText;e.innerHTML="";paintWatchCell("NVDA",null);return [a,b,c,e.innerText].map(x=>x.replace(/\\s+/g," ").trim()).join("|")})()`);
        if (un !== "$1.50 —|$1.50 ▼ 2.00%|$1.50 0.00%|—") return "등락률을 모르면 0%가 아니라 —로, 0.00%는 화살표 없이, 숫자는 소수 두 자리로 적어야 함: " + un;
        // 프리마켓 시간인 것처럼 꾸며서 관심종목의 작은 가격 줄 확인(기준이 다른 값은 보이지 않아야 함)
        const ex = await ev(`(async()=>{const e=document.getElementById("wq_NVDA").closest(".wl-r"),nm=()=>e.querySelector(".wl-n").clientWidth,at=nyClock.at,api=finApi,q=_wq.NVDA,w0=(paintWatchCell("NVDA",q),nm()),run=async(p)=>{_wx.g=0;window.finApi=(t,a)=>t==="ext"?Promise.resolve({ext:{NVDA:{k:"pre",price:p*1.01,change:p*.01,changePercent:1,t:Date.now()}}}):api(t,a);const r=await watchExt();paintWatchCell("NVDA",q);return r+":"+/(프리마켓|Pre) \\$[0-9,.]+ ▲ 1\\.00%/.test(e.innerText.replace(/\\s+/g," "))};
          nyClock.at=function(){return Object.assign({},at.apply(nyClock,arguments),{k:"pre"})};try{const b=await run(q.price*2),a=await run(q.price),w=nm()>=w0;paintMk();nyClock.at=at;paintMk();await new Promise(r=>setTimeout(r,300));return a+" "+b+" "+/프리마켓|Pre \\$/.test(e.innerText)+" "+w}finally{nyClock.at=at;window.finApi=api}})()`);
        if (ex !== "true:true true:false false true") return "관심종목의 프리마켓 가격 줄이 다름(보임, 기준이 다르면 안 보임, 시간대가 끝나면 사라짐, 종목 이름을 줄이지 않음): " + ex;
        // 받는 중인 요청을 같이 기다림(두 번 부르지 않음), 30종목을 넘으면 나눠 받음, 10분 넘은 값은 지움
        const sh = await ev(`(async()=>{const at=nyClock.at,api=finApi,wl=localStorage.getItem("watchlist");let n=[];localStorage.setItem("watchlist",JSON.stringify(Array.from({length:35},(_,i)=>({ticker:i?"T"+i:"NVDA"}))));nyClock.at=function(){return Object.assign({},at.apply(nyClock,arguments),{k:"pre"})};window.finApi=(t,a)=>{if(t!=="ext")return api(t,a);n.push(a.symbols.split(",").length);return new Promise(r=>setTimeout(()=>r({ext:{NVDA:{k:"pre",price:10.1,change:.1,changePercent:1,t:Date.now()}}}),60))};
          try{_wx.g=0;const r=await Promise.all([watchExt(),watchExt()]),z=await watchExt(),a=!!extMini("NVDA",{price:10});_wx.at-=7e5;return n+" "+r+" "+z+" "+a+" "+!!extMini("NVDA",{price:10})}finally{nyClock.at=at;window.finApi=api;localStorage.setItem("watchlist",wl);_wx.g=0}})()`);
        if (sh !== "30,5 true,true false true false") return "시간외 가격 요청을 나눠 쓰는 규칙이 다름: " + sh;
        const lang2 = await ev(`(()=>{const a=document.getElementById("langLink");a.onclick();return a.getAttribute("href")})()`);
        if (lang2 !== (pre ? "/" : "/en/") + "#watchlist") return "언어 단추가 보던 화면을 잃어버림: " + lang2;
        if (BAD.test(txt)) return "화면에 '" + txt.match(BAD)[0] + "' 노출";
        await clickOn("toggleWatch('NVDA'"); await sleep(400);
        if (((await LS("watchlist")) || []).length) return "삭제가 안 됨";
      });
      await flow(`${lang} 백업·복원: 저장 위치 안내, 잘못된 코드 거부, 합치기, 바꾸기, 되돌리기`, async () => {
        await ev(`localStorage.setItem("watchlist",'[{"ticker":"AAPL","name":"Apple"}]');localStorage.setItem("portfolio",'[{"ticker":"AAPL","qty":10,"price":180}]')`);
        await nav(pre + "/#my"); if (!(await waitFor(`!!document.getElementById("bkPanel")`))) return "백업 칸이 안 보임";
        if (!/이 기기에만 저장|Saved on this device only/.test(await appText())) return "저장 위치 안내가 없음";
        const code = await ev(`backupCode()`), tk = async () => ((await LS("watchlist")) || []).map((x) => x.ticker).sort().join(",");
        const load = async (v) => { await ev(`document.getElementById("bkRestore").hidden&&toggleRestore()`); await setIn("bkIn", v); await clickOn("previewBackup"); await sleep(200); };
        await load("AIRON1:zzz"); if (!(await ev(`!!document.querySelector(".bk-err")`)) || (await tk()) !== "AAPL") return "잘못된 코드를 거부하지 않음";
        await ev(`localStorage.setItem("watchlist",'[{"ticker":"KO","name":"Coca-Cola"}]');localStorage.setItem("portfolio",'[{"ticker":"AAPL","qty":99,"price":1}]');render()`);
        await load(code); if (BAD.test(await appText())) return "미리보기에 깨진 값"; await clickOn("importBackup('merge')"); await sleep(400);
        if ((await tk()) !== "AAPL,KO" || (await LS("portfolio"))[0].qty !== 99) return "합치기 결과가 다름: " + (await tk());
        await ev(`window.confirm=()=>true`); await load(code); await clickOn("importBackup('replace')"); await sleep(400);
        if ((await tk()) !== "AAPL" || (await LS("portfolio"))[0].qty !== 10) return "바꾸기 결과가 다름: " + (await tk());
        if (!(await clickOn("undoRestore"))) return "되돌리기 버튼이 없음"; await sleep(400); if ((await tk()) !== "AAPL,KO") return "되돌리기가 안 됨: " + (await tk());
        await ev(`localStorage.clear()`);
      });
      await flow(`${lang} 이름에 작은따옴표가 있는 종목 관심 추가(MCD)`, async () => {
        await nav(pre + "/stock/MCD");
        if (!(await waitFor(`!!document.querySelector(".sd-actions .sbtn")`))) return "관심 버튼이 안 보임";
        errs.length = 0; await clickOn("toggleWatch('MCD'"); await sleep(500);
        if (!((await LS("watchlist")) || []).some((x) => x.ticker === "MCD")) return "눌러도 저장되지 않음" + (errs.length ? " — " + errs[0] : "");
        await clickOn("toggleWatch('MCD'"); await sleep(300);
      });
      await flow(`${lang} 배포 전에 열어 둔 탭: 모의투자·포트폴리오를 열면 한 번만 새로고침`, async () => {
        for (const v of ["paper", "portfolio"]) {
          await nav(pre + "/#cal"); if (!(await waitFor(`!!window.APPV`))) return "앱의 버전 표시가 없음";
          await ev(`sessionStorage.removeItem("ppNew");window._old=1;APPV="old";switchView("${v}");1`);
          if (!(await waitFor(`!window._old&&state.view==="${v}"&&typeof ${v === "paper" ? "renderPaperReal" : "renderPortfolioReal"}==="function"`))) return v + ": 새로고침해서 열리지 않음";
          if (await ev(`sessionStorage.getItem("ppNew")`)) return v + ": 새로고침한 뒤에도 표시가 남아 있음";
          await ev(`window._old=1;1`); await sleep(1200); if (!(await ev("window._old"))) return v + ": 새로고침이 되풀이됨";
        }
        // 종목 화면에서 '모의 매수'를 누른 것이면 새로고침한 뒤 그 종목의 주문 창이 열림(한 번만)
        await nav(pre + "/?f=1#cal"); if (!(await waitFor(`!!window.APPV`))) return "앱의 버전 표시가 없음"; await ev(`sessionStorage.removeItem("ppNew");window._old=1;APPV="old";paperTradeFrom("AAPL");1`);
        if (!(await waitFor(`!window._old&&!!document.querySelector("#ppSheet.show")&&PP.ticker==="AAPL"&&PP.side==="buy"`))) return "새로고침한 뒤 주문 창이 열리지 않음"; if (await ev(`sessionStorage.getItem("ppOpen")`)) return "주문 창을 연 뒤에도 표시가 남아 있음";
        await nav(pre + "/?f=2#cal"); if (!(await waitFor(`!!window.APPV`))) return "앱의 버전 표시가 없음";
        // 파일이 늦게 와서 이미 다른 화면에 있으면 새로고침하지 않고(쓰던 글을 지킴), 다시 열 때 함
        await ev(`sessionStorage.removeItem("ppNew");window._old=1;APPV="old";switchView("paper");switchView("news");1`);
        if (!(await waitFor(`typeof renderPaperReal==="function"`))) return "모의투자 파일이 오지 않음"; await sleep(500); if (!(await ev("window._old"))) return "다른 화면으로 옮긴 뒤인데 새로고침함";
        await ev(`switchView("paper");1`); if (!(await waitFor(`!window._old&&state.view==="paper"&&typeof renderPaperReal==="function"`))) return "다시 열어도 새로고침하지 않음";
      });

      await flow(`${lang} 홈: 앱 파일이 오기 전에도 제목·검색·사진이 보이고, 그때 누르고 적은 것이 이어짐`, async () => {
        const pos = () => ev(`JSON.stringify(["h1",".h-search",".st-l",".h-hero"].map(s=>{const r=document.querySelector("#app "+s).getBoundingClientRect();return [r.left,r.top,r.width].map(Math.round)}))`);
        const early = async (act, until) => { let go; c.held = new Promise((r) => (go = r)); await c.send("Network.setCacheDisabled", { cacheDisabled: true }); // 운영은 앱 파일이 1년 캐시라 늦출 틈이 없음
          try { await c.send("Page.navigate", { url: BASE + pre + "/?f=" + (0 | Math.random() * 1e6) });
            if (!(await waitFor(`!window._bootT&&!!document.querySelector("#tin")&&document.querySelector(".st-l img").naturalWidth>0`, 9000))) return "앱 파일을 기다리는 동안 제목·검색·사진이 안 보임";
            await act(); } finally { go(); c.held = null; await c.send("Network.setCacheDisabled", { cacheDisabled: false }); }
          return (await waitFor(until, 12000)) ? "" : "앱이 뜬 뒤 이어지지 않음"; };
        let was, r = await early(async () => { was = await pos(); await ev(`window._img=document.querySelector(".st-l img");document.getElementById("tin").focus();1`); await c.send("Input.insertText", { text: "AAP" }); }, `!!document.querySelector("#acBox .ac-item")`); if (r) return "적던 검색어: " + r;
        if (await ev(`document.getElementById("tin").value!=="AAP"||document.activeElement.id!=="tin"`)) return "앱이 뜨면서 적던 검색어나 커서가 사라짐";
        if (!(await ev(`_img.isConnected&&!document.getElementById("hFirst")&&document.querySelectorAll("#app h1").length===1&&document.querySelectorAll("#app .st-top").length===1`))) return "먼저 보이던 화면을 이어 쓰지 않고 새로 그림";
        const now = await pos(); if (now !== was) return "앱이 뜨면서 화면이 밀림: " + was + " → " + now;
        r = await early(async () => { await ev(`document.getElementById("tin").focus();1`); await c.send("Input.insertText", { text: "KO" }); await key("Enter", 13, "\r"); }, `state.view==="stock"&&state.symbol==="KO"`); if (r) return "미리 누른 검색: " + r;
        r = await early(() => clickOn("switchView('news'"), `state.view==="news"`); if (r) return "미리 누른 메뉴: " + r;
        await clickOn("goHome()"); if (!(await waitFor(`state.view==="home"&&document.querySelectorAll("#app .st-top").length===1&&!!document.querySelector("#idxBoard[data-ready]")`))) return "다른 화면에서 홈으로 돌아오면 첫 화면이 맞지 않음";
      });
      await flow(`${lang} 키보드만으로: 본문 건너뛰기, 방향키로 메뉴 옮기기, 초점이 고정 메뉴 뒤로 숨지 않음`, async () => {
        await nav(pre + "/?f=3#my"); if (!(await waitFor(`!!document.querySelector("#app .my-picks button")`))) return "'내 종목'이 안 나옴";
        await key("Tab", 9); if (!(await ev(`document.activeElement.className==="skip"&&document.activeElement.getBoundingClientRect().left>=0`))) return "첫 Tab에 '본문으로 건너뛰기'가 안 나옴";
        await key("Enter", 13, "\r"); if ((await ev("document.activeElement.id")) !== "app") return "본문으로 건너뛰지 않음";
        for (let i = 0; i < 26; i++) { await key("Tab", 9); const hid = await ev(`(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),n=document.getElementById("bnav").getBoundingClientRect();return !e.closest("#bnav,nav,.skip")&&e!==document.body&&n.height>0&&getComputedStyle(document.getElementById("bnav")).position==="fixed"&&r.top>=n.top?(e.innerText||e.tagName).slice(0,30):""})()`); if (hid) { await sleep(700); if (await ev(`document.activeElement.getBoundingClientRect().top>=document.getElementById("bnav").getBoundingClientRect().top&&!document.activeElement.closest("#bnav")`)) return "초점이 아래 메뉴 뒤로 숨음: " + hid; } }
        await ev(`document.querySelector('#bnav [data-view="home"]').focus();1`); await key("ArrowRight", 39); const a = await ev("document.activeElement.dataset.view"); await key("End", 35); const z = await ev("document.activeElement.dataset.view"); await key("ArrowRight", 39); const w = await ev("document.activeElement.dataset.view");
        if ([a, z, w].join() !== "news,my,home") return "방향키로 메뉴를 옮기지 못함: " + [a, z, w]; if ((await ev("state.view")) !== "my") return "방향키만 눌렀는데 화면이 바뀜";
        await key("Enter", 13, "\r"); if (!(await waitFor(`state.view==="home"`, 4000))) return "Enter로 메뉴가 열리지 않음";
      });
      await flow(`${lang} 서버가 잠깐 멈추면 칸마다 알리고, 돌아오면 저절로 채워짐(홈·뉴스·캘린더)`, async () => {
        await nav(pre + "/tour.html"); await ev(`Object.keys(localStorage).filter(k=>/^(en_)?c_|^relCal$/.test(k)).forEach(k=>localStorage.removeItem(k));1`);
        const { identifier } = await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const F=window.fetch;window._down=1;window.fetch=(u,o)=>window._down&&/\\/api\\/(finance|macro)/.test(String(u&&u.url||u))?Promise.resolve(new Response('{"error":"x"}',{status:500})):F(u,o)})()` });
        const fails = (n) => waitFor(`document.querySelectorAll("#app [data-fail]").length>=${n}&&!/undefined|NaN/.test(document.getElementById("app").innerText)`, 9000);
        try {
          await nav(pre + "/"); if (!(await fails(5))) return "실패한 칸이 알리지 않음: " + (await ev(`document.querySelectorAll("#app [data-fail]").length`)); // 차트·급등락·섹터·인기 종목·뉴스
          await ev(`(()=>{const P=ppSession;window.ppSession=n=>n?P(n):{...P(),k:"night"};window._pollTick=0;window._pulseFail=0;window._down=0;pollHome()})();1`); /* 장이 쉬는 밤에도 다음 갱신 때 바로 */ if (!(await waitFor(`!document.querySelector("#app .h-empty[data-fail],#app .hc-empty[data-fail]")&&document.querySelectorAll("#hMovers .mv").length>3&&document.querySelectorAll("#dashSectors .sec").length>5&&document.querySelectorAll("#hNews a").length>2&&!!document.querySelector("#homeHero svg")`, 15000))) return "서버가 돌아왔는데 칸이 채워지지 않음";
          await nav(pre + "/?f=1#news"); if (!(await waitFor(`!!window._newsFail||(window._news||[]).length>0`, 9000))) return "뉴스 화면이 멈춤";
          await ev(`Object.keys(localStorage).filter(k=>/^(en_)?c_/.test(k)).forEach(k=>localStorage.removeItem(k));window._news=null;loadNews(true);1`);
          if (!(await waitFor(`!!document.querySelector('#app .empty [onclick*="loadNews"]')`, 9000))) return "뉴스를 못 받았는데 알리지 않음";
          await ev(`window._down=0;document.querySelector('#app .empty [onclick*="loadNews"]').click();1`); if (!(await waitFor(`document.querySelectorAll("#app .ncard").length>3`, 9000))) return "뉴스 '다시 시도'가 듣지 않음";
          await ev(`localStorage.removeItem("relCal");1`); await nav(pre + "/?f=2#cal"); if (!(await waitFor(`!!document.querySelector(".cv-fail button")`, 9000))) return "캘린더가 못 받은 일정을 알리지 않음";
          await ev(`window._down=0;document.querySelector(".cv-fail button").click();1`); if (!(await waitFor(`!document.querySelector(".cv-fail")&&ECON_EVENTS.some(e=>e.rid)`, 9000))) return "캘린더 '다시 시도'가 듣지 않음";
          // 200인데 값이 모두 비어 있는 답: 저장하지 않고 '다시 시도'가 실제로 다시 묻고, 이미 보이던 값은 지우지 않음
          await nav(pre + "/tour.html"); await ev(`Object.keys(localStorage).filter(k=>/^(en_)?c_/.test(k)).forEach(k=>localStorage.removeItem(k));1`); await nav(pre + "/?f=3"); await ev(`window._down=0;1`);
          const nul = await ev(`(async()=>{const z=ms=>new Promise(r=>setTimeout(r,ms)),F=finApi,n={};window.finApi=async(k,p)=>{n[k]=(n[k]||0)+1;return k==="movers"?{movers:[{symbol:"A",price:null,changePercent:null}]}:k==="sectors"?{sectors:[{symbol:"XLK",price:null,changePercent:null}]}:k==="ranking"?{ranking:[]}:F(k,p)};
            await loadDashboard();await z(1500);const a=n.movers;homeRetry();await z(1500);const b=n.movers,bad=!!document.querySelector("#dashSectors [data-fail]");window.finApi=F;homeRetry();await z(6000);const good=document.querySelectorAll("#dashSectors .sec").length>5&&document.querySelectorAll("#dashRank button").length>3;
            window.finApi=async(k,p)=>/movers|sectors|ranking/.test(k)?Promise.reject(Error("x")):F(k,p);Object.keys(localStorage).filter(k=>/^(en_)?c_/.test(k)).forEach(k=>localStorage.removeItem(k));homeRetry();await z(1500);window.finApi=F;return [b>a,bad,good,document.querySelectorAll("#dashSectors .sec").length>5,!document.querySelector("#dashRank [data-fail]")].join()})()`);
          if (nul !== "true,true,true,true,true") return "값이 빈 답의 처리(다시 물음·알림·채워짐·섹터 유지·순위 유지): " + nul;
        } finally { await c.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
      });
      await flow(`${lang} 내 종목: 옛 토론방 주소 이동·바로 담기·시세·글자 크기`, async () => {
        await nav(pre + "/#board"); // 2026-12-22 토론방 종료 → '내 종목'으로 연결
        if (!(await waitFor(`location.hash==="#my"&&!!document.querySelector(".my-picks button")`))) return "'내 종목' 화면이 안 나옴";
        if (await ev(`!!document.querySelector('[data-view="board"]')`)) return "토론방 메뉴가 남아 있음";
        await clickOn("myPick('AAPL'");
        if (!(await waitFor(`/\\$[0-9]/.test((document.querySelector('.my-q[data-q="AAPL"]')||{}).innerText||"")`))) return "담은 종목의 가격이 안 나옴";
        await clickOn("mySize('xl'"); await sleep(300);
        if (!(await ev(`document.documentElement.dataset.size==="xl"&&localStorage.getItem("textSize")==="xl"`))) return "글자 크기가 바뀌지 않음";
        if (await ev(`document.documentElement.scrollWidth>innerWidth+2`)) return "글자를 키우면 가로로 넘침";
        const t = await appText(); if (BAD.test(t)) return "화면에 '" + t.match(BAD)[0] + "' 노출";
        await clickOn("mySize(''"); await clickOn("myRemove('AAPL'"); await sleep(300);
        if (((await LS("watchlist")) || []).length) return "빼기가 안 됨";
      });
      await flow(`${lang} 쿠키 동의: 고르기 전·거부 뒤에는 GA4를 불러오지 않음`, async () => {
        const ga = `!!document.querySelector('script[src*="gtag/js"]')`;
        await ev(`localStorage.removeItem("cookieConsent")`); await nav(pre + "/privacy.html"); // 정적 페이지
        if (!(await waitFor(`!!document.querySelector("#cookieBar [data-v=denied]")`))) return "정적 페이지에 배너가 없음";
        await nav(pre + "/");
        if (!(await waitFor(`!!document.querySelector("#cookieBar [data-v=denied]")`))) return "앱에 배너가 없음";
        if (await ev(ga)) return "고르기 전에 GA4를 불러옴";
        await ev(`document.querySelector("#cookieBar [data-v=denied]").click()`); await sleep(400);
        if (await ev(ga)) return "거부했는데 GA4를 불러옴";
        if (await ev(`!!document.getElementById("cookieBar")||localStorage.getItem("cookieConsent")!=="denied"`)) return "거부가 저장되지 않음";
      });
      await flow(`${lang} 홈: 금리·환율·원자재 묶음, 상승·하락 종목 수`, async () => {
        await nav(pre + "/");
        if (!(await waitFor(`document.querySelectorAll("#dashAssets .ast-r").length>=15`, 15000))) return "자산 묶음에 빈 줄이 있음: " + (await ev(`document.querySelectorAll("#dashAssets .ast-r").length`));
        if (!(await waitFor(`document.querySelectorAll("#hBreadth .br-r").length===2`, 15000))) return "시장 전체 상승·하락 집계가 없음";
        const b = await ev(`(function(){var r=document.querySelector("#hBreadth .br-r"),n=[].map.call(r.querySelectorAll(".br-n span"),function(x){return +x.textContent.replace(/[^0-9]/g,"")});return {n:n,p:parseInt(r.querySelector("b").textContent.replace(/[^0-9]/g,"")),s:parseInt(document.getElementById("mktScore").textContent)}})()`);
        const t = b.n[0] + b.n[1] + b.n[2], p = Math.round((b.n[0] / t) * 100);
        if (t < 1000 || p !== b.p || p !== b.s) return "비율이 종목 수와 맞지 않음: " + JSON.stringify(b);
        // 개장하면 기준 종가가 바뀜 → 큰 차트의 등락률도 새 기준으로. 1달러 미만 변동도 두 자리로
        const hero = await ev(`(async()=>{const box=document.getElementById("homeHero"),s=box.dataset.sym,c=window._collected,was=c.indices,ch=()=>box.querySelector(".hc-ch").textContent.replace(/\\s+/g," ").trim().split(")")[0],set=async(p,v)=>{c.indices=[{symbol:s,price:p,changePercent:v,spark:[]}];paintIdxBoard(c.indices);await new Promise(r=>setTimeout(r,1200));return ch()};
          stopHomePoll();try{return [await set(202,1),await set(204,2),await set(204,1),await set(202.59,.3)].join("|")}finally{c.indices=was;paintIdxBoard(was);startHomePoll()}})()`);
        if (hero !== "▲ $2.00 (+1.00%|▲ $4.00 (+2.00%|▲ $2.02 (+1.00%|▲ $0.61 (+0.30%") return "큰 차트의 기준 종가가 시세와 다름: " + hero;
        const fx = await ev(`(function(){var c=window._collected,o=c&&c.dollar;if(!o)return "환율 자료가 없음";var q=function(){return document.querySelector('.ast-g[data-g="fx"] .ast-src').textContent},m=Math.max.apply(null,o.map(function(x){return x.at||0}));
          var set=function(h){c.dollar=o.map(function(x){return Object.assign({},x,{at:x.id==="KRW=X"?m-h*36e5:m})});paintAssets();return q()},a=set(0),b=set(2);c.dollar=o;paintAssets();return [a,b].join("|")})()`);
        if (!/^[^|]*\d:\d\d[^|]*\|.*\d:\d\d.*(원\/달러|USD\/KRW).*\d:\d\d/.test(fx) || /(원\/달러|USD\/KRW).*\|/.test(fx)) return "두 시간 뒤처진 환율의 시각을 따로 적지 않음: " + fx;
      });
      await flow(`${lang} 환율 계산: 지금이 아니라 그 환율의 시각을 적음`, async () => {
        await nav(pre + "/exchange");
        if (!(await waitFor(`/\\d/.test(document.getElementById("rateTxt").textContent)&&/\\d/.test(document.getElementById("asOf").textContent)`, 15000))) return "환율이 나오지 않음";
        const r = await ev(`(async function(){var f=window.fetch,o=[],a=document.getElementById("asOf");try{for(const h of [0,0.5,3]){const t=Date.now()-h*36e5;window.fetch=function(){return Promise.resolve(new Response(JSON.stringify({usdkrw:1300,usdkrwChg:0,t:t})))};document.getElementById("refresh").click();await new Promise(function(r){setTimeout(r,150)});o.push(a.textContent.indexOf(new Date(t).toLocaleTimeString(${pre ? `"en-US",{timeZone:"America/New_York",timeStyle:"short"})+" ET"` : `"ko-KR",{timeZone:"Asia/Seoul",timeStyle:"short"})+" 한국 시간"`})>=0,/마지막 값|last available/.test(a.textContent)?"늦음":/근실시간|near-real/.test(a.textContent)?"바로":"-")}}finally{window.fetch=f}return o.join()+" "+a.textContent})()`);
        if (!r.startsWith("true,바로,true,-,true,늦음")) return "환율 시각이 값과 다름: " + r;
      });
      await flow(`${lang} 차트 탭: 크게 움직인 날 → 그날 소식(NVDA)`, async () => {
        await nav(pre + "/stock/NVDA");
        if (!(await waitFor(`!!document.querySelector(".sd-tabs")`))) return "종목 화면이 열리지 않음";
        await ev(`stab("chart")`);
        if (!(await waitFor(`document.querySelectorAll("#bmCard .bm-i").length>=3`, 15000))) return "크게 움직인 날 목록이 없음";
        const live = await ev(`(function(){var t=new Date().toLocaleDateString("sv",{timeZone:"America/New_York"}),f=function(d,p,q,n){var m={d:d,pct:p};return bmDays({bm:{days:n?[m]:[],last:m},quote:{changePercent:q}}).map(function(x){return x.pct}).join()};return [f(t,3,4.5,1),f(t,1,4.5,0),f(t,3,0.5,0),f("2026-01-02",3,4.5,1)].join("|")})()`);
        if (live !== "4.5|4.5||3") return "당일 등락률이 화면 시세와 다르게 나옴: " + live;
        await ev(`document.querySelector("#bmCard .bm-b").click()`);
        if (!(await waitFor(`(function(){var c=document.querySelector("#bmCard .bm-i.on .bm-c");return !!c&&!c.querySelector(".skel")})()`, 15000))) return "그날 소식이 열리지 않음";
        if (await ev(`/불러오지 못했어요|Couldn't load/.test(document.querySelector("#bmCard .bm-c").textContent)`)) return "그날 뉴스 요청 실패";
        await ev(`document.querySelector("#bmCard .bm-i.on .bm-b").click()`);
        if (await ev(`!!document.querySelector("#bmCard .bm-i.on")`)) return "다시 눌러도 닫히지 않음";
      });
      await flow(`${lang} 검색: 이름·초성으로 찾기, 현재가, 결과 없음 안내`, async () => {
        await nav(pre + "/"); if (!(await waitFor(`!!document.getElementById("tin")`))) return "검색칸이 없음";
        const type = (q) => ev(`(()=>{const i=document.getElementById("tin");i.focus();i.value=${JSON.stringify(q)};i.dispatchEvent(new Event("input",{bubbles:true}));return 1})()`);
        for (const [q, s] of lang === "한국어" ? [["ㅌㅅㄹ", "TSLA"], ["캐터필러", "CAT"]] : [["caterpillar", "CAT"]]) { await type(q); if (!(await waitFor(`(document.querySelector("#acBox [data-px]")||{dataset:{}}).dataset.px==="${s}"`, 9000))) return `'${q}' 검색에 ${s}가 맨 위에 안 나옴`; }
        if (!(await waitFor(`/\\$[0-9]/.test((document.querySelector("#acBox .ac-px")||{}).innerText||"")`, 9000))) return "추천에 현재가가 안 나옴";
        await type("zqxjkv"); if (!(await waitFor(`!!document.querySelector("#acBox .ac-none")`, 9000))) return "결과 없음 안내가 없음";
      });
      const at = () => ev("location.pathname+location.hash"), arrive = (p, ms = 5000) => waitFor(`location.pathname+location.hash===${JSON.stringify(p)}&&!_nav.wait`, ms), back = async (p) => { await ev("history.back()"); return arrive(p); };
      const ready = (sym) => waitFor(`!!state.data&&state.data.symbol==="${sym}"&&!!state.data.quote&&location.pathname==="${pre}/stock/${sym}"`);
      await flow(`${lang} 뒤로가기: 앞 화면·보던 탭·위치로 돌아감, 앞으로 가기`, async () => {
        const H = pre + "/", N = pre + "/stock/NVDA";
        await nav(H); if (!(await waitFor(`document.querySelectorAll('#app [onclick^="loadStock("]').length>3&&document.documentElement.scrollHeight>2200`))) return "홈이 다 뜨지 않음";
        await sleep(1500); await ev(`scrollTo({top:1200,behavior:"instant"})`); await sleep(200); const n = await ev("history.length");
        await ev(`loadStock("NVDA")`); if (!(await ready("NVDA"))) return "종목 화면이 안 열림";
        if ((await ev("scrollY")) > 40) return "새 화면이 맨 위에서 시작하지 않음";
        await ev(`stab("chart")`); await ev(`switchView("news")`); await sleep(300);
        if ((await at()) !== H + "#news" || (await ev("history.length")) !== n + 2) return "방문 기록이 맞지 않음: " + (await at()) + ", " + ((await ev("history.length")) - n) + "개";
        if (!(await back(N))) return "뉴스에서 뒤로 갔는데 종목이 아님: " + (await at());
        const s = await ev(`[state.view,state.symbol,state.tab,!!state.data,!!document.querySelector("#chSvg,.sd-tabs")]`); if (s.join() !== "stock,NVDA,chart,true,true") return "보던 탭이 되살아나지 않음: " + s;
        if (!(await back(H)) || !(await waitFor(`state.view==="home"&&Math.abs(scrollY-1200)<60`, 5000))) return "홈의 보던 위치로 돌아가지 않음: " + (await at()) + " " + (await ev("scrollY"));
        await ev("history.forward()"); if (!(await arrive(N)) || (await ev("state.tab")) !== "chart") return "앞으로 가기가 안 됨";
      });
      await flow(`${lang} 뒤로가기: 열린 창만 닫고 화면은 그대로`, async () => {
        const N = pre + "/#news", shown = (id) => ev(`dlgOpen("${id}")`), d = () => ev("(history.state||{}).dlg||0");
        await nav(pre + "/"); await ev(`switchView("news")`); await sleep(400);
        await ev("openInvite()"); await sleep(300); if (!(await shown("inviteModal")) || (await d()) !== 1) return "창을 열어도 방문 기록이 늘지 않음";
        if (!(await back(N)) || (await shown("inviteModal")) || (await ev("document.body.style.overflow")) || (await ev("state.view")) !== "news") return "뒤로가기로 창만 닫히지 않음";
        await ev("openInvite()"); await sleep(300); await clickOn("closeInvite()"); await sleep(500); if ((await d()) !== 0 || (await shown("inviteModal"))) return "✕로 닫은 뒤 방문 기록이 남음";
        await ev("openInvite()"); await sleep(300); await ev(`window._hg=history.go.bind(history);history.go=n=>setTimeout(()=>_hg(n),1400);closeInvite();1`); await sleep(3200); await ev("delete history.go;1"); // 브라우저가 1초 넘게 늦게 되돌아가는 느린 기기
        if ((await at()) !== N || (await ev("state.view")) !== "news") return "느린 기기에서 창을 닫으면 앞 화면으로 넘어감: " + (await at());
        await ev("openInvite();openBrief()"); await sleep(300); if ((await d()) !== 2) return "창 두 개의 기록이 맞지 않음";
        await back(N); if (!(await shown("inviteModal")) || (await shown("briefModal"))) return "위에 있는 창부터 닫히지 않음"; await back(N); if (await shown("inviteModal")) return "아래 창이 안 닫힘";
        await ev("openInvite()"); await sleep(300); await ev(`closeInvite();loadStock("AAPL")`); if (!(await ready("AAPL"))) return "창에서 종목으로 가지 못함";
        if (!(await back(N)) || (await ev("state.view")) !== "news") return "창에서 연 종목에서 뒤로 가면 앞 화면이 아님: " + (await at());
        await ev(`switchView("paper")`); if (!(await waitFor(`typeof openSheet==="function"`))) return "모의투자를 못 불러옴"; await ev(`window._fin=finApi;window.finApi=(...x)=>new Promise(r=>setTimeout(r,250)).then(()=>_fin(...x));openSheet("buy","AAPL")`); if (!(await waitFor(`dlgOpen("ppSheet")&&history.state.dlg===1`, 6000))) return "주문 창 기록이 없음";
        if (!(await back(pre + "/#paper")) || (await shown("ppSheet"))) return "뒤로가기로 주문 창이 안 닫힘"; await sleep(1200); await ev("window.finApi=_fin;1"); // 시세가 늦게 와도 닫은 창이 다시 열리면 안 됨
        if (await shown("ppSheet")) return "닫은 주문 창이 시세를 받은 뒤 다시 열림"; if ((await d()) !== 0 || (await at()) !== pre + "/#paper") return "주문 창을 닫은 뒤 화면이 바뀜";
        await nav(pre + "/"); await ev(`switchView("news")`); await sleep(400); await ev("openInvite()"); await sleep(300); await c.send("Page.reload"); await sleep(1500);
        if (!(await waitFor(`document.readyState==="complete"&&typeof _nav==="object"&&!_nav.wait&&state.view==="news"&&!((history.state||{}).dlg)`, 20000))) return "창을 연 채 새로고침하면 창 기록이 남음"; if (!(await back(pre + "/"))) return "창을 연 채 새로고침한 뒤 뒤로가기가 헛돎: " + (await at());
        await ev(`location.hash="google_vignette";1`); // 다 불러오기 전에 바꾸면 브라우저가 기록을 더하지 않고 덮어쓰므로 위에서 기다림
        await sleep(400); if ((await ev("state.view")) !== "home" || !(await back(pre + "/")) || (await ev("state.view")) !== "home") return "전면 광고의 주소 표시가 화면을 바꿈: " + (await ev("state.view"));
        await nav(pre + "/stock/AAPL#google_vignette"); if (!(await ready("AAPL")) || (await at()) !== pre + "/stock/AAPL") return "전면 광고의 주소 표시가 붙은 주소로 열면 종목이 안 나옴: " + (await at());
      });
      await flow(`${lang} 키보드: 연 창 안에서 시작하고 닫으면 제자리로, 뉴스의 원문 링크는 읽기 창을 열지 않음`, async () => {
        const at = () => ev("document.activeElement.outerHTML.slice(0,90)"), inside = (id) => ev(`(()=>{const e=document.getElementById("${id}"),a=document.activeElement;return !e||!e.contains(a)?"":a===e?"창":"단추"})()`);
        const go = async (name, sel, id, esc = true) => { // 단추에서 Enter → Tab 한 번에 창 안의 단추 → Esc → 그 단추로
          if (!(await waitFor(`(()=>{const e=${sel};if(!e||e.disabled)return false;e.focus();return document.activeElement===e})()`, 15000))) return name + ": 여는 단추가 없음"; const from = await at(); await ev("window._moved=0"); // 앞 창이 닫히며 내려가는 움직임은 빼고 셈
          await key("Enter", 13, "\r"); if (!(await waitFor(`dlgOpen("${id}")`, 5000))) return name + ": Enter로 안 열림"; if (!(await waitFor(`document.getElementById("${id}").contains(document.activeElement)`, 1000))) return name + ": 열어도 초점이 뒤 화면에 남음(" + (await at()) + ")"; if (await ev("_moved")) return name + ": 창이 열리며 깜빡임";
          await key("Tab", 9); if ((await inside(id)) !== "단추") return name + ": Tab을 눌러도 창 안의 단추로 가지 않음(" + (await at()) + ")"; if (!esc) return "";
          await key("Escape", 27); await sleep(400); return (await ev(`dlgOpen("${id}")`)) ? name + ": Esc로 안 닫힘" : (await at()) === from ? "" : name + ": 닫은 뒤 초점이 돌아오지 않음(" + (await at()) + ")";
        };
        await nav(pre + "/"); await ev(`(()=>{const b=document.getElementById("cookieBar");if(b)b.remove();window._moved=0;document.addEventListener("transitionrun",e=>{if(e.target.matches("#axSheet,.ax,#ppSheetCard"))_moved++},true);return 1})()`); let w = await go("화면 설정", `document.getElementById("themeBtn")`, "axSheet"); if (w) return w;
        const day = `(l=>l.filter(e=>e.dataset.ev!==l[0].dataset.ev).at(-1))([...document.querySelectorAll("#app [data-ev]")])`; await ev(`switchView("cal")`); if ((w = await go("일정 설명", day, "evInfoBg", false))) return w;
        await ev(`keepTyping("app",render);1`); await key("Escape", 27); await sleep(400); if (await ev(`dlgOpen("evInfoBg")||document.activeElement.dataset.ev!==${day}.dataset.ev`)) return "일정 설명을 연 동안 화면이 다시 그려지면, 닫은 뒤 다른 곳으로 감: " + (await at());
        await ev(`switchView("news")`); if ((w = await go("뉴스 읽기", `document.querySelectorAll(".ncard")[1]`, "newsReader"))) return w;
        if (await ev(`(()=>{document.querySelector('.ncard a[target="_blank"]').dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));return dlgOpen("newsReader")})()`)) return "원문 링크에서 Enter를 누르면 읽기 창도 열림";
        await ev(`switchView("paper")`); if (!(await waitFor(`typeof openSheet==="function"`))) return "모의투자를 못 불러옴"; await ev(`window._fin=finApi;window.finApi=(t,o)=>t==="quote"?Promise.resolve({symbol:o.symbol,name:o.symbol,price:200,changePercent:1}):_fin(t,o);1`);
        for (const n of [1, 2]) { // 두 번째부터는 확인 창이 문서에서 주문 창보다 앞에 있음
          await ev(`openSheet("buy","AAPL")`); await waitFor("!!PP.quote", 5000); await setIn("ppQtyIn", "1"); if ((w = await go(n + "번째 주문 확인", `document.getElementById("ppSubmit")`, "ppConfirmBg"))) return w; await key("Escape", 27); await sleep(400);
        }
      });
      await flow(`${lang} 모의투자: 취소한 주문은 체결되지 않고 화면도 막히지 않음, 시세보다 먼저 적은 수량, Esc`, async () => {
        await nav(pre + "/#paper"); if (!(await waitFor(`typeof openSheet==="function"&&!!document.querySelector("#app [onclick^='openSheet']")`))) return "모의투자 화면이 안 열림";
        await ev(`(()=>{const b=document.getElementById("cookieBar");if(b)b.remove();return 1})()`); let w;
        const held = () => ev(`JSON.stringify([getList("paperPos"),getList("paperOrders")])`), shown = (id) => ev(`dlgOpen("${id}")`), h0 = await held(), priced = () => waitFor(`!!PP.quote&&PP.quote.price>0&&!document.getElementById("ppSubmit").disabled`, 15000);
        await slowApi(700); await ev(`openSheet("buy","AAPL")`); await setIn("ppQtyIn", "10"); if (!(await priced())) return "시세보다 먼저 수량을 적으면 주문 단추가 안 켜짐";
        let r = await ev(`[document.getElementById("ppQtyIn").value,Math.abs(+document.getElementById("ppAmt").value-10*PP.quote.price)<0.02,document.getElementById("ppRange").value+"%"===document.getElementById("ppSlideFill").style.width]`); if (r.join() !== "10,true,true") return "먼저 적은 수량의 금액·막대가 맞지 않음: " + r;
        await ev("closeSheet()"); await sleep(400); await ev(`openSheet("buy","AAPL")`); await setIn("ppAmt", "2000"); if (!(await priced())) return "시세보다 먼저 금액을 적으면 주문 단추가 안 켜짐";
        r = await ev(`[document.getElementById("ppQtyIn").value,String(Math.floor(2000/PP.quote.price))]`); if (r[0] !== r[1]) return "먼저 적은 금액의 수량이 맞지 않음: " + r;
        if ((w = await tap("#ppSubmit"))) return w; if (!(await shown("ppConfirmBg"))) return "확인 창이 안 열림";
        const p = await ev(`(()=>{const r=document.querySelectorAll("#ppConfirmBg button")[1].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
        if ((w = await tap("#ppConfirmBg button"))) return w; if (await shown("ppConfirmBg")) return "취소를 눌러도 확인 창이 안 닫힘"; await ev("ppSubmit()"); await ev("closeSheet()"); await sleep(500); await click(p[0], p[1]); await sleep(1200);
        if ((await held()) !== h0) return "취소한 주문이 체결됨"; if ((w = await tap("#bnav button:nth-child(2)"))) return "주문을 취소한 뒤 화면이 막힘: " + w; if ((await ev("state.view")) === "paper") return "주문을 취소한 뒤 메뉴가 안 눌림";
        await ev(`switchView("paper")`); await sleep(300); if ((w = await tap("#app [onclick^='openSheet']"))) return w; if (!(await shown("ppSheet"))) return "주문 창이 안 열림"; await ev("ppTkChange('AAPL')"); await setIn("ppQtyIn", "1"); if (!(await priced())) return "두 번째 주문의 시세가 안 옴"; if ((w = await tap("#ppSubmit"))) return w; if (!(await waitFor(`dlgOpen("ppConfirmBg")`, 4000))) return "두 번째 주문의 확인 창이 안 열림";
        await key("Escape", 27); if ((await shown("ppConfirmBg")) || !(await shown("ppSheet"))) return "Esc 한 번에 위의 창 하나만 닫혀야 함"; await key("Escape", 27); if (await shown("ppSheet")) return "Esc로 주문 창이 안 닫힘"; await sleep(500);
        if (!/^openSheet/.test(await ev(`document.activeElement.getAttribute("onclick")||""`))) return "주문 창을 닫은 뒤 초점이 열었던 단추로 돌아오지 않음: " + (await ev("document.activeElement.outerHTML.slice(0,80)"));
        if (!(await waitFor(`typeof axSheet==="function"`))) return "계정 창을 못 불러옴"; if ((w = await tap("#app [onclick^='openSheet']"))) return w; await ev(`axSheet("t","<p>t</p>");1`); await sleep(400); await key("Escape", 27); if ((await shown("axSheet")) || !(await shown("ppSheet"))) return "주문 창 위의 계정 창에서 Esc를 누르면 계정 창만 닫혀야 함"; await key("Escape", 27); if (await shown("ppSheet")) return "계정 창을 닫은 뒤 Esc로 주문 창이 안 닫힘";
      });
      await flow(`${lang} 모의 주문 창: 시세를 기다리는 동안 적은 종목·금액을 지우지 않음, 앞 창의 시세가 섞이지 않음`, async () => {
        await nav(pre + "/#paper"); if (!(await waitFor(`typeof openSheet==="function"`))) return "모의투자 화면이 안 열림";
        await ev(`window.finApi=(f=>(t,o)=>t!=="quote"?f(t,o):new Promise((ok,no)=>setTimeout(()=>{const p={AAPL:200,KO:60}[o.symbol];p?ok({symbol:o.symbol,name:o.symbol,price:p,changePercent:1}):no(new Error("-"))},700)))(finApi);1`); // 시세는 언제나 0.7초 뒤에 옴
        const val = (id) => ev(`(document.getElementById("${id}")||{value:"없음"}).value`), state = () => ev(`[(document.getElementById("ppTk")||{value:"없음"}).value,document.activeElement.id,PP.ticker,PP.quote?PP.quote.price:"",document.getElementById("ppQuoteLine").innerText].join("|")`), pick = /^종목을 고르세요$|^Choose a stock$/, none = /찾지 못했어요|No quote found/;
        const write = async (t) => { await ev(`(()=>{const i=document.getElementById("ppTk");i.focus();i.select();return 1})()`); await c.send("Input.insertText", { text: t }); }, priced = () => waitFor("!!PP.quote&&PP.quote.price>0", 5000); let r;
        for (const [t, why] of [["ZZZZQ", "시세가 없는"], ["AAPL", "시세가 온"]]) {
          await ev(`openSheet("buy")`); await sleep(250); await write(t); await key("Enter", 13, "\r"); await write("KO"); await sleep(900); r = (await state()).split("|");
          if (r.slice(0, 4).join("|") !== "KO|ppTk||" || !(t === "AAPL" ? pick : none).test(r[4])) return why + " 종목을 기다리는 동안 고쳐 쓴 종목이 지워지거나 앞 종목이 보임: " + r.join("|");
          await key("Enter", 13, "\r"); if (!(await priced()) || (await ev("PP.ticker+PP.quote.price")) !== "KO60") return "고쳐 쓴 종목으로 주문 창이 안 열림: " + (await state()); await ev("closeSheet()"); await sleep(400);
        }
        await ev(`openSheet("buy")`); await sleep(250); await write("AAP"); await clickOn("ppSetSide('sell')"); await clickOn("ppSetType('limit')"); if ((await val("ppTk")) !== "AAP" || (await ev("PP.side+PP.otype")) !== "selllimit") return "매도·지정가로 바꾸면 적던 종목이 지워짐: " + (await state()); await ev("closeSheet()"); await sleep(400);
        await ev(`openSheet("buy","AAPL")`); if (!(await clickOn("ppSlide(100)"))) return "최대 단추가 없음"; if (!(await priced())) return "시세가 안 옴"; if ((await val("ppQtyIn")) !== "") return "시세가 오기 전에 누른 '최대'가 수량을 " + (await val("ppQtyIn")) + "주로 만듦"; await clickOn("ppSlide(100)"); if (!(+(await val("ppQtyIn")) > 0)) return "시세가 온 뒤에도 '최대'가 안 됨"; await ev("closeSheet()"); await sleep(400);
        await ev(`openSheet("buy","AAPL")`); await sleep(350); await ev(`closeSheet();openSheet("buy","AAPL")`); await sleep(500); await setIn("ppAmt", "20"); await sleep(800); if ((await val("ppAmt")) !== "20" || !(await ev("!!PP.quote"))) return "닫은 창의 시세가 먼저 와서 적던 금액이 바뀜: " + (await val("ppAmt")); await ev("closeSheet()"); await sleep(400);
        await ev(`openSheet("buy","AAPL");closeSheet();openSheet("buy")`); r = (await state()).split("|")[4]; await sleep(900); if (!pick.test(r) || !pick.test((await state()).split("|")[4])) return "종목을 고르지 않은 창에 앞 창의 시세 안내가 남음: " + r; await ev("closeSheet()"); await sleep(400);
        // 시세가 오거나 매도로 바꿔 창을 다시 그려도, 아래에서 다시 올라오지 않고 쓰던 칸이 그 자리에 있음
        await ev(`window._slid=0;document.addEventListener("transitionrun",e=>{if(e.target.id==="ppSheetCard"&&e.propertyName==="transform")_slid++},true);openSheet("buy","AAPL");1`); await sleep(250);
        await ev(`(()=>{const c=document.getElementById("ppSheetCard"),i=document.getElementById("ppAmt");i.focus({preventScroll:true});c.scrollTop=40;window._y=i.getBoundingClientRect().top;return 1})()`); if (!(await priced())) return "시세가 안 옴"; await sleep(400);
        r = await ev(`[_slid,Math.round(document.getElementById("ppAmt").getBoundingClientRect().top-_y),document.activeElement.id].join()`); if (r !== "0,0,ppAmt") return "시세가 오면 창이 아래에서 다시 올라오거나 쓰던 칸이 움직임: " + r;
        await ev(`(()=>{const b=[...document.querySelectorAll("#ppSheet button")].find(b=>/ppSetSide..sell/.test(b.getAttribute("onclick")));b.focus();b.click();return 1})()`); await sleep(400); if (await ev("_slid")) return "매도로 바꾸면 창이 아래에서 다시 올라옴";
      });
      if (!pre) await flow(`${lang} 결제하고 돌아왔을 때: 확인이 늦으면 기다리라고 하고, 거절은 이유를 보임(가짜 로그인·가짜 답)`, async () => {
        // answers: 확인 요청에 차례로 줄 답([상태, 내용], 마지막 답은 되풀이). null은 연결 끊김
        const back = async (order, answers, until, uid = "t", at4 = "") => { // at4: 네 번째 확인 요청 바로 뒤에 화면에서 할 일
          const { identifier } = await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const A=${JSON.stringify(answers)},F=window.fetch,S=window.setTimeout;window._asked=[];window._said=[];window.setTimeout=(f,ms,...a)=>S(f,ms===4000?500:ms===20000?3000:ms,...a);
            window.fetch=(u,o)=>{const s=String(u&&u.url||u);if(s.includes("/api/me"))return Promise.resolve(new Response('{"premium":false}'));if(!s.includes("toss-confirm"))return F(u,o);_asked.push(JSON.parse(o.body).orderId);if(_asked.length===4)S(()=>{${at4}},50);const x=A[Math.min(_asked.length,A.length)-1];return x?Promise.resolve(new Response(JSON.stringify(x[1]),{status:x[0]})):Promise.reject(new TypeError("Failed to fetch"))};
            const t=setInterval(()=>{try{const say=toast;_fb.ready=true;_fb.auth=_fb.auth||{};_fb.user={uid:"${uid}",email:"",getIdToken:async()=>"t"};window.toast=m=>{_said.push(m);say(m)};clearInterval(t)}catch(e){}},20)})()` });
          try { await nav(order ? "/?pay=toss&paymentKey=pk&amount=4900&orderId=" + order : "/"); await waitFor(until, 8000); await sleep(700); } finally { await c.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
          return ev(`({asked:_asked.join(),said:_said.join(" / "),sheet:(document.querySelector("#axSheet .ax")||{dataset:{}}).dataset.id||"",text:(document.getElementById("axSheet")||{}).innerText||"",url:location.search,memo:!!localStorage.getItem("axPay")})`);
        }, wait = [504, { error: "확인이 늦어지고 있어요", pending: true }], no = [400, { error: "한도초과로 결제하지 못했어요" }], bad = /실패|오류|완료되지/;
        let r = await back("AItest0001", [wait], "_asked.length>=4"); if (!/^(AItest0001,){3,5}AItest0001$/.test(r.asked) || r.sheet !== "paywait" || !/다시 결제하지 말아/.test(r.text) || bad.test(r.said + r.text) || r.url) return "결과를 모를 때의 안내가 맞지 않음: " + JSON.stringify(r);
        r = await back("AItest0002", [no], "_asked.length>=1"); if (r.asked !== "AItest0002" || r.sheet || !/한도초과/.test(r.said)) return "거절된 이유가 안 보임: " + JSON.stringify(r);
        r = await back("AItest0003", [wait, no], "_asked.length>=2"); if (r.asked !== "AItest0003,AItest0003" || r.sheet || !/한도초과/.test(r.said)) return "기다리다가 거절되면 안내 창이 남음: " + JSON.stringify(r);
        r = await back("AItest0004", [wait, null, [200, { ok: true, premiumUntil: 0 }], [200, { ok: true, premiumUntil: Date.UTC(2031, 5, 15) }]], "_asked.length>=4"); if (r.asked.split(",").length !== 4 || r.sheet !== "paid" || !/2031/.test(r.text) || bad.test(r.said)) return "끊김·지연 뒤에 확인된 결제가 안 보임: " + JSON.stringify(r);
        r = await back("AItest0004", [no], "false||performance.now()>1500"); if (r.asked) return "이미 확인한 주문을 새로고침 뒤 다시 확인함: " + JSON.stringify(r);
        // 연결이 끊긴 채 나갔다가 다시 들어오면 이어서 확인. 다른 사람으로 로그인했으면 묻지 않고, 답을 들은 뒤에는 다시 묻지 않음
        const paid = [200, { ok: true, premiumUntil: Date.UTC(2031, 5, 15) }], still = "false||performance.now()>1500", seen = [];
        for (const [o, a, until, uid] of [["AItest0005", [null], "_asked.length>=4"], ["", [wait], "_asked.length>=4"], ["", [paid], still, "other"], ["", [[401, { error: "로그인이 필요해요." }]], "_asked.length>=1"], ["", [paid], "_asked.length>=1"], ["", [paid], still], ["AItest0006", [null], "_asked.length>=4"], ["", [no], "_asked.length>=1"], ["", [no], still]]) { r = await back(o, a, until, uid); seen.push([Math.min(4, r.asked.split(",").filter(Boolean).length), r.sheet || "-", r.memo ? "남김" : "지움", /앞서 한 결제: 한도초과/.test(r.said) ? "거절 알림" : r.said && !o ? "다른 알림: " + r.said : ""].join(" ").trim()); }
        if (seen.join(" / ") !== "4 paywait 남김 / 4 paywait 남김 / 0 - 남김 / 1 - 남김 / 1 paid 지움 / 0 - 지움 / 4 paywait 남김 / 1 - 지움 거절 알림 / 0 - 지움") return "끊긴 결제를 다시 들어왔을 때 이어서 확인하지 못함: " + seen.join(" / ");
        r = await back("AItest0007", [wait, wait, wait, wait, no], "_asked.length>=5", "t", "axDisplay();window._dsp=_asked.length"); if (r.sheet !== "display" || !/한도초과/.test(r.said) || (await ev("window._dsp")) !== 4) return "결제가 거절되면 그사이 열어 둔 화면 설정 창까지 닫힘: " + JSON.stringify(r).slice(0, 200);
      });
      await flow(`${lang} 늦게 온 자료가 쓰던 글을 지우지 않음(캘린더·계산기·포트폴리오), 손대지 않은 칸은 새 값, 한글 조합`, async () => {
        const val = (id) => ev(`(()=>{const e=document.getElementById("${id}");return e?e.value:"없음"})()`), redraw = () => ev(`keepTyping("app",()=>{window._drew=(window._drew||0)+1;render()});1`);
        await nav(pre + "/"); await ev(`setList("watchlist",[{ticker:"AAPL",name:"Apple"}]);1`); await slowApi(900); await ev(`switchView("cal")`); if (!(await waitFor(`!!document.getElementById("calTitle")`))) return "일정 입력칸이 없음";
        await ev(`(()=>{window._divCal=null;const i=document.getElementById("calTitle");i.focus();i.value="실적 확인";i.setSelectionRange(2,2);return 1})()`); if (!(await waitFor("!!window._divCal", 15000))) return "캘린더 자료가 안 옴";
        let r = await ev(`(()=>{const a=document.activeElement;return a.id+"|"+a.value+"|"+a.selectionStart})()`); if (r !== "calTitle|실적 확인|2") return "자료가 늦게 오면 쓰던 일정 제목이 지워짐: " + r;
        if (!(await waitFor(`document.querySelectorAll("#app [data-ev]").length>1`))) return "캘린더에 일정이 없음"; r = await ev(`(()=>{const l=()=>[...document.querySelectorAll("#app [data-ev]")],i=l().length-1,b=l()[i];b.focus();keepTyping("app",render);return [b.isConnected,l().indexOf(document.activeElement)===i].join()})()`); if (r !== "false,true") return "자료가 늦게 오면 단추에 있던 초점이 사라짐: " + r;
        // 한글을 조합하는 중('회' 다음 '사')에 다시 그려도 글자가 두 번 들어가지 않음. 조합하다 멈춰 있으면 잠시 뒤에 그림
        for (const stop of [false, true]) {
          await ev(`(()=>{const i=document.getElementById("calTitle");i.focus();i.value="회";i.setSelectionRange(1,1);window._drew=0;return 1})()`); await c.send("Input.imeSetComposition", { text: "사", selectionStart: 1, selectionEnd: 1 }); await redraw();
          if (await ev("window._drew")) return "한글을 조합하는 중에 칸을 바꿈"; if (stop) await sleep(1300); else { await c.send("Input.insertText", { text: "사" }); await sleep(300); }
          r = await ev(`document.activeElement.id+"|"+document.getElementById("calTitle").value+"|"+window._drew`); if (r !== "calTitle|회사|1") return "한글 조합이 깨짐(" + (stop ? "멈춤" : "끝냄") + "): " + r;
        }
        await ev(`window.finApi=_fin;loadStock("KO")`); if (!(await waitFor(`!!state.data&&state.data.symbol==="KO"&&!!state.data.quote`))) return "종목이 안 열림";
        await ev(`localStorage.removeItem("${pre ? "en_" : ""}aic_stk3_KO");window._ai=aiApi;window.aiApi=()=>new Promise(r=>setTimeout(()=>r({aiUnavailable:true,error:"-"}),900));runAiAnalysis();switchView("calc");1`); await sleep(300); await ev(`document.getElementById("r_buy").value="123";1`); await sleep(1200); await ev("window.aiApi=_ai;1");
        if ((await ev("state.view")) !== "calc" || (await val("r_buy")) !== "123") return "AI 분석이 늦게 오면 계산기에 쓰던 값이 지워짐: " + (await val("r_buy"));
        const pf = (q, p) => ev(`setList("portfolio",[{ticker:"AAPL",name:"Apple",qty:${q},price:${p}}]);1`); await pf(10, 180); await ev(`switchView("portfolio")`); if (!(await waitFor(`typeof pfEdit==="function"`))) return "포트폴리오가 안 열림"; await ev(`pfEdit("AAPL")`);
        await pf(25, 200); await redraw(); r = [await val("peQ"), await val("peP")].join(); if (r !== "25,200") return "다른 기기에서 바뀐 수량이 옛 값으로 되돌아감: " + r;
        await ev(`document.getElementById("peQ").value="12";document.getElementById("pT").value="MS";1`); await pf(30, 210); await redraw(); r = [await val("peQ"), await val("peP"), await val("pT")].join(); if (r !== "12,210,MS") return "쓰던 수량이 지워지거나 나머지 칸이 옛 값임: " + r;
        r = await ev(`(()=>{const F=window.fetch,u=_fb.user;window.fetch=(a,b)=>String(a&&a.url||a).includes("/api/me")?new Promise(r=>setTimeout(()=>r(new Response('{"premium":false}')),300)):F(a,b);_fb.user={uid:"t",email:"",getIdToken:async()=>"t"};const done=syncPremiumFromServer().finally(()=>{window.fetch=F;_fb.user=u}),i=document.getElementById("pT");i.focus();i.value="NVDA 엔비";i.setSelectionRange(4,4);return done.then(()=>{const a=document.activeElement;return a.id+"|"+a.value+"|"+a.selectionStart})})()`); if (r !== "pT|NVDA 엔비|4") return "로그인 확인이 끝나면 쓰던 글이 지워짐: " + r;
        await ev(`window.finApi=(t,o)=>t==="quotes"?Promise.resolve({quotes:{AAPL:{price:200},KO:{price:60}}}):_fin(t,o);setList("alerts",[{id:1,ticker:"AAPL",name:"Apple",dir:"ge",price:100},{id:2,ticker:"KO",name:"Coca-Cola",dir:"ge",price:900}]);switchView("alerts");alEdit(2);document.getElementById("aePrice").value="777.5";1`); await ev("checkAlerts()"); await sleep(300);
        r = await ev(`[getList("alerts").find(a=>a.id===1).done,(document.getElementById("aePrice")||{}).value,document.activeElement.id].join()`); if (r !== "true,777.5,aePrice") return "알림을 고치는 중에 다른 알림이 목표가에 닿으면 적던 값이 지워짐: " + r; await ev(`window._alEd=null;setList("alerts",[]);1`);
        await ev(`setList("portfolio",[]);setList("watchlist",[]);window.finApi=(t,o)=>t==="chart_events"?Promise.reject(new Error("-")):_fin(t,o);loadStock("PEP")`); if (!(await waitFor(`!!state.data&&state.data.symbol==="PEP"&&!!state.data.quote`))) return "종목이 안 열림"; await ev(`loadStock("KO")`); if (!(await waitFor(`!!state.data&&state.data.symbol==="KO"&&!!state.data.quote`))) return "종목이 안 열림"; await ev(`window.finApi=_fin;history.back()`);
        if (!(await waitFor(`!!state.data&&state.data.symbol==="PEP"&&!!state.data.events`, 12000))) return "못 받은 실적·배당 표시를 뒤로 왔을 때 다시 받지 않음";
      });
      await flow(`${lang} 종목을 연달아 고르면 마지막 종목, 치는 동안 주소 그대로, 목록은 Esc·Tab으로 닫힘`, async () => {
        await nav(pre + "/"); await ev(`loadStock("MSFT");loadStock("TSLA")`); if (!(await ready("TSLA"))) return "마지막에 고른 종목이 안 열림: " + (await at());
        await ev(`loadStock("AMD");switchView("calc")`); await sleep(2500); if ((await ev("state.view+state.loading")) !== "calcfalse" || (await at()) !== pre + "/#calc") return "받는 중에 옮긴 화면이 바뀜: " + (await at());
        await ev(`loadStock("KO")`); if (!(await ready("KO"))) return "종목이 안 열림"; const u = await at();
        await ev(`(()=>{const i=document.getElementById("tin");i.focus();i.value="appl";i.dispatchEvent(new Event("input",{bubbles:true}));render();return 1})()`); if ((await at()) !== u || (await ev("state.symbol+document.getElementById('tin').value")) !== "KOappl") return "검색어를 치면 주소·종목이 바뀜: " + (await at());
        const open = () => ev(`!!document.getElementById("acBox")`);
        await ev(`(()=>{const i=document.getElementById("tin");i.focus();i.dispatchEvent(new Event("input",{bubbles:true}));return 1})()`); if (!(await open())) return "추천 목록이 안 열림";
        await ev(`loadPart("peers")`); if (!(await ev(`document.activeElement.id==="tin"&&document.getElementById("tin").value==="appl"`)) || !(await open())) return "자료가 늦게 오면 검색칸에서 쓰던 글이 끊김";
        await key("Escape", 27); await sleep(1500); if (await open()) return "Esc로 닫은 목록이 다시 열림"; await key("ArrowDown", 40); if (!(await open())) return "아래 화살표로 목록이 안 열림";
        await key("Tab", 9); await key("Tab", 9); if (await open()) return "Tab으로 벗어나도 목록이 화면을 가림";
        await ev(`loadStock("없는회사zq")`); await sleep(300); const e = await ev(`[document.querySelector("#app .err")?1:0,document.getElementById("tin").value]`); if (e.join() !== "1,없는회사zq") return "찾지 못한 안내가 없음: " + e; if (!(await back(u))) return "찾지 못한 화면에서 뒤로 가지 못함";
        if (!(await waitFor(`!!document.getElementById("alPrice")`))) return "알림 가격 칸이 없음"; await ev(`(()=>{const i=document.getElementById("alPrice");i.focus();i.value="123";return 1})()`); await ev(`loadPart("peers")`); if ((await ev(`document.activeElement.id+document.getElementById("alPrice").value`)) !== "alPrice123") return "자료가 늦게 오면 쓰던 알림 가격이 지워짐";
      });
      await flow(`${lang} 좁은 화면(320px) 넘침 없음, 계산기 칸 이름, 바로 들어온 주소의 첫 화면`, async () => {
        await c.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
        try {
          for (const [p, ok] of [["/#compare", `!!document.getElementById("cmpIn")`], ["/#calc", `!!document.getElementById("d_y")`], ["/stock/KO", `!!state.data&&!!state.data.quote`], ["/#cal", `document.getElementById("app").innerText.length>300`], ["/#my", `document.getElementById("app").innerText.length>60`]]) {
            await nav(pre + p); if (!(await waitFor(ok))) return p + " 화면이 안 뜸"; await sleep(400); const w = await ev("document.documentElement.scrollWidth"); if (w > 321) return p + " 화면이 옆으로 넘침: " + w + "px";
            if (p === "/#calc") { const no = await ev(`[...document.querySelectorAll("#app input")].filter(i=>!(i.labels&&i.labels[0]&&i.labels[0].innerText.trim())).length`); if (no) return "이름 없는 계산기 칸 " + no + "개"; await setIn("r_buy", "180"); await setIn("r_sell", "200"); await setIn("r_qty", "10"); await clickOn("calcReturn()"); if (!/200/.test(await ev(`document.getElementById("r_out").innerText`))) return "수익률 계산이 안 됨"; }
          }
          await c.send("Network.setBlockedURLs", { urls: ["*/js/app-*", ...NO_ADS] }); // 앱 파일이 늦을 때
          await nav(pre + "/stock/NVDA"); const v = await ev(`[getComputedStyle(document.querySelector("#app>*")).visibility,document.title]`); if (v[0] !== "hidden" || !/^NVDA/.test(v[1])) return "앱이 뜨기 전에 홈 글이 보임: " + v;
          await sleep(7600); if ((await ev(`getComputedStyle(document.querySelector("#app>*")).visibility`)) !== "visible") return "앱을 못 불러와도 글이 계속 가려짐";
        } finally { await c.send("Network.setBlockedURLs", { urls: NO_ADS }); await c.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); }
      });
      await flow(`${lang} 관심종목 순서·그룹, % 알림 계산·수정`, async () => {
        await nav(pre + "/#watchlist");
        const r = await ev(`(async()=>{setList("watchlist",[{ticker:"AAPL",name:"Apple"},{ticker:"KO",name:"Coca-Cola"}]);wlEdit();wlMove("KO",-1);wlSetGroup("KO","A<b>");wlEdit();wlPick("Ab");const n=document.querySelectorAll("#wlList li").length;wlPick("");return [getList("watchlist").map(x=>x.ticker+(x.g||"")).join(),n]})()`);
        if (r[0] !== "KOAb,AAPL" || r[1] !== 1) return "순서·그룹이 맞지 않음: " + JSON.stringify(r);
        // 그룹을 적고 Tab으로 다음 칸, 이어서 마우스로 바로 '완료'
        await ev(`(()=>{const b=document.getElementById("cookieBar");if(b)b.remove();setList("watchlist",[{ticker:"AAPL",name:"Apple"},{ticker:"KO",name:"Coca-Cola"}]);wlEdit();document.querySelector(".wl-gi").focus();return 1})()`); await c.send("Input.insertText", { text: "반도체" }); await key("Tab", 9);
        const g = await ev(`(()=>{const a=document.activeElement,l=a.closest("[data-t]");return [l?l.dataset.t:"",a.tagName,getList("watchlist")[0].g,(document.querySelector('.wl-g [data-g="반도체"]')||{}).textContent,document.querySelectorAll("#wlGs option").length].join()})()`); if (g !== "AAPL,BUTTON,반도체,반도체 1,1") return "그룹을 적고 다음 칸으로 가면 초점이 사라지거나 묶음이 안 바뀜: " + g;
        await ev(`document.querySelectorAll(".wl-gi")[1].focus();1`); await c.send("Input.insertText", { text: "<음료>" }); const w = await tap('#app [onclick="wlEdit()"]'); if (w) return w; const e = await ev(`[window._wlEdit,getList("watchlist")[1].g,document.querySelectorAll(".wl-g [data-g]").length].join()`); if (e !== "false,음료,3") return "그룹을 적고 바로 '완료'를 누르면 한 번에 안 끝남: " + e;
        await ev(`wlPick("음료");wlEdit();document.querySelector(".wl-gi").focus();document.querySelector(".wl-gi").select();1`); await c.send("Input.insertText", { text: "반도체" }); await key("Tab", 9); const k = await ev(`[...document.querySelectorAll(".wl-g [data-g]")].map(b=>b.textContent+(b.classList.contains("on")?"*":"")).join("/")+"|"+document.querySelectorAll("#wlList li").length`); await ev("wlEdit()"); if (!/\/반도체 2\/음료 0\*\|1$/.test(k) || (await ev(`document.querySelectorAll("#wlList li").length`)) !== 2) return "보던 묶음에서 그룹을 바꾸면 편집 중에 줄이 사라지거나, 끝낸 뒤 전체가 안 보임: " + k; await ev(`wlPick("");1`);
        await nav(pre + "/stock/NVDA"); if (!(await waitFor(`!!document.getElementById("alPrice")`))) return "알림 입력칸이 없음";
        await setIn("alDir", "dn"); await setIn("alPrice", "10"); await clickOn("addAlert('NVDA'"); await sleep(300);
        const a = ((await LS("alerts")) || [])[0]; if (!a || a.pct !== 10 || a.dir !== "le" || Math.abs(a.price / a.from - 0.9) > 0.001) return "10% 하락 목표가가 맞지 않음: " + JSON.stringify(a);
        await nav(pre + "/#alerts"); await waitFor(`typeof alEdit==="function"&&!!document.querySelector('[onclick^="alEdit"]')`); await clickOn("alEdit("); await sleep(200);
        await setIn("aeDir", "ge"); await setIn("aePrice", "99999"); await clickOn("alSave("); await sleep(400);
        const b = ((await LS("alerts")) || [])[0]; if (!b || b.id !== a.id || b.price !== 99999 || b.pct) return "수정이 저장되지 않음: " + JSON.stringify(b);
        await ev(`setList("alerts",[]);setList("watchlist",[]);1`);
      });
      await flow(`${lang} 캘린더: CPI·고용 일정, 목록 검색 / 차트 확대·이동`, async () => {
        await nav(pre + "/#cal"); if (!(await waitFor(`typeof ECON_EVENTS!=="undefined"&&["bls-cpi","bls-jobs","fomc"].every(k=>ECON_EVENTS.some(e=>String(e.rid||"").startsWith(k)&&e.at>Date.now()))`, 15000))) return "앞으로의 CPI·고용·FOMC 일정이 없음";
        const n = await ev(`(()=>{calView("list");calFind("CPI");const n=document.querySelectorAll("#cvUp .cv-it").length;calView("month");return n})()`); if (!n) return "CPI로 찾은 일정이 없음";
        // 화면만 이 폴더 것이고 자료는 운영에서 읽을 때(배포 전 자동 시험), 운영 서버에 아직 없는 자료는 건너뜀
        const cb = LOCAL && !(await ev(`fetch("/api/finance?type=release_cal").then(r=>r.json()).then(d=>Array.isArray(d.world))`)) ? "" : await ev(`(()=>{const T=Date.now(),o={};for(const b of ["ecb","boe","boj","bok","lpr"]){const x=ECON_EVENTS.filter(e=>String(e.rid||"").startsWith(b+"-")&&Date.parse(e.d)>T-864e5)[0];if(!x)return b+" 다음 일정 없음";evInfo(x.t);const p=document.getElementById("evInfoBg"),n=p?p.innerText.trim().length:0;if(p)p.remove();if(n<60||/not ready yet|준비되지 않았어요/.test(p.innerText))return b+" 설명이 안 열림";o[b]=x.d}const en=document.documentElement.lang==="en",far=ECON_EVENTS.find(e=>{const m=/^(boj|bok)-(\\d{4})(\\d\\d)(\\d\\d)$/.exec(e.rid||"");return m&&!e.at&&(Date.parse(m[2]+"-"+m[3]+"-"+m[4])-Date.parse(e.d)!==(en?864e5:0)||en&&!/ in (Tokyo|Seoul)/.test(e.note))});if(far)return "도쿄·서울 일정의 날짜가 맞지 않음 "+far.rid+" "+far.d+" "+far.note;return ECON_EVENTS.some((x,i)=>ECON_EVENTS.some((y,j)=>j>i&&x.d===y.d&&x.t===y.t))?"같은 일정이 두 번 나옴":""})()`); if (cb) return "중앙은행 일정: " + cb;
        await nav(pre + "/stock/NVDA"); if (!(await waitFor(`!!(window.state||state).data&&!!((state.data.candles||[]).length)`, 20000))) return "차트 자료가 없음";
        const z = await ev(`(()=>{stab("chart");const a=_ch.v.length;chStep("in");const b=_ch.v.length;chStep("old");return [a,b,state.co]})()`); if (!(z[1] < z[0] && z[2] > 0)) return "확대·이동이 안 됨: " + JSON.stringify(z);
        // 분 봉의 시각은 한국어 화면이 한국 시각, 영어 화면이 뉴욕 시각. 눈금 글자가 읽을 수 있는 크기인지
        const ko = lang === "한국어"; await ev(`changePeriod("5m")`); if (!(await waitFor(`state.period==="5m"&&(state.data.candles||[]).length>1&&!!window._ch&&_ch.v[_ch.v.length-1].t===state.data.candles[state.data.candles.length-1].t`, 15000))) return "5분 차트가 안 열림";
        const c5 = await ev(`(()=>{const t=_ch.v[_ch.v.length-1].t*1000,i=document.getElementById("chInfo").innerText,w=${ko} ? new Date(t+324e5).toISOString().slice(11,16) : new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit"}).format(t)+" ET",h=Math.min(...[...document.querySelectorAll("#chSvg text")].map(e=>e.getBoundingClientRect().height)),x=[...document.querySelectorAll("#chSvg text")].map(e=>e.textContent).join(" ");return !i.includes(w)?"5분 봉의 시각이 다름: "+i.slice(0,40)+" (맞는 값 "+w+")":!${ko}&&/[가-힣]/.test(i+x)?"영어 차트에 한글: "+i.slice(0,40):h<9?"차트 글자가 작음 "+h.toFixed(1)+"px":""})()`); if (c5) return c5;
      });
      await flow(`${lang} 장 상태·휴장 일정·시세 기준 시각, 번역이 멈춰도 뉴스가 나옴`, async () => {
        const ko = lang === "한국어";
        await nav(pre + "/#cal"); if (!(await waitFor(`!!document.getElementById("mktPill")&&document.getElementById("mktPill").textContent.includes(ppSession().t)`))) return "위쪽 장 상태가 계산과 다름";
        let r = await ev(`(()=>{calView("list");const n=${ko ? '["휴장","공휴일","조기 폐장"]' : '["closed","holiday","half day"]'}.map(w=>{calFind(w);return document.querySelectorAll("#cvUp a.cv-it.mkt").length});calFind("");calView("month");return n.join()})()`); if (!/^(\d{2}|[89]),(\d{2}|[89]),[1-9]$/.test(r)) return "앞으로 1년의 휴장일이 목록에서 찾아지지 않음: " + r;
        // 지금 시각을 바꿔 가며 문구만 확인(px = 지금, 마지막 거래, 받은 때): 정규장, 프리마켓에 보는 지난 종가, 개장 직후의 어제 값,
        // 장중에 받아 마감 뒤에 보는 값, 개장 전에 받아 개장 뒤에 보는 값, 이튿날 보는 장중 값, 프리마켓 가격, 정규장이 열리거나 기준 종가가 다르면 사라짐, 다시 받을 때
        r = await ev(`(()=>{const D=Date.now,at=(s,f)=>{Date.now=()=>Date.parse(s+"Z");try{return f()}finally{Date.now=D}},T=t=>Date.parse(t+"Z"),px=(s,t,g)=>at(s,()=>pxAt(T(t),g&&T(g)).txt),old=(s,g)=>at(s,()=>+pxOld(T(g))),tx=h=>{const e=document.createElement("i");e.innerHTML=h;return e.textContent},x={k:"pre",price:190,change:-10,changePercent:-5,t:Date.parse("2026-12-28T12:05Z")};return [px("2026-12-28T14:41","2026-12-28T14:40"),px("2026-12-28T12:06","2026-12-24T18:00"),px("2026-12-29T14:31","2026-12-28T21:00"),px("2026-12-28T21:10","2026-12-28T15:30","2026-12-28T15:30"),px("2026-12-28T15:05","2026-12-24T18:00","2026-12-28T14:20"),px("2026-12-29T15:00","2026-12-28T15:30","2026-12-28T15:30"),at("2026-12-28T12:06",()=>tx(extHtml(x,{price:200}))),at("2026-12-28T14:31",()=>extHtml(x)),at("2026-12-28T12:06",()=>extHtml(x,{price:4000})),at("2026-12-29T12:06",()=>extHtml(x)),old("2026-12-29T01:30","2026-12-28T15:30")+""+old("2026-12-29T12:00","2026-12-28T21:25")+old("2026-12-29T14:31","2026-12-28T21:25")+old("2026-12-28T15:35","2026-12-28T15:30")].join("|").replace(/\\s/g," ")})()`);
        const want = (ko ? "23:40 기준|12/24 정규장 종가|12/28 정규장 종가|00:30 기준|12/24 정규장 종가|12/29 00:30 기준|프리마켓 $190.00 ▼ 5.00% 21:05 기준" : "as of 9:40 AM ET|Dec 24 close|Dec 28 close|as of 10:30 AM ET|Dec 24 close|as of Dec 28, 10:30 AM ET|Pre-market $190.00 ▼ 5.00% as of 7:05 AM ET") + "||||1010"; if (r !== want) return "시세 기준 시각 문구가 다름: " + r;
        await nav(pre + "/stock/NVDA"); if (!(await waitFor(`!!document.getElementById("hdrAt")`, 20000))) return "종목 화면이 안 열림";
        r = await ev(`[state.data.quote.t||0,document.getElementById("hdrAt").textContent,ppSession().k].join("|")`); if (!/정규장 종가|기준|close|as of/.test(r) && r !== "0||reg") return "시세 옆에 기준 시각이 없음: " + r; // 운영 서버가 아직 시각을 보내지 않으면 정규장에는 비어 있음
        await nav(pre + "/#news"); if (!(await waitFor(`(window._news||[]).length>0`, 20000))) return "뉴스가 안 옴";
        if (!(await waitFor(`_trBusy===0`, 45000))) return "'옮기는 중'이 45초 넘게 남음";
        r = await ev(`(()=>{trSet(true);paintTr();const e=document.querySelector(".tr-note"),a=e?e.textContent+"|"+!!e.querySelector("button"):"없음";trSet(false);paintTr();return a+"|"+(e?e.textContent:"")})()`);
        if (ko ? !/원문 제목.*\|true\|$/.test(r) : !["없음|", "|false|"].includes(r)) return "번역이 안 될 때의 안내가 다름: " + r;
        // 가짜 번역 서버: 앞 화면의 늦은 실패와 새로고침으로 끊긴 요청은 '번역 안 됨'으로 적지 않고, 진짜 실패만 적음
        r = await ev(`(async()=>{const R=window.reqJson,I=t=>[{title:t}];window.reqJson=async(u,o,m,g)=>{if(!/api.(ai|translate)/.test(u))return R(u,o,m,g);if(/translate/.test(u))return{res:{ok:true,status:200},d:{}};const a=JSON.parse(o.body).context.titles[0]==="a";await new Promise(s=>setTimeout(s,a?400:50));return{res:{ok:true,status:200},d:a?{aiUnavailable:true}:{items:["나"]}}};
          try{trSet(false);const b=I("b"),o=[];await Promise.all([translateTitles(I("a")),translateTitles(b)]);o.push(b[0]._ko,trOff());dispatchEvent(new Event("pagehide"));await translateTitles(I("a"));o.push(trOff());_gone=0;await translateTitles(I("a"));o.push(trOff(),_trBusy);return o.join()}finally{window.reqJson=R;trSet(false);paintTr()}})()`);
        if (r !== "나,false,false,true,0") return "번역 실패를 잘못 셈: " + r;
        // 나라를 잇달아 고르면 늦게 온 앞 나라의 뉴스가 뒤 나라를 덮지 않음
        r = await ev(`(async()=>{const R=window.reqJson;window.reqJson=async(u,o,m,g)=>{const c=(/worldnews.*country=(KR|JP)/.exec(u)||[])[1];if(!c)return R(u,o,m,g);await new Promise(s=>setTimeout(s,c==="KR"?500:50));return{res:{ok:true,status:200},d:{news:[{title:c,url:"https://example.com/"+c,source:"x",datetime:1,category:"x",_ko:c}]}}};
          try{setNewsCountry("KR");setNewsCountry("JP");await new Promise(s=>setTimeout(s,900));return _news.map(x=>x.title).join()}finally{window.reqJson=R;["KR","JP"].forEach(c=>localStorage.removeItem("${ko ? "" : "en_"}c_world_"+c));setNewsCountry("")}})()`);
        if (r !== "JP") return "늦게 온 앞 나라의 뉴스가 화면을 덮음: " + r;
      });
      await flow(`${lang} 가격 알림 입력 검증·등록·도달 감지(NVDA)`, async () => {
        await nav(pre + "/tour.html"); await nav(pre + "/stock/NVDA"); // 앞 흐름이 같은 주소를 열어 두었으면 새로고침이 되어 보던 탭이 남음
        if (!(await waitFor(`!!document.getElementById("alPrice")`))) return "개요 탭에 목표가 입력칸이 없음. 화면: " + (await appText()).replace(/\s+/g, " ").slice(0, 160);
        await setIn("alPrice", "-5"); await clickOn("addAlert('NVDA'"); await sleep(300);
        if (((await LS("alerts")) || []).length) return "음수 목표가가 저장됨";
        const px = await quote("NVDA"); if (!(px > 0)) return "시세를 못 받음";
        await setIn("alPrice", (px * 0.5).toFixed(2)); await setIn("alDir", "ge"); await clickOn("addAlert('NVDA'"); await sleep(400);
        if (((await LS("alerts")) || []).length !== 1) return "목표가 등록이 안 됨";
        await nav(pre + "/#alerts");
        const hit = await waitFor(`(()=>{const a=JSON.parse(localStorage.getItem("alerts")||"[]")[0];return a&&a.done?a.hitPrice:0})()`, 75000);
        if (!hit) return "현재가가 목표가(현재가의 50%) 이상인데 75초 안에 도달로 바뀌지 않음";
        if (Math.abs(hit - px) / px > 0.03) return `도달 가격 ${hit}이 실제 시세 ${px}와 다름`;
        await sleep(600); const txt = await appText(); if (BAD.test(txt)) return "화면에 '" + txt.match(BAD)[0] + "' 노출";
      });
      await flow(`${lang} 포트폴리오 입력 검증·평가손익 계산(AAPL 10주 × $180)`, async () => {
        await nav(pre + "/#portfolio");
        if (!(await waitFor(`!!document.getElementById("pT")`))) return "입력칸이 없음";
        for (const [q, p] of [["-5", "100"], ["5", "-100"], ["0", "100"]]) {
          await setIn("pT", "MSFT"); await setIn("pQty", q); await setIn("pP", p); await clickOn("addPort()"); await sleep(250);
          if (((await LS("portfolio")) || []).some((h) => h.ticker === "MSFT")) return `잘못된 값(수량 ${q}, 평단 ${p})이 저장됨`;
        }
        await setIn("pT", "aapl"); await setIn("pQty", "10"); await setIn("pP", "180"); await clickOn("addPort()"); await sleep(400);
        const pf = (await LS("portfolio")) || []; const h = pf.find((x) => x.ticker === "AAPL");
        if (!h || h.qty !== 10 || h.price !== 180) return "AAPL 10주 $180 저장 안 됨: " + JSON.stringify(pf);
        await clickOn("refreshPort()");
        const lbl = lang === "한국어" ? "평가금액" : "Market value";
        const amount = new RegExp(lbl + "\\s*\\$([0-9,]+)"); // 이름만 보고 읽으면 시세가 오기 전 화면("평가금액 기준" 등)을 읽게 됨
        const txt = await waitFor(`(()=>{const t=document.getElementById("app").innerText;return ${amount}.test(t)?t:""})()`);
        if (!txt) return "평가금액 숫자가 안 나옴";
        const px = await quote("AAPL"), m = txt.match(amount);
        if (Math.abs(num(m[1]) - px * 10) > Math.max(2, px * 10 * 0.005)) return `평가금액 $${m[1]} ≠ 실제 ${px}×10=$${(px * 10).toFixed(0)}`;
        if (BAD.test(txt)) return "화면에 '" + txt.match(BAD)[0] + "' 노출";
      });
      await flow(`${lang} 모의투자 예약·손절 체결 규칙, 포트폴리오 기여도(정해 둔 시세)`, async () => {
        // 시세를 고정해 계산만 확인. 끝나면 새로 열어 원래 함수로 돌아감
        const stub = `(()=>{const Q=window.TQ={AAPL:100,KO:50},r=finApi;finApi=async(t,p={})=>t==='quotes'?{quotes:Object.fromEntries(p.symbols.split(',').filter(s=>Q[s]).map(s=>[s,{price:Q[s],changePercent:0}]))}:t==='quote'&&Q[p.symbol]?{price:Q[p.symbol],changePercent:0,change:0,prevClose:Q[p.symbol]}:t==='profile'?{finnhubIndustry:'Technology'}:t==='candle'?{candles:[]}:r(t,p);return 1})()`;
        await nav(pre + "/#paper"); if (!(await waitFor(`typeof openSheet==="function"`))) return "모의투자 화면이 안 열림"; await ev(stub);
        if (!(await waitFor(`(()=>{const b=document.querySelector(".ppFab");if(!b)return 0;const q=b.getBoundingClientRect(),e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return !!(e&&e.closest(".ppFab"))})()`, 6000))) return "휴대폰에서 주문하기 버튼이 가려져 눌리지 않음";
        const ck = await ev(`(async()=>{const z=ms=>new Promise(r=>setTimeout(r,ms)),vis=()=>getComputedStyle(document.getElementById("cookieBar")).visibility;cookieSettings();await z(500);const b=document.querySelector(".ppFab"),q=b.getBoundingClientRect(),e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(!(e&&e.closest(".ppFab")))return "쿠키 안내가 주문하기 버튼을 덮음";openSheet("buy","");await z(300);if(vis()!=="hidden")return "쿠키 안내가 주문창을 덮음";closeSheet();await z(500);if(vis()!=="visible")return "주문창을 닫아도 쿠키 안내가 돌아오지 않음";document.querySelector("#cookieBar [data-v=denied]").click();return ""})()`);
        if (ck) return ck;
        const a = await ev(`(async()=>{["paperPos","paperOrders","paperPending"].forEach(k=>setList(k,[]));paperSetCash(100000);const o=(x)=>Object.assign({id:Math.random(),ts:Date.now(),ticker:"AAPL",side:"buy",qty:10},x);setList("paperPending",[o({otype:"limit",limit:200,sl:5}),o({otype:"limit",limit:90,qty:1})]);await refreshPaper();const b=getList("paperPos")[0];TQ.AAPL=94;await refreshPaper();return [b&&b.avg,b&&b.sl,getList("paperPos").length,(getList("paperOrders")[0]||{}).type,ppPending().length]})()`);
        if (JSON.stringify(a) !== '[100,5,0,"sl",1]') return "지정가는 현재가 100에 체결, 5% 손절은 94에서 매도여야 함: " + JSON.stringify(a);
        await ev(`render();location.hash="portfolio";1`); if (!(await waitFor(`!!document.getElementById("pT")`))) return "다시 그린 직후 이동하면 포트폴리오가 안 열림"; await ev(stub);
        const p = await ev(`(async()=>{setList("portfolio",[{ticker:"AAPL",qty:10,price:80},{ticker:"KO",qty:10,price:60},{ticker:"ZZZZ",qty:1,price:10}]);pQ={};await pfLoad(true);const r=pfCalc(getList("portfolio"));return [r.now,r.pnl,r.miss.join(),+(r.rows.reduce((s,x)=>s+(x.pl||0),0)/r.base*100-r.pct).toFixed(6)]})()`);
        if (JSON.stringify(p) !== '[1510,100,"ZZZZ",0]') return "포트폴리오 합계·기여도가 맞지 않음: " + JSON.stringify(p);
        await ev(`["portfolio","paperPos","paperOrders","paperPending","paperClosed"].forEach(k=>setList(k,[]));["paperCash","paperRealized"].forEach(k=>localStorage.removeItem(k));1`);
      });
      await flow(`${lang} 모의투자: 닫은 동안 닿은 예약·손절을 그때 가격으로 체결(정해 둔 봉)`, async () => {
        await nav(pre + "/#paper"); if (!(await waitFor(`typeof ppReplay==="function"`))) return "모의투자 화면이 안 열림";
        // 한 봉 = [분, 시, 고, 저, 종]. 손계산: 지정가 매수 98 → 저가 97인 봉에서 98, 시가 95면 95. 손절 5%(98 → 93.1), 같은 봉에서 손절·익절이 다 닿으면 손절
        const r = await ev(`(()=>{const T0=Date.now()-864e5,B=a=>a.map(x=>({t:Math.floor(T0/1000)+x[0]*60,o:x[1],h:x[2],l:x[3],c:x[4]})),O=x=>Object.assign({id:Math.random(),ts:T0-2000,ticker:"AAPL",side:"buy",qty:10},x);
          const go=(pos,pend,bars,cash=1e5)=>{setList("paperPos",pos);setList("paperPending",pend);setList("paperOrders",[]);setList("paperClosed",[]);paperSetCash(cash);const x=ppReplay(bars);return [x.rows.map(r=>[(r[0]-Math.floor(T0/1000)*1000)/6e4,r[1],r[2],r[4]].join(":")).join(" "),ppPos().map(p=>p.ticker+p.qty+"@"+p.avg).join(),ppPending().length,x.drop.length].join("|")};
          const P=(sl,tp)=>[{ticker:"AAPL",qty:10,avg:100,sl,tp}],out=[
            go([],[O({otype:"limit",limit:98,sl:5})],{AAPL:B([[0,100,101,99,100],[5,99,100,97,99],[10,98,99,92,94]])}),
            go([],[O({otype:"limit",limit:98})],{AAPL:B([[0,95,96,94,95]])}),
            go([],[O({otype:"stop",stop:105})],{AAPL:B([[0,100,104,99,100],[5,103,106,102,105]])}),
            go([],[O({otype:"stoplimit",stop:105,limit:104})],{AAPL:B([[0,100,106,99,105.5],[5,105,106,103,104]])}),
            go(P(5,10),[],{AAPL:B([[0,100,111,94,100]])}), go(P(5,10),[],{AAPL:B([[0,112,113,111,112]])}), go(P(5,10),[],{AAPL:B([[0,100,109,96,100]])}),
            go(P(0,0),[O({side:"sell",otype:"limit",limit:103,qty:4})],{AAPL:B([[0,100,104,99,101]])}),
            go([],[O({otype:"limit",limit:98,ts:T0+3e5+1})],{AAPL:B([[0,99,99,97,98],[5,99,99,97,98]])}),
            go([],[O({ticker:"KO",otype:"limit",limit:50}),O({otype:"limit",limit:98})],{AAPL:B([[5,97,98,96,97]]),KO:B([[0,49,50,48,49]])},1000),
            go(P(5,0),[O({side:"sell",otype:"limit",limit:110})],{AAPL:B([[0,100,111,94,100]])}), go(P(5,0),[O({side:"sell",otype:"limit",limit:110})],{AAPL:B([[0,111,112,94,100]])})];
          return out.join("\\n")})()`);
        const want = ["5:buy:AAPL:98 10:sell:AAPL:93.1||0|0", "0:buy:AAPL:95|AAPL10@95|0|0", "5:buy:AAPL:105|AAPL10@105|0|0", "5:buy:AAPL:104|AAPL10@104|0|0", "0:sell:AAPL:95||0|0", "0:sell:AAPL:112||0|0", "|AAPL10@100|0|0", "0:sell:AAPL:103|AAPL6@100|0|0", "|" + "|1|0", "0:buy:KO:49|KO10@49|0|1", "0:sell:AAPL:95||0|1", "0:sell:AAPL:111||0|0"].join("\n");
        if (r !== want) return "손계산과 다름:\n" + r;
        // 화면을 닫았다 여는 전체 흐름(이틀 전에 마지막으로 확인). 봉: 60시간 전 100, 20시간 전 저가 88, 1시간 전 100. KO는 50 → 5로 10:1 분할
        const w = await ev(`(async()=>{const now=Date.now(),H=36e5,bar=(h,p,l)=>({t:Math.floor((now-h*H)/1000),o:p,h:p+(p>9?1:.1),l:l||p-(p>9?1:.1),c:p}),old=now-48*H,out=[],set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));let cd="ok",qd=1;window._cn=0;
          window.finApi=async(k,p={})=>{if(k==="quotes"||k==="quote"){if(!qd)throw 0;return k==="quote"?{price:100,changePercent:0}:{quotes:Object.fromEntries(p.symbols.split(",").map(s=>[s,{price:s==="KO"?5:100,changePercent:0}]))}}if(k==="candle"){_cn++;if(cd==="err")throw 0;if(cd==="empty")return {candles:[]};return {candles:p.symbol==="KO"?[bar(60,5),bar(20,5),bar(0,5)]:[bar(60,100),bar(20,100,88),bar(1,100),bar(0,100)]}}return {}};
          const go=async(name,pos,pend,seen,f)=>{setList("paperPos",pos);setList("paperPending",pend);setList("paperOrders",[]);paperSetCash(1e5);set("paperSeen",seen);_ppHold={};_ppWait=new Set();_ppTry={};paperQ={};PP.late=null;cd="ok";qd=1;if(f)await f();else await refreshPaper();out.push(name+": "+getList("paperOrders").map(o=>[o.type,o.ticker,o.price,Math.round((now-o.ts)/H)].join(" ")).join(" + ")+" | "+ppPos().map(p=>p.ticker+p.qty+"@"+p.avg).join())};
          const A=(x)=>Object.assign({ticker:"AAPL",qty:10,avg:100},x),sig="10|100|10|0",sn=(s,p=100)=>({AAPL:[old,p,s]}),lim={id:1,ts:old,side:"buy",ticker:"AAPL",qty:10,otype:"limit",limit:100.5,sl:10};
          await go("닫기 전부터 있던 손절",[A({sl:10})],[],sn(sig));
          await go("팔았다가 지금 다시 삼",[A({sl:10})],[],sn("5|80|10|0"));
          await go("지금 막 손절을 고침",[A({sl:10})],[],sn("10|100|0|0"));
          await go("봉을 한 번 못 받음",[],[lim],sn(""),async()=>{cd="err";await refreshPaper();cd="ok";_ppTry={};await refreshPaper()});
          await go("빈 봉 뒤에 다시 받음",[A({sl:10})],[],sn(sig),async()=>{cd="empty";await refreshPaper();const k=ppPos().length;cd="ok";_ppTry={};await refreshPaper();if(!k)out.push("빈 봉으로 체결")});
          await go("시세가 끊긴 동안은 확인으로 치지 않음",[A({sl:10})],[],sn(sig),async()=>{paperQ.AAPL={price:100};qd=0;cd="err";await refreshPaper();if(ppSeen().AAPL[0]!==old)out.push("확인 시각이 옮겨짐")});
          await go("두 탭",[A({sl:10})],[],sn(sig),async()=>{const f=finApi;window.finApi=async(k,p)=>{const r=await f(k,p);if(k==="candle")set("paperSeen",{AAPL:[now-9,100,sig]});return r};await refreshPaper();window.finApi=f});
          await go("분할",[{ticker:"KO",qty:2,avg:50,sl:10}],[{id:2,ts:old,side:"buy",ticker:"KO",qty:1,otype:"limit",limit:40}],{KO:[old,50,"2|50|10|0"]},async()=>{await refreshPaper();render();out.push(document.querySelectorAll(".ppLate").length+" "+ppSeen().KO[1]+" "+ppPos()[0].qty+" "+(/undefined|NaN|Invalid/.test(document.getElementById("app").innerText)||document.documentElement.scrollWidth>innerWidth+2?"깨짐":"ok"));
            openSheet("buy","KO");PP.otype="limit";PP.limit="3";PP.qty="1";PP.quote={price:5};{const b=document.createElement("div");b.id="ppConfirmBg";b.className="show";(document.getElementById("ppConfirmBg")||b).className="show";if(!document.getElementById("ppConfirmBg"))document.body.appendChild(b)}await ppSubmit();closeSheet();await refreshPaper();out.push("멈춘 동안 주문 "+ppPending().length+" "+ppPos().length);
            const H=_ppHold;ppSplit("KO",1);await refreshPaper();_ppHold={KO:{k:10,s:"x"}};ppSplit("KO",1);await refreshPaper();out.push(ppPending()[0].limit+" "+ppPending()[0].qty)});
          await go("켜 둔 채 분할",[{ticker:"KO",qty:2,avg:50,sl:10}],[],{KO:[now-2e4,50,"2|50|10|0"]});out.push((_ppHold.KO||{}).k+"");
          await go("정말 크게 내림",[A({sl:30})],[],{AAPL:[now-2e4,130,"10|100|30|0"]},async()=>{const f=finApi;window.finApi=async(k,p)=>k==="candle"?{candles:[bar(60,130),bar(20,130),bar(0,60,59)]}:k==="quotes"?{quotes:{AAPL:{price:60,changePercent:0}}}:f(k,p);await refreshPaper();window.finApi=f});
          const crash=async(name,cs,pos,after)=>go(name,[pos],[],{AAPL:[now-2e4,100,[pos.qty,pos.avg,pos.sl,0].join("|")]},async()=>{const f=finApi;window.finApi=async(k,p)=>k==="candle"?{candles:cs}:k==="quotes"?{quotes:{AAPL:{price:75,changePercent:0}}}:f(k,p);await refreshPaper();render();if(after)await after();window.finApi=f});
          await crash("늦은 시세 뒤의 급락",[bar(60,100),bar(20,100),bar(.1,75),bar(.05,75),bar(0,75)],A({sl:10}));
          await crash("봉을 못 받는 동안",[],A({sl:10}),async()=>{out.push([..._ppWait].join()+" "+document.querySelectorAll(".ppLate").length+" "+ppStale("AAPL"))});
          out.push(Object.keys(_ppHold).length+" "+ppSplitK(15.5)+" "+ppSplitK(1.32).toFixed(3)+" "+ppSplitK(.1)+" "+ppSplitK(1.13));
          return out.join("\\n")})()`);
        const wantW = ["닫기 전부터 있던 손절: sl AAPL 90 20 | ", "팔았다가 지금 다시 삼:  | AAPL10@100", "지금 막 손절을 고침:  | AAPL10@100", "봉을 한 번 못 받음: limit AAPL 100 0 | AAPL10@100", "빈 봉 뒤에 다시 받음: sl AAPL 90 20 | ", "시세가 끊긴 동안은 확인으로 치지 않음:  | AAPL10@100", "두 탭:  | AAPL10@100", "1 50 2 ok", "멈춘 동안 주문 1 1", "4 10", "분할:  | KO20@5", "켜 둔 채 분할:  | KO2@50", "10", "정말 크게 내림: sl AAPL 60 0 | ", "늦은 시세 뒤의 급락: sl AAPL 75 0 | ", "AAPL 1 true", "봉을 못 받는 동안:  | AAPL10@100", "0 16 1.333 0.1 0"].join("\n");
        if (w !== wantW) return "닫은 동안의 체결이 맞지 않음:\n" + w;
        await ev(`["paperPos","paperOrders","paperPending","paperClosed"].forEach(k=>setList(k,[]));["paperCash","paperRealized","paperSeen"].forEach(k=>localStorage.removeItem(k));1`); await nav(pre + "/tour.html"); // 바꿔 둔 함수를 버림
      });
      await flow(`${lang} 화면 오류 기록: 우리 파일의 오류만, 세 건까지, 개인 정보 없이`, async () => {
        await nav(pre + "/?q=secretword#watch"); if (!(await waitFor(`typeof _logErr==="function"&&window._rendered`))) return "앱이 안 열림";
        const r = await ev(`(()=>{const S=[];window._errTest=1;_errN=0;_errS={};Object.defineProperty(navigator,"sendBeacon",{configurable:true,value:(u,b)=>{S.push([u,b]);return true}});const at=n=>"Error: x\\n    at f ("+location.origin+"/js/app-ko.js?v=abc:"+n+":7)";
          _logErr("광고 오류","https://ads.example.com/x.js:1:1");_logErr("a",at(5));_logErr("a",at(5));window.dispatchEvent(new ErrorEvent("error",{message:"b",filename:location.origin+"/home.js?v=1",lineno:9}));_logErr("c",at(6));_logErr("d",at(7));delete navigator.sendBeacon;window._errTest=0;
          const b=S.map(x=>JSON.parse(x[1]));return JSON.stringify([S.length,S[0][0],b.map(x=>x.m+"@"+x.f).join(),b[0].w===state.view,b[0].l,/secretword|http/.test(JSON.stringify(b)),Object.keys(b[0]).join("")])})()`);
        const want = JSON.stringify([3, "/api/finance?type=err", "a@app-ko.js:5,b@home.js:9,c@app-ko.js:6", true, lang === "영어" ? "en" : "ko", false, "mfvlwb"]);
        return r === want ? "" : "보내는 내용이 다름: " + r;
      });
      await flow(`${lang} 모의투자 매수 2주·매도 1주 금액 계산(AAPL)`, async () => {
        await nav(pre + "/#paper");
        if (!(await waitFor(`typeof openSheet==="function"`))) return "모의투자 화면이 안 열림";
        const trade = async (side, q) => {
          await ev(`openSheet(${JSON.stringify(side)},"AAPL")`);
          if (!(await waitFor(`!!(PP.quote&&PP.quote.price>0&&document.getElementById("ppQtyIn"))`))) return "주문창 시세가 안 들어옴";
          await setIn("ppQtyIn", String(q));
          if (!(await waitFor(`!document.getElementById("ppSubmit").disabled`, 5000))) return "주문 버튼이 켜지지 않음";
          await ev(`document.getElementById("ppSubmit").click()`); await sleep(400);
          if (!(await clickOn("ppSubmit()"))) return "확인 창의 주문 버튼이 없음";
          await sleep(4000); return "";
        };
        let w = await trade("buy", 2); if (w) return "매수: " + w;
        const o1 = ((await LS("paperOrders")) || [])[0], pos1 = ((await LS("paperPos")) || []).find((x) => x.ticker === "AAPL");
        const cash1 = await LS("paperCash");
        if (!o1 || o1.side !== "buy" || !pos1 || pos1.qty !== 2) return "매수 체결 기록이 없음";
        if (Math.abs(cash1 - (100000 - 2 * o1.price)) > 1e-6) return `현금 ${cash1} ≠ 100000 − 2×${o1.price}`;
        w = await trade("sell", 1); if (w) return "매도: " + w;
        const o2 = ((await LS("paperOrders")) || [])[0], pos2 = ((await LS("paperPos")) || []).find((x) => x.ticker === "AAPL");
        const cash2 = await LS("paperCash"), real = await LS("paperRealized"), fee = o2.price * 0.0000206;
        if (!o2 || o2.side !== "sell" || !pos2 || pos2.qty !== 1) return "매도 체결 기록이 없음";
        if (Math.abs(cash2 - (cash1 + o2.price - fee)) > 1e-6) return `매도 후 현금 ${cash2} 계산 불일치`;
        if (Math.abs(real - ((o2.price - pos1.avg) - fee)) > 1e-6) return `실현손익 ${real} 계산 불일치`;
        const txt = await appText(); if (BAD.test(txt)) return "화면에 '" + txt.match(BAD)[0] + "' 노출";
      });
    }
    c.close();
  } finally { proc.kill(); await sleep(500); try { rmSync(prof, { recursive: true, force: true }); } catch {} }
}

// ── 실행 ──
console.log(`ASTRO IRON 스모크 테스트 · ${BASE} · ${new Date().toISOString()}`);
if (!argv.includes("--no-http")) await httpChecks();
if (BROWSER) await browserChecks();
if (argv.includes("--flows")) await flowChecks();
let fail = 0, lastGroup = "";
for (const x of results) {
  if (x.group !== lastGroup) { console.log("\n[" + x.group + "]"); lastGroup = x.group; }
  console.log(`  ${x.warn ? "△" : x.ok ? "✓" : "✗"} ${x.name}${x.detail ? "  — " + x.detail : ""}`);
  if (process.env.GITHUB_ACTIONS && !x.ok && !x.warn) console.log("::error title=" + x.name.replace(/[,:\n]/g, " ").slice(0, 120) + "::" + String(x.detail || "").slice(0, 900).replace(/%/g, "%25").replace(/\r?\n/g, "%0A")); // 로그인하지 않아도 이유를 볼 수 있게
  if (!x.ok) fail++;
}
console.log(`\n결과: ${results.length - fail}/${results.length} 통과${fail ? ` · 실패 ${fail}` : ""}`);
process.exit(fail ? 1 : 0);
