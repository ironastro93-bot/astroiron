// ASTRO IRON — Premium payments (server-authoritative)
//
//   GET  /api/pay?a=config         → which checkout is ready { toss, tossClientKey, ls, lsCheckout, lsPrice, amount }
//   POST /api/pay?a=toss-order     (Firebase ID token) → { orderId, amount, orderName, customerKey }
//   POST /api/pay?a=toss-confirm   (Firebase ID token) { paymentKey, orderId, amount } → confirms with Toss, grants 30 days ({ pending: true } = outcome not known yet, ask again)
//   POST /api/pay?a=ls-webhook     Lemon Squeezy webhook (X-Signature) → grants 30 days on paid order_created
//
// How a payment is settled and how Premium is recorded: _pay.js (shared with /api/me)
//
// Vercel environment variables (server only):
//   TOSS_CLIENT_KEY, TOSS_SECRET_KEY      Toss Payments developer center > API keys (API 개별 연동 키: ck_… / sk_…)
//   LS_CHECKOUT_URL                       Lemon Squeezy product "Buy link"
//   LS_WEBHOOK_SECRET                     Lemon Squeezy > Settings > Webhooks > signing secret
//   LS_PRICE_LABEL (optional)             e.g. "$3.99" — shown on the English site
//   + FIREBASE_PROJECT_ID, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN (already used by /api/me)
import crypto from "crypto";
import { verifyFirebaseIdToken } from "./me.js";
import { AMOUNT, DAYS, ORDER_KEEP, grant, readUntil, settle, settlePending, upstash } from "./_pay.js";
import { allow } from "./_ratelimit.js";

const ORDER_NAME = "ASTRO IRON Premium 30일";
const TOSS_CK = process.env.TOSS_CLIENT_KEY || "";
const TOSS_SK = process.env.TOSS_SECRET_KEY || "";
const LS_URL = process.env.LS_CHECKOUT_URL || "";
const LS_SECRET = process.env.LS_WEBHOOK_SECRET || "";
// 신규 판매 스위치: 사업자 정보·통신판매 표시와 비자문 상품 구성이 갖춰진 뒤에만 "1"(docs/PROJECT-STATUS.md MON-6)
const SALES_OPEN = process.env.PREMIUM_SALES_OPEN === "1";
const STORE_OK = !!(process.env.FIREBASE_PROJECT_ID && (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) && (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN));

// 결과를 아직 모를 때의 답. '실패'라고 하지 않음: 결제는 됐을 수 있고, 같은 주문으로 다시 물어도 두 번 결제되지 않음
const PENDING = { error: "결제 확인이 늦어지고 있어요. 결제는 됐을 수 있으니 다시 결제하지 말아 주세요. 확인되면 Premium이 자동으로 켜져요.", pending: true };
async function userFrom(req) {
  const a = req.headers.authorization || "";
  return a.startsWith("Bearer ") ? verifyFirebaseIdToken(a.slice(7)) : null;
}
function rawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
function jsonBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  return b || {};
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const a = String((req.query && req.query.a) || "");

  if (a === "config") {
    return res.status(200).json({
      toss: SALES_OPEN && !!(TOSS_CK && TOSS_SK && STORE_OK), tossClientKey: SALES_OPEN && TOSS_CK && TOSS_SK && STORE_OK ? TOSS_CK : "", salesOpen: SALES_OPEN,
      ls: SALES_OPEN && !!(LS_URL && LS_SECRET && STORE_OK), lsCheckout: SALES_OPEN && LS_URL && LS_SECRET && STORE_OK ? LS_URL : "",
      lsPrice: process.env.LS_PRICE_LABEL || "", amount: AMOUNT, days: DAYS,
    });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  // ── Lemon Squeezy webhook ──
  if (a === "ls-webhook") {
    if (!LS_SECRET || !STORE_OK) return res.status(503).json({ error: "unconfigured" });
    const raw = await rawBody(req);
    const sig = String(req.headers["x-signature"] || "");
    const want = crypto.createHmac("sha256", LS_SECRET).update(raw).digest("hex");
    if (!sig || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return res.status(401).json({ error: "bad signature" });
    let ev; try { ev = JSON.parse(raw.toString("utf8")); } catch { return res.status(400).json({ error: "bad json" }); }
    const name = ev && ev.meta && ev.meta.event_name;
    const uid = ev && ev.meta && ev.meta.custom_data && ev.meta.custom_data.user_id;
    const attrs = (ev && ev.data && ev.data.attributes) || {};
    if (name !== "order_created" || attrs.status !== "paid" || !uid) return res.status(200).json({ ok: true, ignored: true });
    try {
      if (await upstash(["EXISTS", "lsorder:" + ev.data.id])) return res.status(200).json({ ok: true, duplicate: true }); // 예전 방식으로 이미 준 주문
      await grant(String(uid), "ls:" + ev.data.id); // 같은 주문이 다시 와도 한 번만 늘어남
      return res.status(200).json({ ok: true });
    } catch { return res.status(500).json({ error: "retry" }); } // 저장하지 못했으면 다시 보내게 함
  }

  // ── Toss Payments ──
  if (a === "toss-order" && !SALES_OPEN) return res.status(403).json({ error: "현재 신규 판매를 멈췄어요.", closed: true });
  if (a === "toss-order" || a === "toss-confirm") {
    if (!TOSS_CK || !TOSS_SK || !STORE_OK) return res.status(503).json({ error: "결제가 아직 설정되지 않았어요.", unconfigured: true });
    const confirming = a === "toss-confirm"; let user;
    try { user = await userFrom(req); } catch { return res.status(504).json(confirming ? PENDING : { error: "로그인 상태를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요." }); }
    if (!user) return res.status(401).json({ error: "로그인이 필요해요." });
    if (!(await allow("pay:" + user.uid, 60, 3600))) return res.status(429).json(confirming ? PENDING : { error: "결제 요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요." });

    if (a === "toss-order") try {
      const left = await settlePending(user.uid); // 앞서 한 결제의 결과부터 확인해 두 번 결제하지 않게
      if (left.paid) return res.status(409).json({ error: "앞서 한 결제가 확인돼 Premium이 켜졌어요.", paid: true });
      if (left.pending) return res.status(409).json({ error: "앞서 한 결제를 아직 확인하고 있어요. 두 번 결제되지 않게 30분쯤 뒤에 다시 시도해 주세요.", pending: true });
      const orderId = "AI" + Date.now().toString(36) + crypto.randomBytes(6).toString("hex");
      await upstash(["SET", "order:" + orderId, JSON.stringify({ u: user.uid, a: AMOUNT, d: DAYS }), "EX", ORDER_KEEP]);
      const customerKey = "c_" + crypto.createHash("sha256").update(user.uid).digest("hex").slice(0, 40);
      return res.status(200).json({ orderId, amount: AMOUNT, orderName: ORDER_NAME, customerKey, email: user.email || "" });
    } catch { return res.status(503).json({ error: "결제를 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요." }); }

    const b = jsonBody(req);
    const orderId = String(b.orderId || ""), paymentKey = String(b.paymentKey || "");
    if (!/^[\w-]{6,64}$/.test(orderId) || !paymentKey || paymentKey.length > 200 || /^\.+$/.test(paymentKey)) return res.status(400).json({ error: "결제 정보가 올바르지 않아요." });
    try {
      const saved = await upstash(["GET", "order:" + orderId]); let o = null;
      if (saved === "done:" + user.uid) return res.status(200).json({ ok: true, already: true, premiumUntil: await readUntil(user.uid) });
      try { o = JSON.parse(saved); } catch { /* 남의 끝난 주문 */ }
      if (!o || o.u !== user.uid) return res.status(403).json({ error: "주문을 확인할 수 없어요. 다시 결제해 주세요." });
      if (Number(b.amount) !== o.a) return res.status(400).json({ error: "결제 금액이 맞지 않아요." });
      const left = await settlePending(user.uid, paymentKey); // 앞서 한 결제의 결과부터 확인. 됐거나 아직 모르면 이번 것은 승인하지 않음(두 번 결제되지 않게)
      if (left.paid) return res.status(200).json({ ok: true, premiumUntil: await readUntil(user.uid) });
      if (!left.pending) {
        await upstash(["HSET", "pend:" + user.uid, paymentKey, JSON.stringify({ o: orderId, a: o.a, d: o.d, t: Date.now() })]); // 여기부터 무엇이 끊겨도 /api/me가 이어서 확인. 적지 못하면 승인도 요청하지 않음
        const s = await settle(user.uid, { id: orderId, a: o.a, d: o.d }, paymentKey, { confirm: true });
        if (s.paid) return res.status(200).json({ ok: true, premiumUntil: s.until });
        if (s.failed) return res.status(400).json({ error: s.error || "결제가 승인되지 않았어요. 다시 시도해 주세요." });
      }
    } catch { /* 저장소가 답하지 않음 → 결과를 모름 */ }
    return res.status(504).json(PENDING);
  }

  return res.status(400).json({ error: "unknown action" });
}
