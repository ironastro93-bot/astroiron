// ASTRO IRON — 공용 요청 횟수 제한과 관리용 비밀값 확인
import { createHash, timingSafeEqual } from "node:crypto";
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
  const r = await fetch(RL_URL, { method: "POST", headers: { Authorization: "Bearer " + RL_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(1500) });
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

// 로그인 없이 읽는 자료 주소용. 한도의 1/20(free)까지는 이 서버의 메모리로만 세어(저장소 사용량·지연 없음) 보통 이용자는 저장소를 거의 거치지 않는다.
// 요청이 여러 서버로 나뉘면 서버마다 이만큼은 따로 통과하므로 크게 잡지 않는다
// 그보다 많이 부르면 한도의 1/20씩 모아 서버 전체의 카운터에 더하고, 한도를 넘으면 그 시간 구간이 끝날 때까지 저장소에 묻지 않고 거절한다
const reads = new Map(); // key → win: 시간 구간, n: 이 서버가 센 양, sent: 저장소에 알린 양, all: 서버 전체의 합, shut: 한도를 넘음
export async function allowRead(key, limit, windowSec, by = 1, free = limit / 20) {
  const win = Math.floor(Date.now() / 1000 / windowSec);
  let c = reads.get(key); if (!c || c.win !== win) c = { win, n: 0, sent: 0, all: 0, shut: false };
  reads.delete(key); reads.set(key, c); if (reads.size > MEM_MAX) reads.delete(reads.keys().next().value);
  if (c.shut) return false;
  c.n += by;
  if (c.n <= free) return true;
  const add = c.n - c.sent;
  if (RL_URL && RL_TOK && add >= limit / 20) {
    c.sent = c.n; c.all += add; // 저장소의 답을 기다리는 동안 온 요청도 맞게 셈
    try {
      const k = "rl:" + key + ":" + win, all = await redis(["INCRBY", k, add]);
      if (all === add) { try { await redis(["EXPIRE", k, windowSec * 2]); } catch (e) {} }
      c.all = Math.max(c.all, Number(all) || 0);
    } catch (e) { /* 저장소 장애 → 이 서버가 센 양으로 */ }
  }
  if (c.all + c.n - c.sent > limit) c.shut = true;
  return !c.shut;
}

// 정기 작업·점검 주소: Authorization: Bearer <CRON_SECRET>. 비밀값이 설정돼 있지 않으면 항상 거절
export function secretOk(req) {
  const want = process.env.CRON_SECRET || "", got = String((req && req.headers && req.headers.authorization) || "").replace(/^Bearer\s+/i, "");
  const h = (x) => createHash("sha256").update(x).digest(); // 길이가 달라도 같은 시간에 비교
  return !!want && timingSafeEqual(h(got), h(want));
}
