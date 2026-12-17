// ASTRO IRON — 공용 요청 횟수 제한
// Upstash(REST)가 설정돼 있으면 서버 전체가 같은 카운터를 쓰고, 없거나 장애면 인스턴스 메모리로 센다(최선 노력).
// 파일 이름이 _로 시작해 Vercel 함수(공개 엔드포인트)로 배포되지 않는다.
const RL_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const RL_TOK = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const mem = new Map();
const MEM_MAX = 5000;

export function clientIp(req) {
  const h = (req && req.headers) || {};
  return String(h["x-forwarded-for"] || "").split(",")[0].trim() || String(h["x-real-ip"] || "") || "?";
}

// 메모리 카운터: windowSec가 지나면 0부터 다시 센다. 반환값 = 이번 요청을 더한 누적값
export function memIncr(key, windowSec, by = 1) {
  const now = Date.now();
  let e = mem.get(key);
  if (!e || now >= e.reset) e = { n: 0, reset: now + windowSec * 1000 };
  e.n += by;
  mem.delete(key); mem.set(key, e);
  if (mem.size > MEM_MAX) {
    for (const [k, v] of mem) if (now >= v.reset) mem.delete(k);
    while (mem.size > MEM_MAX) mem.delete(mem.keys().next().value);
  }
  return e.n;
}

async function redis(cmd) {
  const r = await fetch(RL_URL, { method: "POST", headers: { Authorization: "Bearer " + RL_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error("upstash " + r.status);
  return (await r.json()).result;
}

// key 기준으로 windowSec 동안 limit까지 허용. by = 이번 요청이 쓰는 양(글자 수 등). true면 허용
// Upstash 키에는 시간 구간 번호를 붙여, 만료 설정이 실패해도 다음 구간에는 새 카운터를 쓴다(영구 차단 방지)
export async function allow(key, limit, windowSec, by = 1) {
  by = Math.max(1, Math.floor(by) || 1);
  if (RL_URL && RL_TOK) {
    try {
      const k = "rl:" + key + ":" + Math.floor(Date.now() / 1000 / windowSec);
      const n = await redis(["INCRBY", k, by]);
      if (n === by) { try { await redis(["EXPIRE", k, windowSec * 2]); } catch (e) {} }
      return n <= limit;
    } catch (e) { /* 저장소 장애 → 메모리로 */ }
  }
  return memIncr(key, windowSec, by) <= limit;
}
