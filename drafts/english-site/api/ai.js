// ASTRO IRON — AI 해석 서버 (Provider 패턴: NVIDIA 우선 · Anthropic 폴백)
// 원칙: AI는 데이터 "해석"만. AI가 실패해도 앱은 죽지 않는다.
// 환경변수(.env / Vercel):
//   NVIDIA_API_KEY   (기본 AI 엔진 · 권장)
//   NVIDIA_MODEL     (선택, 기본 meta/llama-3.3-70b-instruct)
//   ANTHROPIC_API_KEY(폴백 AI 엔진)
//   ANTHROPIC_MODEL  (선택)
//   AI_PROVIDER_ORDER(선택, 예: "nvidia,anthropic" — 우선순위 재정의)
// 어떤 키도 코드에 하드코딩하지 않는다.

import { verifyToken } from "./redeem.js";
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
const NV_DEFAULT_MODELS = [
  "meta/llama-4-maverick-17b-128e-instruct",
  "meta/llama-4-scout-17b-16e-instruct",
  "nvidia/llama-3.3-nemotron-super-49b-v1",
  "meta/llama-3.1-8b-instruct",
  "meta/llama-3.1-70b-instruct",
  "meta/llama-3.3-70b-instruct",
];
const NV_ENV_MODELS = String(process.env.NVIDIA_MODEL || "").split(",").map((s) => s.trim()).filter(Boolean);
const NV_MODELS = NV_ENV_MODELS.length ? NV_ENV_MODELS : NV_DEFAULT_MODELS;
let goodNvModel = null;                 // 검증된 살아있는 모델(캐시)
const deadNvModels = new Set();         // EOL/미존재로 확인된 모델
// 발견(listModels)이 실패할 때만 쓰는 정적 폴백. 비용 최소화를 위해 haiku 우선.
const STATIC_FALLBACK = [
  "claude-haiku-4-5-20251001", "claude-haiku-4-5",
  "claude-sonnet-4-5-20250929", "claude-sonnet-4-5",
  "claude-sonnet-4-20250514", "claude-3-5-haiku-20241022",
];
let goodModel = null;
let discovered = null;
let lastProvider = null;
const TIMEOUT = 45000;
const NV_TIMEOUT = 8000; // NVIDIA는 빨리 폴백하도록 짧게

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
const Q_URL = process.env.UPSTASH_REDIS_REST_URL || "";
const Q_TOK = process.env.UPSTASH_REDIS_REST_TOKEN || "";
const FREE_DAILY = +(process.env.FREE_AI_DAILY || 5);    // 무료: 하루 N회(서버 검증)
const PRO_DAILY  = +(process.env.PRO_AI_DAILY  || 120);  // Premium 공정사용 소프트캡
const AI_BURST   = +(process.env.AI_BURST || 12);        // 10초당 최대 요청(버스트/중복/동시 폭주 방지)
// 사용자가 '분석'으로 소비하는 작업만 일일 한도에 집계(번역·시세요약 등 배경 작업은 제외)
const COUNTED = new Set(["summary","risk","scenario","stock_deep","portfolio_deep","compare","recommend","chat","portfolio","order_assist","board_qa","filing_summary"]);
async function uq(cmd) {
  const r = await fetch(Q_URL, { method: "POST", headers: { Authorization: "Bearer " + Q_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error("upstash " + r.status);
  return (await r.json()).result;
}
async function incrWithTtl(key, ttl) { const n = await uq(["INCR", key]); if (n === 1) { try { await uq(["EXPIRE", key, ttl]); } catch (e) {} } return n; }
function dayStr() { return new Date().toISOString().slice(0, 10).replace(/-/g, ""); }
// 반환: {ok:true} 또는 {ok:false, msg}
export async function quotaCheck(ip, isPremium, sub, task) {
  if (!Q_URL || !Q_TOK) return { ok: true };          // 미설정 → 통과(fail-open)
  try {
    const b = await incrWithTtl("q:b:" + ip, 10);       // 버스트: 10초 창
    if (b > AI_BURST) return { ok: false, msg: "Too many requests. Please try again shortly." };
    if (!COUNTED.has(task)) return { ok: true };        // 배경 작업은 일일 집계 제외(버스트만 적용)
    const day = dayStr();
    if (isPremium) {
      const n = await incrWithTtl("q:p:" + (sub || ip) + ":" + day, 172800);
      if (n > PRO_DAILY) return { ok: false, msg: "High usage today — briefly limited (fair-use policy). Please try again shortly." };
    } else {
      const n = await incrWithTtl("q:f:" + ip + ":" + day, 172800);
      if (n > FREE_DAILY) return { ok: false, msg: "You have used all " + FREE_DAILY + " free AI analyses today. Come back tomorrow or go unlimited with Premium." };
    }
    return { ok: true };
  } catch (e) { return { ok: true }; }                  // 저장소 장애 시 서비스는 계속(통과)
}
async function logCost(task, tokens) { if (!Q_URL || !Q_TOK) return; try { const mo = dayStr().slice(0, 6); await uq(["INCRBY", "cost:tok:" + mo, tokens | 0]); await uq(["INCR", "cost:n:" + mo]); } catch (e) {} }
async function logErr(task, msg) { if (!Q_URL || !Q_TOK) return; try { await uq(["LPUSH", "ai:err", JSON.stringify({ t: Date.now(), task, msg: String(msg).slice(0, 180) })]); await uq(["LTRIM", "ai:err", 0, 199]); } catch (e) {} }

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

// ── Anthropic 모델 탐색 ──
async function listModels() {
  if (discovered) return discovered;
  try {
    const r = await fetch("https://api.anthropic.com/v1/models?limit=100", {
      headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01" },
    });
    if (!r.ok) { console.error("[ai] /v1/models", r.status); return []; }
    const j = await r.json();
    discovered = (j.data || []).map((m) => m.id);
    return discovered;
  } catch (e) { console.error("[ai] /v1/models exception", String(e.message || e)); return []; }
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
async function anthropicOne(model, prompt, maxTokens) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] }),
    });
    const raw = await r.text();
    let data = {}; try { data = JSON.parse(raw); } catch { /* non-JSON */ }
    if (r.ok) return { ok: true, text: (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n") };
    const msg = data?.error?.message || raw.slice(0, 200) || `HTTP ${r.status}`;
    const isModelErr = r.status === 404 || (r.status === 400 && /model/i.test(msg));
    console.error("[ai] Anthropic", r.status, "model=" + model, "→", msg.slice(0, 180));
    return { ok: false, status: r.status, msg, isModelErr };
  } catch (e) {
    if (e.name === "AbortError") return { ok: false, status: 504, msg: "AI response timed out", isModelErr: false };
    return { ok: false, status: 500, msg: String(e.message || e), isModelErr: false };
  } finally { clearTimeout(timer); }
}
// Provider: Anthropic (모델 자동탐색 포함) → 성공 시 text, 실패 시 throw {code,msg}
async function anthropicProvider(prompt, maxTokens) {
  const order = await modelOrder();
  if (!order.length) throw { code: 502, msg: "No usable model found for this Anthropic key." };
  let last = { msg: "AI error", status: 502 };
  for (const m of order) {
    const r = await anthropicOne(m, prompt, maxTokens);
    if (r.ok) { goodModel = m; return r.text; }
    last = r;
    if (!r.isModelErr) break; // 크레딧/키/네트워크 문제면 다른 모델도 무의미
  }
  throw { code: last.status === 429 ? 429 : 502, msg: last.msg };
}
// 단일 모델 호출 → 성공 시 text, 실패 시 throw {code,msg,model,gone}
async function nvidiaCall(model, prompt, maxTokens) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NV_TIMEOUT);
  try {
    const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + NVIDIA_KEY },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: maxTokens, temperature: 0.3 }),
    });
    const raw = await r.text();
    let d = {}; try { d = JSON.parse(raw); } catch { /* non-JSON */ }
    if (!r.ok) {
      const msg = d?.detail || d?.error?.message || raw.slice(0, 180) || ("NVIDIA error " + r.status);
      // 모델이 사라졌거나(EOL 410 / 없음 404 / 잘못된 모델 400·422) → 다음 후보로 넘어가도록 gone 표시
      const gone = r.status === 404 || r.status === 410 || r.status === 400 || r.status === 422 || /end of life|no longer available|not.*found|unknown model|does not exist/i.test(msg);
      throw { code: r.status === 429 ? 429 : 502, msg, model, gone };
    }
    return (d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || "";
  } catch (e) {
    if (e && e.name === "AbortError") throw { code: 504, msg: "NVIDIA response timed out", model, gone: false };
    if (e && e.code) throw e;
    throw { code: 502, msg: String(e && e.message || e), model, gone: false };
  } finally { clearTimeout(timer); }
}
// NVIDIA 라이브 카탈로그 자동탐색 — EOL 자가치유(무료 유지). OpenAI 호환 GET /v1/models
let nvDiscovered = null;
async function listNvidiaModels() {
  if (nvDiscovered) return nvDiscovered;
  try {
    const r = await fetch("https://integrate.api.nvidia.com/v1/models", { headers: { "Authorization": "Bearer " + NVIDIA_KEY } });
    if (!r.ok) { nvDiscovered = []; return nvDiscovered; }
    const j = await r.json();
    nvDiscovered = ((j && (j.data || j.models)) || []).map((m) => m && (m.id || m.name)).filter(Boolean);
  } catch (e) { nvDiscovered = []; }
  return nvDiscovered;
}
function rankNvModels(ids) {
  // 채팅/instruct 계열만, 빠른(작은) 모델 우선. 임베딩·가드·비전 등 제외
  const chat = (ids || []).filter((id) => /instruct|nemotron|llama|qwen|deepseek|mixtral|mistral|gemma|phi/i.test(id) && !/guard|embed|reward|rerank|vision|-vl|ocr|safety|paraphrase|retriev|diffusion|image|imagen|flux|sdxl|sana|stable|clip|siglip|whisper|parakeet|canary|\btts\b|audio|speech|depth|canvas|riva|cosmos|video/i.test(id));
  const small = chat.filter((id) => /(mini|nano|small|4b|7b|8b|9b|12b|17b|22b|27b)/i.test(id));
  const rest = chat.filter((id) => !small.includes(id));
  return [...small, ...rest];
}
// Provider: NVIDIA NIM — 라이브 카탈로그 탐색 + 후보 순차 시도(EOL/없음이면 다음), 성공 모델 캐시
async function nvidiaProvider(prompt, maxTokens) {
  let disc = [];
  try { disc = rankNvModels(await listNvidiaModels()); } catch (e) {}
  const seen = new Set();
  const uniq = [goodNvModel, ...NV_ENV_MODELS, ...disc, ...NV_DEFAULT_MODELS].filter((m) => m && !seen.has(m) && seen.add(m));
  const alive = uniq.filter((m) => !deadNvModels.has(m));
  const list = (alive.length ? alive : uniq).slice(0, 6); // 시도 상한(콜드스타트 지연 방지)
  let last = { code: 502, msg: "No available NVIDIA model" };
  for (const model of list) {
    try {
      const text = await nvidiaCall(model, prompt, maxTokens);
      if (goodNvModel !== model) { goodNvModel = model; console.error("[ai] NVIDIA 모델 선택:", model); }
      return text;
    } catch (e) {
      last = { code: e.code || 502, msg: e.msg || String(e) };
      if (e && e.gone) { deadNvModels.add(model); if (goodNvModel === model) goodNvModel = null; console.error("[ai] NVIDIA 모델 사용 불가(스킵):", model, String(e.msg).slice(0, 90)); }
      else { console.error("[ai] NVIDIA", e.code, model, String(e.msg).slice(0, 120)); if (e.code === 429) break; }
    }
  }
  throw last;
}

// NVIDIA 상태 진단(무료 키/모델 점검용) — GET /api/ai?diag=1
async function nvidiaProbe() {
  if (!NVIDIA_KEY) return { ok: false, msg: "NVIDIA_API_KEY not set" };
  const candidates = []; let chosen = null;
  const _seen = new Set();
  const probeList = [...rankNvModels(await listNvidiaModels()), ...NV_MODELS].filter((m) => m && !_seen.has(m) && _seen.add(m)).slice(0, 6);
  for (const m of probeList) {
    try { const t = await nvidiaCall(m, "Reply with the single word: OK", 5); candidates.push({ model: m, ok: true, sample: String(t).slice(0, 30) }); if (!chosen) chosen = m; }
    catch (e) { candidates.push({ model: m, ok: false, code: e && e.code, gone: !!(e && e.gone), msg: String((e && e.msg) || e).slice(0, 120) }); }
  }
  if (chosen) goodNvModel = chosen;
  return { ok: !!chosen, chosen, candidates };
}

// ── Provider 레지스트리(확장 지점: openai/gemini 등 여기에 추가) ──
const PROVIDERS = {
  nvidia: { available: () => !!NVIDIA_KEY, call: nvidiaProvider },
  anthropic: { available: () => !!KEY, call: anthropicProvider },
};
function providerOrder() {
  const envOrder = (process.env.AI_PROVIDER_ORDER || "").split(",").map((s) => s.trim()).filter(Boolean);
  const base = envOrder.length ? envOrder : ["anthropic", "nvidia"]; // 기본: Anthropic(haiku) 우선 — 빠르고 안정, NVIDIA는 폴백
  return base.filter((n) => PROVIDERS[n] && PROVIDERS[n].available());
}
// 우선 Provider부터 시도 → 실패하면 다음 Provider로 자동 폴백
async function callModel(prompt, maxTokens, fast) {
  let order = providerOrder();
  // 번역·뉴스 등 지연 민감 작업은 Anthropic(haiku) 먼저 → NVIDIA 콜드스타트 지연 회피(빠름)
  if (fast && order.indexOf("anthropic") !== -1) order = ["anthropic", ...order.filter((n) => n !== "anthropic")];
  if (!order.length) throw { code: 503, msg: "No AI key configured." };
  let last = { code: 502, msg: "AI error" };
  for (const name of order) {
    try {
      const text = await PROVIDERS[name].call(prompt, maxTokens);
      lastProvider = name;
      return text;
    } catch (e) {
      last = { code: e.code || 502, msg: e.msg || String(e) };
      console.error("[ai] provider '" + name + "' 실패 → 폴백 시도", last.code, String(last.msg).slice(0, 140));
    }
  }
  throw last;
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

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const order = providerOrder();
      const wantDiag = !!(req.query && (req.query.diag || req.query.test)) || (typeof req.url === "string" && /[?&](diag|test)=/.test(req.url));
      return res.status(200).json({
        ok: true, providerOrder: order, primary: order[0] || null, activeProvider: lastProvider,
        nvidia: !!NVIDIA_KEY, anthropic: !!KEY, nvidiaModel: NVIDIA_KEY ? (goodNvModel || NV_MODELS[0]) : null, nvidiaCandidates: NVIDIA_KEY ? NV_MODELS : [],
        nvidiaTest: wantDiag ? await nvidiaProbe() : undefined,
        nvidiaDiscovered: (wantDiag && NVIDIA_KEY) ? rankNvModels(await listNvidiaModels()).slice(0, 20) : undefined,
        availableModels: KEY ? await listModels() : [], activeModel: goodModel,
        cacheSize: _cache.size, env: process.env.VERCEL_ENV || "unknown",
      });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "POST only." });
    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.headers["x-real-ip"] || "?";
    if (rateLimited(ip)) return res.status(429).json({ error: "Too many requests. Please try again shortly.", aiUnavailable: true });
    { const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body || ""); if (raw.length > 8000) return res.status(413).json({ error: "Request body too large.", aiUnavailable: true }); }
    if (!providerOrder().length) return res.status(503).json({ error: "AI analysis is currently unavailable. (Admin: set NVIDIA_API_KEY or ANTHROPIC_API_KEY.) Real-time market data continues.", aiUnavailable: true });

    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const { task, context, question, premium } = body || {};
    const FAST_TASK = ["translate_news","news_summary","news_sentiment","market_summary","watch_brief","news_explain","board_qa"].includes(task);
    const isPremium = verifyToken(body && body.proToken) || (!process.env.PRO_SECRET && !!premium);
    const _q = await quotaCheck(ip, isPremium, _tokenSub(body && body.proToken), task);
    if (!_q.ok) return res.status(429).json({ error: _q.msg, aiUnavailable: true, limited: true });
    const ctxStr = JSON.stringify(context || {}).slice(0, 4500);
    const depth = isPremium ? "in depth (company overview, growth, competitive landscape)" : "concisely (key points only)";

    // 캐시(챗 제외) — 비싼 작업(공시 원문 fetch 등) 전에 먼저 확인
    const ckey = task !== "chat" ? (task + "|" + (isPremium ? 1 : 0) + "|" + ctxStr) : null;
    if (ckey) { const hit = cacheGet(ckey); if (hit) return res.status(200).json(hit); }

    let prompt, maxTokens = isPremium ? 1400 : 800, wantJson = true;
    if (task === "summary") {
      prompt = `Here is real financial data for a US stock/ETF. Based only on this data, analyze ${depth}, analyze it. Do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English:
{"signal":"strong_buy|buy|hold|sell|strong_sell","score":<-100~100>,"summary":"${isPremium ? "4-6 sentence in-depth summary" : "2-sentence summary"}","bullPoints":["bull point 1","bull point 2","bull point 3"],"bearPoints":["bear point 1","bear point 2","bear point 3"]${isPremium ? ',"overview":"2-sentence company/ETF overview","growth":"1-2 sentence growth assessment"' : ""}}
signal is a data-based directional indicator, not a buy/sell instruction.`;
    } else if (task === "risk") {
      prompt = `Using this financial data, analyze risk ${depth}. Do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English:
{"shortTermVolatility":"1 sentence on short-term volatility","currentRisks":["risk 1","risk 2"${isPremium ? ',"risk 3"' : ""}],"growthPotential":"1 sentence on growth potential","longTermOutlook":"1 sentence on long-term outlook"}`;
    } else if (task === "scenario") {
      prompt = `Provide 3 investment scenarios from this data. Do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English: {"bull":"bull scenario ${isPremium ? "2 sentences" : "1 sentence"}","neutral":"neutral ${isPremium ? "2 sentences" : "1 sentence"}","bear":"bear ${isPremium ? "2 sentences" : "1 sentence"}"}`;
    } else if (task === "news_summary") {
      prompt = `Summarize the news headlines ${depth} and classify each impact.
News: ${ctxStr}
ONLY raw JSON, in English: {"summary":"overall summary","items":[{"title":"title (keep original)","impact":"positive|neutral|negative"}]}`;
      maxTokens = 1000;
    } else if (task === "news_explain") {
      prompt = `Here is one US/global news headline and its ticker. Based only on the headline, explain in English what the news is about — its background and significance. Do not invent specifics not in the headline; focus on general context and why it matters. No investment advice or definitive claims.
Data: ${ctxStr}
ONLY raw JSON, in English: {"summary":"2-3 sentences on the background and key point","points":["key point 1","key point 2"],"impact":"1 neutral sentence on the market/sector/stock implication"}`;
      maxTokens = 700;
    } else if (task === "board_qa") {
      const qy = String((body && body.question) || "").slice(0, 500);
      prompt = `You are 'IronBot', a US-stock community helper. Answer the user kindly and concisely in English. Focus on US stocks, ETFs, markets, economics and investing terms; if unsure, say so honestly. Do not recommend buying/selling specific stocks or assert price targets — explain the general reasoning and concepts. Point users to the app's top search for real-time quotes and charts. Politely decline profanity, slander, political agitation, illegal or sexual content.
User question: ${qy}
ONLY raw JSON, in English: {"answer":"A natural 3-6 sentence answer in English. If appropriate, end with '* Not investment advice.'"}`;
      maxTokens = 650;
    } else if (task === "news_sentiment") {
      prompt = `Run sentiment analysis on these news headlines. Classify each title's sentiment and price impact, and extract the overall sentiment and key keywords.
News (JSON): ${ctxStr}
Using exactly the same count and order as the input, ONLY raw JSON, in English: {"overall":"one-line overall sentiment summary","sentiment":"positive|neutral|negative","score":<-100~100>,"keywords":["keyword 1","keyword 2","keyword 3","keyword 4","keyword 5"],"items":[{"sentiment":"positive|neutral|negative","impact":"high|medium|low"}]}`;
      maxTokens = 1200;
    } else if (task === "stock_deep") {
      prompt = `Here is a US stock's real-time quote, financials and recent headlines. Analyze in depth using only this data. Mention competitors by name only (common industry knowledge); do not fabricate competitor figures. No investment advice or price targets; do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English: {"aiScore":<0~100>,"growth":"2-3 sentences on growth","financialHealth":"1-2 sentences on financial health","competitive":"2-3 sentences on the competitive landscape and key competitors (names)","moat":"1 sentence on moat/differentiation","opportunities":["opportunity 1","opportunity 2"],"threats":["threat 1","threat 2"],"verdict":"2-3 sentence neutral overall view"}`;
      maxTokens = 1300;
    } else if (task === "portfolio_deep") {
      prompt = `Here is the user's portfolio with already-computed sector/country weights and a diversification score (real data). Do not give personalized trade instructions; provide a diagnosis and rebalancing ideas from general principles. Do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English: {"riskLevel":"Low|Medium|High","diversification":"1-2 sentences on diversification","concentration":"1-2 sentences on concentration risk","rebalance":[{"action":"adjustment idea (general principle)","reason":"rationale"}],"overall":"1-2 sentence overall view"}`;
      maxTokens = 1100;
    } else if (task === "compare") {
      prompt = `Compare these stocks using their data (Premium feature). Do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English: {"verdict":"2-3 sentence overall comparison","rows":[{"ticker":"XXX","strength":"1 sentence on strength","weakness":"1 sentence on weakness"}]}`;
      maxTokens = 1200;
    } else if (task === "portfolio") {
      prompt = `Diagnose the user's portfolio (no personalized trade instructions, general principles only).
Portfolio: ${ctxStr}
ONLY raw JSON, in English: {"concentration":"1 sentence on sector concentration","diversification":"1 sentence on diversification","riskLevel":"Low|Medium|High","advice":"general improvement advice ${isPremium ? "2-3 sentences" : "1 sentence"}"}`;
    } else if (task === "order_assist") {
      prompt = `Here is a US stock's real-time data. Provide 'reference' trading info based only on this data. No investment advice, definitive claims or price targets; do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English: {"valuation":"one line on current valuation (data-based, e.g. near intraday high/low)","volatility":"one line on expected volatility","suggestStop":"one line on a reference stop (e.g. around -5%, with rationale)","suggestTake":"one line on a reference take-profit (e.g. around +10%, with rationale)","opinion":"1-2 sentence neutral observation","risk":"Low|Medium|High"}`;
      maxTokens = 600;
    } else if (task === "market_summary") {
      prompt = `Here is current US market real-time data (indices, FX, crypto, rates, commodities). Summarize today's market in 3 sentences using only these numbers. Do not fabricate numbers.
Data: ${ctxStr}
ONLY raw JSON, in English: {"summary":"3-sentence market summary"}`;
      maxTokens = 400;
    } else if (task === "watch_brief") {
      prompt = `You are a morning assistant for a US-stock investor. Below is the user's watchlist data.
- holdings: each watchlist stock's price and overnight % change. The US market traded overnight, so this is the 'overnight move'.
- news: related headlines (when present; evidence for the 'why' of the move)
- agenda: today's scheduled earnings/economic events (when present)
Data: ${ctxStr}
Rules: use only the stocks/news/events in the data. Do not fabricate numbers or mention stocks that are not present. No trade instructions or price targets. If there is no news, keep why to a plain description of the move. If agenda is empty, use "No major events scheduled today". Warm, concise, no exaggeration — each field one English sentence (~45 chars).
ONLY raw JSON, in English: {"tone":"positive|neutral|negative","headline":"one line on the overnight trend across my watchlist (with reasoning)","why":"one line on the biggest mover and why","agenda":"one line on events to watch today"}`;
      maxTokens = 550;
    } else if (task === "translate_news") {
      prompt = `Translate these news headlines into English. Whatever the source language (English, Chinese, Japanese, Russian, German, French, Spanish, etc.), render into natural English; leave items already in English unchanged. Keep proper nouns (company names, tickers, people, places), numbers and units as-is; render concisely and naturally like a financial news headline, not a literal translation. No exaggeration, paraphrasing or guessing.
Headline list (JSON): ${ctxStr}
Using exactly the same count and order as the input, each item one line in English. ONLY raw JSON: {"items":["translation 1","translation 2"]}`;
      maxTokens = 1500;
    } else if (task === "chat") {
      const history = Array.isArray(body.history) ? body.history.slice(-6).map((m) => (m.role === "user" ? "User" : "AI") + ": " + String(m.text || "").slice(0, 300)).join("\n") : "";
      prompt = `You are an investing-information assistant. Answer using the reference data and prior conversation context.
Rules: no personalized trade instructions; present reasoning and risks; if unknown, say so; keep it easy for beginners.
Reference data: ${ctxStr}
${history ? "Prior conversation:\n" + history + "\n" : ""}Question: ${String(question || "").slice(0, 500)}
${isPremium ? "4-6 sentences" : "2-3 sentences"} in English. Plain text.`;
      wantJson = false; maxTokens = isPremium ? 900 : 500;
    } else if (task === "earnings_brief") {
      prompt = `Here is ${(context && context.company) || "a US company"}'s recent quarterly EPS results (actual vs estimate, surprise %). Based only on this data, explain the earnings trend in plain, simple English. Do not fabricate numbers; no investment advice or price targets; stay neutral.
Data: ${ctxStr}
ONLY raw JSON, in English: {"headline":"one line on the recent earnings trend","detail":"2-3 sentences centered on the latest quarter (beat/miss vs estimate and the trend)","impact":"1 neutral reference sentence"}`;
      maxTokens = 500;
    } else if (task === "filing_summary") {
      // 서학개미가 못 읽는 영문 SEC 공시를 English로 요약 — 서버가 원문을 직접 가져옴(본문 크기 제한 회피)
      const url = String((context && context.url) || "");
      // SSRF 방지: SEC EDGAR 도메인만 허용
      if (!/^https:\/\/(www\.sec\.gov|data\.sec\.gov|sec\.gov)\//i.test(url)) {
        return res.status(400).json({ error: "Only SEC filing (sec.gov) links can be summarized.", aiUnavailable: true });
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
      if (!doc) return res.status(200).json({ error: "Could not fetch the filing. Please check the link.", aiUnavailable: true });
      // 태그·공백 제거 → 평문 → 길이 제한
      const text = String(doc)
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&#\d+;|&[a-z]+;/gi, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 14000);
      if (text.length < 80) return res.status(200).json({ error: "Not enough text to summarize.", aiUnavailable: true });
      prompt = `Summarize this English SEC filing in plain English.
Company: ${company || "(unknown)"} · Filing type: ${ftype || "(unknown)"}
Below is text extracted from the filing (may be partial due to length limits). Summarize using only this content. Do not fabricate figures/facts not in the source; no investment advice or price targets; neutral, no exaggeration.
Source: ${text}
ONLY raw JSON, in English: {"title":"a one-line title capturing the filing's key point","what":"1-2 sentences on what this filing is (including what the filing type is)","keys":["3-5 key points, each one line (keep numbers exactly as in the source)"],"impact":"1 neutral sentence on the investor implication (no price-direction claims)"}`;
      maxTokens = isPremium ? 1000 : 700;
    } else {
      return res.status(400).json({ error: "Unsupported AI task." });
    }

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const text = await callModel(prompt, maxTokens, FAST_TASK);
        logCost(task, maxTokens).catch(() => {});
        if (!wantJson) { const out = { answer: text.trim(), provider: lastProvider }; return res.status(200).json(out); }
        const parsed = parseJson(text);
        if (!parsed) { if (attempt < 2) continue; return res.status(502).json({ error: "Could not read the AI response.", aiUnavailable: true }); }
        parsed._provider = lastProvider;
        if (ckey) cacheSet(ckey, parsed);
        return res.status(200).json(parsed);
      } catch (e) {
        logErr(task, (e && (e.msg || e.message)) || e).catch(() => {});
        if (attempt >= 2 || e.code === 429) return res.status(200).json({ error: e.msg || "AI error.", aiUnavailable: true });
      }
    }
    return res.status(200).json({ error: "AI error.", aiUnavailable: true });
  } catch (e) {
    console.error("[ai] handler exception", String(e && e.message || e));
    return res.status(200).json({ error: "An error occurred during AI processing.", aiUnavailable: true });
  }
}
