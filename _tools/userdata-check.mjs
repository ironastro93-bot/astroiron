// 관심종목·포트폴리오 등 사용자 데이터의 동기화·백업 규칙 시험 — node _tools/userdata-check.mjs (인터넷·계정 불필요)
// _tools/app-src/app.js의 '사용자 데이터' 부분을 그대로 꺼내, 가짜 저장소·가짜 계정 서버로 기기 여러 대를 흉내 냄
import { readFileSync } from "node:fs";
import vm from "node:vm";
const src = readFileSync(new URL("./app-src/app.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const a = src.indexOf("// ═══ 사용자 데이터: 저장·동기화·백업 규칙"), b = src.indexOf("// ═══ 사용자 데이터 규칙 끝 ═══");
if (a < 0 || b < a) { console.error("app.js에서 사용자 데이터 부분을 찾지 못함"); process.exit(1); }
const base = src.split("\n").filter((l) => /^const (getList|setListLocal|setList)=/.test(l)).join("\n");
const CODE = (base + "\n" + src.slice(a, b)).replace(/⟦([^¦⟧]*)¦[^⟧]*⟧/g, "$1").replace(/^const /gm, "var ");
let pass = 0; const fails = [];
const ok = (n, c, info = "") => { if (c) pass++; else { fails.push(n); console.log("  ✗", n, info); } };
const clone = (v) => JSON.parse(JSON.stringify(v)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// 필드 순서를 뒤집어 돌려주는 가짜 Firestore(실제도 순서를 보장하지 않음)
const flip = (v) => (Array.isArray(v) ? v.map(flip) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v);
const server = {}; let writes = 0;
function device() {
  const m = new Map(), quota = { max: Infinity };
  const localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (String(v).length > quota.max) throw new Error("QuotaExceeded"); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
  const w = { localStorage, console, setTimeout, clearTimeout, Promise, JSON, Map, Set, Date, toasts: [], state: { view: "my" }, renders: 0, online: true, slow: 0,
    btoa: (s) => Buffer.from(s, "latin1").toString("base64"), atob: (s) => { if (!/^[A-Za-z0-9+/=]*$/.test(s)) throw new Error("atob"); return Buffer.from(s, "base64").toString("latin1"); }, escape, unescape,
    document: { addEventListener() {}, visibilityState: "visible", activeElement: null }, addEventListener() {}, firebase: { firestore: { FieldValue: { serverTimestamp: () => 1 } } } };
  w.window = w; w.toast = (t) => w.toasts.push(t); w.render = () => w.renders++;
  w._fb = { ready: true, user: null, db: { collection: () => ({ doc: (id) => ({ id }) }), runTransaction: async (fn) => {
    if (!w.online) throw new Error("unavailable");
    for (let i = 0; i < 5; i++) { // 읽은 뒤 다른 기기가 쓰면 처음부터 다시(실제 트랜잭션과 같은 방식)
      let ref, set = null; const v0 = {}; await fn({ get: async (r) => { ref = r; v0.v = server[r.id]?.v || 0; const d = server[r.id]; await wait(w.slow); return { exists: !!d, data: () => flip(clone(d.d)) }; }, set: (r, d) => { set = d; } });
      if ((server[ref.id]?.v || 0) !== v0.v) continue;
      if (set) { writes++; server[ref.id] = { v: v0.v + 1, d: { ...(server[ref.id]?.d || {}), ...clone(set) } }; } return; }
    throw new Error("contention"); } } };
  vm.createContext(w); vm.runInContext(CODE, w);
  w.login = async (uid) => { w._fb.user = { uid }; return w.cloudSync(); };
  w.logout = async () => { const r = await w.cloudSync(), st = w.udState(); if (r && st) { st.out = 1; w.udSaveState(st); } w._fb.user = null; };
  w.put = (k, v) => m.set(k, JSON.stringify(v)); w.tk = (k = "watchlist") => w.getList(k).map((x) => x.ticker).sort().join(","); w.quota = quota; w.raw = m;
  return w;
}
const W = (...t) => t.map((x) => ({ ticker: x, name: x })), P = (t, q, p) => ({ ticker: t, qty: q, price: p });
const cloud = (u, k = "watchlist") => (server[u]?.d.data[k] || []).map((x) => x.ticker).sort().join(",");

// ── 1. 두 기기 동기화 ──
{
  const A = device(), B = device();
  A.put("watchlist", W("AAPL", "NVDA")); A.put("portfolio", [P("AAPL", 10, 180)]); ok("첫 로그인 성공", await A.login("u1")); ok("첫 로그인: 이 기기 목록이 계정에 올라감", cloud("u1") === "AAPL,NVDA");
  B.put("watchlist", W("TSLA")); await B.login("u1"); ok("둘째 기기 첫 로그인은 합집합", B.tk() === "AAPL,NVDA,TSLA");
  await A.cloudSync(); ok("추가한 종목이 첫 기기에도 보임", A.tk() === "AAPL,NVDA,TSLA"); ok("내용이 바뀌면 화면을 다시 그림", A.renders > 0);
  A.put("watchlist", A.getList("watchlist").filter((x) => x.ticker !== "NVDA")); await A.cloudSync(); await B.cloudSync(); await A.cloudSync();
  ok("지운 종목이 다른 기기에서 되살아나지 않음", A.tk() === "AAPL,TSLA" && B.tk() === "AAPL,TSLA" && cloud("u1") === "AAPL,TSLA", `${A.tk()} / ${B.tk()} / ${cloud("u1")}`);
  B.online = false; B.put("portfolio", [P("AAPL", 25, 200)]); ok("연결이 끊기면 실패로 표시", (await B.cloudSync()) === false && B._sync.s === "err");
  ok("실패해도 이 기기 값은 남음", B.getList("portfolio")[0].qty === 25);
  B.online = true; await B.cloudSync(); await A.cloudSync(); ok("오프라인에서 고친 수량이 옛 값으로 덮이지 않음", A.getList("portfolio")[0].qty === 25 && B.getList("portfolio")[0].qty === 25);
  const w0 = writes; await A.cloudSync(); await B.cloudSync(); ok("바뀐 것이 없으면 다시 쓰지 않음", writes === w0, String(writes - w0));
  A.slow = 30; const run = A.cloudSync(); await wait(10); A.put("watchlist", [...A.getList("watchlist"), ...W("KO")]); await run; ok("저장하는 사이 추가한 종목도 올라감", cloud("u1").includes("KO") && A.tk().includes("KO")); A.slow = 0;
  await B.cloudSync(); A.slow = B.slow = 15; A.put("watchlist", [...A.getList("watchlist"), ...W("IBM")]); B.put("watchlist", [...B.getList("watchlist"), ...W("PEP")]); await Promise.all([A.cloudSync(), B.cloudSync()]); A.slow = B.slow = 0; await A.cloudSync(); await B.cloudSync();
  ok("두 기기가 동시에 저장해도 둘 다 남음", ["IBM", "PEP"].every((t) => A.tk().includes(t) && B.tk().includes(t)), cloud("u1"));
  A.put("portfolio", []); B.put("portfolio", [P("AAPL", 30, 210)]); await B.cloudSync(); await A.cloudSync(); ok("한쪽이 지우고 한쪽이 고쳤으면 고친 쪽을 남김", A.getList("portfolio")[0]?.qty === 30);
  A.put("watchlist", []); await A.cloudSync(); await B.cloudSync(); ok("전부 지우기도 전달됨", B.tk() === "" && cloud("u1") === "");
}
// ── 2. 같은 브라우저에서 계정 바꾸기 ──
{
  const A = device(); A.put("watchlist", W("AAPL")); await A.login("p1"); await A.logout(); A.put("watchlist", [...A.getList("watchlist"), ...W("MSFT")]); await A.login("p2");
  ok("앞 계정 목록이 다음 계정에 섞이지 않음", cloud("p2") === "MSFT" && A.tk() === "MSFT", cloud("p2")); ok("앞 계정 데이터는 그대로", cloud("p1") === "AAPL");
  A.online = false; A.put("watchlist", [...A.getList("watchlist"), ...W("ORCL")]); await A.logout(); A.online = true; await A.login("p1"); ok("다른 계정으로 바뀌면 그 계정 목록이 보임", A.tk() === "AAPL", A.tk());
  ok("못 올린 변경은 다른 계정에 안 들어감", !cloud("p1").includes("ORCL")); await A.logout(); await A.login("p2"); ok("다시 로그인하면 못 올린 변경이 올라감", cloud("p2") === "MSFT,ORCL", cloud("p2"));
  const C = device(); C.put("watchlist", W("AAPL")); await C.login("p3"); await C.logout(); await C.login("p3"); ok("로그아웃 뒤 같은 계정은 그대로 이어짐", C.tk() === "AAPL");
}
// ── 3. 백업·복원 ──
{
  const A = device(), code = (o) => "AIRON1:" + A.btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  A.put("watchlist", [{ ticker: "AAPL", name: "애플" }]); A.put("portfolio", [P("AAPL", 10, 180)]); A.put("alerts", [{ id: 1, ticker: "AAPL", name: "애플", price: 200, dir: "ge", done: false }]); A.put("mycal", [{ id: 2, d: "2027-01-05", t: "09:30", title: "실적 확인", note: "" }]); A.put("econRemind", ["2027-01-12"]);
  A.put("paperPos", [{ ticker: "TSLA", qty: 2, avg: 300 }]); A.raw.set("paperCash", "99400"); A.raw.set("paperStart", "100000"); A.put("discuss_AAPL", [{ id: 3, text: "메모 <b>", at: "1/2" }]);
  const all = A.udCollect(), r = A.udParse(code(all)); ok("백업한 내용이 그대로 읽힘", !r.err && r.drop === 0 && ["watchlist", "portfolio", "alerts", "econRemind", "mycal", "paper", "memos"].every((k) => A.udCanon(r.data[k]) === A.udCanon(all[k])), JSON.stringify(r).slice(0, 300));
  ok("파일(JSON)도 읽힘", !A.udParse(JSON.stringify(all)).err); const B = device(); B.udWrite(B.udRestore(B.udCollect(), r.data, "merge")); ok("새 기기에 모의투자·메모까지 복원", B.getList("paperPos")[0]?.ticker === "TSLA" && B.localStorage.getItem("paperCash") === "99400" && B.getList("discuss_AAPL")[0]?.text === "메모 <b>");
  ok("예전 형식(v1) 백업도 읽힘", !A.udParse(code({ v: 1, watchlist: W("KO"), portfolio: [], alerts: [], econRemind: [], mycal: [] })).err);
  for (const [n, t] of [["빈 글자", ""], ["아무 글자", "AIRON1:가나다"], ["빈 객체", code({})], ["배열", code([1])], ["빈 목록", code({ watchlist: [] })], ["숫자", "123"]]) ok(`${n}은 거부(지금 데이터 유지)`, !!A.udParse(t).err);
  const evil = A.udParse(code({ watchlist: [{ ticker: "');alert(1)//", name: "x" }, { ticker: "<img src=x>", name: "x" }, { ticker: "KO", name: "<img onerror=1>" }], portfolio: [{ ticker: "KO", qty: "<b>", price: 1 }, { ticker: "PEP", qty: -1, price: 1 }, { ticker: "KO", qty: "3", price: "60" }], alerts: [{ id: "1);alert(1", ticker: "KO", price: 1, dir: "ge" }], econRemind: ["');alert(1)//"], mycal: [{ id: 1, d: "x'", title: "t" }], paper: { paperStart: 1, paperPos: [{ ticker: "KO", qty: 1, avg: 1, sl: "<img>" }] } }));
  ok("실행 코드가 섞인 항목은 버림", evil.data.watchlist.length === 1 && evil.data.portfolio.length === 1 && evil.data.portfolio[0].qty === 3 && !evil.data.alerts.length && !evil.data.econRemind.length && !evil.data.mycal.length && !evil.data.paper.paperPos.length && evil.drop === 7, JSON.stringify(evil));
  const cur = { watchlist: W("AAPL"), portfolio: [P("AAPL", 99, 1)], alerts: [], econRemind: [], mycal: [], memos: {}, paper: { paperPos: [{ ticker: "KO", qty: 1, avg: 1 }] } };
  const mg = A.udRestore(cur, r.data, "merge"), rp = A.udRestore(cur, { portfolio: [P("KO", 1, 60)] }, "replace"); ok("합치기는 겹치는 종목의 지금 값을 유지", mg.portfolio[0].qty === 99 && mg.alerts.length === 1); ok("합치기는 진행 중인 모의투자를 지우지 않음", mg.paper.paperPos[0].ticker === "KO");
  ok("바꾸기는 백업에 든 종류만 바꿈", rp.portfolio[0].ticker === "KO" && rp.watchlist[0].ticker === "AAPL");
  A.quota.max = 5; ok("저장 공간이 없으면 실패를 알림", A.setListLocal("watchlist", W("AAPL", "KO")) === false && A.toasts.length > 0); A.quota.max = Infinity; A.raw.set("watchlist", "null"); ok("깨진 저장값에도 멈추지 않음", Array.isArray(A.getList("watchlist")));
}
console.log(`사용자 데이터: ${pass}개 통과, ${fails.length}개 실패`);
process.exit(fails.length ? 1 : 0);
