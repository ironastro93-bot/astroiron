// ASTRO IRON 품질 점검 — smoke.mjs(페이지·보안·관심종목·모의투자)가 보지 않는 부분을 확인한다. 추가 설치 없음(Node 22+, 이 PC의 Chrome/Edge)
//
//   node _tools/qa.mjs data                 금융 데이터: 응답 시간·오류, 갱신 지연, 빠진 값·이상한 값, 서로 맞는지
//   node _tools/qa.mjs ai                   AI 서버 코드(가짜 응답, 무료): 잘림·재시도·예비 모델 전환·오류 처리
//   node _tools/qa.mjs guard                서버 코드(가짜 응답, 무료): 요청 제한, 점검 기능 잠금, 응답 없는 상대, 알림 발송이 한 기기 때문에 멈추지 않는지
//   node _tools/qa.mjs journey [--lang ko]  실제 조작: 검색→종목→관심→새로고침, 포트폴리오 백업·복원, 뉴스 지도, 캘린더
//   node _tools/qa.mjs layout [--lang en]   휴대폰·태블릿·PC × 밝은·어두운 테마: 넘침·오류·읽기 어려운 글자
//   node _tools/qa.mjs calls                첫 화면·종목 화면이 같은 데이터를 두 번 부르는지, 화면 전환 시간
//   node _tools/qa.mjs ai-live [--lang en]  실제 AI 답변 1회(하루 무료 횟수 1회 사용) — 완결성·언어·가격 일치
//   공통: --base http://localhost:5175  --edge(Edge로 실행)  --max 초(기본 55, 넘으면 브라우저를 닫고 '미완료'로 끝냄)
//
// 지키는 것: 알림 발송 주소(/api/push-*)는 부르지 않는다. 결제·글쓰기·로그인도 하지 않는다. 브라우저는 새 프로필로 하나만 띄우고 반드시 닫는다.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const MODE = argv[0], BASE = String(opt("--base", "https://astroiron.com")).replace(/\/$/, ""), MAX = +opt("--max", 55) * 1000;
const LANGS = [["ko", "한국어", ""], ["en", "영어", "/en"]].filter((l) => !opt("--lang") || l[0] === opt("--lang"));
const PF = "C:/Program Files", BIN = (argv.includes("--edge") ? [PF + " (x86)/Microsoft/Edge/Application/msedge.exe", PF + "/Microsoft/Edge/Application/msedge.exe"]
  : [process.env.CHROME, PF + "/Google/Chrome/Application/chrome.exe", PF + " (x86)/Google/Chrome/Application/chrome.exe"]).find((p) => p && existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
const T0 = Date.now(), left = () => MAX - (Date.now() - T0);
function rec(name, bad, note = "", warn = false) { out.push({ bad: !!bad, warn: !bad && warn }); console.log((bad ? "✗ " : warn ? "△ " : "✓ ") + name + (bad ? " — " + bad : note ? " — " + note : "")); }

// ── 금융 데이터 ──
async function data() {
  const st = [], api = async (q) => { await sleep(200); const t = Date.now(); let j = null, s = 0; try { const r = await fetch(`${BASE}/api/finance?type=${q}`, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "astroiron-qa" } }); s = r.status; j = await r.json(); } catch { /* 아래에서 실패로 기록 */ } st.push({ q, ms: Date.now() - t, ok: s === 200 && !!j }); return j || {}; };
  const near = (a, b, p) => Math.abs(a - b) <= Math.abs(b) * p, isN = (v) => typeof v === "number" && isFinite(v);
  for (const s of ["AAPL", "NVDA", "KO"]) {
    const q = await api("quote&symbol=" + s), c = (await api(`candle&symbol=${s}&resolution=1d`)).candles || [], f = (await api("financials&symbol=" + s)).metrics || {}, last = c[c.length - 1], P = [], W = [];
    if (!(q.price > 0)) P.push("현재가 없음");
    else {
      if (isN(q.prevClose) && isN(q.changePercent) && Math.abs((q.price / q.prevClose - 1) * 100 - q.changePercent) > 0.1) P.push(`등락률 ${q.changePercent.toFixed(2)}%가 전일 종가 계산과 다름`);
      if (q.low > q.price * 1.001 || q.high < q.price * 0.999) W.push("현재가가 당일 고가·저가 밖");
      if (last && !near(last.c, q.price, 0.05)) P.push(`차트 마지막 값 $${last.c.toFixed(2)}와 현재가 $${q.price} 차이 5% 초과`);
      if (f.per > 0 && f.eps > 0 && !near(f.per * f.eps, q.price, 0.05)) W.push(`PER×EPS=$${(f.per * f.eps).toFixed(2)}, 현재가 $${q.price}`);
      if (f.high52 && q.price > f.high52 * 1.02) W.push("현재가가 52주 최고가보다 높음");
    }
    if (c.length < 200) P.push("일봉 부족 " + c.length);
    if (last && Date.now() / 1000 - last.t > 5 * 86400) P.push("차트가 5일 넘게 갱신 안 됨");
    if (c.some((x) => !(x.c > 0) || x.h < x.l)) P.push("일봉에 이상한 값");
    const miss = ["per", "eps", "high52", "low52"].filter((k) => !isN(f[k])); if (miss.length) P.push("재무 값 없음: " + miss);
    rec(s + " 시세·차트·재무", P.join(", "), W.join(", ") || `$${q.price}, 일봉 ${c.length}개`, W.length > 0);
  }
  const row = (n, a, min, lim) => { const x = (a || []).filter((i) => !(i.price > 0) || !isN(i.changePercent)), big = (a || []).filter((i) => Math.abs(i.changePercent) > lim), dup = (a || []).length - new Set((a || []).map((i) => i.symbol)).size; rec(n, (a || []).length < min ? `개수 부족 ${(a || []).length}/${min}` : x.length ? "값 없음: " + x.map((i) => i.symbol) : dup ? "중복 " + dup : "", big.length ? "변동이 매우 큼: " + big.map((i) => i.symbol + " " + i.changePercent.toFixed(1) + "%") : a.length + "개", big.length > 0); };
  const idx = (await api("indices")).indices; row("지수", idx, 4, 8); row("급등락 종목", (await api("movers")).movers, 10, 30); row("가상자산", (await api("crypto")).crypto, 2, 30);
  const spy = await api("quote&symbol=SPY"), si = (idx || []).find((x) => x.symbol === "SPY"); rec("지수 화면과 종목 화면의 SPY 가격", !spy.price || !si ? "값 없음" : near(spy.price, si.price, 0.01) ? "" : `${si.price} / ${spy.price}`);
  const fx = await api("fx"); rec("원/달러 환율", fx.usdkrw > 900 && fx.usdkrw < 2200 ? "" : "범위 밖: " + fx.usdkrw, String(fx.usdkrw));
  const ev = ((await api("release_cal")).events || []).filter((e) => e.at > Date.now()); rec("경제 발표 일정", ev.length ? "" : "앞으로의 일정 없음", ev.length + "개 예정");
  for (const [n, q] of [["시장 뉴스", "market_news"], ["세계 뉴스(미국)", "worldnews&country=US"]]) {
    const a = (await api(q)).news || [], t = Math.max(0, ...a.map((x) => { const v = x.datetime || x.date || x.at || x.pubDate || 0; return typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : Date.parse(v) || 0; })), h = (Date.now() - t) / 36e5;
    rec(n, !a.length ? "뉴스 없음" : t && h > 24 ? `가장 새 뉴스가 ${h.toFixed(0)}시간 전` : "", `${a.length}건` + (t ? `, 최신 ${Math.max(0, h).toFixed(1)}시간 전` : ", 시각 정보 없음"));
  }
  const ms = st.map((x) => x.ms).sort((a, b) => a - b), slow = st.filter((x) => x.ms > 4000), fail = st.filter((x) => !x.ok);
  rec(`API 오류율 ${fail.length}/${st.length}`, fail.map((x) => x.q).join(", "), `중간값 ${ms[ms.length >> 1]}ms, 최대 ${ms[ms.length - 1]}ms`);
  rec("API 응답 4초 이내", "", slow.length ? slow.map((x) => `${x.q} ${x.ms}ms`).join(", ") : "모두", slow.length > 0);
}

// ── AI 서버 코드: 외부 AI 대신 가짜 응답 ──
async function ai() {
  for (const k of Object.keys(process.env)) if (/API_KEY|^AI_|_MODEL$|^KV_|^UPSTASH/.test(k)) delete process.env[k];
  process.env.NVIDIA_API_KEY = "test";
  let plan = () => ({}), log = []; const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s }), real = globalThis.fetch, ce = console.error; console.error = () => {};
  const src = (await import("node:fs")).readFileSync(new URL("../api/ai.js", import.meta.url), "utf8"), models = [...(src.match(/NV_DEFAULT_MODELS = \[([\s\S]*?)\];/) || ["", ""])[1].matchAll(/^\s*"([^"]+)"/gm)].map((m) => m[1]);
  globalThis.fetch = async (u, o) => { u = String(u?.url || u); if (/nvidia\.com\/v1\/models/.test(u)) return J({ data: models.map((id) => ({ id })) }); if (/chat\/completions/.test(u)) { const b = JSON.parse(o.body); log.push([b.model, b.max_tokens]); const p = plan(b.model, log.length); return p.status ? J({ detail: "UPSTREAM-RAW-ERROR" }, p.status) : J({ choices: [{ message: { content: p.text }, finish_reason: p.cut ? "length" : "stop" }] }); } return J({ c: 100, d: 1, dp: 1, h: 101, l: 99, o: 99, pc: 99 }); };
  const h = (await import("../api/ai.js")).default; let ip = 1;
  const call = async (task, lang, p) => { plan = p; log = []; let r, code = 200; await h({ method: "POST", headers: { host: "astroiron.com", origin: "https://astroiron.com", "x-forwarded-for": "10.9.0." + ip++ }, socket: {}, body: { task, lang, question: "why?", context: { ticker: "T" + String.fromCharCode(64 + ip), name: "Test", price: 100, changePercent: 1 } } }, { status(s) { code = s; return this; }, setHeader() {}, json(x) { r = x; return this; }, end() {} }); return { ...r, code }; };
  const full = JSON.stringify({ shortTermVolatility: "Swings are moderate.", currentRisks: ["Rivals"], growthPotential: "Cloud demand helps.", longTermOutlook: "Depends on margins." }), half = full.slice(0, 60);
  rec("모델 순서를 읽음", models.length < 2 ? "예비 모델이 없음" : "", models.map((m) => m.split("/").pop()).join(" → "));
  for (const lang of ["ko", "en"]) {
    let r = await call("risk", lang, () => ({ text: full })); rec(`${lang} 정상 답변은 그대로`, r.longTermOutlook === "Depends on margins." && log.length === 1 ? "" : JSON.stringify(r).slice(0, 120));
    r = await call("risk", lang, (m, n) => (n === 1 ? { text: half, cut: true } : { text: full })); rec(`${lang} 잘린 답변은 더 길게 한 번 재시도`, r.longTermOutlook && log[1] && log[1][1] > log[0][1] ? "" : JSON.stringify([r, log]).slice(0, 160));
    r = await call("risk", lang, () => ({ text: half, cut: true })); rec(`${lang} 계속 잘리면 반쪽 답 대신 오류 안내`, r.error && !r.longTermOutlook ? (!/끊|cut off/.test(r.error) ? "잘렸다는 안내가 아님: " + r.error : lang === "en" && /[가-힣]/.test(r.error) ? "영어 화면에 한국어 오류: " + r.error : "") : JSON.stringify(r).slice(0, 120), r.error);
    r = await call("chat", lang, () => ({ text: "It rose 2.6% on news. Yields fell to 4.98% and", cut: true })); rec(`${lang} 잘린 대화는 마지막 완성 문장까지만`, r.answer === "It rose 2.6% on news." ? "" : JSON.stringify(r).slice(0, 120));
    r = await call("chat", lang, (m) => (m === models[0] ? { status: 503 } : { text: "Tech rallied today." })); rec(`${lang} 1순위 모델 장애 시 2순위로 전환`, r.answer && log.some((x) => x[0] === models[1]) && !log.some((x) => models.indexOf(x[0]) > 1) ? "" : JSON.stringify([r, log]).slice(0, 160));
    const K = "주가는 93.28달러로 0.5% 올랐습니다.", E = "The stock closed at $93.28 with a modest gain.", own = lang === "ko" ? K : E, oth = lang === "ko" ? E : K;
    for (const [n, t, want] of [["뒤에 붙은 다른 언어 반복을 뺌", own + " " + oth, own], ["앞에 붙은 다른 언어 반복을 뺌", oth + "\n\n" + own, own], ["한 언어 답변은 그대로", own + "\n- Coca-Cola (KO)\n" + own, own + "\n- Coca-Cola (KO)\n" + own]]) { r = await call("chat", lang, () => ({ text: t })); rec(`${lang} ${n}`, r.answer === want ? "" : JSON.stringify(r.answer)); }
    r = await call("chat", lang, () => ({ status: 429 })); rec(`${lang} 이용 한도 초과 시 안내`, /몰려|busy/.test(r.error || "") ? "" : "예상과 다른 안내: " + r.error, r.error);
    r = await call("chat", lang, () => ({ status: 500 })); rec(`${lang} 모든 모델 장애 시 오류 안내`, !r.error ? JSON.stringify(r).slice(0, 120) : /UPSTREAM/.test(r.error) ? "외부 AI의 오류 원문이 이용자에게 보임" : !/받지 못했어요|could not answer/.test(r.error) ? "예상과 다른 안내: " + r.error : lang === "en" && /[가-힣]/.test(r.error) ? "영어 화면에 한국어 오류: " + r.error : "", r.error);
  }
  globalThis.fetch = real; console.error = ce;
}
// ── 서버 보호 장치: 바깥 요청은 모두 가짜 응답(실제 알림·결제·외부 호출 없음) ──
async function guard() {
  for (const k of Object.keys(process.env)) if (/API_KEY|SECRET|^KV_|^UPSTASH|^FIREBASE|^AI_|_MODEL$/.test(k)) delete process.env[k];
  const { generateKeyPairSync } = await import("node:crypto");
  Object.assign(process.env, { FINNHUB_API_KEY: "test", NVIDIA_API_KEY: "test", CRON_SECRET: "right-secret", KAKAO_REST_KEY: "test", FIREBASE_PROJECT_ID: "test",
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: "test", client_email: "t@test", private_key: generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } }).privateKey }) });
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s }), realTimeout = AbortSignal.timeout; let hits = [], plan = () => J({}), noLimit = 0;
  AbortSignal.timeout = (ms) => realTimeout.call(AbortSignal, Math.max(20, ms / 100)); // 기다리는 시간을 100분의 1로
  globalThis.fetch = (u, o = {}) => { u = String(u?.url || u); hits.push(u); if (!o.signal) noLimit++; const r = plan(u, o); return r === "hang" ? new Promise((_, no) => o.signal && o.signal.addEventListener("abort", () => no(o.signal.reason))) : Promise.resolve(r); };
  const call = async (h, { q = {}, ip = "1.1.1.1", auth, cookie, method = "GET" } = {}) => { const r = { code: 200, head: {}, body: null };
    const res = { status(s) { r.code = s; return res; }, setHeader(k, v) { r.head[k.toLowerCase()] = v; }, getHeader: (k) => r.head[k.toLowerCase()], json(o) { r.body = o; return res; }, send(b) { r.body = b; return res; }, end(b) { r.body = b ?? r.body; }, redirect(c, u) { r.code = c; r.head.location = u; }, get statusCode() { return r.code; }, set statusCode(v) { r.code = v; } };
    await h({ method, query: q, url: "/x?" + new URLSearchParams(q), headers: { "x-forwarded-for": ip, ...(auth ? { authorization: "Bearer " + auth } : {}), ...(cookie ? { cookie } : {}) } }, res); return r; };
  const fin = (await import("../api/finance.js")).default, many = async (n, o) => { let ok = 0, last; for (let i = 0; i < n; i++) { last = await call(fin, o); if (last.code !== 429) ok++; } return { ok, last }; };

  let m = await many(320, { q: { type: "sparkline", symbol: "bad!" }, ip: "2.0.0.1" });
  rec("화면용 자료는 한 사람이 1분에 300번까지", m.ok === 300 && m.last.code === 429 && m.last.head["retry-after"] && /1분/.test(m.last.body.error) ? "" : `${m.ok}번 뒤 ${m.last.code}`);
  m = await call(fin, { q: { type: "sparkline", symbol: "bad!" }, ip: "2.0.0.2" }); rec("다른 사람은 영향 없음", m.code === 400 ? "" : "응답 " + m.code);
  m = await many(70, { q: { type: "stock_og", t: "!!" }, ip: "2.0.0.3" }); rec("공유 이미지는 1분에 60번까지", m.ok === 60 ? "" : m.ok + "번");
  const macro = (await import("../api/macro.js")).default, cd = { chart: { result: [{ timestamp: [1, 2], indicators: { quote: [{ close: [10, 11] }] }, meta: { regularMarketTime: 2 } }] } }; plan = () => J(cd);
  const mc = []; for (let i = 0; i < 125; i++) mc.push((await call(macro, { q: { group: "commodity" }, ip: "2.0.0.5" })).code); rec("금리·환율·원자재는 나오고 1분에 120번까지", mc.filter((c) => c === 200).length === 120 && mc[124] === 429 ? "" : [...new Set(mc)].join("/") + " · 200이 " + mc.filter((c) => c === 200).length + "번");
  { // 발표 일정: 출처 한 곳이 끊겨도 그 일정이 사라지지 않고, 빠진 목록은 오래 저장하지 않음
    const now = Date.now, t0 = now(), day = new Date(t0 + 40 * 864e5), Y = day.getUTCFullYear(), M = day.getUTCMonth(), ymd = Y + String(M + 1).padStart(2, "0") + "15";
    const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][M], T = (s) => new Response(s);
    const ics = (n) => `BEGIN:VEVENT\nDTSTART;TZID=US-Eastern:${ymd}T083000\nSUMMARY:${n}\nEND:VEVENT\n`, fed = `${Y} FOMC Meetings <div class="fomc-meeting__month"><strong>${MO}</strong></div><div class="fomc-meeting__date">14-15</div>`;
    let down = true, skip = 0; plan = (u) => /bls\.ics/.test(u) ? T(ics("Consumer Price Index")) : /bea\.gov/.test(u) ? T(ics("Personal Income and Outlays")) : /federalreserve/.test(u) ? (down ? J({}, 500) : T(fed)) : T(`<p>${MO} ${Y} ${MO.slice(0, 3)}. 15, ${Y} 08:30 AM</p>`);
    Date.now = () => now() + skip; const at = async (d, min) => { down = d; skip += min * 6e4; const r = await call(fin, { q: { type: "release_cal" }, ip: "2.0.0.6" }); return [r.body.events.filter((e) => /^fomc/.test(e.id)).length, r.body.events.length > 1, /s-maxage=300$/.test(r.head["cache-control"])].join(); };
    const seen = [await at(true, 0), await at(false, 1), await at(false, 6), await at(true, 400), await at(false, 6)].join(" / "); Date.now = now;
    rec("일정 출처 한 곳이 끊겨도 전에 받은 일정을 유지하고 5분 뒤 다시 받음", seen === "0,true,true / 0,true,true / 1,true,false / 1,true,true / 1,true,false" ? "" : seen);
  }
  m = await many(400, { q: { type: "daily_sitemap" }, ip: "2.0.0.4" }); rec("검색엔진이 읽는 페이지는 1분 400번도 막지 않음", m.ok === 400 ? "" : m.ok + "번에서 막힘");
  plan = (u) => (/finnhub/.test(u) ? J([{ headline: "h", source: "s", url: "https://x.test/" + hits.length, datetime: 1 }]) : J({}));
  const sym = (i) => "T" + String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + Math.floor(i / 26)), codes = []; hits = [];
  for (let i = 0; i < 52; i++) codes.push((await call(fin, { q: { type: "news", symbol: sym(i) }, ip: "3.0.0.1" })).code);
  const fh = hits.filter((u) => /finnhub/.test(u)).length; rec("한 사람이 공용 데이터 한도(1분 60회)를 다 쓰지 못함", fh === 45 && codes.filter((c) => c === 429).length === 7 ? "" : `새 요청 ${fh}회, 429 ${codes.filter((c) => c === 429).length}회`, "새 요청 45회까지");
  const a = await call(fin, { q: { type: "news", symbol: sym(0) }, ip: "3.0.0.1" }), b = await call(fin, { q: { type: "news", symbol: "ZZ" }, ip: "3.0.0.2" }); rec("한도를 넘어도 저장된 자료는 보이고 다른 사람은 새로 받음", a.code === 200 && a.body.news.length && b.code === 200 && b.body.news.length ? "" : a.code + "/" + b.code);
  for (const t of ["aff_stats", "indexnow_cron"]) { const x = [await call(fin, { q: { type: t }, ip: "4.0.0.1" }), await call(fin, { q: { type: t }, ip: "4.0.0.1", auth: "wrong" })]; rec(t + ": 비밀값 없이는 거절", x.every((r) => r.code === 401) ? "" : x.map((r) => r.code).join("/")); }
  const { secretOk, allow } = await import("../api/_ratelimit.js"), sec = (v) => secretOk({ headers: { authorization: v } });
  rec("비밀값 확인", sec("Bearer right-secret") && !sec("Bearer right-secre") && !sec("Bearer right-secret2") && !sec("") && !secretOk({}) ? "" : "비교가 틀림");

  const aiH = (await import("../api/ai.js")).default; hits = []; let g = await call(aiH);
  rec("AI 상태 주소는 쓸 수 있는지와 회사 수만 알림", JSON.stringify(Object.keys(g.body)) === '["ok","ready","providers"]' && g.body.ready === true && g.body.providers === 1 && !hits.length ? "" : JSON.stringify(g.body).slice(0, 120));
  for (const k of ["diag", "test"]) { g = await call(aiH, { q: { [k]: "1" } }); const w = await call(aiH, { q: { [k]: "1" }, auth: "wrong" }); rec(`AI 모델 점검(${k})은 비밀값 없이는 실행되지 않음`, g.code === 401 && w.code === 401 && !hits.length ? "" : `응답 ${g.code}/${w.code}, 외부 호출 ${hits.length}회`); }
  plan = (u) => (/v1\/models/.test(u) ? J({ data: [] }) : J({ choices: [{ message: { content: "ok" }, finish_reason: "stop" }] })); g = await call(aiH, { q: { diag: "1" }, auth: "right-secret" }); rec("비밀값이 있으면 점검이 됨", g.code === 200 && g.body.nvidiaTest && g.body.nvidiaTest.ok ? "" : JSON.stringify(g.body).slice(0, 120));

  plan = () => "hang"; const soc = (await import("../api/auth-social.js")).default, t0 = Date.now();
  g = await call(soc, { q: { p: "kakao", code: "c", state: "s" }, cookie: "as_state=kakao.en.s" }); rec("로그인 회사가 응답하지 않으면 실패 안내로 돌아옴", g.code === 302 && /\/en\/#loginerr=failed/.test(g.head.location) && Date.now() - t0 < 3000 ? "" : g.code + " " + g.head.location);
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test"; process.env.UPSTASH_REDIS_REST_TOKEN = "t";
  const rl = await import("../api/_ratelimit.js?redis"); hits = []; const ok1 = await rl.allow("k", 1, 60), ok2 = await rl.allow("k", 1, 60); rec("횟수 저장소가 멈춰도 메모리로 계속 셈", ok1 && !ok2 && hits.length === 2 ? "" : [ok1, ok2, hits.length].join("/"));
  hits = []; for (let i = 0; i < 25; i++) await rl.allowRead("r", 100, 60); rec("적게 쓰는 사람은 저장소를 거치지 않음", hits.length === 0 ? "" : hits.length + "회"); await rl.allowRead("r", 100, 60); rec("많이 쓰면 서버 전체가 함께 셈", hits.length === 1 ? "" : hits.length + "회");

  // 알림: 가짜 기기 3대 중 1대가 응답하지 않아도 나머지는 받음
  const dev = (i) => ({ document: { name: `projects/test/databases/(default)/documents/users/u${i}/devices/tok${i}`, fields: { lang: { stringValue: i === 3 ? "en" : "ko" } } } }), sent = [];
  plan = (u, o) => { if (/oauth2\.googleapis/.test(u)) return J({ access_token: "a" }); if (/runQuery/.test(u)) return J(/"users"/.test(o.body) ? [1, 2, 3].map((i) => ({ document: { name: `projects/test/databases/(default)/documents/users/u${i}`, fields: { data: { mapValue: { fields: { watchlist: { arrayValue: { values: [{ mapValue: { fields: { ticker: { stringValue: "NVDA" } } } }] } } } } } } } })) : [1, 2, 3].map(dev));
    if (/fcm\.googleapis/.test(u)) { const m = JSON.parse(o.body).message; if (m.token === "tok2") return "hang"; sent.push(m.token + ":" + m.data.title); return J({ name: "ok" }); }
    if (/calendar\/earnings/.test(u)) { const d = /from=([\d-]+)/.exec(u)[1]; return J({ earningsCalendar: [{ symbol: "NVDA", date: d, hour: "amc" }] }); } if (/search_index/.test(u)) return J({ items: [["NVDA", "엔비디아", "NVIDIA"]] }); if (/redis/.test(u)) return J({ result: "OK" }); return J({}); };
  for (const [n, f] of [["아침 브리핑", "push-daily"], ["실적 전날", "push-earnings"]]) { const h = (await import(`../api/${f}.js`)).default; sent.length = 0;
    const no = await call(h, { ip: "5.0.0.1" }), r = await call(h, { ip: "5.0.0.1", auth: "right-secret" }); rec(`${n} 알림: 비밀값 없이는 거절, 한 기기가 멈춰도 나머지는 발송`, no.code === 401 && r.code === 200 && r.body.sent === 2 && r.body.failed === 1 && sent.length === 2 ? "" : JSON.stringify([no.code, r.code, r.body]).slice(0, 200), sent[0]); }
  rec("서버가 바깥에 보낸 요청은 모두 시간 제한이 있음", noLimit ? noLimit + "회에 제한 없음" : "");
  AbortSignal.timeout = realTimeout;
}
async function aiLive() {
  const [lang] = LANGS[0], q = await (await fetch(BASE + "/api/finance?type=quote&symbol=KO")).json();
  const r = await fetch(BASE + "/api/ai", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ task: "chat", lang, question: lang === "en" ? "Summarize Coca-Cola (KO) today in 4 sentences, including its current price." : "코카콜라(KO)의 오늘 상황을 현재 가격을 넣어 4문장으로 정리해 줘.", context: { ticker: "KO", name: "Coca-Cola", price: q.price, changePercent: q.changePercent } }), signal: AbortSignal.timeout(50000) });
  const j = await r.json(), a = j.answer || ""; if (j.limited) return rec("실제 AI 답변", "", "오늘 무료 횟수를 다 써서 확인하지 못함: " + j.error, true);
  const ko = (a.match(/[가-힣]/g) || []).length, px = [...a.matchAll(/\$\s?([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s?(?:달러|dollars|USD)/g)].map((m) => +(m[1] || m[2]).replace(/,/g, ""));
  console.log(a); rec("답변이 완성된 문장으로 끝남", /[.!?。)\]"”*]\s*$/.test(a) ? "" : a.slice(-60) || j.error || "빈 답변", a.length + "자"); rec("요청한 언어로 답함", (lang === "ko" ? ko > a.length * 0.3 : ko === 0) ? "" : "한글 " + ko + "자");
  rec("답변 속 가격이 실제 시세와 맞음", !px.length ? "" : px.some((v) => Math.abs(v - q.price) <= q.price * 0.01) ? "" : `답변 ${px.join(", ")} / 실제 ${q.price}`, px.length ? "" : "가격을 언급하지 않음", !px.length);
  const src = a.match(/[^.!?。]*(애널리스트|전문가들|analysts?|investors (?:are|remain|continue)|reflects?|driven by|due to|때문에|영향으로|힘입어)[^.!?。]*/i); rec("자료에 없는 이유·전문가 의견을 말하지 않음(가격만 준 질문)", "", src ? "읽고 판단 필요: " + src[0].trim().slice(0, 140) : "", !!src);
}

// ── 브라우저 ──
let kill = async () => {};
async function browser() {
  if (!BIN) throw new Error("브라우저를 찾지 못함");
  const port = 9750 + Math.floor(Math.random() * 200), prof = mkdtempSync(join(tmpdir(), "ai-qa-"));
  const pr = spawn(BIN, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio", "about:blank"], { stdio: "ignore" });
  // Edge는 켜지면서 다른 프로세스로 옮겨 가므로 프로세스 번호로는 못 닫음 → 브라우저에 종료 명령을 보내고, 안 되면 번호로 끔
  kill = async () => {
    kill = async () => {}; const alive = async () => { try { return (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(800) })).json(); } catch { return null; } };
    try { const v = await alive(); if (v) { const c = new WebSocket(v.webSocketDebuggerUrl); await Promise.race([new Promise((r) => { c.onopen = r; c.onerror = r; }), sleep(1500)]); c.send(JSON.stringify({ id: 1, method: "Browser.close" })); for (let i = 0; i < 15 && (await alive()); i++) await sleep(200); } } catch { /* 아래에서 강제로 끔 */ }
    try { if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(pr.pid), "/T", "/F"], { stdio: "ignore" }); else pr.kill("SIGKILL"); } catch { /* 이미 닫힘 */ }
    if (await alive()) console.log("△ 시험용 브라우저가 닫히지 않음: 포트 " + port);
    for (let i = 0; i < 10; i++) { try { rmSync(prof, { recursive: true, force: true }); break; } catch { await sleep(300); } }
  };
  let ok = false; for (let i = 0; i < 60 && !ok; i++) { await sleep(250); try { ok = (await fetch(`http://127.0.0.1:${port}/json/version`)).ok; } catch { /* 켜지는 중 */ } }
  if (!ok) throw new Error("브라우저가 켜지지 않음(메모리 부족일 수 있음)");
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
  let id = 0; const wait = new Map(), errs = [], reqs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); if (w) d.error ? w[1](new Error(d.error.message)) : w[0](d.result); } else if (d.method === "Runtime.exceptionThrown") errs.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split("\n")[0].slice(0, 120)); else if (d.method === "Network.requestWillBeSent") reqs.push(d.params.request.url); };
  const send = (method, params = {}) => new Promise((r, x) => { wait.set(++id, [r, x]); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]); return r.result.value; };
  const until = async (e, ms = 12000) => { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await ev(e); if (v) return v; } catch { /* 불러오는 중 */ } await sleep(200); } return null; };
  const go = async (p, ready = "document.readyState==='complete'") => { await send("Page.navigate", { url: "about:blank" }); await sleep(60); await send("Page.navigate", { url: BASE + p }); return until(ready); };
  const size = (w, h = 850) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
  for (const m of ["Page", "Runtime", "Network"]) await send(m + ".enable");
  await send("Network.setBlockedURLs", { urls: ["*googlesyndication*", "*doubleclick*", "*google-analytics*", "*googletagmanager*"] }); // 광고·통계에 시험 방문이 섞이지 않게
  return { send, ev, until, go, size, errs, reqs };
}
const PX = "(()=>{const e=document.getElementById('hdrPx');return e&&/\\$[\\d,.]+/.test(e.textContent)})()";
async function journey() {
  const b = await browser(); await b.size(390);
  const step = async (n, fn) => { if (left() < 4000) return rec(n, "", "시간이 모자라 확인하지 못함 — --lang으로 나눠 실행", true); b.errs.length = 0; let w; try { w = await fn(); } catch (e) { w = "실행 오류: " + e.message; } rec(n, w || (b.errs.length ? "스크립트 예외: " + b.errs[0] : "")); };
  const LS = (k) => b.ev(`JSON.parse(localStorage.getItem("${k}")||"[]")`);
  for (const [lang, L, pre] of LANGS) {
    await step(`${L} 종목 검색 → 상세 → 관심 추가 → 새로고침 뒤 유지`, async () => {
      if (!(await b.go(pre + "/", "!!document.getElementById('tin')&&document.readyState==='complete'"))) return "첫 화면 검색창이 안 나옴"; await b.ev(`localStorage.removeItem("watchlist")`);
      const word = lang === "ko" ? "코카콜라" : "coca";
      await b.ev(`(()=>{const i=document.getElementById("tin");i.focus();i.value=${JSON.stringify(word)};i.dispatchEvent(new Event("input",{bubbles:true}))})()`);
      if (!(await b.until(`/\\bKO\\b/.test((document.getElementById("acBox")||{}).innerText||"")`))) return `'${word}' 검색 결과에 KO가 없음`;
      await b.ev(`(()=>{const k=t=>document.getElementById("tin").dispatchEvent(new KeyboardEvent("keydown",{key:t,bubbles:true}));const n=acItems.findIndex(x=>x.symbol==="KO");for(let i=0;i<=n;i++)k("ArrowDown");k("Enter")})()`);
      if (!(await b.until(PX))) return "종목 화면에 가격이 안 나옴";
      if (!/KO/.test(await b.ev("document.querySelector('.sd-sym').textContent"))) return "다른 종목이 열림";
      if (!(await b.ev(`(()=>{const e=[...document.querySelectorAll(".sd-head [onclick]")].find(x=>/watch/i.test(x.getAttribute("onclick")));if(e)e.click();return !!e})()`))) return "관심 버튼이 없음";
      await sleep(300); if (!(await LS("watchlist")).some((x) => x.ticker === "KO")) return "관심종목에 저장 안 됨";
      const row = `[...document.querySelectorAll("#app [onclick]")].some(e=>e.getAttribute("onclick")==="loadStock('KO')"&&e.offsetParent)`; if (!(await b.go(pre + "/#watchlist", row))) return ((await LS("watchlist")).some((x) => x.ticker === "KO") ? "저장은 남아 있으나 12초 안에 화면에 안 나옴: " : "저장된 관심종목이 사라짐: ") + (await b.ev("location.hash+' '+state.view+' '+document.getElementById('app').innerText.replace(/\\s+/g,' ').slice(0,160)"));
    });
    await step(`${L} 포트폴리오 새로고침 유지 · 백업 코드로 복원`, async () => {
      await b.ev(`localStorage.setItem("portfolio",JSON.stringify([{ticker:"AAPL",qty:10,price:180}]))`);
      if (!(await b.go(pre + "/#portfolio", "/AAPL/.test((document.getElementById('app')||{}).innerText||'')"))) return "새로고침 뒤 보유 종목이 안 보임";
      const code = await b.ev("backupCode()");
      await b.ev(`localStorage.removeItem("portfolio");localStorage.removeItem("watchlist")`);
      await b.go(pre + "/#watchlist", "typeof importBackup==='function'&&!!document.getElementById('bkIn')"); if (!(await b.ev("!!document.getElementById('bkIn')"))) return "복원 입력칸이 안 나옴";
      await b.ev(`document.getElementById("bkIn").value=${JSON.stringify(code)};importBackup("merge")`); await sleep(400);
      const p = await LS("portfolio"), w = await LS("watchlist"); if (!p.some((x) => x.ticker === "AAPL" && +x.qty === 10 && +x.price === 180) || !w.some((x) => x.ticker === "KO")) return "백업 내용과 다르게 복원됨: " + JSON.stringify([p, w]).slice(0, 120);
    });
    await step(`${L} 뉴스 지도에서 일본 선택 → 일본 뉴스`, async () => {
      if (!(await b.go(pre + "/#map", "!!document.querySelector('#wsvg .wn[data-c=JP]')"))) return "지도에 일본이 안 그려짐";
      await b.ev(`document.querySelector("#wsvg .wn[data-c=JP]").dispatchEvent(new MouseEvent("click",{bubbles:true}))`);
      if (!(await b.until(`state.mapCountry==="JP"&&document.querySelectorAll("#wnews a[href^=http]").length>2`, 15000))) return "지도 옆 일본 뉴스가 안 나옴";
      await b.ev(`document.querySelector("#wnews .morebtn").click()`);
      if (!(await b.until(`state.view==="news"&&state.newsCountry==="JP"&&document.querySelectorAll("#app a[href^=http]").length>2`, 15000))) return "일본 뉴스 목록이 안 나옴";
    });
    await step(`${L} 경제 캘린더 일정 표시 · 자세히 열기`, async () => {
      if (!(await b.go(pre + "/#cal", "ECON_EVENTS.some(e=>e.rid)&&!!document.querySelector('.cv-next')"))) return "공식 발표 일정이 안 나옴";
      const n = await b.ev("document.body.innerText.length"); await b.ev("document.querySelector('.cv-next').click()"); await sleep(500); if ((await b.ev("document.body.innerText.length")) <= n) return "일정을 눌러도 설명이 안 열림";
    });
  }
}
// 화면에 보이는 글자의 대비(3:1 미만이면 읽기 어려움). 배경이 그림·그러데이션이거나 반투명이면 판정하지 않음
const LOOK = `(()=>{const n=s=>(s.match(/[\\d.]+/g)||[]).map(Number),L=c=>{const v=c.slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const bg=e=>{for(;e;e=e.parentElement){const s=getComputedStyle(e);if(s.backgroundImage!=="none"||!/^rgb/.test(s.backgroundColor)||+s.opacity<1)return null;const c=n(s.backgroundColor);if(c[3]===undefined||c[3]===1)return c;if(c[3]>0)return null}return null};const low=new Set(),cut=new Set();
// 글자가 사진 위에 있으면 대비를 판정하지 않음 · 옆으로 미는 목록이 아닌데 화면 오른쪽 밖으로 나간 글자는 잘린 것
const pics=[...document.querySelectorAll("img,video,canvas,picture")].map(x=>x.getBoundingClientRect()).filter(r=>r.width>80&&r.height>60),onPic=r=>pics.some(p=>p.left<=r.left+2&&p.right>=r.left+2&&p.top<=r.top+r.height/2&&p.bottom>=r.top+r.height/2);
const slides=e=>{for(e=e.parentElement;e&&e!==document.body;e=e.parentElement){const s=getComputedStyle(e);if(/auto|scroll/.test(s.overflowX)||/marquee|tick/i.test(e.className)||(s.animationName!=="none"&&/infinite/.test(s.animationIterationCount)))return true}return false};
document.querySelectorAll("#app *,footer *,.sh-main *,main *").forEach(e=>{if(!e.offsetParent||e.closest("[aria-hidden=true],svg")||![...e.childNodes].some(x=>x.nodeType===3&&/[\\p{L}\\d]/u.test(x.textContent)))return;const s=getComputedStyle(e),c=n(s.color),q=e.getBoundingClientRect(),g=document.createRange();g.selectNodeContents(e);if(g.getBoundingClientRect().right>innerWidth+2&&q.width>0&&s.textOverflow!=="ellipsis"&&!slides(e))cut.add(e.textContent.trim().slice(0,16));if(onPic(q))return;const b=bg(e);if(!b||!/^rgb/.test(s.color)||(c[3]!==undefined&&c[3]<1))return;const x=L(c),y=L(b),r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(r<3)low.add(e.textContent.trim().slice(0,16)+" "+r.toFixed(1))});
return {over:document.documentElement.scrollWidth-innerWidth,low:[...low].slice(0,4),cut:[...cut].slice(0,3),bad:(document.body.innerText.match(/\\bNaN\\b|undefined|\\[object Object\\]/)||[])[0]||"",len:document.body.innerText.length}})()`;
async function layout() {
  const b = await browser(), P = [["첫 화면", "/", "document.querySelectorAll('.idxc').length>2"], ["종목", "/#stock/NVDA", PX], ["뉴스", "/#news", "document.querySelectorAll('#app a[href^=http]').length>2"], ["캘린더", "/#cal", "!!document.querySelector('.cv-next')"], ["포트폴리오", "/#portfolio", "document.querySelectorAll('#app input').length>1"]];
  for (const [lang, L, pre] of LANGS) for (const [n, p, ready] of P) {
    if (left() < 6000) { rec(`${L} ${n}`, "", "시간이 모자라 확인하지 못함", true); continue; }
    await b.size(390); b.errs.length = 0; const got = await b.go(pre + p, ready), bad = new Set(), low = new Set(); if (!got) bad.add("내용이 안 나옴");
    for (const th of ["dark", "light"]) { await b.ev(`document.documentElement.setAttribute("data-theme","${th}")`);
      for (const w of [390, 768, 1280]) { await b.size(w); await sleep(450); let r = await b.ev(LOOK); if (r.over > 1 || r.cut.length || r.low.length) { await sleep(1000); r = await b.ev(LOOK); } /* 크기가 바뀌는 순간을 잰 것이면 다시 재면 사라짐 */ const at = `${w}px ${th === "dark" ? "어두운" : "밝은"} 테마`; if (r.over > 1) bad.add(`${at} 가로 넘침 ${r.over}px`); if (r.cut.length) bad.add(`${at} 화면 밖으로 잘린 글자: ${r.cut.join(" / ")}`); if (r.bad) bad.add(`${at} '${r.bad}' 노출`); r.low.forEach((x) => low.add(`${th === "dark" ? "어두운" : "밝은"}: ${x}`)); } }
    if (b.errs.length) bad.add("스크립트 예외: " + b.errs[0]);
    rec(`${L} ${n} (3개 크기 × 2개 테마)`, [...bad].join(", "), low.size ? "읽기 어려운 글자: " + [...low].slice(0, 5).join(" / ") : "", low.size > 0);
  }
}
async function calls() {
  const b = await browser(); await b.size(390); await b.send("Network.setCacheDisabled", { cacheDisabled: true });
  for (const [, L, pre] of LANGS) for (const [n, p, ready] of [["첫 화면", "/", "document.querySelectorAll('.idxc').length>2"], ["종목 화면", "/#stock/AAPL", PX]]) {
    await b.go(pre + "/about.html"); await b.ev("localStorage.clear();sessionStorage.clear()"); b.reqs.length = 0; const t = Date.now(); const ok = await b.go(pre + p, ready), ms = Date.now() - t; await sleep(3500);
    const a = b.reqs.filter((u) => /\/api\//.test(u)).map((u) => u.replace(/^.*\/api\//, "")), d = [...new Set(a.filter((u, i) => a.indexOf(u) !== i))]; rec(`${L} ${n}: API ${a.length}회, 내용 표시 ${ms}ms`, ok ? "" : "내용이 안 나옴", d.length ? "같은 요청 반복: " + d.map((u) => u.slice(0, 60)).join(", ") : "중복 없음", d.length > 0);
  }
  const [, L, pre] = LANGS[0]; await b.go(pre + "/", "typeof switchView==='function'&&document.querySelectorAll('.idxc').length>2"); const r = [];
  for (const v of ["news", "cal", "watchlist", "home"]) r.push(v + " " + (await b.ev(`(async()=>{const t=performance.now();switchView("${v}");await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));return Math.round(performance.now()-t)})()`)) + "ms"); rec(`${L} 화면 전환 시간`, "", r.join(", "));
}

const run = { data, ai, guard, "ai-live": aiLive, journey, layout, calls }[MODE];
if (!run) { console.log("사용법: node _tools/qa.mjs data | ai | guard | journey | layout | calls | ai-live  [--lang ko|en] [--base 주소] [--edge] [--max 초]"); process.exit(2); }
console.log(`ASTRO IRON 품질 점검(${MODE}) · ${/^(ai|guard)$/.test(MODE) ? "로컬 코드" : BASE} · ${argv.includes("--edge") ? "Edge" : "Chrome"} · ${new Date().toISOString()}`);
let done = false, ending = false; const end = async () => { if (ending) return; ending = true; await kill(); const f = out.filter((x) => x.bad).length, w = out.filter((x) => x.warn).length; console.log(`\n결과: ${out.length}개 중 실패 ${f} · 확인 필요 ${w}${done ? "" : " · 미완료(시간 초과 또는 중단)"}`); process.exit(f || !done ? 1 : 0); };
process.on("SIGINT", end); process.on("SIGTERM", end); setTimeout(end, MAX);
try { await run(); done = true; } catch (e) { console.log("중단: " + e.message); }
await end();
