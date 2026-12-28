// ASTRO IRON — AI 해석 서버 (Provider 패턴: NVIDIA 우선 · Anthropic 폴백)
// 원칙: AI는 데이터 "해석"만. AI가 실패해도 앱은 죽지 않는다.
// 신뢰성(2026-12): 종목 분석은 서버가 모은 데이터만 사용 · 매수/매도 신호와 점수는 AI가 아닌 공개 규칙으로 계산(api/_trust.js)
//   · 답변 속 숫자를 입력 데이터와 대조 · 같은 날 같은 종목은 공용 캐시로 모두에게 같은 분석 · 모델·기준 시각을 응답에 표시
// 환경변수(.env / Vercel):
//   NVIDIA_API_KEY   (기본 AI 엔진 · 권장)
//   NVIDIA_MODEL     (선택, 기본 meta/llama-3.3-70b-instruct)
//   ANTHROPIC_API_KEY(폴백 AI 엔진)
//   ANTHROPIC_MODEL  (선택)
//   AI_PROVIDER_ORDER(선택, 예: "nvidia,anthropic" — 우선순위 재정의)
// 어떤 키도 코드에 하드코딩하지 않는다.

import { verifyToken } from "./redeem.js";
import { memIncr, secretOk } from "./_ratelimit.js";
import { caller } from "./_fin_core.js";
import { stockFacts, quotePrice, factsFromClient, indicators, checkNumbers, prettyModel, etDate } from "./_trust.js";
// 토큰에서 sub(uid) 추출 — redeem.js 버전과 무관하게 자체 구현(크래시 방지)
function _tokenSub(tok) {
  try {
    if (!verifyToken(tok)) return null;
    const p = String(tok).split(".")[0];
    const o = JSON.parse(Buffer.from(p.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
    return (o && o.sub) ? o.sub : null;
  } catch (e) { return null; }
}
const KEY = process.env.ANTHROPIC_API_KEY;
const NVIDIA_KEY = process.env.NVIDIA_API_KEY;
// EOL 대비: 후보 모델을 순서대로 시도하고, 살아있는 첫 모델을 캐시(goodNvModel)한다.
// NVIDIA_MODEL 환경변수에 콤마로 여러 개 지정 가능(예: "meta/llama-4-scout-17b-16e-instruct,meta/llama-3.1-8b-instruct").
// 고정 후보: 이 순서로 시도해 같은 모델이 일관되게 답하게 함. 라이브 카탈로그 탐색 결과는 이 목록 뒤(모두 사라졌을 때 대비)
// 2026-12-22 NVIDIA 목록 기준(예전 Llama 6개는 목록에서 모두 사라짐). 목록에 없는 모델은 시도하지 않고 건너뜀
const NV_DEFAULT_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b", // 12/23 운영 점검 3.9초, 그날 성공한 답변은 모두 이 모델
  "nvidia/nemotron-3.5-lightning-30b-a3b", // 12/23 6초에 답했지만 500토큰에서 끊김 → 두 번째
  // 아래 둘은 12/23 점검에서 25초 동안 답이 없었음(qwen은 12/22에는 가장 안정적이었음) → 되살아날 때를 대비한 마지막 수단. gemma-3-12b는 이 계정에서 쓸 수 없어 제외
  "qwen/qwen4-35b-a3b",
  "z-ai/glm-5.3-flash",
];
// 번역·글 심사처럼 짧고 빨라야 하는 작업용(작은 모델 먼저)
const NV_FAST_MODELS = ["nvidia/nemotron-3-ultra-550b-a55b", "nvidia/nemotron-3.5-lightning-30b-a3b"];
let goodNvFast = null;
const NV_ENV_MODELS = String(process.env.NVIDIA_MODEL || "").split(",").map((s) => s.trim()).filter(Boolean);
const NV_MODELS = NV_ENV_MODELS.length ? NV_ENV_MODELS : NV_DEFAULT_MODELS;
let goodNvModel = null;                 // 검증된 살아있는 모델(캐시)
const deadNvModels = new Set();         // EOL/미존재로 확인된 모델
// 발견(listModels)이 실패할 때만 쓰는 정적 폴백. 비용 최소화를 위해 haiku 우선.
const STATIC_FALLBACK = [
  "claude-haiku-5-5", "claude-sonnet-5-5",
  "claude-haiku-4-5-20251001", "claude-haiku-4-5", "claude-sonnet-4-5",
];
let goodModel = null;
let discovered = null;
let lastProvider = null;
const TIMEOUT = 45000;
const NV_TIMEOUT = 20000;      // 짧은 작업. 8초에 끊었더니 조금 늦은 답을 모두 버리고 실패함(12/23) → 끊지 않고 다음 모델에 함께 물음
const NV_TIMEOUT_LONG = 25000; // 종목 분석 등 긴 답변: 8초에 끊으면 다 쓴 답을 버리고 처음부터 다시 하게 됨
const NV_BUDGET = 45000;       // 모델을 바꿔 가며 시도하는 시간 상한
const NV_DOWN = 20000;         // 최근 답이 모두 시간 초과일 때(성공한 답은 대개 13초, 가장 느린 것 16초였음)
const NV_SHARE = 15000;        // 다른 무료 AI 키가 등록돼 있을 때 NVIDIA에 주는 시간
const NV_TOTAL = 60000;        // 답이 끊기거나 깨져 다시 만드는 것까지 합친 전체 상한(전에는 45초를 새로 줘서 최대 90초)
const NV_HEDGE = 10000, NV_HEDGE_FAST = 6000; // 긴 답변 / 짧은 작업: 이 시간 안에 답이 없으면 다음 모델에도 함께 물어 먼저 온 답을 씀(동시에 최대 2개)
const NV_SLOW_KEEP = 5 * 60e3; // 늦었던 모델을 뒤 순서로 두는 시간
const slowNv = new Map();      // "f:모델"(짧은 작업) / "l:모델"(긴 답변) → 언제까지 뒤로 둘지

// ── 남용 방지: IP당 분당 요청 제한 ──
const _rl = new Map();
function rateLimited(ip) {
  const now = Date.now(), WINDOW = 60000, MAX = 20;
  let e = _rl.get(ip);
  if (!e || now - e.t > WINDOW) e = { n: 0, t: now };
  e.n++; _rl.set(ip, e);
  if (_rl.size > 5000) _rl.clear();
  return e.n > MAX;
}

// ─── 서버측 사용량 제한(Upstash, 다중 인스턴스에서 공유·durable) ───
// 미설정(UURL/UTOK 없음)이면 모든 함수가 no-op/통과 → 기존 동작 그대로.
const Q_URL = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "");
const Q_TOK = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "");
const FREE_DAILY = +(process.env.FREE_AI_DAILY || 5);    // 무료: 하루 N회(서버 검증)
const PRO_DAILY  = +(process.env.PRO_AI_DAILY  || 120);  // Premium 공정사용 소프트캡
const AI_BURST   = +(process.env.AI_BURST || 12);        // 10초당 최대 요청(버스트/중복/동시 폭주 방지)
// 사용자가 '분석'으로 소비하는 작업만 일일 한도에 집계(번역·시세요약 등 배경 작업은 제외)
const COUNTED = new Set(["summary","risk","scenario","stock_deep","portfolio_deep","compare","recommend","chat","portfolio","order_assist","filing_summary"]);
async function uq(cmd) {
  const r = await fetch(Q_URL, { method: "POST", headers: { Authorization: "Bearer " + Q_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error("upstash " + r.status);
  return (await r.json()).result;
}
// Upstash가 없거나 장애면 인스턴스 메모리로 센다(한도가 통째로 풀리는 fail-open 방지, 인스턴스별 최선 노력)
async function incrWithTtl(key, ttl) {
  if (!Q_URL || !Q_TOK) return memIncr(key, ttl);
  try { const n = await uq(["INCR", key]); if (n === 1) { try { await uq(["EXPIRE", key, ttl]); } catch (e) {} } return n; }
  catch (e) { return memIncr(key, ttl); }
}
function dayStr() { return new Date().toISOString().slice(0, 10).replace(/-/g, ""); }
// 반환: {ok:true} 또는 {ok:false, msg}
// 같은 날 같은 사용자의 같은 분석 단위(종목)는 처음 한 번만 셈. '이미 셌는지 확인 → 횟수 +1 → 한도 안이면 표시'를
// Upstash 안에서 한 번에(Lua, 원자적) 처리해 요약·리스크가 동시에 와도 1회만 세고, 한도 초과 종목이 끼어들어 통과하지 못하게 함.
// 반환: 0 = 오늘 이미 센 분석(무료), 그 밖 = 센 뒤의 횟수. Upstash 미설정·장애면 인스턴스 메모리(동기 처리라 인스턴스 안에서는 원자적)
const UNIT_LUA = "if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end " +
  "local n = redis.call('INCR', KEYS[2]) if n == 1 then redis.call('EXPIRE', KEYS[2], 172800) end " +
  "if n <= tonumber(ARGV[1]) then redis.call('SET', KEYS[1], '1', 'EX', 172800) end return n";
const _seen = new Map();
async function countUnit(uk, ck, limit) {
  if (Q_URL && Q_TOK) { try { const n = await uq(["EVAL", UNIT_LUA, "2", uk, ck, String(limit)]); if (typeof n === "number") return n; } catch (e) {} }
  if (_seen.has(uk)) return 0;
  const n = memIncr(ck, 172800);
  if (n <= limit) { _seen.set(uk, 1); if (_seen.size > 5000) _seen.delete(_seen.keys().next().value); }
  return n;
}
// unit: 종목 분석 한 번(요약·리스크·시나리오가 따로 와도 같은 종목이면 1회) / 심층 분석은 종목별 따로 1회
export async function quotaCheck(ip, isPremium, sub, task, lang, unit) {
  const en = lang === "en";
  try {
    const b = await incrWithTtl("q:b:" + ip, 10);       // 버스트: 10초 창
    if (b > AI_BURST) return { ok: false, msg: en ? "Too many requests in a row. Please try again in a moment." : "요청이 너무 빨라요. 잠시 후 다시 시도해 주세요." };
    if (!COUNTED.has(task)) return { ok: true };        // 배경 작업은 일일 집계 제외(버스트만 적용)
    const day = dayStr();
    let ck;
    const uk = unit ? "q:u:" + (isPremium ? "p:" + (sub || ip) : "f:" + ip) + ":" + day + ":" + unit : null;
    if (isPremium) {
      ck = "q:p:" + (sub || ip) + ":" + day; const n = uk ? await countUnit(uk, ck, PRO_DAILY) : await incrWithTtl(ck, 172800);
      if (n > PRO_DAILY) { return { ok: false, msg: en ? "You've hit today's fair-use limit. Please try again a little later." : "오늘 이용량이 많아 잠시 제한됐어요(공정사용 정책). 잠시 후 다시 시도해 주세요." }; }
    } else {
      ck = "q:f:" + ip + ":" + day; const n = uk ? await countUnit(uk, ck, FREE_DAILY) : await incrWithTtl(ck, 172800);
      if (n > FREE_DAILY) { return { ok: false, msg: en ? "You've used all " + FREE_DAILY + " free AI analyses for today. Please come back tomorrow." : "오늘 무료 AI 분석 " + FREE_DAILY + "회를 모두 사용했어요. 내일 다시 이용해 주세요." }; }
    }
    return { ok: true, used: { ck, uk } };
  } catch (e) { return { ok: true }; }                  // 저장소 장애 시 서비스는 계속(통과)
}
// 답을 못 준 요청은 센 횟수를 돌려줌(12/24: AI 장애 중에 답 없이 하루 5회가 모두 깎였음). 종목 분석은 요약·리스크 중 하나라도 답했으면(표시가 'ok') 돌려주지 않음.
// 일부러 실패시켜 계속 쓰지 못하게 하루 20번까지만. 반환: 횟수가 깎이지 않은 상태면 true
const BACK_UNIT_LUA = "local v = redis.call('GET', KEYS[1]) if not v then return 1 end if v ~= '1' then return 0 end " +
  "local n = redis.call('INCR', KEYS[3]) if n == 1 then redis.call('EXPIRE', KEYS[3], 172800) end if n > 20 then return 0 end " +
  "redis.call('DEL', KEYS[1]) redis.call('DECR', KEYS[2]) return 1";
const BACK_LUA = "local n = redis.call('INCR', KEYS[2]) if n == 1 then redis.call('EXPIRE', KEYS[2], 172800) end if n > 20 then return 0 end " +
  "redis.call('DECR', KEYS[1]) return 1";
async function quotaBack(q) {
  if (!q || !Q_URL || !Q_TOK) return false;
  const rk = q.ck.replace(/^q:/, "q:r:");
  try { return (await _tmo(uq(q.uk ? ["EVAL", BACK_UNIT_LUA, "3", q.uk, q.ck, rk] : ["EVAL", BACK_LUA, "2", q.ck, rk]), 1500)) === 1; } catch (e) { return false; }
}
async function quotaUsed(q) { if (!q || !q.uk || !Q_URL || !Q_TOK) return; try { await _tmo(uq(["SET", q.uk, "ok", "EX", 172800]), 800); } catch (e) {} }
async function logCost(task, tokens) { if (!Q_URL || !Q_TOK) return; try { const mo = dayStr().slice(0, 6); await uq(["INCRBY", "cost:tok:" + mo, tokens | 0]); await uq(["INCR", "cost:n:" + mo]); } catch (e) {} }
async function logErr(task, msg) { if (!Q_URL || !Q_TOK) return; try { await uq(["LPUSH", "ai:err", JSON.stringify({ t: Date.now(), task, msg: String(msg).slice(0, 180) })]); await uq(["LTRIM", "ai:err", 0, 199]); } catch (e) {} }

// 새로 만든 답 한 건의 결과: 작업 종류·성공 여부·걸린 시간·모델만 남김(질문·종목·이용자 정보는 남기지 않음). 저장이 늦어도 답변은 0.8초 넘게 붙잡지 않음
async function logRun(task, t0, model, e) {
  if (!Q_URL || !Q_TOK) return;
  const why = !e ? undefined : e.why || (e.code === 504 ? "slow" : e.code === 429 ? "limit" : e.cut ? "cut" : "error");
  const row = JSON.stringify({ t: Date.now(), task: String(task).slice(0, 24), ok: !e, ms: Date.now() - t0, model, why });
  let tm; try { await Promise.race([uq(["LPUSH", "ai:run", row]).then((n) => (n > 240 ? uq(["LTRIM", "ai:run", 0, 199]) : 0)), new Promise((r) => { tm = setTimeout(r, 800); })]); } catch (x) {} finally { clearTimeout(tm); }
}
// 최근 24시간 중 마지막 20건의 요약(GET /api/ai?stats=1). AI를 부르지 않음. 이용량이 드러나지 않게 20건까지만 세고, 답한 모델 이름은 비밀값이 있을 때만 붙임
async function runStats(full) {
  if (!Q_URL || !Q_TOK) return null;
  const rows = (await _tmo(uq(["LRANGE", "ai:run", 0, 19]), 3000) || []).map((x) => { try { return JSON.parse(x); } catch (e) { return null; } }).filter((x) => x && Date.now() - x.t < 86400e3);
  const sec = rows.filter((x) => x.ok).map((x) => x.ms / 1000).sort((a, b) => a - b), at = (q) => (sec.length ? +sec[Math.min(sec.length - 1, Math.floor(sec.length * q))].toFixed(1) : null);
  const count = (list, k) => list.reduce((o, x) => { const v = x[k] || "?"; o[v] = (o[v] || 0) + 1; return o; }, {});
  return { runs: rows.length, ok: sec.length, medianSec: at(0.5), slowestSec: at(1), failed: count(rows.filter((x) => !x.ok), "why"), ...(full ? { models: count(rows.filter((x) => x.ok), "model") } : {}) };
}

// ── 응답 캐시(동일 프롬프트 중복 호출 절감, 인스턴스 내 베스트에포트) ──
const _cache = new Map();
const CACHE_TTL = 600000; // 10분
function cacheGet(k) {
  const e = _cache.get(k);
  if (!e) return null;
  if (Date.now() - e.t > CACHE_TTL) { _cache.delete(k); return null; }
  return e.v;
}
function cacheSet(k, v) {
  _cache.set(k, { t: Date.now(), v });
  if (_cache.size > 400) { const first = _cache.keys().next().value; _cache.delete(first); }
}
// ── 공용 캐시(Upstash): 같은 날 같은 종목 = 모든 사용자에게 같은 분석. 미설정·장애면 인스턴스 메모리만 사용 ──
const SHARED = !!(Q_URL && Q_TOK);
const _tmo = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
async function sharedGet(k) {
  const m = cacheGet(k); if (m) return m;
  if (!SHARED) return null;
  try { const s = await _tmo(uq(["GET", k]), 1500); if (s) { const v = JSON.parse(s); cacheSet(k, v); return v; } } catch (e) {}
  return null;
}
async function sharedSet(k, v, ttl) {
  cacheSet(k, v);
  if (!SHARED) return;
  try { await _tmo(uq(["SET", k, JSON.stringify(v), "EX", String(ttl)]), 1500); } catch (e) {}
}
const STOCK_TASKS = new Set(["summary", "risk", "scenario", "stock_deep"]);
// 답변 속 숫자를 입력 데이터와 대조하는 작업(데이터 근거형)
const CHECK_TASKS = new Set(["summary", "risk", "scenario", "stock_deep", "market_summary", "watch_brief", "earnings_brief", "compare"]);
const TRUST_RULES = {
  ko: "규칙: 매수·매도·보유 같은 투자 의견, 목표가, 새로운 점수나 신호를 만들지 마세요. 숫자는 위 자료에 있는 값만 쓰고(반올림 가능), 자료에 없는 수치(매출·이익·성장률·목표가·확률 등)는 쓰지 마세요. 자료에 없는 내용은 일반적인 설명으로만 다루세요.",
};

// ── Anthropic 모델 탐색 ──
async function listModels() {
  if (discovered) return discovered;
  try {
    const r = await fetch("https://api.anthropic.com/v1/models?limit=100", {
      headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01" }, signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) { console.error("[ai] /v1/models", r.status); return []; }
    const j = await r.json();
    discovered = (j.data || []).map((m) => m.id);
    return discovered;
  } catch (e) { console.error("[ai] /v1/models 예외", String(e.message || e)); return []; }
}
async function modelOrder() {
  const disc = await listModels();
  // 비용 최소화: 번역/요약엔 haiku면 충분 → haiku 우선, opus는 최후순
  const pref = [
    ...disc.filter((id) => /haiku/i.test(id)),
    ...disc.filter((id) => /sonnet/i.test(id)),
    ...disc.filter((id) => !/sonnet|haiku|opus/i.test(id)),
    ...disc.filter((id) => /opus/i.test(id)),
  ];
  const order = [process.env.ANTHROPIC_MODEL, goodModel, ...pref, ...STATIC_FALLBACK].filter(Boolean);
  return [...new Set(order)];
}
// Claude 5 계열은 '생각'이 기본으로 켜지고 생각 토큰도 max_tokens에 포함됨 → 생각을 줄이고(effort low) 본문 몫을 남김
const CLAUDE5 = /^claude-(haiku|sonnet|opus|fable|mythos)-5(-\d{1,2})?$/;
async function anthropicOne(model, prompt, maxTokens) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: maxTokens + (CLAUDE5.test(model) ? 3000 : 0), ...(CLAUDE5.test(model) ? { output_config: { effort: "low" } } : {}), messages: [{ role: "user", content: prompt }] }),
    });
    const raw = await r.text();
    let data = {}; try { data = JSON.parse(raw); } catch { /* non-JSON */ }
    if (r.ok) { const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n"); if (text.trim()) return { ok: true, text, cut: data.stop_reason === "max_tokens" }; return { ok: false, status: 502, msg: "빈 응답(" + (data.stop_reason || "?") + ")", isModelErr: true }; }
    const msg = data?.error?.message || raw.slice(0, 200) || `HTTP ${r.status}`;
    const isModelErr = r.status === 404 || (r.status === 400 && /model/i.test(msg));
    console.error("[ai] Anthropic", r.status, "model=" + model, "→", msg.slice(0, 180));
    return { ok: false, status: r.status, msg, isModelErr };
  } catch (e) {
    if (e.name === "AbortError") return { ok: false, status: 504, msg: "AI 응답 시간 초과", isModelErr: false };
    return { ok: false, status: 500, msg: String(e.message || e), isModelErr: false };
  } finally { clearTimeout(timer); }
}
// Provider: Anthropic (모델 자동탐색 포함) → 성공 시 text, 실패 시 throw {code,msg}
async function anthropicProvider(prompt, maxTokens) {
  const order = await modelOrder();
  if (!order.length) throw { code: 502, msg: "이 Anthropic 키로 사용 가능한 모델을 찾지 못했어요." };
  let last = { msg: "AI 오류", status: 502 };
  for (const m of order) {
    const r = await anthropicOne(m, prompt, maxTokens);
    if (r.ok) { goodModel = m; return { text: r.text, model: m, cut: r.cut }; }
    last = r;
    if (!r.isModelErr) break; // 크레딧/키/네트워크 문제면 다른 모델도 무의미
  }
  throw { code: last.status === 429 ? 429 : 502, msg: last.msg };
}
// 단일 모델 호출 → 성공 시 text, 실패 시 throw {code,msg,model,gone}
async function nvidiaCall(model, prompt, maxTokens, timeout = NV_TIMEOUT, ctrl = new AbortController()) {
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + NVIDIA_KEY },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: maxTokens, temperature: 0.3 }),
    });
    const raw = await r.text();
    let d = {}; try { d = JSON.parse(raw); } catch { /* non-JSON */ }
    if (!r.ok) {
      const msg = d?.detail || d?.error?.message || raw.slice(0, 180) || ("NVIDIA 오류 " + r.status);
      // 모델이 사라졌거나(EOL 410 / 없음 404 / 잘못된 모델 400·422) → 다음 후보로 넘어가도록 gone 표시
      const gone = r.status === 404 || r.status === 410 || r.status === 400 || r.status === 422 || /end of life|no longer available|not.*found|unknown model|does not exist/i.test(msg);
      throw { code: r.status === 429 ? 429 : 502, msg, model, gone };
    }
    // 추론 전용 모델은 토큰을 생각에 다 써서 본문이 비어 오는 경우가 많음 → 빈 응답은 실패로 보고 다음 모델·Anthropic으로 넘김
    const txt = String((d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || "").replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim();
    if (!txt) throw { code: 502, msg: "빈 응답(추론 전용 모델 등)", model, gone: true };
    return { text: txt, cut: d.choices[0].finish_reason === "length" };
  } catch (e) {
    if (e && e.name === "AbortError") throw { code: 504, msg: "NVIDIA 응답 시간 초과", model, gone: false };
    if (e && e.code) throw e;
    throw { code: 502, msg: String(e && e.message || e), model, gone: false };
  } finally { clearTimeout(timer); }
}
// NVIDIA 라이브 카탈로그 자동탐색 — EOL 자가치유(무료 유지). OpenAI 호환 GET /v1/models
let nvDiscovered = null;
async function listNvidiaModels() {
  if (nvDiscovered) return nvDiscovered;
  try {
    const r = await fetch("https://integrate.api.nvidia.com/v1/models", { headers: { "Authorization": "Bearer " + NVIDIA_KEY }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return []; // 실패는 기억하지 않고 다음 요청에서 다시 확인
    const j = await r.json();
    nvDiscovered = ((j && (j.data || j.models)) || []).map((m) => m && (m.id || m.name)).filter(Boolean);
  } catch (e) { return []; }
  return nvDiscovered;
}
function rankNvModels(ids) {
  // 채팅/instruct 계열만, 빠른(작은) 모델 우선. 임베딩·가드·비전 등 제외
  const chat = (ids || []).filter((id) => /instruct|nemotron|llama|qwen|deepseek|mixtral|mistral|gemma|phi/i.test(id) && !/guard|embed|reward|rerank|vision|-vl|ocr|safety|paraphrase|retriev|diffusion|image|imagen|flux|sdxl|sana|stable|clip|siglip|whisper|parakeet|canary|\btts\b|audio|speech|depth|canvas|riva|cosmos|video/i.test(id));
  // 추론(reasoning) 전용 모델 제외: 짧은 max_tokens에서 본문 없이 생각만 하다 끝남
  const direct = chat.filter((id) => !/reason|thinking|qwq|(^|[-\/])r1([-.]|$)/i.test(id));
  const small = direct.filter((id) => /(mini|nano|small|4b|7b|8b|9b|12b|17b|22b|27b)/i.test(id));
  const rest = direct.filter((id) => !small.includes(id));
  return [...small, ...rest];
}
// 서버가 새로 켜지면 어떤 모델이 멈췄는지 모름 → 이용 기록(ai:run)에서 최근 6시간 안에 마지막으로 성공한 모델부터 시작. 1분에 한 번만 읽고, 못 읽으면 기본 순서
// down: 최근 30분 안의 마지막 8건이 모두 시간 초과 = AI 장애로 보고 짧게만 기다림(한 건이라도 성공하면 바로 풀림)
let _recent = { t: 0, m: null, down: false };
async function recentGood() {
  if (!Q_URL || !Q_TOK || Date.now() - _recent.t < 60e3) return _recent.m;
  _recent = { ..._recent, t: Date.now() };
  try {
    const rows = ((await _tmo(uq(["LRANGE", "ai:run", 0, 19]), 800)) || []).map((x) => { try { return JSON.parse(x) || {}; } catch (e) { return {}; } });
    _recent.m = null; _recent.down = rows.length >= 8 && rows.slice(0, 8).every((r) => r.why === "slow" && Date.now() - r.t < 1800e3);
    for (const r of rows) {
      if (r.ok && Date.now() - r.t < 6 * 3600e3 && [...NV_ENV_MODELS, ...NV_DEFAULT_MODELS].includes(r.model)) { _recent.m = r.model; break; }
    }
  } catch (e) {}
  return _recent.m;
}
// Provider: NVIDIA NIM — 라이브 카탈로그 탐색 + 후보 순차 시도(EOL/없음이면 다음), 성공 모델 캐시
async function nvidiaProvider(prompt, maxTokens, fast, until = Date.now() + NV_BUDGET) {
  let disc = [], live = null; const good = (fast ? goodNvFast : goodNvModel) || await recentGood();
  try { const all = await listNvidiaModels(); if (all.length) live = new Set(all); disc = rankNvModels(all); } catch (e) {}
  const seen = new Set();
  const uniq = [good, ...NV_ENV_MODELS, ...(fast ? NV_FAST_MODELS : []), ...NV_DEFAULT_MODELS, ...disc].filter((m) => m && !seen.has(m) && seen.add(m));
  const alive = uniq.filter((m) => !deadNvModels.has(m) && (!live || live.has(m)));
  const sk = (m) => (fast ? "f:" : "l:") + m, late = (m) => (slowNv.get(sk(m)) || 0) > Date.now(), base = alive.length ? alive : uniq;
  const list = [...base.filter((m) => !late(m)), ...base.filter(late)].slice(0, 6); // 시도 상한(콜드스타트 지연 방지). 방금 늦었던 모델은 뒤로
  let last = { code: 502, msg: "NVIDIA 사용 가능한 모델 없음" }, next = 0, stop = false, held = null; const hedge = fast ? NV_HEDGE_FAST : NV_HEDGE;
  const live2 = new Map(), slow = (m) => slowNv.set(sk(m), Date.now() + NV_SLOW_KEEP); // live2: 지금 답을 기다리는 모델
  const start = () => {
    const left = until - Date.now(); if (stop || next >= list.length || left < 3000) return false;
    const model = list[next++], ctrl = new AbortController();
    live2.set(model, { ctrl, at: Date.now(), p: nvidiaCall(model, prompt, maxTokens, Math.min(left, fast ? NV_TIMEOUT : NV_TIMEOUT_LONG), ctrl).then((r) => ({ model, r }), (e) => ({ model, e: e || {} })) });
    return true;
  };
  while (live2.size || start()) {
    let timer; const wait = !stop && live2.size < 2 && next < list.length ? new Promise((ok) => { timer = setTimeout(ok, hedge, null); }) : null;
    const got = await Promise.race([...[...live2.values()].map((x) => x.p), ...(wait ? [wait] : [])]); clearTimeout(timer);
    if (!got) { if (!start()) stop = true; continue; }
    const { model, r, e } = got; live2.delete(model);
    if (r && r.cut && live2.size) { held = held || { text: r.text, model, cut: true }; stop = true; continue; } // 끊긴 답이 먼저 오면 함께 물은 모델의 온전한 답을 기다려 봄
    if (r) {
      for (const [m, x] of live2) { if (Date.now() - x.at >= hedge) slow(m); x.ctrl.abort(); } // 먼저 온 답을 쓰고 나머지는 끊음
      slowNv.delete(sk(model));
      if (fast) goodNvFast = model; else if (goodNvModel !== model) { goodNvModel = model; console.error("[ai] NVIDIA 모델 선택:", model); }
      return { text: r.text, model, cut: r.cut };
    }
    last = { code: e.code || 502, msg: e.msg || String(e) };
    if (e.gone) { deadNvModels.add(model); if (goodNvModel === model) goodNvModel = null; if (goodNvFast === model) goodNvFast = null; console.error("[ai] NVIDIA 모델 사용 불가(스킵):", model, String(e.msg).slice(0, 90)); }
    else { console.error("[ai] NVIDIA", e.code, model, String(e.msg).slice(0, 120)); if (e.code === 504) slow(model); if (e.code === 429) stop = true; }
  }
  if (held) return held;
  throw last;
}

// NVIDIA 상태 진단(무료 키/모델 점검용) — GET /api/ai?diag=1 (Authorization: Bearer <CRON_SECRET> 필요)
// 실제로 쓰는 순서의 모델을 실제 답변 길이로 동시에 점검. 결과는 10분 기억하고, 운영에서 쓰는 모델 선택은 바꾸지 않음
let nvProbe = null;
async function nvidiaProbe() {
  if (!NVIDIA_KEY) return { ok: false, msg: "NVIDIA_API_KEY 미설정" };
  if (nvProbe && Date.now() - nvProbe.t < 600000) return nvProbe.p;
  const run = (async () => {
    const live = await listNvidiaModels();
    const candidates = await Promise.all([...new Set([...NV_ENV_MODELS, ...NV_DEFAULT_MODELS])].slice(0, 8).map(async (model) => {
      const listed = live.length ? live.includes(model) : null, t0 = Date.now();
      if (listed === false) return { model, ok: false, listed, msg: "목록에 없음" };
      try {
        const { text, cut } = await nvidiaCall(model, "In two short sentences, explain to a beginner why falling Treasury yields can lift tech stocks.", 500, NV_TIMEOUT_LONG);
        return { model, ok: !cut, listed, cut, ms: Date.now() - t0, sample: text.slice(0, 80) };
      } catch (e) { return { model, ok: false, listed, ms: Date.now() - t0, code: e && e.code, gone: !!(e && e.gone), msg: String((e && e.msg) || e).replace(/account '[^']*'/gi, "account '…'").slice(0, 120) }; }
    }));
    const first = candidates.find((c) => c.ok);
    return { ok: !!first, chosen: first ? first.model : null, at: Date.now(), candidates };
  })();
  nvProbe = { t: Date.now(), p: run };
  run.catch(() => { nvProbe = null; });
  return run;
}

// ── 무료 공급자(OpenAI 호환). Vercel에 키를 넣은 것만 사용. 모델 이름은 자주 바뀌므로 각 공급자의 /models 목록에서 찾음 ──
//   GROQ_API_KEY · GEMINI_API_KEY(Google AI Studio) · CEREBRAS_API_KEY · OPENROUTER_API_KEY(이름이 ':free'로 끝나는 무료 모델만)
//   모델 지정(선택): GROQ_MODEL · GEMINI_MODEL · CEREBRAS_MODEL · OPENROUTER_MODEL (콤마로 여러 개)
const FREE_OAI = {
  groq: { key: process.env.GROQ_API_KEY, base: "https://api.groq.com/openai/v1", env: "GROQ_MODEL", models: ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "openai/gpt-oss-20b"] },
  gemini: { key: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY, base: "https://generativelanguage.googleapis.com/v1beta/openai", env: "GEMINI_MODEL", models: ["gemini-flash-latest", "gemini-flash-lite-latest"], think: true },
  cerebras: { key: process.env.CEREBRAS_API_KEY, base: "https://api.cerebras.ai/v1", env: "CEREBRAS_MODEL", models: ["gpt-oss-120b", "llama-3.3-70b"] },
  openrouter: { key: process.env.OPENROUTER_API_KEY, base: "https://openrouter.ai/api/v1", env: "OPENROUTER_MODEL", models: [], freeOnly: true },
};
const _oaiState = {}; // name → { good, dead:Set, disc:null|[] }
async function oaiModels(name, p) {
  const st = _oaiState[name] || (_oaiState[name] = { good: null, dead: new Set(), disc: null });
  if (!st.disc) {
    st.disc = [];
    try {
      const r = await fetch(p.base + "/models", { headers: { Authorization: "Bearer " + p.key }, signal: AbortSignal.timeout(5000) });
      if (r.ok) { const j = await r.json(); st.disc = ((j && j.data) || []).map((m) => m && String(m.id || "").replace(/^models\//, "")).filter(Boolean); }
    } catch (e) {}
  }
  const chat = (id) => /llama|gpt-oss|gemini|qwen|mistral|gemma|deepseek|kimi|glm|nemotron/i.test(id) && !/guard|embed|whisper|tts|vision|image|audio|live|preview-tts|rerank|moderation|-pro\b/i.test(id);
  let disc = st.disc.filter(chat);
  if (name === "gemini") disc = disc.filter((id) => /flash/i.test(id)).sort((a, b) => (/latest/.test(b) - /latest/.test(a)));
  const envM = String(process.env[p.env] || "").split(",").map((x) => x.trim()).filter(Boolean);
  const seen = new Set();
  let list = [st.good, ...envM, ...p.models, ...disc].filter((m) => m && !seen.has(m) && seen.add(m));
  if (p.freeOnly) list = list.filter((m) => /:free$/.test(m)); // 유료 모델은 절대 호출하지 않음
  if (st.disc.length) list = list.filter((m) => envM.includes(m) || st.disc.includes(m) || p.models.includes(m));
  const alive = list.filter((m) => !st.dead.has(m));
  return { st, list: (alive.length ? alive : list).slice(0, 4) };
}
async function oaiProvider(name, prompt, maxTokens) {
  const p = FREE_OAI[name]; const { st, list } = await oaiModels(name, p);
  let last = { code: 502, msg: name + ": 사용 가능한 무료 모델 없음" };
  for (const model of list) {
    try {
      const think = p.think || /gpt-oss|qwen3|deepseek-r|reason/i.test(model); // 생각하는 모델은 본문 몫을 남기도록 토큰 여유
      const r = await fetch(p.base + "/chat/completions", {
        method: "POST", signal: AbortSignal.timeout(25000),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + p.key },
        body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: maxTokens + (think ? 3000 : 0), temperature: 0.3 }),
      });
      const raw = await r.text(); let d = {}; try { d = JSON.parse(raw); } catch (e) {}
      if (!r.ok) {
        const msg = (d && d.error && (d.error.message || d.error)) || raw.slice(0, 160) || (name + " 오류 " + r.status);
        if (r.status === 429 || r.status === 402) throw { code: 429, msg: String(msg), stop: true };     // 한도·결제 필요 → 이 공급자는 그만
        if ([400, 403, 404, 410, 422].includes(r.status)) st.dead.add(model);
        throw { code: 502, msg: String(msg) };
      }
      const txt = String((d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || "").replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim();
      if (!txt) { st.dead.add(model); throw { code: 502, msg: "빈 응답" }; }
      if (st.good !== model) { st.good = model; console.error("[ai] " + name + " 모델 선택:", model); }
      return { text: txt, model, cut: d.choices[0].finish_reason === "length" };
    } catch (e) {
      last = { code: (e && e.code) || (e && e.name === "TimeoutError" ? 504 : 502), msg: (e && e.msg) || String((e && e.message) || e) };
      console.error("[ai] " + name, last.code, model, String(last.msg).slice(0, 120));
      if (e && e.stop) break;
    }
  }
  throw last;
}
// 유료(Anthropic Claude)는 AI_ALLOW_PAID=1 일 때만. 기본은 꺼짐(비용 0)
const PAID_OK = process.env.AI_ALLOW_PAID === "1";
// ── Provider 레지스트리 ──
const PROVIDERS = {
  nvidia: { available: () => !!NVIDIA_KEY, call: nvidiaProvider },
  groq: { available: () => !!FREE_OAI.groq.key, call: (p, m) => oaiProvider("groq", p, m) },
  gemini: { available: () => !!FREE_OAI.gemini.key, call: (p, m) => oaiProvider("gemini", p, m) },
  cerebras: { available: () => !!FREE_OAI.cerebras.key, call: (p, m) => oaiProvider("cerebras", p, m) },
  openrouter: { available: () => !!FREE_OAI.openrouter.key, call: (p, m) => oaiProvider("openrouter", p, m) },
  anthropic: { available: () => !!KEY && PAID_OK, call: anthropicProvider },
};
function providerOrder() {
  const envOrder = (process.env.AI_PROVIDER_ORDER || "").split(",").map((s) => s.trim()).filter(Boolean);
  const base = envOrder.length ? envOrder : ["nvidia", "groq", "gemini", "cerebras", "openrouter", "anthropic"]; // 무료 먼저, Claude는 허용했을 때만 마지막
  return base.filter((n) => PROVIDERS[n] && PROVIDERS[n].available());
}
// 우선 Provider부터 시도 → 실패하면 다음 Provider로 자동 폴백
async function callModel(prompt, maxTokens, fast, until) {
  let order = providerOrder();
  // 번역·뉴스 등 지연 민감 작업은 빠른 무료 공급자(Groq·Cerebras) 먼저. 유료 Claude를 앞에 두지 않음(비용)
  if (fast) { const quick = order.filter((n) => n === "groq" || n === "cerebras"); order = [...quick, ...order.filter((n) => !quick.includes(n))]; }
  if (!order.length) throw { code: 503, msg: "AI 키가 설정되지 않았어요." };
  let last = { code: 502, msg: "AI 오류" };
  for (const name of order) {
    try {
      const r = await PROVIDERS[name].call(prompt, maxTokens, fast, name === "nvidia" && name !== order[order.length - 1] ? Math.min(until || Infinity, Date.now() + NV_SHARE) : until); // 뒤에 다른 무료 AI가 있으면 NVIDIA에서 오래 기다리지 않음
      lastProvider = name;
      return { text: r.text, model: r.model, provider: name, cut: !!r.cut };
    } catch (e) {
      last = { code: e.code || 502, msg: e.msg || String(e) };
      console.error("[ai] provider '" + name + "' 실패 → 폴백 시도", last.code, String(last.msg).slice(0, 140));
    }
  }
  throw last;
}

// 토큰 한도로 끊긴 글: 마지막으로 끝난 문장까지만 남김(소수점은 문장 끝으로 보지 않음). 끝난 문장이 없으면 빈 문자열
// 같은 답을 다른 언어로 한 번 더 붙이는 모델이 있어, 답변 앞뒤에 이어진 다른 언어 문장을 뺌(문장 속 영어 이름·가운데 인용은 그대로)
function oneLang(text, lang) {
  const parts = String(text || "").split(/(?<=[.!?。])(?=\s)|(?=\n)/), ko = (s) => /[가-힣]/.test(s), words = (s) => (s.match(/[A-Za-z]{2,}/g) || []).length;
  const other = (s) => (lang === "en" ? ko(s) : !ko(s) && words(s) >= 4), own = (s) => (lang === "en" ? !ko(s) && words(s) >= 4 : ko(s));
  if (!parts.some(own) || !parts.some(other)) return text;
  const skip = (s) => other(s) || !own(s);
  let a = 0, b = parts.length;
  while (b > a && skip(parts[b - 1])) b--;
  while (a < b && skip(parts[a])) a++;
  const kept = [...parts.slice(0, a).filter((s) => !other(s)), ...parts.slice(a, b), ...parts.slice(b).filter((s) => !other(s))];
  return kept.join("").trim();
}
function trimCut(text) {
  const m = String(text || "").match(/^[\s\S]*[.!?。](?=["'”’)\]]*(?:\s|$))["'”’)\]]*/);
  return m ? m[0].trim() : "";
}
function parseJson(text) {
  let s = text.replace(/```json|```/g, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a === -1) return null;
  s = s.slice(a, b === -1 ? undefined : b + 1);
  try { return JSON.parse(s); }
  catch {
    let f = s;
    if ((f.match(/"/g) || []).length % 2) f += '"';
    const oa = (f.match(/\[/g) || []).length, ca = (f.match(/\]/g) || []).length;
    const oo = (f.match(/{/g) || []).length, co = (f.match(/}/g) || []).length;
    f += "]".repeat(Math.max(0, oa - ca)) + "}".repeat(Math.max(0, oo - co));
    try { return JSON.parse(f); } catch { return null; }
  }
}

// 외부 AI의 오류 원문(영어·모델 이름 등)은 logErr에만 남기고, 이용자에게는 무엇을 하면 되는지만 알림
const ERR_BUSY = "지금 AI 이용이 몰려 있어요. 잠시 뒤 다시 시도해 주세요.", ERR_SLOW = "AI 답변이 늦어지고 있어요. 잠시 뒤 다시 시도해 주세요.", ERR_DOWN = "지금은 AI 답변을 받지 못했어요. 잠시 뒤 다시 시도해 주세요.";
const userErr = (e) => (e && e.cut ? e.msg : e && e.code === 429 ? ERR_BUSY : e && e.code === 504 ? ERR_SLOW : ERR_DOWN);
// 영어판(/en/) 이용자에게 가는 오류 문구. 여기 없는 한국어 오류는 일반 문구로 바꿈
const EN_ERR = {
  [ERR_BUSY]: "The AI is busy right now. Please try again shortly.",
  [ERR_SLOW]: "The AI is taking too long to answer. Please try again shortly.",
  [ERR_DOWN]: "The AI could not answer right now. Please try again shortly.",
  "요청이 많습니다. 잠시 후 다시 시도해 주세요.": "Too many requests. Please try again shortly.",
  "요청 본문이 너무 큽니다.": "The request is too large.",
  "SEC 공시 원문(sec.gov) 링크만 요약할 수 있어요.": "Only original SEC filings (sec.gov) can be summarized.",
  "공시 원문을 가져오지 못했어요. 원문 링크를 확인해 주세요.": "The SEC filing could not be loaded",
  "요약할 본문이 충분하지 않아요.": "This filing has too little text to summarize",
  "AI 응답을 읽지 못했어요.": "The AI answer could not be read. Please try again.",
};
function englishErrors(req, res) {
  const b = req.body, en = typeof b === "string" ? /"lang"\s*:\s*"en"/.test(b) : !!(b && b.lang === "en");
  if (!en) return;
  const send = res.json.bind(res);
  res.json = (o) => send(o && typeof o.error === "string" && /[가-힣]/.test(o.error) ? { ...o, error: EN_ERR[o.error] || "AI analysis is unavailable right now. Please try again shortly." } : o);
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      if ((req.query && req.query.stats) || /[?&]stats=/.test(String(req.url || ""))) {
        try { const full = secretOk(req), s = await runStats(full); res.setHeader("Cache-Control", s && !full ? "public, max-age=0, s-maxage=60" : "no-store"); return res.status(200).json({ stats: s }); }
        catch (e) { return res.status(503).json({ error: "기록을 읽지 못했어요." }); }
      }
      const order = providerOrder();
      const wantDiag = !!(req.query && (req.query.diag || req.query.test)) || (typeof req.url === "string" && /[?&](diag|test)=/.test(req.url));
      // 누구나 보는 답은 AI를 쓸 수 있는지와 준비된 회사 수까지만. 모델·설정 점검은 정기 작업용 비밀값이 있어야 함
      if (!wantDiag) return res.status(200).json({ ok: true, ready: order.length > 0, providers: order.length });
      res.setHeader("Cache-Control", "no-store");
      if (!secretOk(req)) return res.status(401).json({ error: "unauthorized" });
      return res.status(200).json({
        ok: true, providerOrder: order, primary: order[0] || null, activeProvider: lastProvider,
        nvidia: !!NVIDIA_KEY, anthropic: !!KEY, nvidiaModel: NVIDIA_KEY ? (goodNvModel || NV_MODELS[0]) : null, nvidiaCandidates: NVIDIA_KEY ? NV_MODELS : [],
        nvidiaTest: wantDiag ? await nvidiaProbe() : undefined,
        nvidiaDiscovered: (wantDiag && NVIDIA_KEY) ? rankNvModels(await listNvidiaModels()).slice(0, 20) : undefined,
        paidAllowed: PAID_OK, free: Object.fromEntries(Object.keys(FREE_OAI).map((n) => [n, !!FREE_OAI[n].key])), availableModels: (KEY && PAID_OK) ? await listModels() : [], activeModel: goodModel,
        cacheSize: _cache.size, sharedCache: SHARED, nvidiaOrder: [...NV_ENV_MODELS, ...NV_DEFAULT_MODELS], env: process.env.VERCEL_ENV || "unknown",
      });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "POST만 허용됩니다." });
    englishErrors(req, res);
    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.headers["x-real-ip"] || "?";
    if (rateLimited(ip)) return res.status(429).json({ error: "요청이 많습니다. 잠시 후 다시 시도해 주세요.", aiUnavailable: true });
    { const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body || ""); if (raw.length > 8000) return res.status(413).json({ error: "요청 본문이 너무 큽니다.", aiUnavailable: true }); }

    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const { task, context, question, premium } = body || {};
    const lang = (body && body.lang === "en") ? "en" : "ko"; // 영어판(/en/)은 lang:"en"
    // 데이터 지표만 요청(dataOnly): AI를 부르지 않고 횟수도 쓰지 않음. AI를 기다리는 동안이나 AI가 멈췄을 때 화면에 먼저 보여 줌
    const dataOnly = !!body && body.dataOnly === true && STOCK_TASKS.has(task);
    if (!dataOnly && !providerOrder().length) return res.status(503).json({ error: "현재 AI 분석을 사용할 수 없습니다.", aiUnavailable: true });
    const FAST_TASK = ["translate_news","news_summary","news_sentiment","market_summary","watch_brief","news_explain"].includes(task);
    const isPremium = false; // 2026-12-22 수익화 합법화: AI·투자 정보는 유료 여부와 관계없이 모두에게 같게(이용자에게서 투자 조언의 대가를 받지 않음) — 같은 내용·같은 한도
    // 종목 분석의 공용 캐시는 무료 횟수 검사보다 먼저 확인: 오늘 이미 만들어진 분석은 비용이 0이라 횟수를 쓰지 않음
    // (같은 날(뉴욕 기준) 같은 종목은 모두에게 같은 결과. 요청 속도 제한은 위 rateLimited가 계속 적용)
    const stockSym = STOCK_TASKS.has(task) ? String((context && context.ticker) || "").toUpperCase().trim() : "";
    let skey = null;
    if (/^[A-Z0-9.]{1,6}$/.test(stockSym)) {
      skey = "ai4:" + task + ":" + lang + ":" + (isPremium ? "p" : "f") + ":" + stockSym + ":" + etDate();
      const hit = await sharedGet(skey), cp = +(context && context.price), hp = hit && hit._meta ? +hit._meta.price : 0;
      // 분석 뒤 가격이 3% 넘게 움직였으면 새로 분석. 앱이 보낸 가격은 '확인 신호'로만 쓰고 판단은 서버 시세로(가짜 가격으로 재생성 유도 방지)
      let stale = false;
      if (hit && cp > 0 && hp > 0 && Math.abs(cp / hp - 1) > 0.03) { const sp = await caller.run(ip, () => quotePrice(stockSym)); stale = !!(sp && Math.abs(sp / hp - 1) > 0.03); }
      if (hit && !stale) return res.status(200).json({ ...hit, _meta: { ...(hit._meta || {}), cached: true } });
    }
    // 무료 횟수를 다 쓴 앱은 cacheOnly로 요청함: 저장된 분석이 없으면 새로 만들지 않고 알려 줌(횟수도 쓰지 않음)
    if (STOCK_TASKS.has(task) && body && body.cacheOnly === true) return res.status(200).json({ aiUnavailable: true, cacheMiss: true });
    // 화면의 '무료 5회'는 분석 횟수라서, 한 분석이 요약·리스크로 나눠 와도 같은 종목이면 하루 1회로 셈
    const _unit = /^[A-Z0-9.]{1,6}$/.test(stockSym) ? (task === "stock_deep" ? "d:" : "a:") + stockSym : null;
    const _q = dataOnly ? { ok: true } : await quotaCheck(ip, isPremium, _tokenSub(body && body.proToken), task, lang, _unit);
    if (!_q.ok) return res.status(429).json({ error: _q.msg, aiUnavailable: true, limited: true });
    if (_q.used) { // 이 뒤로 답을 못 주는 모든 경우(AI 실패·공시 원문 못 받음 등)에 횟수를 돌려주고 알림
      const send = res.json.bind(res), en = lang === "en";
      res.json = async (o) => {
        if (!o || !o.aiUnavailable) { await quotaUsed(_q.used); return send(o); }
        const back = await quotaBack(_q.used); if (!back || typeof o.error !== "string") return send(o);
        return send({ ...o, refunded: true, error: en ? (/[가-힣]/.test(o.error) ? EN_ERR[o.error] || EN_ERR[ERR_DOWN] : o.error).replace(/[^.!?]$/, "$&.") + " This did not use up a free analysis." : o.error + " 무료 횟수는 차감되지 않았어요." });
      };
    }
    const depth = isPremium ? "심층적으로 (기업 개요·성장성·경쟁 환경 포함)" : "간결하게 (핵심만)";
    // 종목 분석: 서버가 직접 모은 데이터로만 분석.
    // 서버 데이터를 못 모으면 앱이 보낸 값으로 분석하되 공용 캐시에는 넣지 않음(사용자 입력이 다른 사람 화면에 퍼지지 않게)
    let base = null, asOf = null, ind = null, srcList = null;
    if (STOCK_TASKS.has(task)) {
      if (skey) {
        const sf = await caller.run(ip, () => stockFacts(stockSym, task === "stock_deep")); // 새로 묻는 양을 사람별로 셈(_fin_core.js)
        if (sf) {
          base = sf.facts; asOf = sf.asOf; if (sf.partial) skey = null; // 재무·뉴스를 덜 받고 만든 답은 다른 사람과 나누지 않음
          srcList = lang === "en" ? ["Finnhub quote", "Finnhub financial metrics"] : ["Finnhub 시세", "Finnhub 재무지표"];
          if (sf.analysts) srcList.push(lang === "en" ? "Finnhub analyst ratings" : "Finnhub 애널리스트 의견");
          if (task === "stock_deep") srcList.push(lang === "en" ? "Finnhub company news (7 days)" : "Finnhub 기업 뉴스(최근 7일)");
        } else skey = null;
      }
      if (!base) { base = factsFromClient(context); srcList = [lang === "en" ? "Quote & metrics shown in the app" : "앱 화면의 시세·재무 데이터"]; }
      ind = indicators(base, lang === "en");
      if (dataOnly) return res.status(200).json({ indicators: ind, _meta: { asOf: asOf || null, sources: srcList } });
    }
    // 소수점 긴 숫자(3.4055, 2.4298635)를 AI가 그대로 옮겨 적지 않도록 반올림: 1 이상은 소수 둘째 자리, 1 미만은 유효숫자 3자리(배당률 등 보존), 정수(시각 등)는 그대로
    const _rn = (k, v) => (typeof v === "number" && isFinite(v) && !Number.isInteger(v)) ? (Math.abs(v) >= 1 ? Math.round(v * 100) / 100 : +v.toPrecision(3)) : v;
    const ctxStr = JSON.stringify(base || context || {}, _rn).slice(0, 4500);
    const indStr = ind ? JSON.stringify(ind.items.map((x) => ({ 지표: x.label, 값: x.value, 판정: x.tone > 0 ? "우호" : x.tone < 0 ? "부담" : "중립" }))) : "";

    // 캐시(챗 제외) — 비싼 작업(공시 원문 fetch 등) 전에 먼저 확인
    const ckey = (task !== "chat" && !skey) ? (task + "|" + lang + "|" + (isPremium ? 1 : 0) + "|" + ctxStr) : null;
    if (ckey) { const hit = cacheGet(ckey); if (hit) return res.status(200).json(hit); }

    let prompt, maxTokens = isPremium ? 1400 : 800, wantJson = true;
    if (task === "summary") {
      prompt = `다음은 미국 주식/ETF의 실제 데이터와, 이 데이터로 공개된 규칙에 따라 계산한 지표입니다. 이 자료만 근거로 ${depth} 설명하세요.
데이터: ${ctxStr}
지표: ${indStr}
${TRUST_RULES.ko}
ONLY raw JSON, 한국어:
{"summary":"${isPremium ? "4~6문장 심층 요약" : "2문장 요약"}","bullPoints":["긍정 요인1","긍정 요인2","긍정 요인3"],"bearPoints":["부담 요인1","부담 요인2","부담 요인3"]${isPremium ? ',"overview":"기업/ETF 개요 2문장","growth":"성장성 평가 1~2문장"' : ""}}`;
    } else if (task === "risk") {
      prompt = `다음 실제 데이터와 규칙 기반 지표로 리스크를 ${depth} 설명하세요.
데이터: ${ctxStr}
지표: ${indStr}
${TRUST_RULES.ko}
ONLY raw JSON, 한국어:
{"shortTermVolatility":"단기 변동성 1문장","currentRisks":["위험1","위험2"${isPremium ? ',"위험3"' : ""}],"growthPotential":"성장 가능성 1문장","longTermOutlook":"장기 전망 1문장"}`;
    } else if (task === "scenario") {
      prompt = `다음 실제 데이터와 규칙 기반 지표로 앞으로의 시나리오 3가지를 제시하세요. 각 시나리오는 '어떤 조건이면 어떻게 될 수 있는지' 형태로 쓰고, 가격 목표·확률 수치는 쓰지 마세요.
데이터: ${ctxStr}
지표: ${indStr}
${TRUST_RULES.ko}
ONLY raw JSON, 한국어: {"bull":"강세 시나리오 ${isPremium ? "2문장" : "1문장"}","neutral":"중립 ${isPremium ? "2문장" : "1문장"}","bear":"약세 ${isPremium ? "2문장" : "1문장"}"}`;
    } else if (task === "news_summary") {
      prompt = `뉴스 제목 목록을 ${depth} 요약하고 각 영향을 분류하세요.
뉴스: ${ctxStr}
ONLY raw JSON, 한국어: {"summary":"전체 요약","items":[{"title":"제목(원문 유지)","impact":"positive|neutral|negative"}]}`;
      maxTokens = 1000;
    } else if (task === "news_explain") {
      prompt = `다음은 미국·글로벌 뉴스 헤드라인 하나와 관련 티커입니다. 제목만 근거로 이 뉴스가 무엇에 관한 것인지 배경과 의미를 한국어로 정리하세요. 제목에 없는 구체 수치·사실은 지어내지 말고 일반적 맥락과 '왜 중요한지' 위주로. 투자 권유·단정 금지.
데이터: ${ctxStr}
ONLY raw JSON, 한국어: {"summary":"이 뉴스의 배경·핵심 2~3문장","points":["핵심 포인트1","핵심 포인트2"],"impact":"시장·업종·관련 종목 관점의 의미 1문장(중립)"}`;
      maxTokens = 700;
    } else if (task === "news_sentiment") {
      prompt = `다음 뉴스 제목 목록을 감성 분석하세요. 각 제목의 감성과 주가 영향도를 분류하고, 전체 감성과 핵심 키워드를 뽑으세요.
뉴스(JSON): ${ctxStr}
반드시 입력과 동일한 개수·순서로, ONLY raw JSON, 한국어: {"overall":"전체 감성 한줄 요약","sentiment":"positive|neutral|negative","score":<-100~100>,"keywords":["키워드1","키워드2","키워드3","키워드4","키워드5"],"items":[{"sentiment":"positive|neutral|negative","impact":"high|medium|low"}]}`;
      maxTokens = 1200;
    } else if (task === "stock_deep") {
      prompt = `다음은 미국 주식의 실제 시세·재무지표·최근 뉴스 제목과 규칙 기반 지표입니다. 이 자료만 근거로 심층 분석하세요. 경쟁사는 업계 상식 범위에서 '이름'만 언급하고 경쟁사의 구체 수치는 쓰지 마세요.
데이터: ${ctxStr}
지표: ${indStr}
${TRUST_RULES.ko}
ONLY raw JSON, 한국어: {"growth":"성장성 2~3문장","financialHealth":"재무 건전성 1~2문장","competitive":"경쟁 환경·주요 경쟁사(이름) 2~3문장","moat":"해자/차별점 1문장","opportunities":["기회1","기회2"],"threats":["위협1","위협2"],"verdict":"종합 정리 2~3문장(중립, 투자 의견 아님)"}`;
      maxTokens = 1300;
    } else if (task === "portfolio_deep") {
      prompt = `사용자 포트폴리오와 이미 계산된 섹터/국가 비중·분산점수(실데이터)입니다. 개인 맞춤 매매 지시는 금지하고 일반 원칙 기반으로 진단·리밸런싱 아이디어를 제시하세요. 수치 날조 금지.
데이터: ${ctxStr}
ONLY raw JSON, 한국어: {"riskLevel":"낮음|보통|높음","diversification":"분산 수준 평가 1~2문장","concentration":"편중 위험 1~2문장","rebalance":[{"action":"조정 아이디어(일반 원칙)","reason":"근거"}],"overall":"종합 의견 1~2문장"}`;
      maxTokens = 1100;
    } else if (task === "compare") {
      prompt = `다음 여러 종목의 데이터를 비교 분석하세요(Premium 기능). 수치 날조 금지.
데이터: ${ctxStr}
ONLY raw JSON, 한국어: {"verdict":"종합 비교 2~3문장","rows":[{"ticker":"XXX","strength":"강점 1문장","weakness":"약점 1문장"}]}`;
      maxTokens = 1200;
    } else if (task === "portfolio") {
      prompt = `사용자 포트폴리오를 진단하세요(개인 맞춤 매매 지시 금지, 일반 원칙만).
포트폴리오: ${ctxStr}
ONLY raw JSON, 한국어: {"concentration":"섹터 편중 1문장","diversification":"분산 수준 1문장","riskLevel":"낮음|보통|높음","advice":"일반적 개선 의견 ${isPremium ? "2~3문장" : "1문장"}"}`;
    } else if (task === "order_assist") {
      prompt = `다음은 미국 주식의 실시간 데이터입니다. 이 데이터만 근거로 매매 '참고' 정보를 제시하세요. 투자권유·단정·목표가 제시 금지, 수치 날조 금지.
데이터: ${ctxStr}
ONLY raw JSON, 한국어: {"valuation":"현재가 밸류에이션 한줄(데이터 근거, 예: 일중 고점 부근/저점 부근)","volatility":"예상 변동성 한줄","suggestStop":"손절 참고선 한줄(예: -5% 부근, 근거)","suggestTake":"익절 참고선 한줄(예: +10% 부근, 근거)","opinion":"중립적 관찰 1~2문장","risk":"낮음|중간|높음"}`;
      maxTokens = 600;
    } else if (task === "market_summary") {
      prompt = `다음은 현재 미국 시장의 실시간 데이터(지수·환율·크립토·금리·원자재)입니다. 이 수치만 근거로 오늘 시장을 3문장으로 요약하세요. 수치를 지어내지 마세요.
데이터: ${ctxStr}
ONLY raw JSON, 한국어: {"summary":"3문장 시장 요약"}`;
      maxTokens = 400;
    } else if (task === "watch_brief") {
      prompt = `당신은 서학개미(미국주식에 투자하는 한국인)를 위한 아침 비서입니다. 아래는 사용자의 관심종목 데이터입니다.
- holdings: 관심종목별 현재가와 간밤 등락률(%). 미국장이 밤사이 열렸으므로 이 등락은 '밤사이 움직임'입니다.
- news: 관련 뉴스 제목(있을 때만, 움직임의 '이유'를 추론하는 근거)
- agenda: 오늘 예정된 실적·경제지표 일정(있을 때만)
데이터: ${ctxStr}
규칙: 데이터에 있는 종목·뉴스·일정만 사용. 수치 날조·없는 종목 언급 금지. 특정 종목 매매 지시·목표가 단정 금지. 뉴스가 없으면 why는 등락 흐름만 담백하게 설명. agenda가 비어 있으면 "오늘은 예정된 주요 일정이 없어요"로. 과장 없이 따뜻하고 간결하게, 각 항목 한국어 1문장(45자 내외).
ONLY raw JSON, 한국어: {"tone":"positive|neutral|negative","headline":"밤사이 내 관심종목 전반 흐름 한 줄(등락 근거)","why":"가장 크게 움직인 종목과 그 이유 한 줄","agenda":"오늘 지켜볼 일정 한 줄"}`;
      maxTokens = 550;
    } else if (task === "translate_news") {
      prompt = `다음 뉴스 제목들을 한국어로 번역하세요. 원문이 영어·중국어·일본어·러시아어·독일어·프랑스어·스페인어 등 어떤 언어든 자연스러운 한국어로 옮기고, 이미 한국어인 항목은 그대로 두세요. 회사명·티커·인명·지명 등 고유명사와 숫자·단위는 그대로 두고, 직역투가 아니라 한국 경제뉴스 헤드라인처럼 간결하고 자연스럽게 옮기세요. 과장·의역·추측 금지.
제목 목록(JSON): ${ctxStr}
반드시 입력과 동일한 개수와 순서로, 각 항목은 한국어 한 줄. ONLY raw JSON: {"items":["번역1","번역2"]}`;
      maxTokens = 1500;
    } else if (task === "chat") {
      const history = Array.isArray(body.history) ? body.history.slice(-6).map((m) => (m.role === "user" ? "사용자" : "AI") + ": " + String(m.text || "").slice(0, 300)).join("\n") : "";
      prompt = `당신은 투자 정보 도우미입니다. 참고 데이터와 이전 대화 맥락으로 질문에 답하세요.
규칙: 개인 맞춤 매매 지시 금지, 판단 재료(근거·위험) 제시, 모르면 모른다고, 투자 초보도 이해하기 쉽게.
근거: 오늘 주가가 왜 움직였는지는 참고 데이터의 headlines에 관련 내용이 있을 때만 "뉴스 제목에 따르면"처럼 출처를 붙여 말하고, 없으면 이유가 자료에 없다고 밝히기. 애널리스트·전문가 의견, 수요, 실적, 전망도 참고 데이터에 없으면 사실처럼 쓰지 말기. 가격·등락률 같은 현재 수치는 참고 데이터의 값만 사용. 용어 뜻이나 회사가 하는 일 같은 일반 상식은 설명 가능.
참고 데이터: ${ctxStr}
${history ? "이전 대화:\n" + history + "\n" : ""}질문: ${String(question || "").slice(0, 500)}
${isPremium ? "4~6문장" : "2~3문장"} 한국어. 일반 텍스트.${lang === "en" ? "" : " 처음부터 끝까지 한국어로만 쓰고, 같은 내용을 영어로 다시 쓰지 말기."}`;
      wantJson = false; maxTokens = isPremium ? 900 : 500;
    } else if (task === "earnings_brief") {
      prompt = `다음은 ${(context && context.company) || "한 미국 기업"}의 최근 분기별 EPS 실적(실제 vs 예상, 서프라이즈%)입니다. 이 데이터만 근거로 서학개미(미국주식 투자 한국인)에게 실적 흐름을 한국어로 쉽게 설명하세요. 수치 날조 금지, 투자권유·목표가 단정 금지, 중립적으로.
데이터: ${ctxStr}
ONLY raw JSON, 한국어: {"headline":"최근 실적 흐름 한 줄","detail":"직전 분기 중심 2~3문장(예상 상회/하회와 추세)","impact":"참고 관점 1문장(중립)"}`;
      maxTokens = 500;
    } else if (task === "filing_summary") {
      // SEC 공시 요약(한국어판은 한글로, 영어판은 쉬운 영어로) — 서버가 원문을 직접 가져옴(본문 크기 제한 회피)
      const url = String((context && context.url) || "");
      // SSRF 방지: SEC EDGAR 도메인만 허용
      if (!/^https:\/\/(www\.sec\.gov|data\.sec\.gov|sec\.gov)\//i.test(url)) {
        return res.status(400).json({ error: "SEC 공시 원문(sec.gov) 링크만 요약할 수 있어요.", aiUnavailable: true });
      }
      const ftype = String((context && context.filingType) || "").slice(0, 16);
      const company = String((context && context.company) || "").slice(0, 80);
      let doc = "";
      try {
        const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 12000);
        const rr = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "ASTRO IRON ironastro93@gmail.com", "Accept": "text/html,application/xhtml+xml" } });
        clearTimeout(to);
        if (rr.ok) doc = await rr.text();
      } catch (e) { /* 아래에서 처리 */ }
      if (!doc) return res.status(200).json({ error: "공시 원문을 가져오지 못했어요. 원문 링크를 확인해 주세요.", aiUnavailable: true });
      // 태그·공백 제거 → 평문 → 길이 제한
      const text = String(doc)
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&#\d+;|&[a-z]+;/gi, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 14000);
      if (text.length < 80) return res.status(200).json({ error: "요약할 본문이 충분하지 않아요.", aiUnavailable: true });
      prompt = lang === "en" ? `Summarize this SEC filing in plain US English for a retail investor.
Company: ${company || "(unknown)"} · Filing type: ${ftype || "(unknown)"}
Below is text extracted from the original filing (it may be cut off for length). Use only this text. Do not invent numbers or facts, do not give investment advice or price targets, and stay neutral.
Filing: ${text}
ONLY raw JSON, in English: {"title":"the key point as a one-line title","what":"1-2 sentences on what this filing is, including what this filing type is for","keys":["3-5 key points, one line each, with numbers exactly as in the filing"],"impact":"one neutral sentence on what it means for investors, without predicting the share price"}` : `당신은 서학개미(미국주식 투자 한국인)를 위해 영문 SEC 공시를 한국어로 쉽게 요약합니다.
회사: ${company || "(미상)"} · 공시유형: ${ftype || "(미상)"}
아래는 공시 원문에서 추출한 텍스트입니다(길이 제한으로 일부만 포함될 수 있음). 이 내용만 근거로 요약하세요. 원문에 없는 수치·사실 날조 금지, 투자 권유·목표가 단정 금지, 과장 없이 중립적으로.
원문: ${text}
ONLY raw JSON, 한국어: {"title":"공시 핵심을 한 줄 제목으로","what":"이 공시가 무엇인지 1~2문장(공시유형이 어떤 서류인지 설명 포함)","keys":["핵심 내용 3~5개, 각 한 줄(수치는 원문 그대로)"],"impact":"투자자 관점에서의 의미 1문장(중립, 주가 방향 단정 금지)"}`;
      maxTokens = isPremium ? 1000 : 700;
    } else {
      return res.status(400).json({ error: "지원하지 않는 AI 작업입니다." });
    }

    if (lang === "en") {
      prompt += "\n\nLANGUAGE OVERRIDE: The reader is an American retail investor. Ignore every instruction above to write in Korean: write every text value in clear, natural US English. Keep the exact JSON keys and format required above. Prices in USD; do not mention KRW or Korea unless the data does.";
    }

    let wasCut = false;
    const CUT_MSG = lang === "en" ? "The answer was cut off. Please try again shortly." : "답변이 중간에 끊겼어요. 잠시 뒤 다시 시도해 주세요.";
    const t0 = Date.now(); await recentGood();
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const until = t0 + (_recent.down ? NV_DOWN : attempt > 1 ? NV_TOTAL : NV_BUDGET);
        if (until - Date.now() < 3000) throw { msg: "시간 상한", code: 504 };
        const { text, provider, model, cut } = await callModel(prompt, attempt > 1 && wasCut ? maxTokens * 2 : maxTokens, FAST_TASK, until);
        logCost(task, maxTokens).catch(() => {});
        // 한도에 걸려 끊긴 답: 종목 분석은 한도를 늘려 한 번 더, 그래도 끊기면 반쪽 분석을 보여 주거나 저장하지 않음
        if (cut && STOCK_TASKS.has(task)) { wasCut = true; throw { msg: CUT_MSG, code: 0, cut: true }; }
        if (!wantJson) { const ans = oneLang(cut ? trimCut(text) : String(text || "").trim(), lang); if (!ans) { wasCut = true; throw { msg: CUT_MSG, code: 0, cut: true }; } const out = { answer: ans, provider, _meta: { provider, model, modelName: prettyModel(model), generatedAt: Date.now() } }; await logRun(task, t0, model); return res.status(200).json(out); }
        const parsed = parseJson(String(text || ""));
        if (!parsed) { if (attempt < 2) continue; await logRun(task, t0, model, { why: "format" }); return res.status(502).json({ error: "AI 응답을 읽지 못했어요.", aiUnavailable: true }); }
        if (STOCK_TASKS.has(task)) { delete parsed.signal; delete parsed.score; delete parsed.aiScore; }
        // 답변 속 숫자 대조: 입력 데이터로 확인되지 않는 숫자가 든 문장·항목은 제외하고 개수를 알림
        const check = CHECK_TASKS.has(task) ? checkNumbers(parsed, base || context || {}, ind ? ind.rules : null) : null;
        // 대조 후 내용이 거의 다 빠졌으면 한 번 다시 생성, 그래도 비면 공용 캐시에 넣지 않음
        const gutted = !!(check && check.removed > 0 && STOCK_TASKS.has(task) && ((task === "summary" && !parsed.summary) || Object.keys(parsed).every((k) => k.charAt(0) === "_" || (Array.isArray(parsed[k]) ? !parsed[k].length : !parsed[k]))));
        if (gutted && attempt < 2) throw { msg: "숫자 대조 후 내용 없음", code: 0 };
        if (task === "summary" && ind) parsed.indicators = ind;
        parsed._provider = provider;
        parsed._meta = { provider, model, modelName: prettyModel(model), generatedAt: Date.now(), asOf: asOf || null, price: base && base.price != null ? base.price : null, sources: srcList || undefined, check: check || undefined, shared: !!(skey && SHARED) };
        if (skey && !gutted) await sharedSet(skey, parsed, 26 * 3600);
        else if (ckey) cacheSet(ckey, parsed);
        await logRun(task, t0, model, gutted ? { why: "empty" } : null);
        return res.status(200).json(parsed);
      } catch (e) {
        logErr(task, (e && (e.msg || e.message)) || e).catch(() => {});
        if (attempt >= 2 || e.code === 429 || e.code === 504) { await logRun(task, t0, undefined, e || {}); return res.status(200).json({ error: userErr(e), aiUnavailable: true }); }
      }
    }
    return res.status(200).json({ error: "AI 오류.", aiUnavailable: true });
  } catch (e) {
    console.error("[ai] handler 예외", String(e && e.message || e));
    return res.status(200).json({ error: "AI 처리 중 오류가 발생했어요.", aiUnavailable: true });
  }
}
