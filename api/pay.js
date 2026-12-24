// ASTRO IRON — Premium payments (server-authoritative)
//
//   GET  /api/pay?a=config         → which checkout is ready { toss, tossClientKey, ls, lsCheckout, lsPrice, amount }
//   POST /api/pay?a=toss-order     (Firebase ID token) → { orderId, amount, orderName, customerKey }
//   POST /api/pay?a=toss-confirm   (Firebase ID token) { paymentKey, orderId, amount } → confirms with Toss, grants 30 days
//   POST /api/pay?a=ls-webhook     Lemon Squeezy webhook (X-Signature) → grants 30 days on paid order_created
//
// Premium is stored as Upstash "ent:<uid>" = expiry (ms) — the same key /api/me reads.
//
// Vercel environment variables (server only):
//   TOSS_CLIENT_KEY, TOSS_SECRET_KEY      Toss Payments developer center > API keys (API 개별 연동 키: ck_… / sk_…)
//   LS_CHECKOUT_URL                       Lemon Squeezy product "Buy link"
//   LS_WEBHOOK_SECRET                     Lemon Squeezy > Settings > Webhooks > signing secret
//   LS_PRICE_LABEL (optional)             e.g. "$3.99" — shown on the English site
//   + FIREBASE_PROJECT_ID, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN (already used by /api/me)
import crypto from "crypto";
import { verifyFirebaseIdToken, upstash, readUntil } from "./me.js";

const AMOUNT = 4900;          // KRW, 30 days
const DAYS = 30;
const ORDER_NAME = "ASTRO IRON Premium 30일";
const TOSS_CK = process.env.TOSS_CLIENT_KEY || "";
const TOSS_SK = process.env.TOSS_SECRET_KEY || "";
const LS_URL = process.env.LS_CHECKOUT_URL || "";
const LS_SECRET = process.env.LS_WEBHOOK_SECRET || "";
// 신규 판매 스위치: 사업자 정보·통신판매 표시와 비자문 상품 구성이 갖춰진 뒤에만 "1"(docs/PROJECT-STATUS.md MON-6)
const SALES_OPEN = process.env.PREMIUM_SALES_OPEN === "1";
const STORE_OK = !!(process.env.FIREBASE_PROJECT_ID && (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) && (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN));

async function grant(uid, days) {
  const cur = await readUntil(uid);
  const until = Math.max(Date.now(), cur || 0) + days * 86400000;
  await upstash(["SET", "ent:" + uid, String(until)]);
  return until;
}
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
    const first = await upstash(["SET", "lsorder:" + ev.data.id, String(uid), "NX"]);
    if (first !== "OK") return res.status(200).json({ ok: true, duplicate: true });
    await grant(String(uid), DAYS);
    return res.status(200).json({ ok: true });
  }

  // ── Toss Payments ──
  if (a === "toss-order" && !SALES_OPEN) return res.status(403).json({ error: "현재 신규 판매를 멈췄어요.", closed: true });
  if (a === "toss-order" || a === "toss-confirm") {
    if (!TOSS_CK || !TOSS_SK || !STORE_OK) return res.status(503).json({ error: "결제가 아직 설정되지 않았어요.", unconfigured: true });
    const user = await userFrom(req);
    if (!user) return res.status(401).json({ error: "로그인이 필요해요." });

    if (a === "toss-order") {
      const orderId = "AI" + Date.now().toString(36) + crypto.randomBytes(6).toString("hex");
      await upstash(["SET", "order:" + orderId, user.uid, "EX", "3600"]);
      const customerKey = "c_" + crypto.createHash("sha256").update(user.uid).digest("hex").slice(0, 40);
      return res.status(200).json({ orderId, amount: AMOUNT, orderName: ORDER_NAME, customerKey, email: user.email || "" });
    }

    const b = jsonBody(req);
    const orderId = String(b.orderId || ""), paymentKey = String(b.paymentKey || ""), amount = Number(b.amount);
    if (!orderId || !paymentKey) return res.status(400).json({ error: "결제 정보가 올바르지 않아요." });
    if (amount !== AMOUNT) return res.status(400).json({ error: "결제 금액이 맞지 않아요." });
    const owner = await upstash(["GET", "order:" + orderId]);
    if (owner === "done:" + user.uid) return res.status(200).json({ ok: true, already: true, premiumUntil: await readUntil(user.uid) });
    if (owner !== user.uid) return res.status(403).json({ error: "주문을 확인할 수 없어요. 다시 결제해 주세요." });

    let r, j;
    try {
      r = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
        method: "POST",
        headers: { Authorization: "Basic " + Buffer.from(TOSS_SK + ":").toString("base64"), "Content-Type": "application/json", "Idempotency-Key": orderId },
        body: JSON.stringify({ paymentKey, orderId, amount }),
        signal: AbortSignal.timeout(20000),
      });
      j = await r.json().catch(() => ({}));
    } catch { // 답을 못 받았을 뿐 승인은 됐을 수 있음 → '실패'라고 하지 않음(같은 주문 번호로 다시 확인해도 두 번 결제되지 않음)
      return res.status(504).json({ error: "결제 확인이 늦어지고 있어요. 결제는 됐을 수 있으니 다시 결제하지 말고 문의해 주세요.", pending: true });
    }
    if (!r.ok || j.status !== "DONE") return res.status(400).json({ error: (j && j.message) || "결제 승인에 실패했어요.", code: j && j.code });
    await upstash(["SET", "order:" + orderId, "done:" + user.uid, "EX", String(86400 * 30)]);
    await upstash(["SET", "pay:" + orderId, JSON.stringify({ uid: user.uid, paymentKey, amount, at: Date.now(), method: j.method || "" })]);
    const until = await grant(user.uid, DAYS);
    return res.status(200).json({ ok: true, premiumUntil: until });
  }

  return res.status(400).json({ error: "unknown action" });
}
