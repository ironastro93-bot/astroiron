// ASTRO IRON 데이터 감시 — 운영 사이트에서 데이터가 빠지거나 오래된 곳을 찾는다. 추가 설치 없음(Node 20+).
//
//   node _tools/health.mjs                         운영 점검 (약 20초, 이상이 있으면 최대 4분)
//   node _tools/health.mjs --base http://localhost:5177 --wait 1
//
// GitHub Actions(.github/workflows/data-health.yml)가 하루 4번 돌리고, 실패하면 GitHub이 저장소 소유자에게 메일을 보낸다.
// 이상이 있으면 1분 간격으로 3번까지 다시 확인하고, 계속 이상할 때만 실패로 본다. (실적 일정은 다시 열 때마다 빠진 종목을 이어 받으므로 이 과정에서 스스로 채워짐)
// 지키는 것: 알림 발송 주소(/api/push-*)는 부르지 않는다. AI는 새 답변을 만들지 않고 이용자들이 받은 결과의 기록(/api/ai?stats=1)만 읽는다. 읽기만 하고, 요청 사이에 간격을 둔다.
import { appendFileSync } from "node:fs";
import { cbGaps } from "../api/_cb_dates.js";
import "../js/market-clock.js";
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const BASE = String(opt("--base", "https://astroiron.com")).replace(/\/$/, ""), WAIT = +opt("--wait", 62) * 1000, TRIES = 3, DAY = 86400e3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path) {
  await sleep(200);
  const r = await fetch(BASE + path, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "astroiron-health" } });
  const b = await r.text(); if (r.status !== 200) throw new Error("상태 " + r.status); return b;
}
const api = async (q) => JSON.parse(await get("/api/finance?type=" + q));
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const stocksIn = (h) => new Set([...h.matchAll(/\/stocks\/([a-z0-9-]+)\.html/g)].map((m) => m[1])).size;
const atLeast = (n, min, what) => { need(n >= min, `${what} ${n}개 (기준 ${min}개 이상)`); return `${what} ${n}개`; };
const ageDays = (ms) => (Date.now() - ms) / DAY;
const recent = (ms, max, what) => { const d = ageDays(ms); need(isFinite(d) && d <= max, `${what} 마지막 자료가 ${isFinite(d) ? d.toFixed(1) + "일 전" : "없음"} (기준 ${max}일 이내)`); return `${what} ${d < 1 ? Math.max(0, Math.round(d * 24)) + "시간" : d.toFixed(1) + "일"} 전`; };
const num = (v) => typeof v === "number" && isFinite(v);
const priced = (rows, min, what) => atLeast((rows || []).filter((x) => num(x.price) && x.price > 0).length, min, what);

// 기준값은 2026-12-22 실제 값보다 조금 낮게 잡음(괄호 안이 당시 값)
const earnListed = async (p) => { const h = await get(p), i = h.indexOf('id="by-stock"'); return i < 0 ? 0 : new Set([...h.slice(i).matchAll(/\/earnings\/([a-z0-9-]+)"/g)].map((m) => m[1])).size; };
const CHECKS = [
  ["실적 일정(한국어) 종목 수", async (t) => atLeast(await earnListed("/earnings" + (t ? "?h=" + Date.now() : "")), 185, "종목")],
  ["실적 일정(영어) 종목 수", async (t) => atLeast(await earnListed("/en/earnings" + (t ? "?h=" + Date.now() : "")), 185, "종목")],
  ["배당 일정 종목 수", async () => atLeast(stocksIn(await get("/dividends")), 130, "종목")], // (149)
  ["종목 찾기 종목 수", async () => atLeast(stocksIn(await get("/screener")), 235, "종목")], // (247)
  ["ETF 비교 종목 수", async () => atLeast(stocksIn(await get("/etf")), 34, "종목")], // (38)
  ["일간 정리 날짜", async () => { const h = await get("/daily"), d = [...h.matchAll(/\/daily\/(\d{4}-\d{2}-\d{2})/g), ...h.matchAll(/\/og\/daily\/(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]).sort().pop(); atLeast(stocksIn(h), 8, "종목"); return recent(Date.parse(d + "T21:00:00Z"), 5, "정리"); }],
  ["주간 정리 내용", async () => atLeast(stocksIn(await get("/weekly")), 8, "종목")], // (12)
  ["세계 뉴스 지도 나라 수", async () => { const h = await api("worldheat"); need(Object.values(h.counts || {}).some((n) => n > 0), "모든 나라가 0건"); return atLeast(Object.keys(h.counts).length, 25, "나라"); }], // (31)
  ["나라별 뉴스", async () => { const o = []; for (const c of ["US", "KR", "JP"]) { const n = (await api("worldnews&country=" + c)).news || []; need(n.length >= 5, `${c} 뉴스 ${n.length}건`); recent(Math.max(...n.map((x) => x.datetime)) * 1000, 1, c + " 뉴스"); o.push(c + " " + n.length); } return o.join(", ") + "건"; }],
  ["시장 뉴스", async () => { const n = (await api("market_news")).news || []; need(n.length >= 5, `뉴스 ${n.length}건`); return recent(Math.max(...n.map((x) => x.datetime)) * 1000, 2, "뉴스"); }],
  ["지수·섹터 시세", async () => priced((await api("indices")).indices, 5, "지수") + ", " + priced((await api("sectors")).sectors, 9, "섹터")],
  ["시세 기준 시각", async () => { // 화면에 적는 시각과 지연 안내가 실제와 맞는지. 장이 바뀐 뒤 30분은 봐줌
    const N = globalThis.nyClock, now = Date.now(), s = N.at(now), open = N.lastOpen(now), q = await api("quote&symbol=AAPL"), late = (t) => (now - t) / 6e4; need(q.t > 0, "시세 시각이 없음");
    if (s.k === "reg") { // 데이터 출처 페이지에 '주식 1분 안팎, 원유 약 10분, VIX 약 15분'이라고 적었으므로 그보다 크게 늦으면 이상(원유·VIX는 저장 시간 7분까지 더함)
      const M = async (g, id) => { const i = (JSON.parse(await get("/api/macro?group=" + g)).items || []).find((x) => x.id === id); return i?.at ? Math.max(0, late(i.at)) : 999; }, [v, c] = await Promise.all([M("vol", "^VIX"), M("commodity", "CL=F")]), n = (m) => (m === 999 ? "값 없음" : m.toFixed(0) + "분");
      if (now - open > 18e5) { need(late(q.t) <= 10, `정규장인데 시세가 ${late(q.t).toFixed(0)}분 늦음 (기준 10분 이내)`); need(v <= 30 && c <= 30, `정규장인데 VIX ${n(v)}, 원유 ${n(c)} 늦음 (기준 30분 이내)`); }
      return `정규장, 주식 ${Math.max(0, late(q.t)).toFixed(1)}분 · VIX ${n(v)} · 원유 ${n(c)} 늦음`;
    }
    const d = N.at(q.t).date, want = N.at(open).date; need(d === want, `마지막 시세가 ${d} 값 (기준 ${want})`);
    if ((s.k !== "pre" && s.k !== "post") || N.at(now - 18e5).k !== s.k) return d + " 종가";
    const x = await api("ext&symbol=SPY"); need(num(x.price) && late(x.t) <= 30, `${s.k === "pre" ? "프리마켓" : "애프터마켓"} 가격이 ${x.t ? late(x.t).toFixed(0) + "분 전 값" : "없음"} (기준 30분 이내)`);
    return `${d} 종가, ${s.k === "pre" ? "프리마켓" : "애프터마켓"} ${Math.max(0, late(x.t)).toFixed(1)}분 늦음`; }],
  ["인기 종목·코인·환율", async () => { const r = priced((await api("ranking")).ranking, 10, "종목"), c = priced((await api("crypto")).crypto, 3, "코인"), f = await api("fx"); need(num(f.usdkrw) && f.usdkrw > 500, "환율 없음"); return r + ", " + c; }],
  ["차트", async () => { const c = (await api("candle&symbol=AAPL&resolution=1M")).candles || []; need(c.length >= 10, `봉 ${c.length}개`); return recent(c[c.length - 1].t * 1000, 5, "차트"); }],
  ["종목 자료(재무·의견·실적·뉴스·관련)", async () => { // 매번 다른 종목 3개
    const T = ["AAPL", "MSFT", "NVDA", "KO", "JPM", "DIS", "PFE", "INTC", "WMT", "CAT", "BA", "MCD"], k = Math.floor(Date.now() / 3600e3) * 3, bad = [], S = [0, 1, 2].map((i) => T[(k + i) % T.length]);
    for (const s of S) for (const [q, ok] of [["quote", (j) => num(j.price)], ["financials", (j) => num(j.metrics?.high52)], ["recommend", (j) => j.recommend?.length], ["earnings", (j) => j.earnings?.length], ["peers", (j) => j.peers?.length], ["news", (j) => Array.isArray(j.news)]]) {
      try { if (!ok(await api(q + "&symbol=" + s))) bad.push(`${s} ${q} 비어 있음`); } catch (e) { bad.push(`${s} ${q} ${e.message}`); }
    }
    need(!bad.length, bad.join(", ")); return S.join(", "); }],
  ["화면 오류(이용자 화면)", async () => { const at = (d) => new Date(Date.now() + 9 * 36e5 - d * 864e5).toISOString().slice(0, 10), t = await api("err&day=" + at(0)), y = await api("err&day=" + at(1)); need(t.total < 300 && y.total < 300, `오늘 ${t.total}건, 어제 ${y.total}건 (기준 하루 300건)`); return `오늘 ${t.total}건(${t.kinds}종류), 어제 ${y.total}건`; }],
  ["기업 공시(SEC)", async () => atLeast(((await api("filings&symbol=AAPL")).filings || []).length, 1, "공시")],
  ["경제 일정", async () => { const ev = ((await api("release_cal")).events || []).filter((e) => e.at > Date.now()); for (const [k, n] of [["bls-cpi", "CPI"], ["bls-jobs", "고용보고서"], ["bea-pce", "PCE"], ["fomc", "FOMC"]]) need(ev.some((e) => e.id.startsWith(k)), n + " 일정 없음"); return atLeast(ev.length, 3, "앞으로 남은 일정"); }],
  ["중앙은행 일정", async () => { const w = (await api("release_cal")).world || [], g = cbGaps(w); need(!g.length, g.join(", ") + " 없음 — 은행 달력을 보고 api/_cb_dates.js에 더해야 함"); return atLeast(w.filter((e) => Date.parse(e.d) > Date.now()).length, 5, "앞으로 남은 일정"); }],
  ["공식 발표 뉴스", async () => atLeast(((await api("official_news")).news || []).length, 3, "발표")],
  ["미국 국채 금리", async () => { const i = JSON.parse(await get("/api/macro?group=treasury")).items || []; need(i.length >= 2 && i.every((x) => num(x.latest)), "금리 값 없음"); return recent(Math.max(...i.map((x) => Date.parse(x.date))), 7, "금리"); }],
  ["AI 답변(최근 이용 기록)", async () => { const s = JSON.parse(await get("/api/ai?stats=1")).stats; need(s, "기록 저장소가 연결되지 않음"); const n = `최근 ${s.runs}건 중 ${s.ok}건 성공`, why = Object.entries(s.failed || {}).map(([k, v]) => k + " " + v).join(", ");
    if (s.runs < 5) return n + " (5건부터 판단)"; need(s.ok / s.runs >= 0.6, `${n} (기준 60% 이상) — 실패: ${why}`); need(s.medianSec <= 40, `${n}, 보통 ${s.medianSec}초 (기준 40초 이하)`); return `${n}, 보통 ${s.medianSec}초` + (why ? ` · 실패: ${why}` : ""); }],
];

const res = CHECKS.map(([name]) => ({ name, ok: false, note: "" }));
for (let t = 0; t <= TRIES; t++) {
  const todo = res.filter((r) => !r.ok); if (!todo.length) break;
  if (t) { console.log(`이상 ${todo.length}건 → ${Math.round(WAIT / 1000)}초 뒤 다시 확인 (${t}/${TRIES}): ${todo.map((r) => r.name).join(", ")}`); await sleep(WAIT); }
  for (const r of todo) { const s = Date.now(); try { r.note = await CHECKS[res.indexOf(r)][1](t); r.ok = true; } catch (e) { r.note = String(e && e.message || e).slice(0, 300); } r.ms = Date.now() - s; r.tries = t + 1; }
}
const bad = res.filter((r) => !r.ok);
for (const r of res) console.log(`${r.ok ? "✓" : "✗"} ${r.name} — ${r.note}${r.ok && r.tries > 1 ? ` (${r.tries}번째에 정상)` : ""}`);
const line = bad.length ? `이상 ${bad.length}건 / ${res.length}` : `모두 정상 ${res.length}/${res.length}`; console.log("\n" + line);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 데이터 감시: ${line}\n\n| 항목 | 결과 | 내용 |\n|---|---|---|\n` + res.map((r) => `| ${r.name} | ${r.ok ? "정상" : "**이상**"} | ${r.note.replace(/\|/g, "/")}${r.ok && r.tries > 1 ? ` (${r.tries}번째에 정상)` : ""} |`).join("\n") + "\n");
if (process.env.GITHUB_ACTIONS) for (const r of bad) console.log(`::error title=${r.name}::${r.note}`);
process.exitCode = bad.length ? 1 : 0;
