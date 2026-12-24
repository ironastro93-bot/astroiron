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
          const u = m.params.response.url; (THIRD.test(u) ? warn : bad).push(m.params.response.status + " " + u.slice(0, 110));
        }
      });
      await c.send("Runtime.enable"); await c.send("Network.enable"); await c.send("Page.enable");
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
        return {W,sW,over,broken,sw,h1,title:document.title};
      })()` });
      const v = result.value || {}, problems = [];
      if (went.errorText) problems.push("접속 실패 " + went.errorText); // 오류 페이지를 정상으로 세지 않게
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
    await c.send("Runtime.enable"); await c.send("Page.enable");
    await c.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const ev = async (expression) => { const r = await c.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]); return r.result.value; };
    const nav = async (path) => { const l = new Promise((r) => c.on((m) => m.method === "Page.loadEventFired" && r())); await c.send("Page.navigate", { url: BASE + path }); await Promise.race([l, sleep(20000)]); await sleep(1200); };
    const waitFor = async (expr, ms = 20000) => { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await ev(expr); if (v) return v; } catch {} await sleep(400); } return null; };
    const LS = (k) => ev(`JSON.parse(localStorage.getItem(${JSON.stringify(k)})||"null")`);
    const setIn = (id, v) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return 1})()`);
    const clickOn = (prefix) => ev(`(()=>{const e=[...document.querySelectorAll("[onclick]")].find(x=>x.getAttribute("onclick").startsWith(${JSON.stringify(prefix)}));if(!e)return false;e.click();return true})()`);
    const appText = () => ev(`(document.getElementById("app")||document.body).innerText`);
    const quote = (s) => ev(`fetch("/api/finance?type=quote&symbol=${s}").then(r=>r.json()).then(j=>j.price)`);
    const BAD = /\bNaN\b|undefined|\[object Object\]/;
    const [pi, pn] = opt("--part", "1/1").split("/").map(Number); let fi = 0; // --part 1/2: 나눠서 동시에 돌릴 때
    async function flow(name, fn) {
      if (argv.includes("--only") ? !name.includes(opt("--only")) : fi++ % pn !== pi - 1) return; // --only 글: 이름에 그 글이 있는 흐름만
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
        await ev("openInvite();openBrief()"); await sleep(300); if ((await d()) !== 2) return "창 두 개의 기록이 맞지 않음";
        await back(N); if (!(await shown("inviteModal")) || (await shown("briefModal"))) return "위에 있는 창부터 닫히지 않음"; await back(N); if (await shown("inviteModal")) return "아래 창이 안 닫힘";
        await ev("openInvite()"); await sleep(300); await ev(`closeInvite();loadStock("AAPL")`); if (!(await ready("AAPL"))) return "창에서 종목으로 가지 못함";
        if (!(await back(N)) || (await ev("state.view")) !== "news") return "창에서 연 종목에서 뒤로 가면 앞 화면이 아님: " + (await at());
        await ev(`switchView("paper")`); if (!(await waitFor(`typeof openSheet==="function"`))) return "모의투자를 못 불러옴"; await ev(`window._fin=finApi;window.finApi=(...x)=>new Promise(r=>setTimeout(r,250)).then(()=>_fin(...x));openSheet("buy","AAPL")`); if (!(await waitFor(`dlgOpen("ppSheet")&&history.state.dlg===1`, 6000))) return "주문 창 기록이 없음";
        if (!(await back(pre + "/#paper")) || (await shown("ppSheet"))) return "뒤로가기로 주문 창이 안 닫힘"; await sleep(1200); await ev("window.finApi=_fin;1"); // 시세가 늦게 와도 닫은 창이 다시 열리면 안 됨
        if (await shown("ppSheet")) return "닫은 주문 창이 시세를 받은 뒤 다시 열림"; if ((await d()) !== 0 || (await at()) !== pre + "/#paper") return "주문 창을 닫은 뒤 화면이 바뀜";
      });
      await flow(`${lang} 종목을 연달아 고르면 마지막 종목, 치는 동안 주소 그대로, 목록은 Esc·Tab으로 닫힘`, async () => {
        await nav(pre + "/"); await ev(`loadStock("MSFT");loadStock("TSLA")`); if (!(await ready("TSLA"))) return "마지막에 고른 종목이 안 열림: " + (await at());
        await ev(`loadStock("AMD");switchView("calc")`); await sleep(2500); if ((await ev("state.view+state.loading")) !== "calcfalse" || (await at()) !== pre + "/#calc") return "받는 중에 옮긴 화면이 바뀜: " + (await at());
        await ev(`loadStock("KO")`); if (!(await ready("KO"))) return "종목이 안 열림"; const u = await at();
        await ev(`(()=>{const i=document.getElementById("tin");i.focus();i.value="appl";i.dispatchEvent(new Event("input",{bubbles:true}));render();return 1})()`); if ((await at()) !== u || (await ev("state.symbol+document.getElementById('tin').value")) !== "KOappl") return "검색어를 치면 주소·종목이 바뀜: " + (await at());
        const key = async (k, code) => { for (const type of ["rawKeyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code }); await sleep(200); }, open = () => ev(`!!document.getElementById("acBox")`);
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
          await c.send("Network.enable"); await c.send("Network.setBlockedURLs", { urls: ["*/js/app-*"] }); // 앱 파일이 늦을 때
          await nav(pre + "/stock/NVDA"); const v = await ev(`[getComputedStyle(document.querySelector("#app>*")).visibility,document.title]`); if (v[0] !== "hidden" || !/^NVDA/.test(v[1])) return "앱이 뜨기 전에 홈 글이 보임: " + v;
          await sleep(7600); if ((await ev(`getComputedStyle(document.querySelector("#app>*")).visibility`)) !== "visible") return "앱을 못 불러와도 글이 계속 가려짐";
        } finally { await c.send("Network.setBlockedURLs", { urls: [] }); await c.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); }
      });
      await flow(`${lang} 관심종목 순서·그룹, % 알림 계산·수정`, async () => {
        await nav(pre + "/#watchlist");
        const r = await ev(`(async()=>{setList("watchlist",[{ticker:"AAPL",name:"Apple"},{ticker:"KO",name:"Coca-Cola"}]);wlEdit();wlMove("KO",-1);wlSetGroup("KO","A<b>");wlEdit();wlPick("Ab");const n=document.querySelectorAll("#wlList li").length;wlPick("");return [getList("watchlist").map(x=>x.ticker+(x.g||"")).join(),n]})()`);
        if (r[0] !== "KOAb,AAPL" || r[1] !== 1) return "순서·그룹이 맞지 않음: " + JSON.stringify(r);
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
        const cb = LOCAL && !(await ev(`fetch("/api/finance?type=release_cal").then(r=>r.json()).then(d=>Array.isArray(d.world))`)) ? "" : await ev(`(()=>{const T=Date.now(),o={};for(const b of ["ecb","boe","boj","bok","lpr"]){const x=ECON_EVENTS.filter(e=>String(e.rid||"").startsWith(b+"-")&&Date.parse(e.d)>T-864e5)[0];if(!x)return b+" 다음 일정 없음";evInfo(x.t);const p=document.getElementById("evInfoBg"),n=p?p.innerText.trim().length:0;if(p)p.remove();if(n<60)return b+" 설명이 안 열림";o[b]=x.d}return ECON_EVENTS.some((x,i)=>ECON_EVENTS.some((y,j)=>j>i&&x.d===y.d&&x.t===y.t))?"같은 일정이 두 번 나옴":""})()`); if (cb) return "중앙은행 일정: " + cb;
        await nav(pre + "/stock/NVDA"); if (!(await waitFor(`!!(window.state||state).data&&!!((state.data.candles||[]).length)`, 20000))) return "차트 자료가 없음";
        const z = await ev(`(()=>{stab("chart");const a=_ch.v.length;chStep("in");const b=_ch.v.length;chStep("old");return [a,b,state.co]})()`); if (!(z[1] < z[0] && z[2] > 0)) return "확대·이동이 안 됨: " + JSON.stringify(z);
      });
      await flow(`${lang} 가격 알림 입력 검증·등록·도달 감지(NVDA)`, async () => {
        await nav(pre + "/stock/NVDA");
        if (!(await waitFor(`!!document.getElementById("alPrice")`))) return "개요 탭에 목표가 입력칸이 없음";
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
  if (!x.ok) fail++;
}
console.log(`\n결과: ${results.length - fail}/${results.length} 통과${fail ? ` · 실패 ${fail}` : ""}`);
process.exit(fail ? 1 : 0);
