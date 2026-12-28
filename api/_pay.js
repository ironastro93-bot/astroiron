// ASTRO IRON — 결제 확인과 이용권 기록(주소가 없는 모듈: api/pay.js와 api/me.js가 씀)
//   paid:<uid>     지급 기록 {주문 번호: "지급한 시각/일수"}. 이용권이 끝나는 때는 따로 저장하지 않고 이 기록으로 계산함
//                  → 같은 주문을 여러 번 확인해도 한 번만 늘고, 중간에 끊겨도 빠지지 않음. 환불하면 그 주문만 지우면 됨
//   ent:<uid>      예전 방식으로 준 이용권이 끝나는 시각. 있으면 그 뒤로 이어서 셈
//   pend:<uid>     결과를 아직 모르는 결제 {paymentKey: {o: 주문 번호, a: 금액, d: 일수, t: 시각}}. 이용자가 다시 들어오면 이어서 확인
//   order:<주문>   주문한 사람과 그때의 금액·일수 {u, a, d}. 나중에 값을 바꿔도 이미 낸 결제는 그대로. 끝난 주문은 done:<uid>
//   pay:<주문>     승인 기록
import { allow } from "./_ratelimit.js";

const UURL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "", UTOK = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const TOSS_SK = process.env.TOSS_SECRET_KEY || "";
export const AMOUNT = 4900, DAYS = 30, ORDER_KEEP = String(30 * 86400); // 원, 이용 기간(일), 주문 기록을 두는 시간(초)

// Upstash REST: 단일 명령(JSON 배열)을 POST → { result }
export async function upstash(cmd) {
  const r = await fetch(UURL, { method: "POST", headers: { Authorization: "Bearer " + UTOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error("upstash " + r.status);
  return (await r.json()).result;
}

// 이용권이 끝나는 시각(없으면 0). 남은 기간이 있을 때 산 것은 그 뒤에 이어 붙임
export async function readUntil(uid) {
  const [ent, paid] = await Promise.all([upstash(["GET", "ent:" + uid]), upstash(["HVALS", "paid:" + uid])]);
  return (paid || []).map((x) => String(x).split("/").map(Number)).sort((a, b) => a[0] - b[0]).reduce((until, [t, d]) => Math.max(until, t) + (d || DAYS) * 864e5, Number(ent) || 0);
}
export async function grant(uid, order) {
  await upstash(["HSETNX", "paid:" + uid, order, Date.now() + "/" + DAYS]);
  return readUntil(uid);
}

// Toss에 묻기. 답이 없거나 읽지 못하면 status 0
async function toss(path, body, idem) {
  try {
    const r = await fetch("https://api.tosspayments.com/v1/payments/" + path, { method: body ? "POST" : "GET", headers: { Authorization: "Basic " + Buffer.from(TOSS_SK + ":").toString("base64"), ...(body ? { "Content-Type": "application/json", "Idempotency-Key": idem } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(body ? 20000 : 8000) });
    return { status: r.status, j: (await r.json()) || {} };
  } catch { return { status: 0, j: {} }; }
}
// 승인 요청이 거절됐어도 결제가 안 됐다고 할 수 없는 답: 이미 처리됨, 처리하는 중, 일시 오류
const UNSURE = new Set(["ALREADY_PROCESSED_PAYMENT", "ALREADY_PROCESSING_REQUEST", "IDEMPOTENT_REQUEST_PROCESSING", "PROVIDER_ERROR"]);
const refused = (r) => r.status >= 400 && r.status < 500 && ![408, 409, 429].includes(r.status) && !UNSURE.has(r.j.code);
const ENDED = new Set(["ABORTED", "EXPIRED", "CANCELED", "PARTIAL_CANCELED"]);
// 이용자가 풀 수 있는 카드·계좌 문제. Toss의 설명은 이것만 보여 주고, 설정 오류 같은 나머지는 서버 기록에만 남김
const CARD = /^(REJECT_|EXCEED_MAX_|NOT_SUPPORTED_|NOT_AVAILABLE_|NOT_ALLOWED_POINT|RESTRICTED_|CARD_|FDS_|INVALID_(REJECT_CARD|STOPPED_CARD|CARD_|PASSWORD|ACCOUNT))/;

// 결제 하나의 결론: paid 결제됨(이용권 기록까지 마침) · failed 결제되지 않음 · pending 아직 모름
// confirm이면 승인을 요청하고, 그 답만으로 알 수 없으면 결제 상태를 Toss에 직접 물어봄
// order: {id: 주문 번호, a: 금액, d: 일수}
export async function settle(uid, order, paymentKey, { confirm = false, since = Date.now() } = {}) {
  const end = async (o) => { await upstash(["HDEL", "pend:" + uid, paymentKey]).catch(() => {}); return o; };
  let r = confirm ? await toss("confirm", { paymentKey, orderId: order.id, amount: order.a }, paymentKey) : null;
  if (r && refused(r)) {
    const card = CARD.test(r.j.code); if (!card) console.error("[pay] Toss", r.status, r.j.code);
    return end({ failed: true, error: card ? r.j.message : "" });
  }
  if (!r || r.status !== 200 || !r.j.status) {
    r = await toss(encodeURIComponent(paymentKey));
    if (r.status === 404 && Date.now() - since > 3600e3) return end({ failed: true });
    if (r.status !== 200) return { pending: true };
  }
  const p = r.j;
  if (p.status === "DONE" && p.orderId === order.id && p.totalAmount === order.a) {
    await upstash(["HSETNX", "paid:" + uid, order.id, Date.now() + "/" + order.d]); // 여기까지 되면 이용권은 확정
    const notes = await Promise.allSettled([upstash(["SET", "order:" + order.id, "done:" + uid, "EX", ORDER_KEEP]), upstash(["SET", "pay:" + order.id, JSON.stringify({ uid, paymentKey, amount: order.a, at: Date.now(), method: p.method || "" })])]);
    const out = { paid: true, until: await readUntil(uid) };
    return notes.some((x) => x.status === "rejected") ? out : end(out); // 못 적은 기록이 있으면 pend를 남겨 다음에 다시 적음(환불할 때 쓰는 기록)
  }
  if (p.status === "DONE" || ENDED.has(p.status)) return end({ failed: true }); // 다른 주문의 결제이거나, 승인되지 않고 끝남
  return { pending: true };
}

// 결과를 모른 채 남은 결제를 이어서 확인. 승인을 새로 요청하지는 않음(창을 닫고 떠난 사람의 카드로 뒤늦게 결제하지 않게)
// except: 지금 승인하려는 결제(이것은 빼고 봄)
export async function settlePending(uid, except) {
  if (!TOSS_SK) return { paid: 0, pending: 0 };
  const all = (await upstash(["HGETALL", "pend:" + uid])) || [], rows = [];
  for (let i = 0; i + 1 < all.length; i += 2) if (all[i] !== except) { let x = {}; try { x = JSON.parse(all[i + 1]) || {}; } catch { /* 깨진 기록: 주문이 맞지 않아 아래에서 지워짐 */ } rows.push([all[i], x]); }
  if (rows.length && !(await allow("pend:" + uid, 30, 3600))) return { paid: 0, pending: rows.length }; // 화면을 자꾸 새로 열어도 Toss에는 1시간에 30번까지만 물음
  const out = await Promise.all(rows.slice(0, 5).map(([key, x]) => settle(uid, { id: String(x.o || "-"), a: x.a, d: x.d }, key, { since: +x.t || 0 })));
  return { paid: out.filter((x) => x.paid).length, pending: out.filter((x) => x.pending).length };
}
