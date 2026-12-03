// ASTRO IRON — 계정/Premium 상태 조회 (서버 권위)
// 기존 Firebase 로그인으로 받은 ID 토큰을 서버에서 검증(RS256, Google 공개 인증서)하고,
// Upstash에 저장된 Premium 권한을 읽어, Premium이면 기존 ai.js가 검증하는 HMAC proToken을 발급한다.
//
// Vercel 환경변수(서버 전용):
//   FIREBASE_PROJECT_ID          (예: astroiron-46437)
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
//   PRO_SECRET                   (기존 redeem.js와 동일 — proToken 서명)
// 하나라도 없으면 503(unconfigured) → 프런트는 기존(레거시) 방식으로 폴백.
import crypto from "crypto";
import { makeToken } from "./redeem.js";

const PROJECT = process.env.FIREBASE_PROJECT_ID || "";
const UURL = process.env.UPSTASH_REDIS_REST_URL || "";
const UTOK = process.env.UPSTASH_REDIS_REST_TOKEN || "";
const CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let _certs = { at: 0, map: null };
async function googleCerts() {
  if (_certs.map && Date.now() - _certs.at < 3600000) return _certs.map; // 1h 캐시
  const r = await fetch(CERTS_URL);
  if (!r.ok) throw new Error("certs fetch");
  const map = await r.json();
  _certs = { at: Date.now(), map };
  return map;
}
function b64urlToBuf(s) { return Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64"); }

// Firebase ID 토큰 검증 → { uid, email } 또는 null
export async function verifyFirebaseIdToken(idToken) {
  if (!idToken || !PROJECT) return null;
  const parts = String(idToken).split(".");
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = JSON.parse(b64urlToBuf(parts[0]).toString("utf8"));
    payload = JSON.parse(b64urlToBuf(parts[1]).toString("utf8"));
  } catch { return null; }
  if (header.alg !== "RS256" || !header.kid) return null;
  // 클레임 검증
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== PROJECT) return null;
  if (payload.iss !== "https://securetoken.google.com/" + PROJECT) return null;
  if (!payload.sub) return null;
  if (!(payload.exp > now) || !(payload.iat <= now + 300)) return null;
  // 서명 검증(RS256) — Google x509 인증서의 공개키로
  const certs = await googleCerts();
  const pem = certs[header.kid];
  if (!pem) return null;
  let pub;
  try { pub = new crypto.X509Certificate(pem).publicKey; } catch { return null; }
  const signed = parts[0] + "." + parts[1];
  const ok = crypto.verify("RSA-SHA256", Buffer.from(signed), pub, b64urlToBuf(parts[2]));
  if (!ok) return null;
  return { uid: payload.sub, email: payload.email || "" };
}

// Upstash REST: 단일 명령(JSON 배열)을 POST → { result }
export async function upstash(cmd) {
  const r = await fetch(UURL, {
    method: "POST",
    headers: { Authorization: "Bearer " + UTOK, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error("upstash " + r.status);
  const j = await r.json();
  return j.result;
}
export async function readUntil(uid) {
  const v = await upstash(["GET", "ent:" + uid]);
  return v ? Number(v) : 0;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "authorization, content-type");
  if (req.method === "OPTIONS") return res.status(204).end();
  // ── 매일 아침 푸시(Vercel Cron) — 별도 서버리스 함수를 늘리지 않으려고 여기서 처리 ──
  // 쿼리(?job=push) 또는 Authorization이 CRON_SECRET과 일치하면 푸시로 인식(쿼리 유실 대비).
  {
    const _b = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if ((req.query && req.query.job === "push") || (process.env.CRON_SECRET && _b === process.env.CRON_SECRET)) {
      return runDailyPush(req, res);
    }
  }
  if (!PROJECT || !UURL || !UTOK || !process.env.PRO_SECRET) {
    return res.status(503).json({ error: "Account system not configured.", unconfigured: true });
  }
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Sign-in required." });
  try {
    const user = await verifyFirebaseIdToken(token);
    if (!user) return res.status(401).json({ error: "Invalid session." });
    const until = await readUntil(user.uid);
    const premium = !!until && Date.now() < until;
    const out = { email: user.email, premium, premiumUntil: until || null };
    if (premium) {
      const daysLeft = Math.max(1, Math.ceil((until - Date.now()) / 86400000));
      out.proToken = makeToken(daysLeft, user.uid); // ai.js가 검증하는 토큰(uid 포함 → per-account 공정사용)
      out.exp = until;
    }
    return res.status(200).json(out);
  } catch (e) {
    return res.status(500).json({ error: "An error occurred while fetching." });
  }
}

// ═══════════════════════════════════════════════════════════════
// 매일 아침 "브리핑 준비됐어요" 티저 푸시 (무료 · 서버에서 AI 안 돌림 = 추가비용 0)
// Cron: vercel.json → { "path": "/api/me?job=push", "schedule": "0 22 * * 0-4" }
// 인증: CRON_SECRET (Vercel Cron이 Authorization: Bearer <CRON_SECRET> 자동 첨부)
// 필요한 env: FIREBASE_SERVICE_ACCOUNT(JSON) 또는 FIREBASE_CLIENT_EMAIL+FIREBASE_PRIVATE_KEY, CRON_SECRET
// ═══════════════════════════════════════════════════════════════
const PUSH_PID = () => process.env.FIREBASE_PROJECT_ID || "astroiron-46437";
function _b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function _loadServiceAccount() {
  let sa = null;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw) { try { sa = JSON.parse(raw); } catch (e) { /* 아래 개별 필드 폴백 */ } }
  if (!sa) {
    const email = process.env.FIREBASE_CLIENT_EMAIL, key = process.env.FIREBASE_PRIVATE_KEY;
    if (email && key) sa = { client_email: email, private_key: key, project_id: process.env.FIREBASE_PROJECT_ID };
  }
  if (!sa || !sa.client_email || !sa.private_key) return null;
  sa.private_key = String(sa.private_key).replace(/\\n/g, "\n");
  sa.project_id = sa.project_id || PUSH_PID();
  return sa;
}
async function _getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claims = {
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  };
  const signingInput = _b64url(JSON.stringify(header)) + "." + _b64url(JSON.stringify(claims));
  const signer = crypto.createSign("RSA-SHA256"); signer.update(signingInput);
  const jwt = signingInput + "." + _b64url(signer.sign(sa.private_key));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + encodeURIComponent(jwt),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error("token_exchange_failed");
  return d.access_token;
}
async function _listDeviceTokens(sa, accessToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runQuery`;
  const r = await fetch(url, {
    method: "POST", headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "devices", allDescendants: true }] } }),
  });
  const rows = await r.json().catch(() => []);
  if (!r.ok) throw new Error("firestore_query_failed");
  const seen = {}, out = [];
  (Array.isArray(rows) ? rows : []).forEach((x) => {
    const name = x && x.document && x.document.name; if (!name) return;
    const token = name.split("/").pop();
    if (token && !seen[token]) { seen[token] = 1; out.push({ token, docName: name }); }
  });
  return out;
}
async function _sendOne(sa, accessToken, token, msg) {
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const body = { message: { token, data: { title: msg.title, body: msg.body, url: msg.url, type: "morning_brief" }, webpush: { headers: { Urgency: "normal", TTL: "43200" }, fcmOptions: { link: msg.url } } } };
  const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.ok) return { ok: true };
  const err = await r.json().catch(() => ({}));
  const status = (err && err.error && (err.error.status || err.error.message)) || r.status;
  return { ok: false, dead: r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT|NOT_FOUND/i.test(String(status)) };
}
async function _deleteDoc(accessToken, docName) {
  try { await fetch("https://firestore.googleapis.com/v1/" + docName, { method: "DELETE", headers: { Authorization: "Bearer " + accessToken } }); } catch (e) { /* best-effort */ }
}
async function _pool(items, size, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) || 0 }, async () => { while (i < items.length) { const idx = i++; await fn(items[idx]); } }));
}
async function runDailyPush(req, res) {
  // 인증
  if (process.env.CRON_SECRET) {
    const a = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const q = (req.query && (req.query.key || req.query.secret)) || "";
    if (a !== process.env.CRON_SECRET && q !== process.env.CRON_SECRET) return res.status(401).json({ error: "unauthorized" });
  }
  const sa = _loadServiceAccount();
  if (!sa) return res.status(503).json({ error: "not_configured", hint: "Set FIREBASE_SERVICE_ACCOUNT (JSON) or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY." });
  try {
    const accessToken = await _getAccessToken(sa);
    let devices = await _listDeviceTokens(sa, accessToken);
    if (devices.length > 1000) devices = devices.slice(0, 1000);
    if (!devices.length) return res.status(200).json({ ok: true, total: 0, sent: 0, failed: 0, note: "No registered device tokens" });
    const msg = { title: "☀️ ASTRO IRON Morning Brief", body: "See how your watchlist moved overnight — in 3 lines →", url: "https://astroiron.com/?src=morning_push" };
    let sent = 0, failed = 0, cleaned = 0;
    await _pool(devices, 10, async (d) => {
      const r = await _sendOne(sa, accessToken, d.token, msg);
      if (r.ok) sent++; else { failed++; if (r.dead) { cleaned++; await _deleteDoc(accessToken, d.docName); } }
    });
    return res.status(200).json({ ok: true, total: devices.length, sent, failed, cleaned });
  } catch (e) {
    return res.status(500).json({ error: "send_failed", detail: String(e && e.message || e) });
  }
}
