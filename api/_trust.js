// ASTRO IRON — AI 분석 신뢰성 도우미 (라우트 아님: 파일명이 _로 시작)
// 1) stockFacts: 종목 분석에 쓸 사실 데이터를 서버가 직접 모음 → 사용자가 보낸 값으로 공용 분석이 만들어지지 않게
// 2) indicators: 공개된 규칙으로 계산한 지표(AI가 매수·매도 신호나 점수를 매기지 않음)
// 3) checkNumbers: AI 답변 속 숫자가 입력 데이터에 실제로 있는지 대조 → 확인 안 되는 문장·항목은 제외
// 4) prettyModel / etDate: 화면 표시용 모델 이름, 뉴욕 기준 날짜(공용 캐시 키)

const FH = "https://finnhub.io/api/v1";
const isNum = (v) => typeof v === "number" && isFinite(v);
const rnd = (v, d = 2) => (isNum(v) ? Math.round(v * 10 ** d) / 10 ** d : null);

export function etDate(ts = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(ts));
}

// 같은 요청은 5분간 인스턴스 메모리에서 재사용(요약·리스크·시나리오가 동시에 와도 Finnhub 호출은 한 번). 실패는 저장 안 함
const _fh = new Map();
function fhGet(path, key) {
  const hit = _fh.get(path);
  if (hit && Date.now() - hit.t < 300000) return hit.p;
  const p = fhFetch(path, key).then((v) => { if (v == null) _fh.delete(path); return v; });
  _fh.set(path, { t: Date.now(), p });
  if (_fh.size > 300) _fh.delete(_fh.keys().next().value);
  return p;
}
async function fhFetch(path, key, ms = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(`${FH}${path}${path.includes("?") ? "&" : "?"}token=${key}`, { signal: ctrl.signal });
    return r.ok ? await r.json() : null;
  } catch (e) { return null; } finally { clearTimeout(timer); }
}

// 52주 위치·고점/저점 대비 등 파생값(규칙 지표와 숫자 대조에 함께 씀)
function derive(f) {
  if (isNum(f.price) && isNum(f.high52) && isNum(f.low52) && f.high52 > f.low52 && f.low52 > 0) {
    f.rangePosition = rnd(Math.min(100, Math.max(0, ((f.price - f.low52) / (f.high52 - f.low52)) * 100)), 0);
    f.fromHigh52 = rnd((f.price / f.high52 - 1) * 100, 1);
    f.fromLow52 = rnd((f.price / f.low52 - 1) * 100, 1);
  }
  for (const k of Object.keys(f)) if (f[k] == null || f[k] === "") delete f[k];
  return f;
}

// 서버가 Finnhub에서 직접 모은 데이터. 시세가 없으면 null(호출 측이 공용 캐시를 쓰지 않음)
import { divHist, divTtm } from "./_fin_core.js";
import { valuation } from "./_metrics.js";
export async function stockFacts(sym, withNews) {
  const key = process.env.FINNHUB_API_KEY;
  if (!key || !/^[A-Z0-9.]{1,6}$/.test(sym)) return null;
  const to = etDate(), from = etDate(Date.now() - 7 * 864e5);
  const [q, m, p, rec, nw, dh, fund] = await Promise.all([
    fhGet(`/quote?symbol=${sym}`, key),
    fhGet(`/stock/metric?symbol=${sym}&metric=all`, key),
    fhGet(`/stock/profile2?symbol=${sym}`, key),
    fhGet(`/stock/recommendation?symbol=${sym}`, key),
    withNews ? fhGet(`/company-news?symbol=${sym}&from=${from}&to=${to}`, key) : Promise.resolve(null),
    Promise.race([divHist(sym).catch(() => null), new Promise((ok) => setTimeout(ok, 4000, null))]), // 배당 때문에 분석이 늦어지지 않게
    import("./_fin_screens.js").then((x) => x.fundFor(sym)).catch(() => null), // 시가총액·PER을 화면과 같은 값으로(최대 3초)
  ]);
  if (!q || !isNum(q.c) || q.c <= 0) return null;
  const mt = (m && m.metric) || {}, v = valuation(fund, q.c);
  // 해외 기업(TSMC 등): 본국 통화로 된 52주 범위·시가총액·수익률이 달러 주가와 섞이지 않게. 달러 값을 못 구하면 그 항목은 뺌
  const h0 = mt["52WeekHigh"], l0 = mt["52WeekLow"];
  let fx = null;
  if ((p && p.currency && p.currency !== "USD") || (h0 > 0 && l0 > 0 && (q.c > h0 * 1.1 || q.c < l0 * 0.9)))
    fx = await Promise.race([import("./_fin_stock.js").then((x) => x.foreignFacts(sym, mt, p, q.c)).catch(() => ({})), new Promise((ok) => setTimeout(ok, 5000, {}))]);
  const f = {
    ticker: sym,
    name: (p && p.name) || null,
    industry: (p && p.finnhubIndustry) || null,
    marketCapMillionUSD: rnd(v && v.cap ? v.cap / 1e6 : fx ? fx.cap : p && p.marketCapitalization, 0),
    price: rnd(q.c), change: rnd(q.d), changePercent: rnd(q.dp), prevClose: rnd(q.pc),
    high52: rnd(fx ? fx.hi : h0), low52: rnd(fx ? fx.lo : l0),
    return13w: rnd(fx ? fx.r13 : mt["13WeekPriceReturnDaily"], 1), return52w: rnd(fx ? fx.r52 : mt["52WeekPriceReturnDaily"], 1),
    per: rnd(v ? v.per : fx ? null : mt.peTTM, 1), roe: rnd(mt.roeTTM, 1), beta: rnd(mt.beta),
    revenueGrowth: rnd(mt.revenueGrowthTTMYoy, 1), netMargin: rnd(mt.netProfitMarginTTM, 1), dividendYield: rnd(dh && divTtm(dh.divs, q.c)?.yld),
  };
  const a = Array.isArray(rec) && rec[0];
  if (a) f.analysts = { period: String(a.period || "").slice(0, 7), buy: (a.strongBuy || 0) + (a.buy || 0), hold: a.hold || 0, sell: (a.sell || 0) + (a.strongSell || 0) };
  if (withNews) f.news = (Array.isArray(nw) ? nw : []).slice(0, 6).map((x) => String((x && x.headline) || "").slice(0, 160)).filter(Boolean);
  return { facts: derive(f), asOf: isNum(q.t) && q.t > 0 ? q.t * 1000 : Date.now(), analysts: !!f.analysts };
}

// 서버 시세만 빠르게(5분 메모리 재사용) — 공용 캐시가 오래됐는지 판단할 때 사용
export async function quotePrice(sym) {
  const key = process.env.FINNHUB_API_KEY;
  if (!key || !/^[A-Z0-9.]{1,6}$/.test(sym)) return null;
  const q = await fhGet(`/quote?symbol=${sym}`, key);
  return q && isNum(q.c) && q.c > 0 ? q.c : null;
}

// 서버 데이터를 못 받았을 때: 앱이 보낸 값 중 알려진 숫자 필드만 사용(이 결과는 공용 캐시에 넣지 않음)
export function factsFromClient(ctx) {
  const c = ctx || {}, f = { ticker: String(c.ticker || "").toUpperCase().slice(0, 6) || null, name: c.name ? String(c.name).slice(0, 80) : null, industry: c.industry ? String(c.industry).slice(0, 60) : null };
  for (const k of ["price", "changePercent", "high52", "low52", "per", "roe", "beta"]) { const v = +c[k]; if (c[k] != null && c[k] !== "" && isFinite(v)) f[k] = rnd(v); }
  if (Array.isArray(c.news)) f.news = c.news.slice(0, 6).map((x) => String(x || "").slice(0, 160)).filter(Boolean);
  return derive(f);
}

const RULES = {
  ko: "52주 범위 위치 70% 이상 우호·30% 미만 부담 / 13주 수익률 +5% 초과 우호·−5% 미만 부담 / PER 15배 미만 우호·35배 초과 부담(업종 평균 비교 아님) / ROE 15% 이상 우호·5% 미만 부담 / 베타 0.7 미만 우호·1.5 초과 부담 / 애널리스트 매수 의견 60% 이상 우호·매도 30% 이상 부담",
  en: "52-week range position ≥70% supportive, <30% headwind / 13-week return >+5% supportive, <−5% headwind / P/E <15 supportive, >35 headwind (not vs. industry) / ROE ≥15% supportive, <5% headwind / beta <0.7 supportive, >1.5 headwind / analyst Buy share ≥60% supportive, Sell share ≥30% headwind",
};
// 규칙 기반 지표: tone 1 우호 · 0 중립 · −1 부담
export function indicators(f, en) {
  const L = (ko, e) => (en ? e : ko), sg = (v) => (v > 0 ? "+" : "") + v;
  const items = [];
  const add = (key, label, value, tone) => items.push({ key, label, value, tone });
  if (isNum(f.rangePosition)) add("range", L("52주 범위 위치", "52-week range"), L(`${f.rangePosition}% 지점 · 고점 대비 ${sg(f.fromHigh52)}%`, `${f.rangePosition}% of range · ${sg(f.fromHigh52)}% from high`), f.rangePosition >= 70 ? 1 : f.rangePosition < 30 ? -1 : 0);
  if (isNum(f.return13w)) add("trend", L("최근 13주 수익률", "13-week return"), sg(f.return13w) + "%", f.return13w > 5 ? 1 : f.return13w < -5 ? -1 : 0);
  if (isNum(f.per)) add("valuation", L("밸류에이션 (PER)", "Valuation (P/E)"), f.per > 0 ? L(f.per + "배", f.per + "x") : L("적자 · 산출 불가", "n/m (loss)"), f.per <= 0 ? 0 : f.per < 15 ? 1 : f.per > 35 ? -1 : 0);
  if (isNum(f.roe)) add("profit", L("수익성 (ROE)", "Profitability (ROE)"), f.roe + "%", f.roe >= 15 ? 1 : f.roe < 5 ? -1 : 0);
  if (isNum(f.beta)) add("beta", L("변동성 (베타)", "Volatility (beta)"), String(f.beta), f.beta > 1.5 ? -1 : f.beta < 0.7 ? 1 : 0);
  const a = f.analysts, tot = a ? a.buy + a.hold + a.sell : 0;
  if (tot >= 3) add("analysts", L("애널리스트 의견", "Analyst ratings"), L(`매수 ${a.buy} · 보유 ${a.hold} · 매도 ${a.sell}`, `Buy ${a.buy} · Hold ${a.hold} · Sell ${a.sell}`) + (a.period ? ` (${a.period})` : ""), a.buy / tot >= 0.6 ? 1 : a.sell / tot >= 0.3 ? -1 : 0);
  const plus = items.filter((x) => x.tone > 0).length, minus = items.filter((x) => x.tone < 0).length;
  const overall = items.length < 3 ? L("판단할 지표가 부족해요", "Not enough data to summarize")
    : plus - minus >= 2 ? L("우호적인 지표가 더 많아요", "More supportive indicators")
    : minus - plus >= 2 ? L("부담 요인이 더 많아요", "More headwinds") : L("지표가 엇갈려요", "Mixed indicators");
  return { items, plus, minus, neutral: items.length - plus - minus, overall, rules: en ? RULES.en : RULES.ko };
}

// ── 숫자 대조 ──
const INDEX_NAMES = /S&P\s?500|러셀\s?2000|Russell\s?2000|나스닥\s?100|Nasdaq[-\s]?100|다우\s?30|Dow\s?30|FTSE\s?100|Nikkei\s?225|니케이\s?225|코스피\s?200|KOSPI\s?200/gi;
const PERIOD_AFTER = /^[\s\-\u2010-\u2013]*(주|週|weeks?|개월|months?|분기|quarters?|년|years?|일|days?|월|시간|hours?|분|가지|개|명|위|번|차|곳|종목|단계|세|살|times?)/i;
const UNIT_AFTER = /^\s*(%|％|bp|배|x\b|달러|원|억|조|만|천|billion|million|trillion|bn\b)/i;
function clean(s) {
  return String(s)
    .replace(INDEX_NAMES, " ")
    .replace(/\d{4}[-./]\d{1,2}(?:[-./]\d{1,2})?/g, " ") // 날짜
    .replace(/\b\d{1,2}:\d{2}\b/g, " ")                 // 시각
    .replace(/\b\d{1,2}\/\d{1,2}\b/g, " ");             // 12/18
}
// 검사 대상 숫자(연도·기간·작은 개수·티커/모델명 속 숫자는 제외)
function claimTokens(s) {
  const t = clean(s), out = [], re = /\d[\d,]*(?:\.\d+)?/g;
  let m;
  while ((m = re.exec(t))) {
    const raw = m[0].replace(/,$/, ""), v = parseFloat(raw.replace(/,/g, ""));
    if (!isFinite(v)) continue;
    if (/[A-Za-z_]$/.test(t.slice(Math.max(0, m.index - 1), m.index))) continue; // H100, Q3, B200 등
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 10);
    const dec = raw.includes(".");
    const unit = UNIT_AFTER.test(after) || /\$\s*$/.test(t.slice(Math.max(0, m.index - 2), m.index));
    if (!dec && !unit && v >= 1900 && v <= 2100) continue;
    if (!dec && v <= 60 && PERIOD_AFTER.test(after)) continue;
    if (!dec && !unit && v <= 10) continue;
    out.push({ v: Math.abs(v), dec });
  }
  return out;
}
// 입력 데이터에 있는 모든 숫자(문자열 속 숫자 포함) + 큰 수의 단위 환산값(백만→조·십억 등)
function sourceNumbers(src) {
  const set = [];
  const push = (v) => {
    v = Math.abs(v); if (!isFinite(v)) return; set.push(v);
    if (v >= 1e4) for (const d of [1e3, 1e4, 1e6, 1e8, 1e9, 1e12]) set.push(v / d);
  };
  const walk = (o) => {
    if (o == null) return;
    if (typeof o === "number") return push(o);
    if (typeof o === "string") { const re = /\d[\d,]*(?:\.\d+)?/g; let m; while ((m = re.exec(o))) push(parseFloat(m[0].replace(/,/g, ""))); return; }
    if (Array.isArray(o)) return o.forEach(walk);
    if (typeof o === "object") Object.values(o).forEach(walk);
  };
  walk(src);
  return set;
}
const SKIP_KEYS = new Set(["ticker", "symbol", "signal", "sentiment", "impact", "tone", "riskLevel", "risk", "period", "indicators"]);
// out을 제자리에서 고침. 반환: {checked, removed}
// rules(판정 기준 문구)의 숫자는 '기준·규칙'을 말하는 문장에서만 인정(예: "규제 시 30% 하락" 같은 지어낸 수치는 통과 못 함)
const RULE_WORD = /기준|규칙|threshold|rule|cutoff/i;
export function checkNumbers(out, src, rules) {
  const nums = sourceNumbers(src), soft = rules ? sourceNumbers(rules) : [];
  const near = (arr, t) => arr.some((a) => Math.abs(t.v - a) <= (t.dec ? Math.max(0.051, a * 0.006) : Math.max(0.5, a * 0.006)));
  let checked = 0, removed = 0;
  const pass = (s) => { const ts = claimTokens(s), ruleCtx = soft.length > 0 && RULE_WORD.test(s); checked += ts.length; const good = ts.every((t) => near(nums, t) || (ruleCtx && near(soft, t))); if (!good) removed++; return good; };
  const fixText = (s) => String(s).split(/(?<=[.!?。])\s+/).filter(pass).join(" ").trim();
  const walk = (o) => {
    for (const k of Object.keys(o)) {
      if (SKIP_KEYS.has(k) || k.charAt(0) === "_") continue;
      const v = o[k];
      if (typeof v === "string") o[k] = fixText(v);
      else if (Array.isArray(v)) o[k] = v.filter((x) => (typeof x === "string" ? pass(x) : true)).map((x) => { if (x && typeof x === "object") walk(x); return x; });
      else if (v && typeof v === "object") walk(v);
    }
  };
  if (out && typeof out === "object") walk(out);
  return { checked, removed };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
export function prettyModel(id) {
  const s = String(id || "");
  let m;
  if ((m = s.match(/claude-(haiku|sonnet|opus|fable)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/i))) return "Claude " + cap(m[1]) + " " + m[2] + (m[3] ? "." + m[3] : "");
  if ((m = s.match(/llama-4-(maverick|scout)/i))) return "Llama 4 " + cap(m[1]);
  if ((m = s.match(/llama-(\d+)\.(\d+)-(\d+)b/i))) return `Llama ${m[1]}.${m[2]} ${m[3]}B`;
  if ((m = s.match(/nemotron-(super|ultra|nano)-(\d+)b/i))) return `Nemotron ${cap(m[1])} ${m[2]}B`;
  return s.split("/").pop();
}
