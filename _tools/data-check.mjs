// ASTRO IRON 데이터 정합성 테스트 — 같은 종목의 값이 화면마다 다르거나 서로 말이 안 되면 실패(exit 1)
//   node _tools/data-check.mjs                     계산식 시험 + 운영 사이트 교차 검사
//   node _tools/data-check.mjs --unit              계산식 시험만(인터넷 불필요)
//   node _tools/data-check.mjs --cal               계산식 시험 + 중앙은행 일정을 은행 달력과 대조(은행 사이트를 읽음)
//   node _tools/data-check.mjs --base http://127.0.0.1:4878 --only KO,TSM
// 읽기 전용. Finnhub 한도(분당 60회)를 넘지 않게 종목을 두 개씩만 확인. 알림 발송 주소는 부르지 않음
import { bigMoveDays, closeMs, countBreadth, metricIssues, rankNews, quoteStale, valuation, zoneToMs } from "../api/_metrics.js";
import { CB_BANKS, cbGaps, worldCalendar } from "../api/_cb_dates.js";
import { daysDue, divTtm, fixSplits, noDiv, prevOf, sparkVal, yahooQuote, yahooSpark } from "../api/_fin_core.js";
import fs from "node:fs";
import "../js/market-clock.js";
import { extOf } from "../api/_fin_market.js";
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = (arg("--base") || "https://astroiron.com").replace(/\/$/, "");
// 미국 대형주·은행·적자 기업·해외 기업(통화별)·주식형 ETF·월배당 ETF
const SYMS = (arg("--only") || "AAPL,KO,WFC,T,NVO,TSM,ASML,SPOT,CCJ,NIO,SCHD,JEPI").split(",");
let pass = 0; const fails = [];
const ok = (name, cond, info = "") => { if (cond) pass++; else { fails.push(name + (info ? " — " + info : "")); console.log("  ✗", name, info); } };
const near = (a, b, tol) => a != null && b != null && Math.abs(a / b - 1) <= tol;

// ── 1. 계산식 ──
{
  const f = { etf: false, mc: 200e9, pe: 20, eps: 5, px: 100 };
  let v = valuation(f, 110);
  ok("시가총액은 주가를 따라감", near(v.cap, 220e9, 1e-9)); ok("PER = 주가 ÷ EPS", v.per === 22);
  ok("적자면 PER 없음", valuation({ ...f, eps: -1, pe: null }, 100).per === null);
  v = valuation(f, 10); ok("액면분할 직후 옛 EPS를 쓰지 않음", v.eps === null && v.per === null && v.cap === 200e9);
  v = valuation({ ...f, eps: 98.25 }, 100); ok("통화가 다른 EPS를 걸러냄", v.eps === null && v.per === 20);
  ok("자료 없음은 0이 아니라 null", valuation(null, 100) === null && valuation({ mc: null, pe: null, eps: null, px: 100 }, 100).cap === null);
  ok("ETF에는 시가총액·EPS 없음", valuation({ etf: true, pe: 18, px: 34, ta: 1e11 }, 34).cap === null);
  ok("예전 저장 형식(eps·px 없음)도 동작", valuation({ mc: 1e9, pe: 12 }, 50).per === 12);
  const day = (n) => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
  const q = [430, 380, 280, 190, 100, 10].map((n) => ({ d: day(n), a: 0.5 }));
  ok("연 배당금은 365일치만", near(divTtm(q, 100).ttm, 2, 1e-9) && near(divTtm(q, 100).yld, 2, 1e-9)); ok("배당 없으면 null", divTtm([], 100) === null);
  ok("주말 지난 시세는 정상, 6일 지난 시세는 오래됨", !quoteStale(Date.now() - 3 * 86400e3) && quoteStale(Date.now() - 6 * 86400e3) && quoteStale(null));
  ok("대만 달러 52주 범위를 찾아냄", metricIssues({ price: 358, hi: 2590, lo: 1415 }).length === 1);
  ok("정상 값은 통과", metricIssues({ price: 92.78, hi: 100.56, lo: 67.27, per: 27.37, eps: 3.39, epsCurrency: "USD", dps: 2.12, yld: 2.285 }).length === 0);
  const T0 = Date.UTC(2026, 11, 22, 21) / 1000, S = (i, p, o = {}) => ({ symbol: "S" + i, regularMarketChangePercent: p, marketCap: i < 400 ? 20e9 : 3e9, regularMarketTime: T0, ...o });
  const base = Array.from({ length: 1200 }, (_, i) => S(i, i % 4 === 0 ? -1 : i % 4 === 1 ? 0 : 1)), b0 = countBreadth(base);
  ok("상승·보합·하락을 따로 셈", b0.mid.n === 1200 && b0.mid.up === 600 && b0.mid.flat === 300 && b0.mid.down === 300 && b0.large.n === 400 && b0.day === "2026-12-22");
  const b1 = countBreadth([...base, base[0], S(0, 5, { symbol: "JPM-PC" }), S(0, 5, { symbol: "OLD", regularMarketTime: T0 - 3 * 86400 }), S(0, null, { symbol: "NUL" }), S(0, 5, { symbol: "NOCAP", marketCap: undefined }), S(0, 5, { symbol: "BRK-B" })]);
  ok("중복·우선주·거래 멈춘 종목·빈 값은 빼고 BRK-B는 셈", b1.mid.n === 1201 && b1.mid.up === 601);
  ok("마감 시각은 겨울 21시·여름 20시(UTC)", new Date(closeMs("2026-12-22")).toISOString().slice(11, 16) === "21:00" && new Date(closeMs("2026-07-01")).toISOString().slice(11, 16) === "20:00");
  const px = [100]; for (let i = 1; i < 60; i++) px.push(px[i - 1] * (i === 30 ? 1.1 : i === 50 ? 0.93 : i % 2 ? 1.005 : 0.995));
  const rw = px.map((c, i) => ({ d: "D" + String(i).padStart(2, "0"), c })), bm = bigMoveDays(rw);
  ok("크게 움직인 날만 최근 순으로", bm.days.map((x) => x.d).join() === "D50,D30" && near(bm.days[1].pct, 10, 1e-6) && bm.days[1].prev === "D29" && bm.min === 2);
  ok("종가가 빈 날을 건너뛴 이틀치 변동은 세지 않음", bigMoveDays(rw.map((x, i) => (i === 29 ? { ...x, c: null } : x))).days.map((x) => x.d).join() === "D50");
  const nw = (h, i = 0) => ({ headline: h, url: "https://e.com/" + i, source: "S", datetime: 1000 + i });
  const rk = rankNews([nw("Ford Motor unveils a new electric truck", 5), nw("Coca-Cola opens a new bottling plant in Texas", 4), nw("Coca-Cola raises full-year revenue guidance", 1), nw("Coca-Cola raises its full-year revenue guidance again", 2), nw("Is Coca-Cola a buy right now?", 3), nw("5 Stocks to Buy Like Coca-Cola", 6)], "KO", "Coca-Cola");
  ok("그날 뉴스: 다른 회사·추천 기사·중복은 빼고 구체적 소식 먼저", rk.length === 2 && /guidance/.test(rk[0].title) && /plant/.test(rk[1].title), JSON.stringify(rk.map((x) => x.title)));
  ok("한 글자 티커는 단어로 세지 않음", rankNews([nw("Model T turns 118 years old this week")], "T", "AT&T").length === 0 && rankNews([nw("AT&T dividend plan draws investor attention")], "T", "AT&T").length === 1);
  const utc = (...a) => new Date(zoneToMs(...a)).toISOString().slice(0, 16);
  ok("현지 시각 변환(겨울·여름)", utc("Europe/Berlin", 2027, 3, 18, 14, 15) === "2027-03-18T13:15" && utc("Europe/Berlin", 2027, 4, 29, 14, 15) === "2027-04-29T12:15" && utc("Europe/London", 2027, 6, 17, 12, 0) === "2027-06-17T11:00" && utc("Asia/Shanghai", 2027, 1, 20, 9, 0) === "2027-01-20T01:00" && utc("America/New_York", 2027, 7, 14, 8, 30) === "2027-07-14T12:30");
  const cb = Object.entries(CB_BANKS).flatMap(([b, k]) => Object.entries(k.days).map(([y, l]) => ({ b, y, l: l.split(" ") })));
  ok("중앙은행 일정: 개수·순서·날짜 모양", cb.every(({ b, l }) => l.length === (b === "lpr" ? 12 : 8) && l.every((x, i) => /^\d\d-\d\d$/.test(x) && (!i || x > l[i - 1]))) && cb.filter((x) => x.b === "lpr").every(({ l }) => l.every((x, i) => +x.slice(0, 2) === i + 1 && +x.slice(3) >= 20)), JSON.stringify(cb.filter(({ b, l }) => l.length !== (b === "lpr" ? 12 : 8))));
  // LPR은 매달 20일, 주말이면 다음 월요일. 20일이 연휴이거나 대신 일하는 주말인 달은 확인한 날짜를 여기에 적음("YYYY-MM-DD")
  const lprOther = [], lprDay = (y, m) => [21, 20, 20, 20, 20, 20, 22][new Date(Date.UTC(y, m - 1, 20)).getUTCDay()], lprBad = cb.filter((x) => x.b === "lpr").flatMap(({ y, l }) => l.filter((x, i) => +x.slice(3) !== lprDay(+y, i + 1) && !lprOther.includes(y + "-" + x)).map((x) => y + "-" + x));
  ok("중국 LPR은 20일(주말이면 다음 월요일)", !lprBad.length && lprDay(2027, 2) === 22 && lprDay(2027, 6) === 21, lprBad.join());
  const J5 = Date.UTC(2027, 0, 5), wc = worldCalendar(J5), yr = Array.from({ length: 329 }, (_, i) => Date.UTC(2027, 0, 1 + i));
  ok("중앙은행 일정이 이어지면 알리지 않음", yr.every((t) => !cbGaps(worldCalendar(t), t).length));
  ok("중앙은행 일정이 끊기면 알림", cbGaps([], J5).length === 5 && cbGaps(wc.filter((e) => e.b !== "boe"), J5).join() === "영란은행 다음 일정" && cbGaps(wc.map((e) => ({ ...e, d: e.d.replace("2027", "2030") })), Date.UTC(2030, 11, 2)).includes("중국 LPR 2031년 일정"));
  // 장 시계(js/market-clock.js). 휴장일 표는 NYSE 공지(2025-12-23, 2026-12-22)를 옮긴 것. 새 공지가 나오면 한 해를 더 적음
  const N = globalThis.nyClock, NYSE = { 2026: ["01-01 01-19 02-16 04-03 05-25 06-19 07-03 09-07 11-26 12-25", "11-27 12-24"], 2027: ["01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24", "11-26"],
    2028: ["01-17 02-21 04-14 05-29 06-19 07-04 09-04 11-23 12-25", "07-03 11-24"], 2029: ["01-01 01-15 02-19 03-30 05-28 06-19 07-04 09-03 11-22 12-25", "07-03 11-23 12-24"] };
  const offBad = Object.entries(NYSE).filter(([y, l]) => { const c = N.closures(y + "-01-01", y + "-12-31"); return ["holi", "half"].some((k, i) => c.filter((x) => x.k === k).map((x) => x.d.slice(5)).join(" ") !== l[i]); }).map((x) => x[0]);
  ok("휴장일·조기 마감일이 NYSE 공지와 같음(2026~2029)", !offBad.length, offBad.join());
  const st = (s) => N.at(Date.parse(s + "Z")).k, seq = (...a) => a.map((s) => st(s)).join(" ");
  ok("장 상태가 바뀌는 분(겨울)", seq("2026-12-29T08:59", "2026-12-29T09:00", "2026-12-29T14:29", "2026-12-29T14:30", "2026-12-29T20:59", "2026-12-29T21:00", "2026-12-30T00:59", "2026-12-30T01:00", "2026-12-30T02:00") === "night pre pre reg reg post post closed night");
  ok("장 상태가 바뀌는 분(서머타임)", seq("2027-03-15T07:59", "2027-03-15T08:00", "2027-03-15T13:29", "2027-03-15T13:30", "2027-03-15T19:59", "2027-03-15T20:00", "2027-03-16T00:00", "2027-03-16T01:00") === "night pre pre reg reg post closed night");
  ok("조기 마감일은 13시에 끝나고 애프터마켓은 17시까지", seq("2026-12-24T17:59", "2026-12-24T18:00", "2026-12-24T21:59", "2026-12-24T22:00") === "reg post post closed" && N.at(Date.parse("2026-12-24T15:00Z")).day === "half");
  ok("야간 거래: 일요일 밤에 열고 금요일 밤·휴장일 전날 밤에는 닫음", seq("2026-12-28T02:00", "2026-12-26T03:00", "2027-01-01T03:00", "2027-01-18T03:00", "2027-01-19T03:00") === "night closed closed closed night");
  ok("야간 거래는 2026-12-06 밤부터", seq("2026-12-04T03:00", "2026-12-07T01:59", "2026-12-07T02:00") === "closed closed night");
  const iso = (t) => new Date(t).toISOString().slice(0, 16);
  ok("다음 개장은 주말·휴장일을 건너뜀", iso(N.at(Date.parse("2026-12-24T19:00Z")).open) === "2026-12-28T14:30" && iso(N.at(Date.parse("2026-12-31T22:00Z")).open) === "2027-01-04T14:30" && iso(N.at(Date.parse("2027-03-12T22:00Z")).open) === "2027-03-15T13:30");
  ok("가장 최근 개장", iso(N.lastOpen(Date.parse("2026-12-28T14:29Z"))) === "2026-12-24T14:30" && iso(N.lastOpen(Date.parse("2026-12-28T14:30Z"))) === "2026-12-28T14:30");
  const word = (s, en) => { const t = Date.parse(s + "Z"), x = N.text(N.at(t), en, t); return x.t + " / " + x.u; };
  const bars = (base, ...a) => ({ chart: { result: [{ meta: { regularMarketPrice: base }, timestamp: a.map((x) => Date.parse(x[0] + "Z") / 1000), indicators: { quote: [{ close: a.map((x) => x[1]) }] } }] } }), X = (j, s) => extOf(j, Date.parse(s + "Z")), split = bars(100, ["2026-12-28T12:05", 50]); split.chart.result[0].events = { splits: {} };
  const pm = X(bars(200, ["2026-12-24T20:00", 200], ["2026-12-28T12:00", 190], ["2026-12-28T12:05", null]), "2026-12-28T12:06");
  ok("프리마켓 가격: 마지막 거래가와 직전 종가 대비", pm && pm.k === "pre" && pm.price === 190 && pm.changePercent === -5 && pm.t === Date.parse("2026-12-28T12:00Z"), JSON.stringify(pm));
  ok("프리마켓 가격: 정규장·밤·아직 거래 없음이면 null", [X(bars(200, ["2026-12-28T15:00", 190]), "2026-12-28T15:00"), X(bars(200, ["2026-12-28T12:00", 190]), "2026-12-29T03:00"), X(bars(200, ["2026-12-24T20:00", 199]), "2026-12-28T10:00"), X(bars(200, ["2026-12-28T12:00", 190]), "2026-12-28T21:30")].every((x) => x === null));
  ok("프리마켓 가격: 분할·병합 당일이면 null", X(split, "2026-12-28T12:06") === null && X(bars(0.11, ["2026-12-28T12:05", 3.2]), "2026-12-28T12:06") === null && X(bars(10, ["2026-12-28T12:05", 25]), "2026-12-28T12:06")?.changePercent === 150);
  // 등락률의 기준이 되는 직전 종가(야후에서 실제로 받은 값: 2026-12-24 조기 마감일, 12-28 장중)
  const sec = (s) => Date.parse(s + "Z") / 1000, D = (d) => "2026-12-" + d + "T14:30";
  const yres = (now, at, y, days, ev = {}) => ({ meta: { regularMarketPrice: now, regularMarketTime: sec(at), chartPreviousClose: y }, timestamp: Object.keys(days).map((d) => sec(D(d))), indicators: { quote: [{ close: Object.values(days) }] }, events: { splits: ev.s ? { a: { date: sec(D(ev.s[0])), numerator: ev.s[1], denominator: ev.s[2] } } : undefined, dividends: ev.d ? { a: { date: sec(D(ev.d[0])), amount: ev.d[1] } } : undefined } });
  const pv = (now, at, y, days, ev = {}, sym = "MO") => prevOf(yres(now, at, y, days, ev), sym);
  // 분할한 날: a = 5일 일봉의 12/24 종가, y = 하루짜리 응답의 직전 종가(null = 못 받음), s = [분할 전, 후]
  const sv = (now, a, y, s, at = "2026-12-28T15:00") => { const ev = s ? { s: [28, ...s] } : {}, r = yres(now, at, 1, { 23: a, 24: a, 28: now }, ev), first = prevOf(r, "MO"), v = first === undefined ? prevOf(r, "MO", y == null ? null : yres(now, at, y, { 28: now }, ev)) : first; return v == null ? "—" : ((now / v - 1) * 100).toFixed(2); };
  ok("직전 종가: 배당락일 장중에도 배당만큼 깎이지 않은 종가(알트리아 77.42)", pv(77.985, "2026-12-28T19:35", 76.39, { 22: 76.4, 23: 76.83, 24: 77.42, 28: 77.985 }) === 77.42);
  ok("직전 종가: 앞선 일봉이 없는 하루짜리 응답은 야후 값에 그날 배당만 더함", Math.abs(pv(184.37, "2026-12-24T18:00", 182.27, { 24: 184.37 }, { d: [24, 1.6] }) - 183.87) < 1e-9 && pv(186, "2026-12-28T15:00", 184.37, { 28: 186 }, { d: [24, 1.6] }) === 184.37);
  ok("직전 종가: 직전 거래일 일봉만 비어 있으면 하루짜리 응답에 다시 묻게 함", pv(78, "2026-12-28T19:35", 76.39, { 23: 76.83, 24: null, 28: 78 }) === undefined && prevOf(null, "MO") === null && pv(1337, "2026-12-28T19:35", 1332, { 27: 1300, 28: 1337 }, {}, "KRW=X") === 1332);
  ok("직전 종가: 병합·분할은 지금 값과 같은 기준으로(PULM 1:8, YOUL 1:20, 10:1)", near(pv(11.024, "2026-12-24T17:58", 1.4399, { 24: 11.024 }, { s: [28, 1, 8] }), 11.5192, 1e-9) && near(pv(2.19, "2026-12-28T19:33", 0.119, { 28: 2.19 }, { s: [28, 1, 20] }), 2.38, 1e-9) && pv(2.19, "2026-12-28T19:33", 2.38, { 28: 2.19 }, { s: [28, 1, 20] }) === 2.38
    && pv(121, "2026-12-28T15:00", 1190, { 23: 1190, 24: 1208, 28: 121 }, { s: [28, 10, 1] }) === undefined);
  const S1 = { "표시 없음, 일봉만 예전 값(NIVF 1:200)": [sv(1.3884, 0.007, 1.46), "-4.90"], "표시 없음 2:1": [sv(50.5, 100, 50), "1.00"], "표시 없음 3:2": [sv(67.33, 100, 66.6634), "1.00"], "표시 없음 1:2": [sv(202, 100, 200), "1.00"], "표시 없음 4:3": [sv(75.75, 100, 75), "1.00"],
    "일봉만 예전 값 4:3": [sv(75.75, 100, 75, [4, 3]), "1.00"], "일봉만 예전 값 5:4": [sv(80.8, 100, 80, [5, 4]), "1.00"], "일봉만 예전 값 11:10": [sv(91.8182, 100, 90.9091, [11, 10]), "1.00"], "일봉만 예전 값 1:2에 실제 -35%": [sv(130, 100, 200, [1, 2]), "-35.00"],
    "일봉만 예전 값 11:10에 실제 +5%": [sv(95.4545, 100, 90.9091, [11, 10]), "5.00"], "야후 값만 예전 값 10:1": [sv(121, 120.8, 1208, [10, 1]), "0.17"], "야후 값만 예전 값 2:1에 실제 -40%": [sv(60, 100, 200, [2, 1]), "-40.00"], "둘 다 새 값 10:1": [sv(121, 120.8, 120.8, [10, 1]), "0.17"], "둘 다 예전 값 10:1": [sv(121, 1208, 1208, [10, 1]), "0.17"], "둘 다 새 값 11:10에 실제 -8%": [sv(92, 100, 100, [11, 10]), "-8.00"], "하루짜리를 못 받음 10:1": [sv(121, 1208, null, [10, 1]), "0.17"],
    "표시 없이 애매하면 비움(1:2에 실제 -35%)": [sv(130, 100, 200), "—"], "분할이 아닌 폭락": [sv(51, 100, 99.4), "-49.00"], "분할이 아닌 급등": [sv(25, 10, 10), "150.00"], "분할 전날 종가를 아침에 본 경우 2:1(지금 값은 예전 값, 일봉은 새 값)": [sv(200, 99, 99, [2, 1], "2026-12-24T17:58"), "1.01"], "분할 전날 종가를 아침에 본 경우 2:1(야후 직전 종가만 새 값)": [sv(200, 198, 99, [2, 1], "2026-12-24T17:58"), "1.01"] };
  { const bad = Object.entries(S1).filter(([, v]) => v[0] !== v[1]); ok("직전 종가: 분할한 날 일봉·직전 종가·분할 표시가 따로 바뀌어도 맞는 쪽을 고르고, 애매하면 비움(" + Object.keys(S1).length + "가지)", !bad.length, bad.map(([k, v]) => k + ": " + v[0] + " (맞는 값 " + v[1] + ")").join(" / ")); }
  { // 야후가 예전 봉을 고치지 않은 분할(실제 값, 2026-12-28 확인). 봉 = [날짜, 시가, 고가, 저가, 종가, 거래량]
    const mk = (g, split, ...b) => ({ meta: { dataGranularity: g }, events: split ? { splits: { a: { date: sec(split[0] + "T14:30"), numerator: split[1], denominator: split[2] } } } : undefined, timestamp: b.map((x) => sec(x[0] + "T14:30")), indicators: { quote: [Object.fromEntries(["open", "high", "low", "close", "volume"].map((k, i) => [k, b.map((x) => x[i + 1])]))] } });
    const run = async (r, daily) => { await fixSplits(r, daily); const q = r.indicators.quote[0]; return (r.cut ? "뺌 " : "") + q.close.map((c, i) => c == null ? "—" : [q.open[i], q.high[i], q.low[i], c, q.volume[i]].map((v) => +v.toPrecision(5)).join("/")).join(" "); };
    const can = [["2026-11-30", .128, .13, .12, .12, 6e6], ["2026-12-01", .121, .135, .121, .131, 5772300], ["2026-12-02", null, null, null, null, null], ["2026-12-04", 2.55, 3.59, 1.9, 2.54, 1432100]], low = (d, c, v) => [d, c, c, c, c, v], rubi = [low("2026-12-15", .03, 9e7), low("2026-12-16", .028, 8e7), ["2026-12-18", 1.9, 2.118, 1.75, 1.9, 185500]];
    const S2 = { "분할 표시가 있으면 그 비율로(CAN 1:25)": [await run(mk("1d", ["2026-12-04", 1, 25], ...can)), "3.2/3.25/3/3/240000 3.025/3.375/3.025/3.275/230890 — 2.55/3.59/1.9/2.54/1432100"], "분할한 날 봉이 비어도(EMBJ 4:1)": [await run(mk("1d", ["2026-11-16", 4, 1], low("2026-11-13", 78.73, 1e6), [...low("2026-11-16", null, null)], low("2026-11-17", 18.9, 64e5))), "19.683/19.683/19.683/19.683/4000000 — 18.9/18.9/18.9/18.9/6400000"],
      "이미 반영됐으면 그대로(SLTE 1:30에 실제 -91%)": [await run(mk("1d", ["2026-12-15", 1, 30], low("2026-12-14", 30, 7e4), low("2026-12-15", 2.7, 471100))), "30/30/30/30/70000 2.7/2.7/2.7/2.7/471100"], "표시 없는 병합은 앞을 뺌(MTEK 1:15)": [await run(mk("1d", null, low("2026-12-17", .14, 6e6), low("2026-12-18", .11, 9e6), ["2026-12-21", 1.42, 2.1, 1.42, 1.95, 83400])), "뺌 1.42/2.1/1.42/1.95/83400"],
      "진짜 급등은 그대로(JAGX ×12.9)": [await run(mk("1d", null, low("2026-09-18", 67.75, 9292), low("2026-09-21", 66.75, 2916), ["2026-09-22", 70.75, 1038.3, 68.75, 861.5, 1117972])), "67.75/67.75/67.75/67.75/9292 66.75/66.75/66.75/66.75/2916 70.75/1038.3/68.75/861.5/1118000"], "거래량이 준 진짜 급등도 그대로(저가가 전날 값 근처)": [await run(mk("1d", null, low("2026-09-18", 1, 9e6), low("2026-09-21", 1, 9e6), ["2026-09-22", 1.1, 4, 1.05, 3.5, 1e6])), "1/1/1/1/9000000 1/1/1/1/9000000 1.1/4/1.05/3.5/1000000"],
      "주 가운데에서 나뉜 주봉은 일봉으로(CAN)": [await run(mk("1wk", ["2026-12-04", 1, 25], low("2026-11-23", .129, 2e7), ["2026-11-30", .128, 3.59, .12, 2.54, 13779300]), async () => { const r = mk("1d", ["2026-12-04", 1, 25], low("2026-11-27", .13, 1e6), ...can); await fixSplits(r); return r; }), "3.225/3.225/3.225/3.225/800000 3.2/3.59/1.9/2.54/1903000"],
      "일봉을 못 받으면 섞인 값 대신 종가만": [await run(mk("1wk", ["2026-12-04", 1, 25], low("2026-11-23", .129, 2e7), ["2026-11-30", .128, 3.59, .12, 2.54, 13779300]), async () => null), "3.225/3.225/3.225/3.225/800000 2.54/2.54/2.54/2.54/13779000"], "표시 없는 병합이 든 주봉(RUBI 1:85)": [await run(mk("1wk", null, low("2026-12-07", .04, 5e8), ["2026-12-14", .03, 2.118, .028, 1.9, 3e8]), async () => { const r = mk("1d", null, ...rubi); await fixSplits(r); return r; }), "뺌 1.9/2.118/1.75/1.9/185500"],
      "표시 없는 병합이 든 시간 봉": [await run(mk("1h", null, low("2026-12-17", .02, 5e6), ["2026-12-18", 1.9, 2.118, 1.75, 2, 9e4]), async () => { const r = mk("1d", null, ...rubi); await fixSplits(r); return r; }), "뺌 1.9/2.118/1.75/2/90000"], "시간 봉의 진짜 급등은 그대로": [await run(mk("1h", null, low("2026-12-21", 1, 5e6), low("2026-12-22", 4, 9e4)), async () => { const r = mk("1d", null, ...rubi); await fixSplits(r); return r; }), "1/1/1/1/5000000 4/4/4/4/90000"] };
    const bad = Object.entries(S2).filter(([, v]) => v[0] !== v[1]); ok("일봉·주봉: 야후가 고치지 않은 분할만 고치고 진짜 급등락은 그대로(" + Object.keys(S2).length + "가지)", !bad.length, bad.map(([k, v]) => k + ": " + v[0] + " (맞는 값 " + v[1] + ")").join(" / "));
  }
  ok("직전 종가: 분할 표시 없이 세 배 넘게 어긋나면 비움", pv(2.25, "2026-12-28T15:00", 0.119, { 28: 2.25 }) === null && sv(25, 8, null) === "—");
  ok("직전 종가: 뮤추얼펀드는 아침 시각으로 올라온 전날 기준가를 그 전날과 비교(VFIAX)", pv(685.47, "2026-12-28T13:08", 675.46, { 22: 675.01, 23: 680.6, 24: 685.47, 28: null }, {}, "VFIAX") === 680.6);
  ok("일봉이 비었을 때: 평일의 시간별 값보다 0.2% 넘게 낮으면 배당락으로 보고 시간별 값을 씀", noDiv(76.31, 77.4, "2026-12-23") === 77.4 && noDiv(77.35, 77.4, "2026-12-23") === 77.35 && noDiv(76.31, 77.4, "2026-12-24") === 76.31 && noDiv(76.31, null, "2026-12-23") === 76.31 && noDiv(null, 77.4, "2026-12-23") === null);
  const row = (y, ...c) => ({ chartPreviousClose: y, timestamp: c.map((v, i) => sec("2026-12-24T18:00") - 300 * (c.length - 1 - i)), close: c }), pmv = sparkVal(row(182.27, 184.2, null, 184.78), { "2026-12-23": 183.87, "2026-12-24": 184.37 });
  ok("목록 시세: 끝난 날은 공식 종가, 등락률은 배당 조정 없는 종가와 비교", pmv.price === 184.37 && pmv.changePercent.toFixed(2) === "0.27" && pmv.spark.length === 2, JSON.stringify(pmv));
  const live = sparkVal(row(98.23, 101.67, 101.26), { "2026-12-23": 98.23 }), gap = sparkVal(row(98.23, 101.26), {}), coin = sparkVal(row(100, 101), undefined);
  ok("목록 시세: 장중이거나 일봉이 비어 있으면 마지막 값과 야후의 직전 종가", live.price === 101.26 && live.changePercent.toFixed(2) === "3.08" && gap.changePercent.toFixed(2) === "3.08" && coin.changePercent === 1);
  const sp = sparkVal(row(0.126, 2.4), { "2026-12-23": 2.52 }), sp2 = sparkVal(row(0.126, 2.4), {});
  ok("목록 시세: 분할한 날은 지금 값에 가까운 종가와 비교하고, 세 배 넘게 어긋나면 비움", sp.changePercent.toFixed(1) === "-4.8" && sp2.price === 2.4 && sp2.changePercent === null, JSON.stringify([sp, sp2]));
  const two = sparkVal(row(100, 101), { "2026-12-23": 200 }), mon = sparkVal({ chartPreviousClose: 99, timestamp: [sec("2026-12-28T15:00")], close: [101] }, { "2026-12-24": 100, "2026-12-23": 90 });
  ok("목록 시세: 일봉이 아직 나누기 전 값이면 야후의 직전 종가, 연휴 다음 날은 마지막 거래일과 비교", two.changePercent === 1 && mon.changePercent === 1, JSON.stringify([two, mon]));
  const idle = (y, days, last) => { const v = sparkVal({ chartPreviousClose: y, timestamp: null, close: null }, days, last); return v.price + " " + (v.changePercent == null ? "—" : v.changePercent.toFixed(2)); };
  ok("목록 시세: 오늘 거래가 없으면 마지막 종가와 그날 등락률, 모르면 0% 대신 비움", idle(1.4399, { "2026-12-24": 11.024 }, "2026-12-24") === "11.024 —" && idle(11, { "2026-12-23": 10, "2026-12-24": 11 }, "2026-12-24") === "11 10.00" && idle(680.6, { "2026-12-23": 680.6, "2026-12-24": 685.47 }, "2026-12-24") === "685.47 0.72"
    && idle(680.6, { "2026-12-23": 680.6, "2026-12-24": 685.47 }, "2026-12-28") === "685.47 0.72" && idle(11, { "2026-12-22": 9, "2026-12-23": 10 }, "2026-12-24") === "11 —" && idle(100, undefined, "2026-12-24") === "100 —", idle(680.6, { "2026-12-23": 680.6, "2026-12-24": 685.47 }, "2026-12-28"));
  const due = (at, now, okDay = "2026-12-24") => daysDue({ ok: okDay, at: Date.parse(at + "Z") }, Date.parse(now + "Z"));
  ok("일봉을 다시 받는 때: 프리마켓·개장·마감 20분 뒤 한 번씩, 비었으면 10분마다", [["2026-12-24T18:21", "2026-12-26T15:00"], ["2026-12-24T18:21", "2026-12-28T08:59"], ["2026-12-28T09:01", "2026-12-28T14:29"], ["2026-12-28T14:31", "2026-12-28T21:19"]].every((x) => !due(...x))
    && [["2026-12-24T18:21", "2026-12-28T09:00"], ["2026-12-28T09:01", "2026-12-28T14:30"], ["2026-12-28T14:31", "2026-12-28T21:20"]].every((x) => due(...x)) && !due("2026-12-28T15:00", "2026-12-28T15:09", "") && due("2026-12-28T15:00", "2026-12-28T15:10", "") && daysDue(undefined, Date.now()));
  { // 일봉 요청이 실패하거나 답이 없을 때(가짜 야후): 목록이 오래 늦지 않고, 요청마다 다시 묻지 않는가
    const real = globalThis.fetch, tk = Math.floor(Date.now() / 1000); let n = 0, mode = "500";
    globalThis.fetch = (u, o) => { n++; if (!/range=5d/.test(u)) return Promise.resolve(Response.json({ QAAA: { timestamp: [tk], close: [101], previousClose: 100 }, QBBB: { timestamp: [tk], close: [101], previousClose: 100 } })); return mode === "500" ? Promise.resolve(new Response("", { status: 500 })) : new Promise((r, x) => o.signal.addEventListener("abort", () => x(Object.assign(new Error("끊음"), { name: "AbortError" })))); };
    try {
      for (let i = 0; i < 20; i++) await yahooSpark(["QAAA"]); const fail = n; n = 0; mode = "none";
      const t0 = Date.now(), many = await Promise.all(Array.from({ length: 10 }, () => yahooSpark(["QBBB"]))), ms = Date.now() - t0;
      ok("목록 시세: 일봉이 실패해도 20번 요청에 22번 안쪽, 답이 없어도 2초 안에 야후 값으로", fail <= 22 && ms < 2000 && n === 11 && many.every((v) => v.QBBB.changePercent === 1), `실패 ${fail}번, 무응답 ${ms}ms · ${n}번`);
      const asked = []; globalThis.fetch = (u) => { asked.push(u); return Promise.resolve(Response.json({ chart: { result: [{ meta: { symbol: "BRK-B", regularMarketPrice: 590, regularMarketTime: sec("2026-12-28T19:35"), chartPreviousClose: 576.17 }, timestamp: /range=5d/.test(u) ? [sec(D(23)), sec(D(24)), sec(D(28))] : [sec(D(28))], indicators: { quote: [{ close: /range=5d/.test(u) ? [585.42, 587.84, 590] : [590] }] } }] } })); };
      const bk = await yahooQuote("BRK.B"); ok("예비 시세: BRK.B는 야후 표기(BRK-B)로 묻고 일봉 한 번으로 직전 종가까지", asked.length === 1 && asked[0].includes("/BRK-B?") && bk.prevClose === 587.84, asked.join(" "));
      asked.length = 0; globalThis.fetch = (u) => { asked.push(u); return Promise.resolve(Response.json({ chart: { result: [/range=5d/.test(u) ? yres(1.3884, "2026-12-28T19:35", 0.017, { 23: 0.01, 24: 0.007, 28: 1.3884 }) : yres(1.3884, "2026-12-28T19:35", 1.46, { 28: 1.3884 })] } })); };
      const nv = await yahooQuote("QNIV"); ok("예비 시세: 크게 움직이면 하루짜리 응답도 받아 분할을 가려냄", asked.length === 2 && nv.prevClose === 1.46, asked.length + "번, " + nv.prevClose);
      let odd = 1; globalThis.fetch = (u) => Promise.resolve(Response.json(/range=5d/.test(u) && odd ? { spark: { result: [null, { symbol: "QCCC", timestamp: ["x"], close: [1] }] } } : { QCCC: { timestamp: [tk], close: [101], previousClose: 100 } }));
      await yahooSpark(["QCCC"]); odd = 0; const again = await yahooSpark(["QCCC"]); globalThis.fetch = () => Promise.resolve(Response.json({ spark: { result: [null, { symbol: "QDDD", timestamp: [tk], close: [101], previousClose: 100 }] } })); const part = await yahooSpark(["QDDD"]);
      ok("목록 시세: 응답 모양이 한 번 이상해도 다음 요청은 정상, 빈 항목이 섞여도 나머지는 표시", again.QCCC?.changePercent === 1 && part.QDDD?.price === 101, JSON.stringify([again.QCCC, part.QDDD]));
    } finally { globalThis.fetch = real; }
  }
  ok("없는 날짜는 거래일이 아님", N.isOpen("2026-12-28") && ["2026-13-45", "2026-11-31", "", undefined].every((d) => N.isOpen(d) === false));
  const rt = (s) => iso(N.regT(Date.parse(s + "Z")));
  ok("조기 마감일 시세 시각은 실제 마감 시각으로", rt("2026-12-24T21:00") === "2026-12-24T18:00" && rt("2026-12-24T17:30") === "2026-12-24T17:30" && rt("2026-12-23T21:00") === "2026-12-23T21:00" && rt("2026-12-28T15:00") === "2026-12-28T15:00");
  ok("정규장 밖의 시세 시각은 직전 마감 시각으로(뮤추얼펀드·주말), 개장 직전 몇 분은 그대로", rt("2026-12-28T13:08") === "2026-12-24T18:00" && rt("2026-12-26T15:00") === "2026-12-24T18:00" && rt("2026-12-29T01:01") === "2026-12-28T21:00" && rt("2026-12-28T14:29") === "2026-12-28T14:29");
  ok("장 상태 문구", word("2026-12-28T12:20", 0) === "프리마켓 / 개장까지 2시간 10분" && word("2026-12-24T16:00", 0) === "정규장 / 조기 마감까지 2시간" && word("2026-12-25T15:00", 0) === "크리스마스 휴장 / 다음 개장 월 23:30" && word("2026-12-26T15:00", 1) === "Closed for the weekend / Opens Mon 9:30 AM ET", word("2026-12-25T15:00", 0));
  // 장 시간 페이지의 휴장일 표(손으로 읽는 HTML)가 계산과 같은가. 올해가 표에 없으면 표를 새로 만들 때
  for (const [f, en] of [["market-hours.html", 0], ["en/market-hours.html", 1]]) {
    const h = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), tb = (h.match(/<table id="hol"[\s\S]*?<\/table>/) || [""])[0], ys = [...tb.matchAll(/<th>(\d{4})/g)].map((m) => m[1]), rows = tb.split("<tr>").slice(2).join("");
    const miss = ys.flatMap((y) => N.closures(y + "-01-01", y + "-12-31")).filter((x) => !rows.includes("<td>" + new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: en ? "short" : "long", day: "numeric", weekday: "short" }).format(Date.parse(x.d)))).map((x) => x.d);
    ok(f + ": 휴장일 표가 계산과 같음", ys.length > 1 && !miss.length && (rows.match(/<td>[^<]*\d/g) || []).length === ys.flatMap((y) => N.closures(y + "-01-01", y + "-12-31")).length, miss.join());
    ok(f + ": 휴장일 표에 앞으로 석 달이 들어 있음", ys.includes(N.at(Date.now() + 90 * 864e5).date.slice(0, 4)), ys.join());
  }
  ok("종목이 너무 적으면 집계하지 않음", countBreadth(base.slice(0, 200)) === null && countBreadth([]) === null);
}
console.log(`계산식 ${pass}개 통과, ${fails.length}개 실패`);
const skipped = []; // 대조하지 못한 은행 일정(끝에 알림)

// ── 2. 중앙은행 일정이 은행 달력과 같은가 ──
if (!process.argv.includes("--unit")) {
  const MON = "jan feb mar apr may jun jul aug sep oct nov dec".split(" "), two = (n) => String(n).padStart(2, "0"), md = (m, d) => two(+m || MON.indexOf(m.slice(0, 3).toLowerCase()) + 1) + "-" + two(d);
  const rows = (h, from, re) => [...(h.split(from)[1] || "").split("</table>")[0].matchAll(re)];
  const READ = {
    ecb: (h, y) => [...h.matchAll(/(\d\d)\/(\d\d)\/(\d{4}) ?<\/dt> ?<dd> ?Governing Council of the ECB: monetary policy meeting[^<]*followed by press conference/g)].filter((m) => m[3] === y).map((m) => md(m[2], m[1])),
    boe: (h, y) => rows(h, new RegExp(y + " (?:confirmed|provisional) dates"), /<tr> ?<td[^>]*>(?:<[^>]+>)* ?\w+ (\d+) ([A-Z]\w+)/g).map((m) => md(m[2], m[1])),
    boj: (h, y) => rows(h, `id="p${y}"`, /<tr> ?<td>(\w+)\.? (\d+) ?\([^)]*\), ?(?:([A-Z]\w+)\.? )?(\d+)/g).map((m) => md(m[3] || m[1], m[4])),
    bok: (h) => [...h.matchAll(/<th scope="row">(\d\d)월 (\d\d)일/g)].map((m) => m[1] + "-" + m[2]),
    lpr: (h, y) => [...h.matchAll(/"showDateCN":"(\d{4})-(\d\d-\d\d)"/g)].filter((m) => m[1] === y).map((m) => m[2]).reverse(),
  };
  const URLS = { bok: (y) => "https://www.bok.or.kr/portal/singl/crncyPolicyDrcMtg/listYear.do?mtgSe=A&menuNo=200755&pYear=" + y, lpr: (y) => `https://www.chinamoney.com.cn/ags/ms/cm-u-bk-currency/LprHis?lang=CN&strStartDate=${y}-01-01&strEndDate=${y}-12-31` };
  await Promise.all(Object.entries(CB_BANKS).flatMap(([b, k]) => Object.entries(k.days).map(async ([y, list]) => {
    let h = ""; try { const r = await fetch(URLS[b] ? URLS[b](y) : k.src, { signal: AbortSignal.timeout(25000), headers: { "User-Agent": "Mozilla/5.0", Referer: new URL(k.src).origin + "/" } }); if (r.ok) h = (await r.text()).replace(/&nbsp;|&#160;|\s+/g, " ").replace(/ +/g, " "); } catch { /* 아래에서 알림 */ }
    const got = READ[b](h, y), want = list.split(" ");
    if (!got.length) { skipped.push(`${k.name} ${y}년(${h ? "은행 쪽에 아직 날짜가 없음" : "은행 사이트가 열리지 않음"})`); return; }
    ok(`${k.name} ${y}년 일정 = 은행 달력`, (b === "lpr" ? want.slice(0, got.length) : want).join(" ") === got.join(" "), got.join(" ")); // LPR은 이미 나온 날만 공개됨
  })));
}

// ── 3. 화면 교차 검사 ──
if (!process.argv.includes("--unit") && !process.argv.includes("--cal")) {
  const get = async (u) => { for (let i = 0; i < 2; i++) { try { const r = await fetch(BASE + u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.text(); } catch { /* 한 번 더 */ } await new Promise((s) => setTimeout(s, 1500)); } return null; };
  const json = async (u) => { try { return JSON.parse(await get(u)); } catch { return null; } };
  {
    const [b, com, fx, vol, one] = await Promise.all([json("/api/finance?type=breadth"), json("/api/macro?group=commodity"), json("/api/macro?group=fx"), json("/api/macro?group=vol"), json("/api/finance?type=fx")]);
    ok("상승·하락 종목 수의 합 = 전체", !!b && [b.mid, b.large].every((x) => x.up + x.down + x.flat === x.n) && b.large.n < b.mid.n, JSON.stringify(b || null));
    ok("상승·하락 집계 날짜가 최근", !!b && !quoteStale(b.at), b && b.day);
    for (const [g, d] of [["원자재", com], ["환율", fx], ["변동성", vol]]) for (const x of (d && d.items) || [{ name: g + " 응답 없음" }])
      ok("시장 자료가 최근 값: " + x.name, x.latest > 0 && !quoteStale(x.at) && Math.abs(x.changePercent) < 25, [x.latest, x.date, x.changePercent].join(" "));
    const k = ((fx && fx.items) || []).find((x) => x.id === "KRW=X"); ok("원/달러가 화면마다 같음", !!k && !!one && near(k.latest, one.usdkrw, 0.005), (k && k.latest) + " vs " + (one && one.usdkrw));
  }
  await Promise.all(["NVDA", "KO", "TSM"].map(async (s) => {
    const [b, c, q] = await Promise.all([json("/api/finance?type=big_moves&symbol=" + s + "&r=" + Math.random()) /* 저장된 답이 아니라 계산 자체를 검사 */, json("/api/finance?type=candle&resolution=1d&symbol=" + s), json("/api/finance?type=quote&symbol=" + s)]);
    ok(s + " 크게 움직인 날 응답", !!b && Array.isArray(b.days) && b.days.length > 0 && b.days.every((x) => Math.abs(x.pct) >= b.min), JSON.stringify(b || null).slice(0, 120)); if (!b || !b.days) return;
    const cs = (c && c.candles) || [], day = (t) => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    ok(s + " 등락률이 차트와 같음", b.days.every((x) => { const i = cs.findIndex((k) => day(k.t) === x.d); return i < 1 || day(cs[i - 1].t) !== x.prev || Math.abs((cs[i].c / cs[i - 1].c - 1) * 100 - x.pct) < 0.05; }));
    ok(s + " 일봉 마지막 값 = 화면 시세", !!q && cs.length > 0 && near(cs[cs.length - 1].c, q.price, 0.01), (cs.length ? cs[cs.length - 1].d + " " + cs[cs.length - 1].c : "") + " / " + (q && q.price));
    ok(s + " 일봉 전날 종가 = 전일 종가", !!q && cs.length > 1 && near(cs[cs.length - 2].c, q.prevClose, 0.01), (cs.length > 1 ? cs[cs.length - 2].d + " " + cs[cs.length - 2].c : "") + " / " + (q && q.prevClose));
    ok(s + " 공시가 그날 구간 안에 있음", b.days.every((x) => x.filings.every((f) => f.at > closeMs(x.prev) && f.at <= closeMs(x.d))));
    ok(s + " 최근 거래일 등락률이 화면 시세와 같음", !!q && Math.abs(b.last.pct - q.changePercent) < 0.3, b.last.d + " " + b.last.pct + " / " + (q && q.changePercent));
  }));
  { // 목록(야후)과 종목 화면(Finnhub)이 같은 값인가. 배당락일과 조기 마감일에 어긋난 적이 있음(2026-12-24)
    const L = ["SPY", "AAPL", "MSFT", "JPM", "KO", "PM", "XLE", "COIN"], [b, ...q] = await Promise.all([json("/api/finance?type=quotes&symbols=" + L.join()), ...L.map((s) => json("/api/finance?type=quote&symbol=" + s))]);
    const v = (x) => (x ? x.price + "/" + (x.changePercent == null ? "—" : x.changePercent.toFixed(2) + "%") : "없음"), bad = L.filter((s, i) => { const a = b?.quotes?.[s], c = q[i]; return !(a && c && near(a.price, c.price, 0.004) && Math.abs(a.changePercent - c.changePercent) < 0.3); });
    const rk = (await json("/api/finance?type=ranking"))?.ranking || [], rq = (await json("/api/finance?type=quotes&symbols=" + rk.map((x) => x.symbol).join()))?.quotes || {}, gap = rk.map((x) => [x.symbol, x.changePercent, rq[x.symbol]?.changePercent, Math.abs(x.changePercent - rq[x.symbol]?.changePercent)]).filter((x) => !(x[3] < 0.3));
    ok("인기 종목과 목록의 등락률이 같음", rk.length > 20 && gap.length <= 3 && gap.every((x) => x[3] < 0.8), rk.length + "종목 · " + gap.map((x) => x[0] + " " + (+x[1]).toFixed(2) + " ↔ " + (+x[2]).toFixed(2)).join(", ")); // 받은 때가 1분쯤 달라 조금씩은 다름
    ok("목록과 종목 화면의 가격·등락률이 같음", !bad.length, bad.map((s) => s + " " + v(b?.quotes?.[s]) + " ↔ " + v(q[L.indexOf(s)])).join(", "));
  }
  const N = (s) => { const m = String(s ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
  const [scr, etf, div] = await Promise.all([get("/screener"), get("/etf"), get("/dividends")]);
  const tbl = (h) => { try { return JSON.parse(h.match(/id="tbl-data">([\s\S]*?)<\/script>/)[1]).rows; } catch { return []; } };
  const R = Object.fromEntries(tbl(scr).map((r) => [r.s, r])), E = Object.fromEntries(tbl(etf).map((r) => [r.n, r]));
  ok("종목 찾기 표를 읽음", Object.keys(R).length > 200, String(Object.keys(R).length)); ok("ETF 표를 읽음", Object.keys(E).length > 20, String(Object.keys(E).length));
  const D = {}; for (const m of String(div).matchAll(/stocks\/([a-z0-9-]+)\.html">[^<]*<\/a> <span class="meta">[A-Z.]+<\/span><\/td><td><b>([\d.]+)%/g)) D[m[1].toUpperCase()] = +m[2];
  const one = async (s) => {
    const [pg, fin, prof] = await Promise.all([get(`/stocks/${s.toLowerCase()}.html`), json(`/api/finance?type=financials&symbol=${s}`), json(`/api/finance?type=profile&symbol=${s}`)]);
    const m = fin?.metrics; if (!pg || !m) { ok(`${s} 응답`, false, `페이지 ${!!pg} · 재무 ${!!m}`); return; }
    const kv = Object.fromEntries([...pg.matchAll(/<dt>([^<]*)<\/dt><dd>([^<]*)/g)].map((x) => [x[1], x[2]])), r = R[s] || {};
    const price = N(kv["현재가"]), per = N(kv["PER(TTM)"]), yld = N(kv["배당수익률"] || kv["분배율(최근 12개월)"]), c = kv["시가총액"], cap = c ? N(c) * (/조/.test(c) ? 1e12 : /억/.test(c) ? 1e8 : 1e4) : null;
    const same = (label, a, b, tol) => { if (a == null && b == null) return; ok(`${s} ${label}`, near(a, b, tol), `${a} / ${b}`); };
    // 갱신 시각 차이(장중 주가 움직임)만큼만 허용
    same("PER 페이지=앱", per, m.per, 0.03); same("PER 페이지=종목 찾기", per, r.pe, 0.03);
    same("배당률 페이지=앱", yld, m.dividendYield, 0.03); same("배당률 페이지=종목 찾기", yld, r.dy, 0.03); same("배당률 페이지=배당 일정", yld, D[s], 0.03);
    if (r.t === "stock") { same("시가총액 페이지=앱", cap, prof?.marketCapitalization ? prof.marketCapitalization * 1e6 : null, 0.03); same("시가총액 페이지=종목 찾기", cap, r.mc, 0.03); ok(`${s} 시가총액 있음`, cap > 0); }
    { const q = await json(`/api/finance?type=quote&symbol=${s}`); if (q?.changePercent != null) ok(`${s} 전일 대비 시세=종목 찾기`, r.cp != null && Math.abs(q.changePercent - r.cp) <= 1.5, `${q.changePercent.toFixed(2)} / ${r.cp}`); } // 이틀치 등락이 나온 적 있음(2026-12-23). 30분 갱신 차이는 허용
    if (E[s]) same("분배율 페이지=ETF 표", yld, E[s].dy, 0.03);
    same("52주 최고 페이지=앱", N(kv["52주 최고"]), m.high52, 0.02);
    const bad = metricIssues({ price, hi: m.high52, lo: m.low52, per: m.per, eps: m.eps, epsCurrency: m.epsCurrency, dps: m.dividendPerShare, yld: m.dividendYield });
    ok(`${s} 값끼리 맞음`, !bad.length, bad.join(" · "));
  };
  const Q = [...SYMS]; await Promise.all([0, 1].map(async () => { while (Q.length) await one(Q.shift()); }));
}
console.log(`\n${BASE}: ${pass}개 통과, ${fails.length}개 실패`);
if (skipped.length) console.log("은행 달력과 대조하지 못한 일정: " + skipped.join(", "));
if (fails.length) console.log(fails.map((x) => " - " + x).join("\n"));
process.exit(fails.length ? 1 : 0);
