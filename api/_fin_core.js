// 공통: 외부 요청(Finnhub·Yahoo)·시간 제한 (api/finance.js에서 분리)
import { AsyncLocalStorage } from "node:async_hooks";
import "../js/market-clock.js";
import { allowRead } from "./_ratelimit.js";

// ASTRO IRON — 금융 데이터 서버 (Finnhub + Yahoo + SEC EDGAR)
// 원칙: 실시간 금융 데이터는 AI 없이 공식/무료 API에서 직접 가져온다.
// 시세·차트·검색·대시보드는 Finnhub 키가 없거나 막혀도 Yahoo(무키)로 폴백 → 화면이 "—"로 죽지 않는다.
// [권장] Vercel 환경변수: FINNHUB_API_KEY (뉴스·재무·투자의견·실적용)

const FINNHUB = "https://finnhub.io/api/v1";
const KEY = process.env.FINNHUB_API_KEY;
const TIMEOUT = 8000;
const UA = { "User-Agent": "Mozilla/5.0 ASTRO IRON" };

function withTimeout() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

// 공용 저장소(Upstash Redis)
const SNAP_URL = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || ""), SNAP_TOK = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "");
async function snapCmd(cmd, ms) {
  const r = await fetch(SNAP_URL, { method: "POST", headers: { Authorization: "Bearer " + SNAP_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("snap " + r.status);
  return (await r.json()).result;
}

// 종목 수백 개를 모아 만드는 자료(배당·실적 일정, 최신 일간·주간 정리)를 서버끼리 나눠 씀 → 배포 직후 첫 방문자가 몇 초씩 기다리지 않게. {t: 만든 시각, d: 자료}
async function shareGet(key, sec) {
  if (!SNAP_URL || !SNAP_TOK) return null;
  try { const v = await snapCmd(["GET", "live1:" + key], 1500), x = v ? JSON.parse(v) : null; return x && x.d && Date.now() - x.t < sec * 1000 ? x : null; } catch { return null; }
}
async function shareSet(key, sec, d) {
  if (!SNAP_URL || !SNAP_TOK) return;
  try { await snapCmd(["SET", "live1:" + key, JSON.stringify({ t: Date.now(), d }), "EX", String(sec)], 3000); } catch { /* 저장 실패는 무시 */ }
}

// ── Finnhub 요청: 무료 한도(전체 합쳐 1분 60회)를 아끼려고 자주 안 바뀌는 자료는 서버끼리 나눠 씀 ──
// fresh = 이 시간 안에는 다시 묻지 않음, keep = Finnhub이 막히면(한도·장애) 이만큼 지난 자료까지 대신 보여 줌, redis = 서버 전체가 함께 씀
const H = 3600, D = 86400;
const FH_SHARE = [
  [/^\/stock\/profile2\?/, { fresh: D, keep: 30 * D, redis: 1 }],
  [/^\/stock\/metric\?/, { fresh: 6 * H, keep: 7 * D, redis: 1, slim: (j) => ({ metric: j.metric }) }], // series(과거 값 수백 개)는 쓰지 않음
  [/^\/stock\/recommendation\?/, { fresh: 12 * H, keep: 30 * D, redis: 1 }],
  [/^\/stock\/earnings\?/, { fresh: 3 * H, keep: 30 * D, redis: 1 }],
  [/^\/stock\/peers\?/, { fresh: 7 * D, keep: 30 * D, redis: 1 }],
  [/^\/company-news\?/, { fresh: 600, keep: D, redis: 1, slim: (j) => j.slice(0, 40).map(({ headline, source, url, datetime, image }) => ({ headline, source, url, datetime, image })) }],
  [/^\/calendar\/earnings\?.*&symbol=/, { fresh: 3 * H, keep: 7 * D, redis: 1 }],
  [/^\/calendar\/earnings\?/, { fresh: 1800, keep: D, redis: 1 }],
  [/^\/news\?/, { fresh: 120, keep: 6 * H }],
  [/^\/search\?/, { fresh: D, keep: 7 * D }],
];
const FH_MEM_MAX = 600, _fhMem = new Map(), _fhBusy = new Map();
const fhEmpty = (v) => !v || (Array.isArray(v) ? !v.length : v.metric ? !Object.keys(v.metric).length : !Object.keys(v).length);
const fhRemember = (path, x) => { _fhMem.delete(path); _fhMem.set(path, x); if (_fhMem.size > FH_MEM_MAX) _fhMem.delete(_fhMem.keys().next().value); };
async function fh(path) {
  const rule = (FH_SHARE.find(([re]) => re.test(path)) || [])[1];
  if (!rule) return fhLive(path); // 시세 등은 항상 새로
  for (;;) {
    if (!_fhBusy.has(path)) _fhBusy.set(path, fhShared(path, rule).finally(() => _fhBusy.delete(path))); // 같은 요청이 겹치면 한 번만
    try { return structuredClone(await _fhBusy.get(path)); } // 받은 쪽이 값을 고쳐도 저장된 값은 그대로
    catch (e) { if (!e || !e.who || e.who === caller.getStore()) throw e; } // 먼저 물은 사람의 한도 때문에 거절된 것이면 내 몫으로 다시 물음
  }
}
async function fhShared(path, rule) {
  const age = (x) => (Date.now() - x.t) / 1000;
  let had = _fhMem.get(path);
  if (had && age(had) < rule.fresh) return had.d;
  const redis = rule.redis && SNAP_URL && SNAP_TOK;
  if (redis) { try { const v = await snapCmd(["GET", "fh1:" + path], 800); const x = v ? JSON.parse(v) : null; if (x && x.t && (!had || x.t > had.t)) { had = x; fhRemember(path, x); } } catch { /* 저장소가 느리면 바로 Finnhub으로 */ } }
  if (had && age(had) < rule.fresh) return had.d;
  let j;
  try { j = await fhLive(path); if (rule.slim && !fhEmpty(j)) j = rule.slim(j); }
  catch (e) { if (had && age(had) < rule.keep) return had.d; throw e; }
  const x = { t: Date.now(), d: j };
  if (fhEmpty(j)) { x.t -= Math.max(0, rule.fresh - H) * 1000; if (!had) fhRemember(path, x); return j; } // 빈 답은 이 서버에서만, 길어야 1시간
  fhRemember(path, x);
  if (redis) { try { await snapCmd(["SET", "fh1:" + path, JSON.stringify(x), "EX", String(rule.keep)], 1000); } catch { /* 저장 실패는 무시 */ } }
  return j;
}
// Finnhub에 새로 묻는 양을 요청한 사람별로 나눔(서버가 여러 대여도 합쳐서 셈): 1분 한도를 모두가 함께 쓰므로 한 사람이 다 쓰지 못하게. 저장된 답은 세지 않음
const caller = new AsyncLocalStorage(), FH_PER_CALLER = 45;
async function fhLive(path) {
  const who = caller.getStore();
  // 서버마다 두 번까지만 따로 셈 → 서버가 여러 대여도 한 사람이 1분 60회를 다 쓰지 못함
  if (who && !(await allowRead("fh:" + who, FH_PER_CALLER, 60, 1, 2))) throw { code: 429, who, msg: "금융 데이터 요청이 많아요. 잠시 후 다시 시도해 주세요." };
  const t = withTimeout();
  try {
    const sep = path.includes("?") ? "&" : "?";
    const r = await fetch(`${FINNHUB}${path}${sep}token=${KEY}`, { signal: t.signal });
    if (r.status === 429) throw { code: 429, msg: "금융 데이터 요청이 많아요. 잠시 후 다시 시도해 주세요." };
    if (!r.ok) throw { code: 502, gone: r.status === 403 || r.status === 404, msg: `금융 데이터 오류 (${r.status})` }; // gone: 다시 물어도 없는 자료
    return await r.json();
  } finally { t.done(); }
}
// 실적 일정: Finnhub은 한 번에 약 1,500건까지만, 뒤쪽 날짜부터 돌려줌 → 기간이 길면 가까운 날짜가 통째로 빠짐.
// 그래서 2주씩 나눠 묻고, 한 번에 1,000건이 넘으면 반으로 더 나눔. 하나라도 실패하면 예외(빈 일정과 실패를 구분)
const EARN_FULL = 1000, dayAdd = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
async function earnCal(from, to, ask = fh) {
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 86400e3);
  if (span >= 14) {
    const w = []; for (let a = from; a <= to; a = dayAdd(a, 14)) w.push([a, dayAdd(a, 13) < to ? dayAdd(a, 13) : to]);
    const out = []; for (let i = 0; i < w.length; i += 4) out.push(...(await Promise.all(w.slice(i, i + 4).map(([a, b]) => earnCal(a, b, ask)))).flat());
    return out;
  }
  const j = await ask(`/calendar/earnings?from=${from}&to=${to}`);
  if (!j || !Array.isArray(j.earningsCalendar)) throw new Error("earnings calendar");
  if (j.earningsCalendar.length < EARN_FULL || span < 1) return j.earningsCalendar;
  const mid = dayAdd(from, Math.floor(span / 2));
  return (await Promise.all([earnCal(from, mid, ask), earnCal(dayAdd(mid, 1), to, ask)])).flat();
}
async function fetchText(url) {
  const t = withTimeout();
  try { const r = await fetch(url, { signal: t.signal, headers: UA }); if (!r.ok) return ""; return await r.text(); }
  catch { return ""; } finally { t.done(); }
}
function decodeEnt(x) {
  return (x || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").trim();
}

// ── Yahoo Finance (무료·무키) ─────────────────────────────
// Yahoo가 가끔 429/5xx·연결 오류를 내므로: 한 번 재시도(query1 → query2), 그래도 실패하면 최근 성공 값(6시간 이내)을 대신 쓴다.
// 404(없는 종목)·시간 초과는 재시도하지 않음 (응답 시간이 두 배로 늘지 않게).
const _yLast = new Map(), Y_LAST_MAX = 1500, Y_LAST_TTL = 6 * 3600e3;
async function yahooOnce(url) {
  const t = withTimeout();
  try {
    const r = await fetch(url, { signal: t.signal, headers: UA });
    if (r.ok) return { j: await r.json() };
    return { retry: r.status === 429 || r.status >= 500 };
  } catch (e) { return { retry: e?.name !== "AbortError" }; }
  finally { t.done(); }
}
// 야후는 분할·병합한 종목 몇 %의 일봉·주봉을 몇 주 동안 고치지 않는다(2026-12-28 확인: 8월부터 나눈 316종목 가운데 25종목. EMBJ 4:1이 하루 -76%, CAN 1:25가 +1,839%로 보였음).
// · 분할 표시가 있고 하루 배율이 그 비율에 가까우면 → 앞선 봉을 그 비율로 고침(475건 가운데 미반영 11건과 나머지가 뚜렷이 갈림)
// · 표시 없이 3배 넘게 뛰었는데 저가도 전날 종가의 3배가 넘고 거래량은 앞 5일 최대의 1/4도 안 되면 → 비율을 알 수 없는 병합이므로 앞선 봉을 뺌(진짜 급등은 거래량이 크게 늘고 저가가 전날 값 근처)
// · 주봉·월봉 가운데에서 나뉜 봉은 예전 값과 새 값이 섞여 있으므로 그 기간의 일봉(daily)으로 다시 셈. 시간·분 봉은 그날 일봉이 병합으로 갈렸을 때만 앞을 뺌
async function fixSplits(res, daily) {
  const ts = res?.timestamp, q = res?.indicators?.quote?.[0]; if (!ts || !q?.close) return;
  const day = res.meta?.dataGranularity === "1d", wide = /^1(wk|mo)$/.test(res.meta?.dataGranularity), ix = ts.map((t, i) => i).filter((i) => q.close[i] > 0), at = new Map(), ln = (v) => Math.abs(Math.log(v));
  for (const s of Object.values(res.events?.splits || {})) {
    const f = s.denominator / s.numerator, d = _etDay(s.date * 1000), k = wide ? ix.findLast((i) => _etDay(ts[i] * 1000) <= d) : ix.find((i) => _etDay(ts[i] * 1000) >= d); // 그 분할이 들어 있는 봉
    if (f > 0 && isFinite(f) && k != null) at.set(k, { f: (at.get(k)?.f || 1) * f, d });
  }
  const cut = (i) => { ts.splice(0, i); for (const x of Object.keys(q)) q[x]?.splice?.(0, i); res.cut = 1; };
  const redo = async (i) => { // 그 봉의 일봉을 받아 시가·고가·저가·거래량을 다시 채움
    const r = await daily?.(ts[i], wide ? ts[i + 1] : 0), b = r?.indicators?.quote?.[0], from = _etDay(ts[i] * 1000), to = ts[i + 1] ? _etDay(ts[i + 1] * 1000) : "9", z = (r?.timestamp || []).map((t, j) => j).filter((j) => { const x = _etDay(r.timestamp[j] * 1000); return x >= from && x < to && b.close[j] > 0; });
    if (!wide) return { cut: r?.cut && _etDay(r.timestamp[0] * 1000) === from };
    if (z.length) { q.open[i] = b.open[z[0]]; q.high[i] = Math.max(...z.map((j) => b.high[j])); q.low[i] = Math.min(...z.map((j) => b.low[j])); q.volume[i] = z.reduce((a, j) => a + (b.volume[j] || 0), 0); }
    return { ok: z.length > 0, cut: r?.cut };
  };
  for (let k = ix.length - 1, asked = 0; k > 0; k--) {
    const i = ix[k], p = ix[k - 1], g = q.close[i] / q.close[p], { f = 1, d } = at.get(i) || {};
    if (ln(f) > 0.25 && ln(g / f) < ln(g) * 0.6) {
      for (let j = 0; j <= p; j++) { for (const x of ["open", "high", "low", "close"]) if (q[x]?.[j] != null) q[x][j] *= f; if (q.volume?.[j]) q.volume[j] = Math.round(q.volume[j] / f); }
      if (wide && d > _etDay(ts[i] * 1000) && !(await redo(i)).ok) q.open[i] = q.high[i] = q.low[i] = q.close[i]; // 일봉을 못 받으면 섞인 값을 빼고 종가만
    } else if (g >= 3 && (day ? q.low?.[i] > q.close[p] * 3 && q.volume?.[i] < Math.max(...ix.slice(Math.max(0, k - 5), k).map((j) => q.volume[j] || 0)) / 4 : f === 1 && asked++ < 3 && (await redo(i)).cut)) return cut(i);
  }
}
async function yahooJson(url) {
  const bars = !/range=1d\b|range=5d&interval=1d/.test(url) && url.match(/^(.*\/chart\/[A-Z]{1,6}(?:-[A-Z]{1,2})?\?)/)?.[1]; // 하루·5일치 일봉은 prevOf가 원래 값으로 따짐
  if (bars && !url.includes("&events=")) url += "&events=split";
  let r = await yahooOnce(url);
  if (!r.j && r.retry) {
    await new Promise((ok) => setTimeout(ok, 250 + Math.random() * 250));
    r = await yahooOnce(url.replace("://query1.finance.yahoo.com/", "://query2.finance.yahoo.com/"));
  }
  if (r.j) {
    if (bars) try { await fixSplits(r.j.chart?.result?.[0], async (a, b) => (await yahooJson(`${bars}period1=${a - 10 * 86400}&period2=${b || Math.floor(Date.now() / 1000)}&interval=1d`))?.chart?.result?.[0]); } catch {}
    _yLast.delete(url); _yLast.set(url, { t: Date.now(), j: r.j });
    if (_yLast.size > Y_LAST_MAX) _yLast.delete(_yLast.keys().next().value);
    return r.j;
  }
  const last = _yLast.get(url);
  const ttl = /range=1d|range=5d&interval=1d|\/spark\?/.test(url) ? 15 * 60e3 : Y_LAST_TTL; // 현재 시세는 오래된 값을 오래 쓰지 않음
  return last && Date.now() - last.t < ttl ? last.j : null;
}

// ── 등락률의 기준이 되는 직전 거래일 종가 ──
// 야후의 '직전 종가'(chartPreviousClose)는 배당락일이면 배당만큼 깎여 있고 장중에는 배당 표시도 없다(2026-12-28 MO 77.42 → 76.31). 그대로 쓰면 등락률이 종목 화면보다 높게 나온다.
// 그래서 5일 일봉에서 '지금 값이 속한 날'의 바로 앞 거래일 종가(배당으로 조정하지 않은 값)를 읽는다. 앞선 봉이 하나도 없으면(첫 상장·병합 직후·하루짜리 응답) 야후 값에 그날 배당을 더한다.
// 분할 무렵에는 야후의 일봉·직전 종가·분할 표시가 따로따로 바뀐다(2026-12-28 NIVF 1:200은 일봉만 예전 값, PULM 1:8은 직전 종가만 예전 값). 그날 봉이 비었거나, 분할 표시가 있거나, 8% 넘게 움직였으면
// 하루짜리 응답(one)의 직전 종가와 견줘 어느 쪽이 나눈 값인지 정한다. one을 아직 받지 않았으면 undefined를 돌려 받아 오게 하고, 어느 쪽인지 뚜렷하지 않거나 세 배 넘게 차이 나면 비운다.
const EV = "&events=div%7Csplit", PLAIN = /^[A-Z]{1,6}(-[A-Z]{1,2})?$/; // 미국 주식·ETF. 코인·환율·선물·지수는 배당이 없어 야후 값 그대로
const regAt = (m, sym) => (PLAIN.test(sym) ? nyClock.regT(m.regularMarketTime * 1000) : m.regularMarketTime * 1000); // 지금 값의 시각. 뮤추얼펀드는 전날 기준가가 다음 날 아침 시각으로 옴(2026-12-28 08:08 VFIAX = 12/24 값)
const gap = (a, b) => Math.abs(Math.log(a / b)); // 두 값이 몇 배 차이 나는지(0.18 ≈ 20%)
const nearer = (list, now) => { const L = list.map((v) => [gap(now, v), v]).sort((a, b) => a[0] - b[0]), other = L.find((x) => gap(x[1], L[0][1]) > 0.18); return other && L[0][0] > other[0] * 0.6 ? null : L[0][1]; }; // 지금 값에 뚜렷이 가까운 것. 애매하면 null
function prevOf(r, sym, one) {
  const m = r?.meta || {}, now = m.regularMarketPrice, yOf = (x) => x?.meta?.chartPreviousClose ?? x?.meta?.previousClose ?? null;
  if (!PLAIN.test(sym)) return yOf(r);
  if (!m.regularMarketTime) return null;
  const day = _etDay(regAt(m, sym)), want = prevTD(day), c = r.indicators?.quote?.[0]?.close || [], old = (r.timestamp || []).map((t, i) => [_etDay(t * 1000), c[i]]).filter((x) => x[0] < day);
  const on = (x, k, ok) => Object.values(x?.events?.[k] || {}).filter((e) => ok(_etDay(e.date * 1000)));
  const had = on(r, "splits", (d) => d > want), splits = had.length ? had : on(one, "splits", (d) => d > want), f = splits.reduce((a, s) => (s.denominator > 0 && s.numerator > 0 ? (a * s.denominator) / s.numerator : a), 1); // 나눈 뒤 값 = 나누기 전 값 × f
  const live = splits.every((s) => _etDay(s.date * 1000) <= day); // 분할한 날부터의 거래가이면 지금 값은 이미 나눈 값. 분할 전날 종가이면 어느 쪽인지 모름
  const withDiv = (x) => (yOf(x) == null ? null : on(x, "dividends", (d) => d === day).reduce((a, e) => a + (+e.amount || 0), yOf(x)));
  const adj = (v) => (v == null || gap(f, 1) < 0.18 ? v : nearer(live ? [v, v * f] : [v, v * f, v / f], now)); // 분할 표시만 믿을 수 있을 때: 나눈 값과 안 나눈 값 가운데 지금 값에 가까운 쪽
  const a = old.find((x) => x[0] === want)?.[1] ?? null, lone = !old.length;
  if (one === undefined && !lone && (a == null || f !== 1 || gap(now, a) > 0.08)) return undefined;
  let p = a;
  if (a == null) p = adj(withDiv(lone ? r : one));
  else {
    const y = withDiv(one), k = y == null || f === 1 || !live ? 0 : Math.log(y / a) / Math.log(f);
    if (f !== 1) p = k > 0.5 ? y : k < -0.5 ? a : adj(a); // k ≈ 1: 일봉만 예전 값, -1: 야후 값만 예전 값, 0: 둘이 같은 기준
    else if (y != null && gap(a, y) > 0.18) p = nearer([a, y], now); // 표시 없는 분할
  }
  return p == null || now > p * 3 || now < p / 3 ? null : p;
}
async function dayChart(sym) { // {m: 지금 값들, t: 그 시각, prev: 직전 거래일 종가}
  if (/^[A-Z]{1,5}\.[A-Z]{1,2}$/.test(sym)) sym = sym.replace(".", "-"); // 야후는 BRK.B를 BRK-B로 씀
  const get = async (range) => (await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=1d${EV}`))?.chart?.result?.[0];
  const r = await get(PLAIN.test(sym) ? "5d" : "1d"), m = r?.meta;
  if (!m || m.regularMarketPrice == null) return null;
  let p = prevOf(r, sym); if (p === undefined) p = prevOf(r, sym, (await get("1d")) || null);
  return { m, t: m.regularMarketTime ? regAt(m, sym) : null, prev: p };
}
// 일봉이 비어 하루짜리 응답을 쓸 때: 그날의 시간별 마지막 값 h보다 0.2% 넘게 낮으면 배당만큼 깎인 값으로 보고 h를 쓴다.
// 평일의 h는 공식 종가와 99%가 0.22% 안으로 같다(2026-12, 92종목 1,656건). 조기 마감일은 h에 마감 뒤 거래가 섞여 그대로 둔다.
const noDiv = (c, h, day) => (c > 0 && h > 0 && c < h * 0.998 && nyClock.info(day).k === "" ? h : c);
// 목록(spark) 응답에는 배당·분할 표시가 없고, 조기 마감일의 마지막 5분 값에는 마감 뒤 거래가 섞인다(2026-12-24 COIN 101.26 ↔ 공식 종가 101.72).
// 그래서 끝난 거래일의 공식 종가(배당으로 조정하지 않은 일봉)를 따로 받아 둔다.
const _days = new Map(), _ask = new Map(); // 종목 → {ok: 받아 둔 마지막 거래일, at: 받은 때, c: {날짜: 종가}} / 종목 → 지금 받고 있는 요청(동시에 온 요청이 함께 기다림)
const prevTD = (d) => { do d = new Date(Date.parse(d + "T12:00:00Z") - 864e5).toISOString().slice(0, 10); while (!nyClock.isOpen(d)); return d; };
const doneDay = (now) => { const d = nyClock.at(now).date; return nyClock.isOpen(d) && nyClock.openAt(d) + (nyClock.info(d).k === "half" ? 3.5 : 6.5) * 36e5 + 12e5 <= now ? d : prevTD(d); }; // 마감 20분 뒤부터 끝난 날로 봄
// 일봉을 받을 때: 새 거래일이 끝났거나, 프리마켓·정규장이 열린 뒤 아직 안 받았을 때(밤사이 분할이 반영됨). 비었거나 실패했으면 그 뒤로 10분마다
function daysDue(d, now) {
  const today = nyClock.at(now).date, o = nyClock.isOpen(today) ? nyClock.openAt(today) : 0, mark = now >= o ? o : now >= o - 198e5 ? o - 198e5 : 0; // 198e5 = 5시간 30분(04:00 ET)
  return !d || (now - d.at >= 6e5 && !(d.ok === doneDay(now) && d.at >= mark));
}
function sparkVal(row, days, last) {
  const c = row.close || [], ok = c.map((v, i) => i).filter((i) => c[i] != null && !isNaN(c[i])), closes = ok.map((i) => c[i]), t = row.timestamp?.[ok.at(-1)], y = row.previousClose ?? row.chartPreviousClose ?? null;
  // 오늘 거래가 없으면(거래가 뜸한 종목·뮤추얼펀드·병합 직후) 마지막 일봉의 종가와 그날 등락률(종목 화면과 같음). 마지막 날 일봉이 빠져 있으면(y가 받아 둔 종가에 없음) 가격만
  const got = Object.keys(days || {}).sort(), idle = days?.[last] != null || got.some((d) => Math.abs(days[d] / y - 1) < 1e-4) ? got.at(-1) : "";
  const day = !days ? "" : t ? _etDay(t * 1000) : idle, on = day && nyClock.isOpen(day), raw = on ? days[prevTD(day)] ?? null : null;
  const price = (on ? days[day] : null) ?? (closes.length ? closes[closes.length - 1] : y);
  // 두 값이 20% 넘게 다르면 분할한 날이므로 지금 값에 뚜렷이 가까운 쪽. 애매하거나 세 배 넘게 차이 나면 등락률을 비움. 거래가 없었으면 야후 값은 며칠 자인지 알 수 없어 쓰지 않음
  const prev = !t ? raw : raw == null || y == null ? raw ?? y : gap(raw, y) < 0.18 ? raw : nearer([raw, y], price);
  return { price, changePercent: price != null && prev && price < prev * 3 && price > prev / 3 ? ((price - prev) / prev) * 100 : null, spark: closes.slice(-20) };
}
// Yahoo spark는 한 번에 10개 제한 → 10개씩 나눠 호출
async function sparkOne(symbols) {
  const get = async (list, range, interval) => { const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(list.join(","))}&range=${range}&interval=${interval}`); return Array.isArray(j?.spark?.result) ? Object.fromEntries(j.spark.result.filter((x) => x?.symbol).map((x) => [x.symbol, x])) : j; };
  const now = Date.now(), last = doneDay(now), need = symbols.filter((s) => PLAIN.test(s) && !_ask.has(s) && daysDue(_days.get(s), now)), out = {};
  const keep = (bars) => { // 실패해도 때를 적어 두어 요청마다 다시 묻지 않게(2분 뒤 다시). 새로 받은 봉에 마지막 날이 비면 전에 받아 둔 종가를 그대로 둠
    if (_days.size > 3000) _days.clear();
    for (const s of need) {
      const c = {}, had = _days.get(s)?.c || {}, b = bars?.[s];
      (b?.timestamp || []).forEach((t, i) => { const d = _etDay(t * 1000); if (b.close?.[i] != null && d <= last) c[d] = b.close[i]; });
      if (!bars) Object.assign(c, had); else if (c[last] == null && had[last] != null) c[last] = had[last];
      _days.set(s, { ok: c[last] != null ? last : "", at: bars ? now : now - 48e4, c }); _ask.delete(s);
    }
  };
  if (need.length) { const p = get(need, "5d", "1d").then(keep).catch(() => keep(null)); for (const s of need) _ask.set(s, p); } // 응답 모양이 이상해도 '받는 중'으로 남지 않게
  const daily = symbols.map((s) => _ask.get(s)).filter(Boolean), rows = await get(symbols, "1d", "5m");
  if (daily.length) await Promise.race([Promise.all(daily), new Promise((r) => setTimeout(r, 1500))]); // 일봉이 늦으면 1.5초만 더 기다리고 이번에는 야후 값으로
  if (rows) for (const s of symbols) {
    const v = out[s] = rows[s] ? sparkVal(rows[s], _days.get(s)?.c, last) : { price: null, changePercent: null, spark: [] }, d = _days.get(s);
    if (d && !(Math.abs(v.changePercent ?? 99) < 25)) d.ok = ""; // 비었거나 크게 움직였으면 분할이 늦게 반영된 것일 수 있어 10분 뒤 다시 받음
  }
  return out;
}
async function yahooSpark(symbols) {
  const out = {};
  const chunks = [];
  for (let i = 0; i < symbols.length; i += 10) chunks.push(symbols.slice(i, i + 10));
  const results = await Promise.all(chunks.map((c) => sparkOne(c)));
  for (const r of results) Object.assign(out, r);
  return out;
}

// 단일 종목 시세 (chart meta)
async function yahooQuote(sym) {
  const q = await dayChart(sym); if (!q) return null;
  const { m, prev, t } = q, price = m.regularMarketPrice;
  return { price, change: prev != null ? price - prev : null, changePercent: prev ? ((price - prev) / prev) * 100 : null,
    high: m.regularMarketDayHigh ?? null, low: m.regularMarketDayLow ?? null, open: m.regularMarketOpen ?? null, prevClose: prev, t, name: m.shortName || m.longName || sym };
}

async function yahooSearch(q) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=12&newsCount=0`);
  const OK = ["EQUITY", "ETF", "MUTUALFUND", "INDEX"];
  const seen = new Set();
  return (j?.quotes || [])
    .filter((x) => x.symbol && !x.symbol.includes(".") && /^[A-Z0-9-]{1,7}$/.test(x.symbol) && OK.includes(x.quoteType) && (x.exchange !== "PNK"))
    .filter((x) => (seen.has(x.symbol) ? false : (seen.add(x.symbol), true)))
    .slice(0, 10).map((x) => ({ symbol: x.symbol, name: x.shortname || x.longname || x.symbol }));
}

// ── 배당: 배당 이력(Yahoo)과 최근 12개월 배당금·수익률. 사이트 전체가 이 계산 하나만 씀 ──
// Finnhub의 dividendYieldIndicatedAnnual은 실제 배당금과 크게 어긋나는 종목이 많아(AT&T 6.85% ↔ 4.7%) 쓰지 않음
const _etF = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }), _etDay = (ms) => _etF.format(new Date(ms));
async function divHist(sym) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=2y&interval=1mo&events=div`);
  const r = j?.chart?.result?.[0]; if (!r) return null;
  const divs = Object.values(r.events?.dividends || {}).filter((x) => x && x.amount > 0 && x.date).map((x) => ({ d: _etDay(x.date * 1000), a: +x.amount })).sort((a, b) => (a.d < b.d ? -1 : 1));
  return { price: r.meta?.regularMarketPrice ?? null, divs };
}
function divTtm(divs, price) {
  const from = new Date(Date.parse(_etDay(Date.now()) + "T12:00:00Z") - 365 * 86400e3).toISOString().slice(0, 10);
  const l = (divs || []).filter((x) => x.d > from), n = l.length; if (!n) return null;
  const ttm = l.reduce((s, x) => s + x.a, 0);
  return { ttm, n, freq: n >= 10 ? 12 : n >= 3 ? 4 : n === 2 ? 2 : 1, yld: price > 0 ? (ttm / price) * 100 : null };
}
export { caller, dayChart, fixSplits, daysDue, earnCal, divHist, divTtm, EV, KEY, noDiv, PLAIN, prevOf, regAt, sparkVal, SNAP_TOK, SNAP_URL, UA, decodeEnt, fetchText, fh, fhLive, shareGet, shareSet, snapCmd, withTimeout, yahooJson, yahooQuote, yahooSearch, yahooSpark };
