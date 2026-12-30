// ASTRO IRON 품질 점검 — smoke.mjs(페이지·보안·관심종목·모의투자)가 보지 않는 부분을 확인한다. 추가 설치 없음(Node 22+, 이 PC의 Chrome/Edge)
//
//   node _tools/qa.mjs data                 금융 데이터: 응답 시간·오류, 갱신 지연, 빠진 값·이상한 값, 서로 맞는지
//   node _tools/qa.mjs ai                   AI 서버 코드(가짜 응답, 무료): 잘림·재시도·예비 모델 전환·오류 처리
//   node _tools/qa.mjs guard                서버 코드(가짜 응답, 무료): 요청 제한, 점검 기능 잠금, 응답 없는 상대, 알림 발송이 한 기기 때문에 멈추지 않는지
//   node _tools/qa.mjs pay                  결제 확인(가짜 Toss·저장소, 무료): 끊김·지연·중복·바꿔치기에도 이용권이 빠지거나 두 번 늘지 않는지
//   node _tools/qa.mjs journey [--lang ko]  실제 조작: 검색→종목→관심→새로고침, 포트폴리오 백업·복원, 뉴스 지도, 캘린더
//   node _tools/qa.mjs pages [--lang en]    정보 페이지 전 종류를 320px에서: 넘침, 상단·하단 폭, 제목 단계(로컬은 --base http://localhost:5182, serve.mjs --api local)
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

  const minute = async () => { const left = 60000 - (Date.now() % 60000); if (left < 6000) await new Promise((r) => setTimeout(r, left + 50)); }; await minute(); // 1분 단위로 세므로, 세는 도중에 분이 바뀌지 않게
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
  { // 화면 오류 기록: 개인 정보가 지워지고, 많이 보내도 넘치지 않음
    const { cleanErr, saveErr, readErr } = await import("../api/_errlog.js"), E = (m, x) => cleanErr(JSON.stringify({ m, f: "app-ko.js:12", w: "home", l: "ko", b: "chrome", v: "abc123", ...x }));
    const got = [E("Cannot read properties of null (reading 'price')"), E('Unexpected token, "내 비밀 메모 010-1234-5678" is not valid JSON'), E("fail https://astroiron.com/?q=secret a@b.com 01012345678"), E("x", { f: "../../etc/passwd", w: "<b>", b: "me", v: "a b" }), String(cleanErr("not json")), String(cleanErr(JSON.stringify({ m: "x".repeat(3000) }))), String(E(""))];
    const word = E("No match for 'TSLA', \"삼성\""); if (/TSLA|삼성/.test(word)) got.push("이용자가 친 말이 남음: " + word);
    const want = ["app-ko.js:12 | Cannot read properties of null (reading 'price') | home/ko | chrome | abc123", 'app-ko.js:12 | Unexpected token, "…" is not valid JSON | home/ko | chrome | abc123', "app-ko.js:12 | fail <주소> <메일> # | home/ko | chrome | abc123", "? | x | ?/ko | ? | ?", "null", "null", "null"];
    rec("화면 오류 기록에서 적은 글·주소·메일·긴 숫자를 지움", JSON.stringify(got) === JSON.stringify(want) ? "" : got.join("\n"));
    const H = {}; let ex = 0; const store = async ([c, k, f, n]) => { const h = (H[k] ||= {}); return c === "HLEN" ? Object.keys(h).length : c === "HEXISTS" ? +(f in h) : c === "HINCRBY" ? (h[f] = (h[f] || 0) + n) : c === "EXPIRE" ? (ex = +f) : c === "HGETALL" ? Object.entries(h).flat() : null; }, cw = console.warn; console.warn = () => {};
    for (let i = 0; i < 260; i++) await saveErr("k" + (i % 250), store); const st = await readErr(Object.keys(H)[0].slice(4), store); console.warn = cw;
    rec("화면 오류는 하루 200종류까지만 남기고 14일 뒤 지움", st.total === 260 && st.kinds === 200 && st.list[0].n === 2 && ex === 1209600 ? "" : JSON.stringify([st.total, st.kinds, ex]));
    const post = async (body, h = {}) => { let code = 0; const res = { setHeader() {}, status(s) { code = s; return res; }, end() {}, json() {}, send() {} }; await fin({ method: "POST", query: { type: "err" }, url: "/x", headers: { "x-forwarded-for": "2.0.0.8", ...h }, body }, res); return code; }; let seenN = 0; console.warn = () => { seenN++; };
    const codes2 = []; for (let i = 0; i < 25; i++) codes2.push(await post('{"m":"x","f":"home.js:1"}')); const n1 = seenN; await post('{"m":"x"}', { "sec-fetch-site": "cross-site", "x-forwarded-for": "2.0.0.7" }); console.warn = cw;
    rec("화면 오류는 한 사람이 한 시간에 20건까지, 다른 사이트에서 보낸 것은 무시", codes2.every((c) => c === 204) && n1 === 20 && seenN === 20 ? "" : JSON.stringify([n1, seenN]));
    const g = await call(fin, { q: { type: "err" }, ip: "2.0.0.9" }); rec("화면 오류 주소: 저장소가 없으면 503", g.code === 503 ? "" : g.code);
  }
  m = await many(400, { q: { type: "daily_sitemap" }, ip: "2.0.0.4" }); rec("검색엔진이 읽는 페이지는 1분 400번도 막지 않음", m.ok === 400 ? "" : m.ok + "번에서 막힘");
  plan = (u) => (/finnhub/.test(u) ? J([{ headline: "h", source: "s", url: "https://x.test/" + hits.length, datetime: 1 }]) : J({}));
  const sym = (i) => "T" + String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + Math.floor(i / 26)), codes = []; hits = [];
  for (let i = 0; i < 52; i++) codes.push((await call(fin, { q: { type: "news", symbol: sym(i) }, ip: "3.0.0.1" })).code);
  const fh = hits.filter((u) => /finnhub/.test(u)).length; rec("한 사람이 공용 데이터 한도(1분 60회)를 다 쓰지 못함", fh === 45 && codes.filter((c) => c === 429).length === 7 ? "" : `새 요청 ${fh}회, 429 ${codes.filter((c) => c === 429).length}회`, "새 요청 45회까지");
  const a = await call(fin, { q: { type: "news", symbol: sym(0) }, ip: "3.0.0.1" }), b = await call(fin, { q: { type: "news", symbol: "ZZ" }, ip: "3.0.0.2" }); rec("한도를 넘어도 저장된 자료는 보이고 다른 사람은 새로 받음", a.code === 200 && a.body.news.length && b.code === 200 && b.body.news.length ? "" : a.code + "/" + b.code);
  const both = await Promise.all(["3.0.0.1", "3.0.0.2"].map((ip) => call(fin, { q: { type: "news", symbol: "ZY" }, ip }))); rec("한도를 넘은 사람과 동시에 물어도 다른 사람은 받음", both[0].code === 429 && both[1].code === 200 && both[1].body.news.length ? "" : both.map((r) => r.code).join("/"));

  { // 서버 세 대(차례로 켜지는, 따로 도는 스레드)가 횟수 저장소를 함께 쓸 때. n: [저장소에 적힌 양, Finnhub에 물은 수]
    const { Worker } = await import("node:worker_threads"), n = new Int32Array(new SharedArrayBuffer(8)), code = `import{workerData as n,parentPort as p}from"node:worker_threads";const J=x=>new Response(JSON.stringify(x));globalThis.fetch=async(u,o)=>{if(/redis/.test(u)){const c=JSON.parse(o.body);return J({result:c[0]==="INCRBY"?Atomics.add(n,0,+c[2])+ +c[2]:null})}Atomics.add(n,1,1);return J({c:1})};const{fh,caller}=await import(${JSON.stringify(new URL("../api/_fin_core.js", import.meta.url).href)});for(let i=0;i<45;i++)await caller.run("a",()=>fh("/quote?symbol=A"+i)).catch(()=>{});p.postMessage(1)`;
    const server = () => new Promise((ok, no) => { const w = new Worker(new URL("data:text/javascript," + encodeURIComponent(code)), { workerData: n, env: { FINNHUB_API_KEY: "test", UPSTASH_REDIS_REST_URL: "https://redis.test", UPSTASH_REDIS_REST_TOKEN: "t" } }); w.once("message", ok); w.once("error", no); });
    await minute(); for (let i = 0; i < 3; i++) await server(); rec("서버가 여러 대여도 한 사람이 공용 데이터 한도(1분 60회)를 다 쓰지 못함", n[1] >= 40 && n[1] <= 52 ? "" : n[1] + "회", n[1] + "회");
  }
  m = await call(fin, { q: { type: "chart_events", symbol: ["KO", "PEP"] }, ip: "7.0.0.9" }).catch((e) => ({ code: "예외 " + e.message })); rec("같은 값을 두 번 보내도 잘못된 요청으로 답함", m.code === 400 ? "" : m.code);

  { // 분할 표시가 있는데 견줄 일봉을 못 받은 차트: 보여 주되 공용 저장소에 남기지 않음
    const sp = (g) => ({ chart: { result: [{ meta: { dataGranularity: g, exchangeTimezoneName: "America/New_York", regularMarketPrice: 3.9, regularMarketTime: 1798556400 }, events: { splits: { a: { date: 1798554600, numerator: 1, denominator: 80 } } }, timestamp: [1797829200, 1798434000], indicators: { quote: [Object.fromEntries(["open", "high", "low", "close", "volume"].map((k) => [k, [4.4, 3.9]]))] } }] } }), keep = plan, got = [];
    for (const [s, miss] of [["QAAW", 1], ["QAAX", 0]]) { plan = (u) => (/interval=1wk/.test(u) ? J(sp("1wk")) : miss ? J({}, 404) : J(sp("1d"))); const r = await call(fin, { q: { type: "candle", symbol: s, resolution: "1w" }, ip: "7.0.0.8" }); got.push(r.body.candles?.length, /s-maxage=60/.test(r.head["cache-control"] || "")); }
    plan = keep; rec("분할을 견줄 일봉을 못 받은 차트는 보여 주되 나눠 저장하지 않음", got.join() === "2,false,2,true" ? "" : got.join());
  }

  // 덜 받은 답: 있는 것은 보여 주되 오래 나눠 주지 않음
  const age = (r) => +((/s-maxage=(\d+)/.exec(r.head["cache-control"] || "") || [])[1] || 0), H = 3600e3, clock = Date.now, chart = (u) => J({ chart: { result: [{ meta: { regularMarketPrice: 10 }, timestamp: [], indicators: { quote: [{ close: [] }] } }] } });
  let down = /category=merger/; const src = (u) => (down.test(u) ? J({}, 500) : /company_tickers/.test(u) ? J([{ ticker: "KO", cik_str: 1 }]) : /submissions/.test(u) ? J({ filings: { recent: { form: ["8-K"], items: ["2.02"], filingDate: [new Date(clock() - 60 * 864e5).toISOString().slice(0, 10)] } } }) : /yahoo.*search/.test(u) ? J({ news: [{ title: "Yahoo headline about markets", publisher: "p", link: "https://y.test/1", providerPublishTime: 1 }] }) : /yahoo.*chart/.test(u) ? chart(u) : /quote\?/.test(u) ? J({ c: 10, dp: 1, h: 11, l: 9, pc: 9.9, t: 1 }) : /news/.test(u) ? J([{ headline: "Apple supplier news, report number " + hits.length, source: "s", url: "https://x.test/" + hits.length, datetime: 1 }]) : /calendar\/earnings/.test(u) ? J({ earningsCalendar: [{ symbol: "KO", date: "2026-12-10", hour: "amc", epsEstimate: 1 }, { symbol: "ZZZ", date: "2026-12-11" }].filter((e) => e.date >= /from=([\d-]+)/.exec(u)[1] && e.date <= /to=([\d-]+)/.exec(u)[1]) }) : J({})); plan = src;
  let r1 = await call(fin, { q: { type: "market_news" }, ip: "7.0.0.1" }); down = /finnhub/; Date.now = () => clock() + 7 * H; let r2 = await call(fin, { q: { type: "market_news" }, ip: "7.0.0.1" }); Date.now = clock;
  rec("뉴스 일부를 못 받거나 다른 곳에서 받으면 짧게만 나눠 주고 출처를 맞게 적음", r1.body.news.length && r1.body.source === "Finnhub" && age(r1) <= 30 && r2.body.news.length && r2.body.source === "Yahoo Finance" && age(r2) <= 30 ? "" : [r1.body.source, age(r1), r2.body.source, age(r2)].join("/"));
  down = /symbol=WB/; r1 = await call(fin, { q: { type: "watch_news", query: "WA,WB" }, ip: "7.0.0.1" }); down = /none/; r2 = await call(fin, { q: { type: "watch_news", query: "WA,WC" }, ip: "7.0.0.1" });
  rec("관심종목 뉴스 하나를 못 받으면 표시하고 짧게만 나눠 줌", r1.body.failed === 1 && r1.body.news.length && age(r1) <= 30 && !r2.body.failed && age(r2) === 300 ? "" : [r1.body.failed, age(r1), r2.body.failed, age(r2)].join("/"));
  hits = []; r1 = await call(fin, { q: { type: "earnings_cal", query: "KO,AAPL," + Array.from({ length: 22 }, (_, i) => sym(i)).join(), from: "2026-12-01", to: "2026-12-31" }, ip: "7.0.0.2" }); const n1 = hits.length; r2 = await call(fin, { q: { type: "earnings_cal", query: "KO", from: "2001-01-01", to: "2026-12-31" }, ip: "7.0.0.2" });
  rec("관심종목 실적 일정은 종목 수만큼 묻지 않고, 지나치게 긴 기간은 묻지 않음", r1.body.earnings.map((e) => e.ticker).join() === "KO" && n1 <= 3 && r2.body.earnings.length === 0 && hits.length === n1 ? "" : JSON.stringify([r1.body, n1, hits.length]).slice(0, 160), "24종목에 " + n1 + "회");
  down = /stock\/metric/; r1 = await call(fin, { q: { type: "stock_page", t: "ko" }, ip: "7.0.0.3" }); down = /none/; r2 = await call(fin, { q: { type: "stock_page", t: "pep" }, ip: "7.0.0.3" });
  rec("종목 페이지는 재무를 못 받으면 1분만, 다 받으면 1시간", r1.code === 200 && age(r1) === 60 && r2.code === 200 && age(r2) === 3600 ? "" : [r1.code, age(r1), r2.code, age(r2)].join("/"));
  const page = async (o) => age(await call(fin, { q: { lang: "en", ...o }, ip: "7.0.0.5" })), T = (s) => new Response(s), P = "<p>" + "The index for all items rose, according to the monthly report published today. ".repeat(2) + "</p>"; let seen = [];
  plan = (u) => (down.test(u) ? J({}, 500) : /stock\/earnings/.test(u) ? J([{ actual: 1, estimate: 1, year: 2026, quarter: 3, surprisePercent: 1 }]) : src(u));
  for (const [d, a, b] of [[/stock\/metric/, "v", "ma"], [/none/, "jpm", "bac"]]) { down = d; seen.push(await page({ type: "compare_page", s: a + "-vs-" + b }), await page({ type: "earn_page", t: a })); }
  rec("비교·실적 페이지는 재무를 못 받으면 1분만, 다 받으면 1시간", seen.join() === "60,60,3600,3600" ? "" : seen.join()); seen = [];
  plan = (u) => (down.test(u) ? J({}, 500) : /cpi\.rss/.test(u) ? T("<item><title>CPI for all items</title><link>https://www.bls.gov/news.release/cpi.nr0.htm</link><pubDate>Thu, 10 Dec 2026 13:30:00 GMT</pubDate></item>") : /cpi\.nr0/.test(u) ? T("<main>" + P + "</main>") : src(u));
  for (const d of [/cpi\.nr0/, /cpi\.rss/, /none/]) { down = d; seen.push(await page({ type: "release_page", k: "cpi" })); }
  rec("발표 페이지는 발표 목록이나 원문을 못 받으면 5분만", seen.join() === "300,300,21600" ? "" : seen.join()); seen = [];
  plan = src;
  for (const [d, min] of [[/calendar\/earnings/, 0], [/none/, 2]]) { down = d; Date.now = () => clock() + 40 * H + min * 6e4; const r = await call(fin, { q: { type: "watch_events", symbols: "KO" }, ip: "7.0.0.6" }); seen.push(age(r), r.body.items[0].ne?.est); } Date.now = clock;
  rec("관심종목 일정은 확정일을 못 받아 추정일로 바뀌면 1분만", /^60,true,21600,/.test(seen.join()) ? "" : seen.join()); down = /none/;
  { const { recapFull } = await import("../api/_fin_recap.js"), mv = { m: { pct: 1 } }, A = ["^GSPC", "^IXIC", "^DJI", "^RUT", "^VIX", "^TNX", "DX-Y.NYB", "KRW=X", "GC=F", "CL=F", "BTC-USD"].map((sym) => ({ sym, ...mv })), day = (skip) => ({ assets: A.filter((x) => x.sym !== skip), sectors: [], stocks: Array(120).fill(mv) }), tks = Array(120);
    rec("3대 지수가 하나라도 빠진 지난 마감은 저장하지 않음", recapFull(day(), tks, []) && recapFull(day("CL=F"), tks, []) && !["^GSPC", "^IXIC", "^DJI"].some((s) => recapFull(day(s), tks, [])) ? "" : "저장함"); }
  Date.now = () => clock() + 30 * H; r1 = await call(fin, { q: { type: "release_page", k: "calendar" }, ip: "7.0.0.3" }); Date.now = clock; rec("발표 일정 페이지는 일정을 못 받으면 5분만", r1.code === 200 && age(r1) === 300 ? "" : r1.code + "/" + age(r1));
  plan = () => { throw new DOMException("The operation was aborted", "TimeoutError"); }; r1 = await call(fin, { q: { type: "recommend", symbol: "QQZA" }, ip: "7.0.0.4" }); r2 = await call(fin, { q: { type: "peers", symbol: "QQZB" }, ip: "7.0.0.4" }); rec("시간 초과는 504로 답함(예외 번호 20·23을 그대로 쓰지 않음)", r1.code === 504 && r2.code === 504 && /[가-힣]/.test(r1.body.error) ? "" : r1.code + "/" + r2.code);
  for (const t of ["aff_stats", "indexnow_cron"]) { const x = [await call(fin, { q: { type: t }, ip: "4.0.0.1" }), await call(fin, { q: { type: t }, ip: "4.0.0.1", auth: "wrong" })]; rec(t + ": 비밀값 없이는 거절", x.every((r) => r.code === 401) ? "" : x.map((r) => r.code).join("/")); }
  const { secretOk, allow } = await import("../api/_ratelimit.js"), sec = (v) => secretOk({ headers: { authorization: v } });
  rec("비밀값 확인", sec("Bearer right-secret") && !sec("Bearer right-secre") && !sec("Bearer right-secret2") && !sec("") && !secretOk({}) ? "" : "비교가 틀림");

  const aiH = (await import("../api/ai.js")).default; hits = []; let g = await call(aiH);
  rec("AI 상태 주소는 쓸 수 있는지와 회사 수만 알림", JSON.stringify(Object.keys(g.body)) === '["ok","ready","providers"]' && g.body.ready === true && g.body.providers === 1 && !hits.length ? "" : JSON.stringify(g.body).slice(0, 120));
  for (const k of ["diag", "test"]) { g = await call(aiH, { q: { [k]: "1" } }); const w = await call(aiH, { q: { [k]: "1" }, auth: "wrong" }); rec(`AI 모델 점검(${k})은 비밀값 없이는 실행되지 않음`, g.code === 401 && w.code === 401 && !hits.length ? "" : `응답 ${g.code}/${w.code}, 외부 호출 ${hits.length}회`); }
  plan = (u) => (/v1\/models/.test(u) ? J({ data: [] }) : J({ choices: [{ message: { content: "ok" }, finish_reason: "stop" }] })); g = await call(aiH, { q: { diag: "1" }, auth: "right-secret" }); rec("비밀값이 있으면 점검이 됨", g.code === 200 && g.body.nvidiaTest && g.body.nvidiaTest.ok ? "" : JSON.stringify(g.body).slice(0, 120));
  plan = src; hits = []; const post = (t) => { const r = { code: 200 }; const res = { status(s) { r.code = s; return res; }, setHeader() {}, getHeader() {}, json(o) { r.body = o; return res; }, end() {} }; return aiH({ method: "POST", query: {}, url: "/api/ai", headers: { "x-forwarded-for": "6.0.0.1" }, body: { task: "summary", dataOnly: true, lang: "ko", context: { ticker: t, price: 10 } } }, res).then(() => r); };
  const facts = []; for (let i = 0; i < 18; i++) facts.push((await post("Q" + String.fromCharCode(65 + i))).code); const asks = hits.filter((u) => /finnhub/.test(u)).length; rec("AI 화면으로도 공용 데이터 한도를 다 쓰지 못함", asks <= 45 && facts.every((c) => c === 200) ? "" : asks + "회 · " + [...new Set(facts)], "새 요청 " + asks + "회");
  { // 재무를 못 받고 만든 답은 다음 사람에게 주지 않음. n: AI에 물은 수
    let n = 0; plan = (u) => (/chat\/completions/.test(u) ? (n++, J({ choices: [{ message: { content: '{"summary":"꾸준히 사업을 이어 가는 회사예요."}' }, finish_reason: "stop" }] })) : src(u));
    const ask = async (t, ip) => { const r = {}, res = { status() { return res; }, setHeader() {}, getHeader() {}, json(o) { r.body = o; return res; }, end() {} }; await aiH({ method: "POST", query: {}, url: "/api/ai", headers: { "x-forwarded-for": ip }, body: { task: "summary", lang: "ko", context: { ticker: t, price: 10 } } }, res); return r.body; }, seen = [];
    for (const [d, t] of [[/stock\/metric/, "QX"], [/none/, "QY"]]) { n = 0; down = d; const a = await ask(t, "6.0.1.1"); down = /none/; const b = await ask(t, "6.0.1.2"); seen.push(a.summary && b.summary ? n : JSON.stringify(a.error || b.error)); }
    rec("재무를 덜 받고 만든 AI 답은 다른 사람과 나누지 않음", seen.join() === "2,1" ? "" : "AI에 물은 수 " + seen.join());
  }

  plan = () => "hang"; const soc = (await import("../api/auth-social.js")).default, t0 = Date.now();
  g = await call(soc, { q: { p: "kakao", code: "c", state: "s" }, cookie: "as_state=kakao.en.s" }); rec("로그인 회사가 응답하지 않으면 실패 안내로 돌아옴", g.code === 302 && /\/en\/#loginerr=failed/.test(g.head.location) && Date.now() - t0 < 3000 ? "" : g.code + " " + g.head.location);
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test"; process.env.UPSTASH_REDIS_REST_TOKEN = "t";
  const rl = await import("../api/_ratelimit.js?redis"); hits = []; const ok1 = await rl.allow("k", 1, 60), ok2 = await rl.allow("k", 1, 60); rec("횟수 저장소가 멈춰도 메모리로 계속 셈", ok1 && !ok2 && hits.length === 2 ? "" : [ok1, ok2, hits.length].join("/"));
  hits = []; for (let i = 0; i < 5; i++) await rl.allowRead("r", 100, 60); rec("적게 쓰는 사람은 저장소를 거치지 않음", hits.length === 0 ? "" : hits.length + "회"); await rl.allowRead("r", 100, 60); rec("많이 쓰면 서버 전체가 함께 셈", hits.length === 1 ? "" : hits.length + "회");
  { // 서버 두 대가 저장소(가짜)를 함께 쓸 때
    const kv = new Map(), row = JSON.stringify({ t: Date.now(), ok: true, ms: 900, model: "secret-model" }); plan = (u, o) => { const c = JSON.parse(o.body || "[]"); if (c[0] === "INCRBY") { kv.set(c[1], (kv.get(c[1]) || 0) + +c[2]); return J({ result: kv.get(c[1]) }); } return J({ result: c[0] === "LRANGE" ? [row] : 1 }); };
    const two = await import("../api/_ratelimit.js?redis2"), round = async (n) => { let ok = 0; for (let i = 0; i < n; i++) for (const s of [rl, two]) if (await s.allowRead("b", 100, 60)) ok++; return ok; }; hits = []; const pass = await round(90), sent = hits.length, more = await round(50);
    rec("서버가 여러 대여도 한도 근처에서 막힘", pass >= 95 && pass <= 110 && !more ? "" : pass + "번, 그 뒤 " + more + "번", pass + "번/100번"); rec("저장소에는 모아서 적고, 막힌 뒤에는 묻지 않음", sent <= 25 && hits.length === sent ? "" : sent + "회, 막힌 뒤 " + (hits.length - sent) + "회", sent + "회");
    const many = await Promise.all(Array.from({ length: 18 }, (_, i) => import("../api/_ratelimit.js?many" + i))); let through = 0; for (let i = 0; i < 40; i++) for (const s of many) if (await s.allowRead("m", 120, 60)) through++;
    rec("서버 18대가 나눠 받아도 한도의 두 배 전에 막힘", through >= 120 && through < 240 ? "" : through + "번/120번", through + "번/120번");
    const st = (await import("../api/ai.js?stats")).default; g = await call(st, { q: { stats: "1" } }); const all = await call(st, { q: { stats: "1" }, auth: "right-secret" }); rec("누구나 보는 AI 기록에는 모델 이름이 없음", g.body.stats && g.body.stats.runs === 1 && !/secret-model/.test(JSON.stringify(g.body)) && /secret-model/.test(JSON.stringify(all.body)) ? "" : JSON.stringify([g.body, all.body]).slice(0, 160));
  }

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
// ── 결제: Toss·저장소·로그인 인증서 모두 가짜(실제 결제 없음). 기다리는 시간은 100분의 1 ──
async function pay() {
  for (const k of Object.keys(process.env)) if (/SECRET|^KV_|^UPSTASH|^FIREBASE|^TOSS|^LS_/.test(k)) delete process.env[k];
  Object.assign(process.env, { TOSS_CLIENT_KEY: "ck", TOSS_SECRET_KEY: "sk", FIREBASE_PROJECT_ID: "p", PRO_SECRET: "s", UPSTASH_REDIS_REST_URL: "https://redis.test", UPSTASH_REDIS_REST_TOKEN: "t", LS_WEBHOOK_SECRET: "w", PREMIUM_SALES_OPEN: "1" });
  console.error = () => {}; const crypto = await import("node:crypto"), { Readable } = await import("node:stream"), realTimeout = AbortSignal.timeout; AbortSignal.timeout = (ms) => realTimeout.call(AbortSignal, Math.max(20, ms / 100));
  // 로그인 토큰: 1회용 열쇠로 만든 인증서로 서명
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), sign = (b) => crypto.sign("RSA-SHA256", b, privateKey);
  const der = (t, ...c) => { const b = Buffer.concat(c.map((x) => Buffer.from(x))), n = b.length; return Buffer.concat([Buffer.from(n < 128 ? [t, n] : n < 256 ? [t, 0x81, n] : [t, 0x82, n >> 8, n & 255]), b]); };
  const alg = der(0x30, der(6, [42, 134, 72, 134, 247, 13, 1, 1, 11]), der(5)), who = der(0x30, der(0x31, der(0x30, der(6, [85, 4, 3]), der(12, "test")))), tbs = der(0x30, der(2, [1]), alg, who, der(0x30, der(23, "250101000000Z"), der(23, "450101000000Z")), who, publicKey.export({ type: "spki", format: "der" }));
  const cert = "-----BEGIN CERTIFICATE-----\n" + der(0x30, tbs, alg, der(3, [0], sign(tbs))).toString("base64").replace(/.{64}/g, "$&\n") + "\n-----END CERTIFICATE-----";
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), token = (uid) => { const now = Math.floor(Date.now() / 1000), s = b64({ alg: "RS256", kid: "k" }) + "." + b64({ aud: "p", iss: "https://securetoken.google.com/p", sub: uid, exp: now + 3000, iat: now }); return s + "." + sign(Buffer.from(s)).toString("base64url"); };
  // 가짜 저장소와 Toss. bank: paymentKey → 결제, confirm: 승인 요청에 대한 답, slow: 답하지 않는 저장소 명령
  let kv, bank, calls, confirm, slow; const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s }), hang = (o) => new Promise((_, no) => o.signal.addEventListener("abort", () => no(o.signal.reason)));
  const h = (k) => kv.get(k) || kv.set(k, {}).get(k), R = { GET: (k) => kv.get(k) ?? null, SET: (k, v) => (kv.set(k, v), "OK"), EXISTS: (k) => +kv.has(k), INCRBY: (k, n) => (kv.set(k, (kv.get(k) || 0) + +n), kv.get(k)), EXPIRE: () => 1, HSET: (k, f, v) => ((h(k)[f] = v), 1), HSETNX: (k, f, v) => (f in h(k) ? 0 : ((h(k)[f] = v), 1)), HDEL: (k, f) => +delete h(k)[f], HVALS: (k) => Object.values(h(k)), HGETALL: (k) => Object.entries(h(k)).flat() };
  globalThis.fetch = async (u, o = {}) => { u = String(u);
    if (/robot\/v1/.test(u)) return J({ k: cert });
    if (/redis\.test/.test(u)) { const [c, ...a] = JSON.parse(o.body); if (slow && slow(c, ...a)) return hang(o); await sleep(1); return J({ result: R[c](...a) }); }
    const b = o.body ? JSON.parse(o.body) : null; calls.push(b ? "confirm" : "look"); if (b) return confirm(b, o); const p = bank.get(decodeURIComponent(u.split("/").pop())); return p ? J(p) : J({ code: "NOT_FOUND_PAYMENT", message: "x" }, 404); };
  const done = (b) => { const p = { status: "DONE", orderId: b.orderId, totalAmount: b.amount, method: "카드" }; bank.set(b.paymentKey, p); return J(p); }, busy = () => J({ code: "IDEMPOTENT_REQUEST_PROCESSING", message: "이전 멱등 요청이 처리중입니다." }, 409);
  const H = { pay: (await import("../api/pay.js")).default, me: (await import("../api/me.js")).default }, req = async (f, q, r) => { const x = { code: 200 }, res = { setHeader() {}, status(c) { x.code = c; return res; }, json(o) { x.b = o; return res; }, end() {} }; try { await H[f](Object.assign(r || {}, { query: q }), res); } catch (e) { x.code = 0; x.b = { error: "처리되지 않은 예외 " + e.message }; } return x; };
  const as = (uid, body, method = "POST") => ({ method, headers: { authorization: "Bearer " + token(uid) }, body }), order = async (uid) => (await req("pay", { a: "toss-order" }, as(uid))).b, ok = (uid, id, k = "pk-" + id, amount = 4900) => req("pay", { a: "toss-confirm" }, as(uid, { paymentKey: k, orderId: id, amount })), me = (uid) => req("me", {}, as(uid, null, "GET"));
  const days = async (uid) => { const x = (await me(uid)).b; return x.premium ? Math.round((x.premiumUntil - Date.now()) / 864e5) : 0; }, reset = () => { kv = new Map(); bank = new Map(); calls = []; confirm = done; slow = null; }, say = (...a) => a.map((x) => (x && x.b ? x.code + (x.b.pending ? " 확인 중" : x.b.ok ? " 됨" : " " + x.b.error) : x)).join(" / ");
  const t = async (name, f) => { reset(); let e; try { e = await f(); } catch (x) { e = "중단: " + x.message; } rec(name, e); };

  await t("정상 결제는 30일, 같은 주문을 다시 확인해도 그대로", async () => { const { orderId: o } = await order("u"), a = await ok("u", o), b = await ok("u", o), d = await days("u"); return a.b.ok && a.b.premiumUntil > 0 && b.b.already && b.b.premiumUntil === a.b.premiumUntil && d === 30 && calls.join() === "confirm" ? "" : say(a, b, d, calls); });
  await t("같은 주문을 겹쳐서 여러 번 확인해도 한 번만 늘어남", async () => { const { orderId: o } = await order("u"); confirm = async (b) => { await sleep(30); return done(b); }; const l = await Promise.all([0, 6, 12, 18, 24].map(async (ms) => { await sleep(ms); return ok("u", o); })), d = await days("u"); return l.every((x) => x.b.ok) && d === 30 ? "" : say(...l, d); });
  await t("주문 두 개를 거의 함께 결제해도 승인된 만큼만 정확히 늘어남", async () => { const bad = []; for (const gap of [0, 1, 2, 3, 5, 8, 20]) { reset(); const a = await order("u"), b = await order("u"), l = await Promise.all([ok("u", a.orderId), sleep(gap).then(() => ok("u", b.orderId))]), d = await days("u"); if (!l.some((x) => x.b.ok) || l.some((x) => !x.b.ok && !x.b.pending) || d !== bank.size * 30) bad.push(gap + ": " + say(...l, d, bank.size + "건 승인")); } return bad.join(", "); });
  await t("같은 주문을 또 결제해도 앞 결제를 잃지 않고, 두 번째는 승인하지 않음", async () => { const { orderId: o } = await order("u"); confirm = (b, q) => hang(q); const a = await ok("u", o, "pk-1"), b = await ok("u", o, "pk-2"); bank.set("pk-1", { status: "DONE", orderId: o, totalAmount: 4900 }); confirm = done; const n = calls.length, c = await ok("u", o, "pk-2"), d = await days("u"); return a.b.pending && b.b.pending && c.b.ok && c.b.premiumUntil && !calls.slice(n).includes("confirm") && !bank.has("pk-2") && d === 30 ? "" : say(a, b, c, d, calls); });
  await t("다른 창에서 만든 주문도 앞 결제의 결과를 알기 전에는 승인하지 않음", async () => { const a = await order("u"), b = await order("u"); confirm = (x, q) => hang(q); await ok("u", a.orderId); confirm = done; const x = await ok("u", b.orderId); bank.set("pk-" + a.orderId, { status: "EXPIRED", orderId: a.orderId, totalAmount: 4900 }); const y = await ok("u", b.orderId), d = await days("u"); return x.b.pending && y.b.ok && d === 30 ? "" : say(x, y, d); });
  await t("이용권은 켜졌는데 승인 기록을 못 적었으면 다음에 다시 적음", async () => { const bad = []; for (const re of [/^pay:/, /^order:/]) { reset(); const { orderId: o } = await order("u"); slow = (c, k) => c === "SET" && re.test(k); const a = await ok("u", o); slow = null; const d = await days("u"), left = Object.keys(kv.get("pend:u") || {}).length; if (!a.b.ok || d !== 30 || left || kv.get("order:" + o) !== "done:u" || !JSON.parse(kv.get("pay:" + o) || "{}").uid) bad.push(re + " " + say(a, d, left)); } return bad.join(", "); });
  await t("금액이나 기간을 바꿔도 이미 한 주문은 그때 값대로", async () => { kv.set("order:AIold00001", JSON.stringify({ u: "u", a: 3900, d: 90 })); const no = await ok("u", "AIold00001", "pk-old", 4900); confirm = (b, q) => (done(b), hang(q)); const a = await ok("u", "AIold00001", "pk-old", 3900), d = await days("u"); return no.code === 400 && a.b.ok && d === 90 ? "" : say(no, a, d); });
  await t("설정 오류의 원문은 이용자에게 보이지 않고, 카드 문제는 이유를 보임", async () => { const bad = []; for (const [c, code, show] of [[400, "INVALID_API_KEY"], [401, "UNAUTHORIZED_KEY"], [400, "NOT_FOUND_TERMINAL_ID"], [403, "FORBIDDEN_REQUEST"], [404, "NOT_FOUND_PAYMENT_SESSION"], [400, "INVALID_STOPPED_CARD", 1], [403, "REJECT_CARD_COMPANY", 1], [400, "EXCEED_MAX_DAILY_PAYMENT_COUNT", 1], [403, "INVALID_PASSWORD", 1]]) { const { orderId: o } = await order("u"); confirm = () => J({ code, message: "원문" }, c); const a = await ok("u", o); if (a.code !== 400 || a.b.code || (a.b.error === "원문") !== !!show) bad.push(code + ": " + JSON.stringify(a.b)); } return bad.join(", "); });
  await t("예전 방식 이용권이 남아 있으면 그 뒤에 30일을 더함", async () => { kv.set("ent:u", String(Date.now() + 10 * 864e5)); const d0 = await days("u"), { orderId: o } = await order("u"); await ok("u", o); const d = await days("u"); return d0 === 10 && d === 40 ? "" : d0 + " → " + d; });
  await t("승인 답이 늦어 처리 중이라고 하면, 실패라고 하지 않고 결과를 찾아 이용권을 줌", async () => { const { orderId: o } = await order("u"); confirm = (b, q) => hang(q); const a = await ok("u", o), k = "pk-" + o; confirm = busy; bank.set(k, { status: "IN_PROGRESS", orderId: o, totalAmount: 4900 }); const b = await ok("u", o); bank.set(k, { status: "DONE", orderId: o, totalAmount: 4900 }); const c = await ok("u", o), d = await days("u"); return a.b.pending && b.b.pending && c.b.ok && d === 30 ? "" : say(a, b, c, d); });
  await t("Toss가 애매하게 답하면(이미 처리됨·처리 중·일시 오류) 결제 상태를 직접 물어 바로 이용권을 줌", async () => { const bad = []; for (const [c, code] of [[400, "ALREADY_PROCESSED_PAYMENT"], [400, "PROVIDER_ERROR"], [409, "X"], [429, "X"], [500, "X"]]) { reset(); const { orderId: o } = await order("u"); bank.set("pk-" + o, { status: "DONE", orderId: o, totalAmount: 4900 }); confirm = () => J({ code, message: "x" }, c); const a = await ok("u", o), d = await days("u"); if (!a.b.ok || d !== 30) bad.push(c + " " + code + ": " + say(a, d)); } return bad.join(", "); });
  await t("답의 본문이 끊겨도 실패라고 하지 않음", async () => { const { orderId: o } = await order("u"); confirm = (b, q) => new Response(new ReadableStream({ start(c) { q.signal.addEventListener("abort", () => c.error(q.signal.reason)); } })); const a = await ok("u", o); bank.set("pk-" + o, { status: "DONE", orderId: o, totalAmount: 4900 }); const d = await days("u"); return a.b.pending && d === 30 ? "" : say(a, d); });
  await t("승인 뒤 저장소가 멈춰도 다음에 들어오면 이용권이 켜짐", async () => { const { orderId: o } = await order("u"); slow = (c, k) => /^paid:/.test(k); const a = await ok("u", o); slow = null; const d = await days("u"), n = Object.keys(kv.get("pend:u")).length; return a.b.pending && d === 30 && !n ? "" : say(a, d, n); });
  await t("저장소에 적지 못하면 승인을 요청하지 않음", async () => { const { orderId: o } = await order("u"); slow = (c, k) => /^(pend|order):/.test(k); const a = await ok("u", o); return a.b.pending && !calls.length ? "" : say(a, calls); });
  await t("다시 들어왔을 때는 결과만 묻고 새로 승인하지 않음", async () => { const { orderId: o } = await order("u"); confirm = () => J({ code: "FAILED_INTERNAL_SYSTEM_PROCESSING", message: "x" }, 500); bank.set("pk-" + o, { status: "IN_PROGRESS", orderId: o, totalAmount: 4900 }); const a = await ok("u", o); calls = []; const d = await days("u"); return a.b.pending && d === 0 && calls.join() === "look" ? "" : say(a, d, calls); });
  await t("확인 중인 결제가 있으면 새 주문을 받지 않고, 끝나면 받음", async () => { const { orderId: o } = await order("u"), k = "pk-" + o; confirm = (b, q) => hang(q); bank.set(k, { status: "IN_PROGRESS", orderId: o, totalAmount: 4900 }); await ok("u", o); const a = await order("u"); bank.set(k, { status: "EXPIRED", orderId: o, totalAmount: 4900 }); const b = await order("u"), d = await days("u"); bank.set(k, { status: "DONE", orderId: o, totalAmount: 4900 }); return a.pending && !a.orderId && b.orderId && d === 0 ? "" : JSON.stringify([a, b, d]); });
  await t("앞 결제가 뒤늦게 확인되면 두 번째 결제를 막고 알려 줌", async () => { const { orderId: o } = await order("u"); confirm = (b, q) => hang(q); await ok("u", o); bank.set("pk-" + o, { status: "DONE", orderId: o, totalAmount: 4900 }); const a = await order("u"), d = await days("u"); return a.paid && !a.orderId && d === 30 ? "" : JSON.stringify([a, d]); });
  await t("카드 거절은 바로 알리고 다시 결제할 수 있음", async () => { const { orderId: o } = await order("u"); confirm = () => J({ code: "REJECT_CARD_PAYMENT", message: "한도초과 혹은 잔액부족으로 결제에 실패했습니다." }, 403); const a = await ok("u", o), b = await order("u"), d = await days("u"); return a.code === 400 && /한도초과/.test(a.b.error) && !a.b.pending && b.orderId && d === 0 && calls.join() === "confirm" ? "" : say(a, JSON.stringify(b), d, calls); });
  await t("이미 쓴 결제나 금액이 다른 결제로는 이용권을 받지 못함", async () => { const a = await order("u"); await ok("u", a.orderId, "pk-1"); confirm = () => J({ code: "ALREADY_PROCESSED_PAYMENT", message: "이미 처리된 결제 입니다." }, 400); const b = await order("u"), x = await ok("u", b.orderId, "pk-1"), c = await order("u"); bank.set("pk-2", { status: "DONE", orderId: c.orderId, totalAmount: 100 }); const y = await ok("u", c.orderId, "pk-2"), d = await days("u"); return x.code === 400 && y.code === 400 && d === 30 ? "" : say(x, y, d); });
  await t("남의 주문, 바꾼 금액, 이상한 주문 번호는 Toss에 묻기 전에 거절", async () => { const { orderId: o } = await order("owner"), l = [await ok("thief", o), await ok("owner", o, "pk", 100), await ok("owner", "../x"), await ok("owner", o, "..")], d = await days("thief"); return l.map((x) => x.code).join() === "403,400,400,400" && !calls.length && d === 0 ? "" : say(...l, d, calls); });
  await t("없는 결제 번호는 1시간 뒤 정리됨", async () => { const { orderId: o } = await order("u"); confirm = (b, q) => hang(q); await ok("u", o); const a = await order("u"), real = Date.now; Date.now = () => real() + 3700e3; const b = await order("u"); Date.now = real; return a.pending && b.orderId ? "" : JSON.stringify([a, b]); });
  const hour = async () => { const left = 36e5 - (Date.now() % 36e5); if (left < 5000) await sleep(left + 50); }; // 1시간 단위로 세므로, 세는 도중에 정각이 지나지 않게
  await t("결과를 모르는 결제가 있는 사람이 화면을 자꾸 열어도 Toss에는 1시간에 30번까지만 물음", async () => { await hour(); const { orderId: o } = await order("u"), k = "pk-" + o; confirm = (b, q) => hang(q); bank.set(k, { status: "IN_PROGRESS", orderId: o, totalAmount: 4900 }); await ok("u", o); calls = []; for (let i = 0; i < 40; i++) await me("u"); const n = calls.length, a = await order("u"); return n === 30 && a.pending && !a.orderId ? "" : n + "번 " + JSON.stringify(a); });
  await t("한 사람의 결제 요청은 1시간에 60번까지", async () => { await hour(); let n = 0; for (let i = 0; i < 62; i++) if ((await order("u")).orderId) n++; const x = (await order("v")).orderId; return n === 60 && x ? "" : n + "번"; });
  const ev = (id) => Buffer.from(JSON.stringify({ meta: { event_name: "order_created", custom_data: { user_id: "u" } }, data: { id, attributes: { status: "paid" } } })), hook = (id, key = "w") => req("pay", { a: "ls-webhook" }, Object.assign(Readable.from([ev(id)]), { method: "POST", headers: { "x-signature": crypto.createHmac("sha256", key).update(ev(id)).digest("hex") } }));
  await t("영어 결제 알림: 저장하지 못하면 다시 받고, 여러 번 와도 한 번만, 서명이 틀리면 거절", async () => { slow = (c, k) => /^paid:/.test(k); const a = await hook("77"); slow = null; const b = await hook("77"), c = await hook("77"), e = await hook("78", "bad"); kv.set("lsorder:5", "u"); const f = await hook("5"), d = await days("u"); return a.code === 500 && b.b.ok && c.b.ok && e.code === 401 && f.b.duplicate && d === 30 ? "" : say(a, b, c, e, f, d); });
  await t("로그인하지 않으면 이용권을 볼 수 없음", async () => { const a = await req("me", {}, { method: "GET", headers: {} }), b = await req("me", {}, { method: "GET", headers: { authorization: "Bearer " + token("u").replace(/.{6}$/, "AAAAAA") } }); return a.code === 401 && b.code === 401 ? "" : say(a, b); });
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
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); if (w) d.error ? w[1](new Error(d.error.message)) : w[0](d.result); } else if (d.method === "Runtime.exceptionThrown") errs.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split("\n")[0].slice(0, 120)); else if (d.method === "Network.requestWillBeSent") reqs.push(d.params.request.url);
    else if (d.method === "Fetch.requestPaused") { // AI 요청에는 바로 가짜 답(운영의 무료 횟수·성공 기록에 시험이 섞이지 않게). AI를 쓰지 않는 요청은 그대로 보냄
      const { requestId, request: q } = d.params, asks = q.method === "POST" && !/"(dataOnly|cacheOnly)":true/.test(q.postData || "");
      send(asks ? "Fetch.fulfillRequest" : "Fetch.continueRequest", asks ? { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: Buffer.from('{"aiUnavailable":true,"error":"test"}').toString("base64") } : { requestId }).catch(() => {});
    } };
  const send = (method, params = {}) => new Promise((r, x) => { wait.set(++id, [r, x]); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]); return r.result.value; };
  const until = async (e, ms = 12000) => { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await ev(e); if (v) return v; } catch { /* 불러오는 중 */ } await sleep(200); } return null; };
  const go = async (p, ready = "document.readyState==='complete'") => { await send("Page.navigate", { url: "about:blank" }); await sleep(60); await send("Page.navigate", { url: BASE + p }); return until(ready); };
  const size = (w, h = 850) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
  for (const m of ["Page", "Runtime", "Network"]) await send(m + ".enable");
  await send("Network.setBlockedURLs", { urls: ["*googlesyndication*", "*doubleclick*", "*google-analytics*", "*googletagmanager*", "*coupa.ng*", "*coupang*"] }); // 광고·통계에 시험 방문이 섞이지 않게
  await send("Fetch.enable", { patterns: [{ urlPattern: "*/api/ai*" }] });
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
// 정보 페이지 전 종류를 가장 좁은 폭(320px: 작은 휴대폰, 또는 글자를 크게 키운 화면)에서. 서버가 만드는 쪽도 보므로 로컬은 serve.mjs --api local 주소로
async function pages() {
  const b = await browser(), P = ["/stocks/", "/stocks/nvda.html", "/stocks/brk-b.html", "/earnings/nvda", "/calendar", "/earnings", "/weekly", "/monthly", "/daily", "/screener", "/etf", "/compare", "/compare/nvda-vs-amd", "/dividends", "/52-week-highs", "/what-if", "/market-hours", "/exchange", "/tax-calculator", "/fomc", "/cpi", "/jobs", "/ppi", "/pce", "/gdp", "/blog/", "/blog/us-market-hours-kst.html", "/about.html", "/faq.html", "/data-sources.html", "/privacy.html", "/terms.html", "/contact.html", "/advertise.html", "/no-such-page"];
  await b.size(320);
  for (const [, L, pre] of LANGS) { const bad = []; let n = 0;
    for (const p of P) { if (left() < 5000) { rec(`${L} 정보 페이지`, "", `시간이 모자라 ${P.length - n}쪽은 확인하지 못함`, true); break; } n++; await b.go(pre + p, "!!document.querySelector('.sf')"); await sleep(150);
      const r = await b.ev(`(()=>{const W=document.documentElement.clientWidth,o=[];if(document.documentElement.scrollWidth>W+1||innerWidth>321)o.push("옆으로 넘침 "+Math.max(document.documentElement.scrollWidth,innerWidth)+"px");for(const s of [".sh",".sf"]){const e=document.querySelector(s);if(!e||Math.abs(e.offsetWidth-W)>1)o.push(s+" 폭 "+(e?e.offsetWidth:"없음"))}let d=0;for(const h of document.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading]")){if(!h.offsetParent)continue;const l=+(h.getAttribute("aria-level")||h.tagName[1]);if(l>d+1){o.push("제목 단계 건너뜀 h"+d+"→h"+l+" "+h.textContent.trim().slice(0,12));break}d=l}return o.join(", ")})()`); if (r) bad.push(p + " " + r); }
    if (n) rec(`${L} 정보 페이지 ${n}쪽 (320px): 넘침, 상단·하단 폭, 제목 단계`, bad.join(" / ")); }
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

const run = { data, ai, guard, pay, "ai-live": aiLive, journey, layout, pages, calls }[MODE];
if (!run) { console.log("사용법: node _tools/qa.mjs data | ai | guard | pay | journey | layout | pages | calls | ai-live  [--lang ko|en] [--base 주소] [--edge] [--max 초]"); process.exit(2); }
console.log(`ASTRO IRON 품질 점검(${MODE}) · ${/^(ai|guard|pay)$/.test(MODE) ? "로컬 코드" : BASE} · ${argv.includes("--edge") ? "Edge" : "Chrome"} · ${new Date().toISOString()}`);
let done = false, ending = false; const end = async () => { if (ending) return; ending = true; await kill(); const f = out.filter((x) => x.bad).length, w = out.filter((x) => x.warn).length; console.log(`\n결과: ${out.length}개 중 실패 ${f} · 확인 필요 ${w}${done ? "" : " · 미완료(시간 초과 또는 중단)"}`); process.exit(f || !done ? 1 : 0); };
process.on("SIGINT", end); process.on("SIGTERM", end); setTimeout(end, MAX);
try { await run(); done = true; } catch (e) { console.log("중단: " + e.message); }
await end();
