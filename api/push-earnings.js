// api/push-earnings.js — 관심종목 실적 발표 전날 푸시 알림 (Vercel Cron, 하루 1번)
// 흐름: Finnhub에서 "내일(미국 날짜)" 실적 발표 일정 → Firestore users/{uid}.data.watchlist와 겹치는 사용자만 골라
//       그 사용자의 기기(users/{uid}/devices/{token})로 data-only FCM 발송 → 죽은 토큰 정리
// 보호: CRON_SECRET 필수 (Vercel Cron이 Authorization: Bearer <CRON_SECRET>를 자동으로 붙임)
// ?dry=1 이면 보내지 않고 대상 수만 돌려줌
import { loadServiceAccount, getAccessToken, deleteDoc, pool } from "./push-daily.js";

const FINNHUB = "https://finnhub.io/api/v1";
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const REDIS_TOK = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

function etDay(ms) { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(ms)); }
function addDays(iso, n) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

async function redis(cmd) {
  if (!REDIS_URL || !REDIS_TOK) return null;
  try {
    const r = await fetch(REDIS_URL, { method: "POST", headers: { Authorization: "Bearer " + REDIS_TOK, "Content-Type": "application/json" }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(3000) });
    return r.ok ? (await r.json()).result : null;
  } catch { return null; }
}

// Firestore runQuery → [{ name, fields }]
async function runQuery(sa, token, structuredQuery) {
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runQuery`;
  const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery }), signal: AbortSignal.timeout(20000) });
  const rows = await r.json().catch(() => []);
  if (!r.ok) throw new Error("firestore_query_failed:" + (rows?.error?.message || r.status));
  return (Array.isArray(rows) ? rows : []).map((x) => x.document).filter(Boolean);
}
const uidOf = (name) => { const m = /\/users\/([^/]+)/.exec(name || ""); return m ? m[1] : null; };

// users 문서의 data.watchlist → 티커 목록
export function watchTickers(fields) {
  const vals = fields?.data?.mapValue?.fields?.watchlist?.arrayValue?.values || [];
  const out = new Set();
  for (const v of vals) { const t = v?.mapValue?.fields?.ticker?.stringValue; if (t) out.add(String(t).toUpperCase()); }
  return [...out];
}

export function buildMsg(items, lang, names) {
  const en = lang === "en";
  const when = (h) => (h === "bmo" ? (en ? "before open" : "장 시작 전") : h === "amc" ? (en ? "after close" : "장 마감 후") : "");
  const nm = (s) => (names[s] ? (en ? names[s][1] : names[s][0]) : s) || s;
  const parts = items.slice(0, 4).map((e) => nm(e.symbol) + (when(e.hour) ? (en ? ` (${when(e.hour)})` : `(${when(e.hour)})`) : ""));
  const more = items.length > 4 ? (en ? ` +${items.length - 4} more` : ` 외 ${items.length - 4}개`) : "";
  const first = nm(items[0].symbol);
  return {
    title: en ? `📅 Earnings tomorrow: ${first}${items.length > 1 ? ` +${items.length - 1}` : ""}` : `📅 내일 실적 발표: ${first}${items.length > 1 ? ` 외 ${items.length - 1}개` : ""}`,
    body: (en ? "On your watchlist: " : "관심종목 ") + parts.join(", ") + more + (en ? " — see the earnings calendar →" : " · 실적 일정 보기 →"),
    url: `https://astroiron.com${en ? "/en" : ""}/earnings?src=earn_push`,
  };
}

async function sendData(sa, token, devToken, msg) {
  let r;
  try { r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { token: devToken, data: { title: msg.title, body: msg.body, url: msg.url, type: "earnings_eve" }, webpush: { headers: { Urgency: "normal", TTL: "43200" }, fcmOptions: { link: msg.url } } } }),
    signal: AbortSignal.timeout(10000),
  }); } catch (e) { return { ok: false, dead: false }; } // 한 기기의 연결 실패·지연이 나머지 발송을 멈추지 않게
  if (r.ok) return { ok: true };
  const err = await r.json().catch(() => ({}));
  const st = err?.error?.status || err?.error?.message || r.status;
  return { ok: false, dead: r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT|NOT_FOUND/i.test(String(st)) };
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const bearer = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!secret || bearer !== secret) return res.status(401).json({ error: "unauthorized" });
  const dry = req.query && req.query.dry === "1";

  const key = process.env.FINNHUB_API_KEY, sa = loadServiceAccount();
  if (!key || !sa) return res.status(503).json({ error: "not_configured" });

  const day = addDays(etDay(Date.now()), 1); // 미국 동부 기준 "내일"
  try {
    const cal = await fetch(`${FINNHUB}/calendar/earnings?from=${day}&to=${day}&token=${key}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch(() => null);
    const bySym = new Map();
    for (const e of cal?.earningsCalendar || []) if (e.symbol && e.date === day) bySym.set(String(e.symbol).toUpperCase(), e);
    if (!bySym.size) return res.status(200).json({ ok: true, day, earnings: 0, sent: 0 });

    if (!dry && (await redis(["SET", "earnpush:" + day, "1", "NX", "EX", "172800"])) === null && REDIS_URL) {
      return res.status(200).json({ ok: true, day, skipped: "already_sent" });
    }

    const token = await getAccessToken(sa);
    const [users, devices] = await Promise.all([
      runQuery(sa, token, { from: [{ collectionId: "users" }] }),
      runQuery(sa, token, { from: [{ collectionId: "devices", allDescendants: true }] }),
    ]);
    const hits = new Map(); // uid → 실적 일정 목록
    for (const u of users) {
      const list = watchTickers(u.fields).map((t) => bySym.get(t)).filter(Boolean);
      if (list.length) hits.set(uidOf(u.name), list);
    }
    const targets = devices.map((d) => ({ uid: uidOf(d.name), token: d.name.split("/").pop(), docName: d.name, lang: d.fields?.lang?.stringValue || "ko" }))
      .filter((d) => d.uid && d.token && hits.has(d.uid));
    if (dry || !targets.length) return res.status(200).json({ ok: true, day, earnings: bySym.size, users: hits.size, devices: targets.length, dry });

    let names = {};
    try { const j = await fetch("https://astroiron.com/api/finance?type=search_index", { signal: AbortSignal.timeout(8000) }).then((r) => r.json()); for (const [t, ko, enN] of j.items || []) names[t] = [ko, enN]; } catch { /* 이름 없으면 티커로 */ }

    let sent = 0, failed = 0, cleaned = 0;
    await pool(targets, 10, async (d) => {
      const r = await sendData(sa, token, d.token, buildMsg(hits.get(d.uid), d.lang, names));
      if (r.ok) sent++; else { failed++; if (r.dead) { cleaned++; await deleteDoc(token, d.docName); } }
    });
    return res.status(200).json({ ok: true, day, earnings: bySym.size, users: hits.size, devices: targets.length, sent, failed, cleaned });
  } catch (e) {
    return res.status(500).json({ error: "failed", detail: String(e && e.message || e) });
  }
}
