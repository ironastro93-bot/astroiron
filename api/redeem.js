// ASTRO IRON — Premium 결제 코드 서버 검증 (HMAC 30일 토큰 발급)
// 환경변수(.env / Vercel):
//   PRO_SECRET : 토큰 서명용 비밀키(임의의 긴 문자열)
//   PRO_CODES  : 유효한 해제 코드 목록(쉼표 구분). 예) "ASTRO-AB12,ASTRO-CD34"
// 두 값이 모두 설정돼야 서버 검증이 활성화됩니다. 미설정 시 클라이언트가 기존(레거시) 방식으로 폴백합니다.
import crypto from "crypto";
import { allow, clientIp } from "./_ratelimit.js";
const SECRET = process.env.PRO_SECRET || "";
const CODES = (process.env.PRO_CODES || "").split(",").map((s) => s.trim()).filter(Boolean);

function b64url(buf) { return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function sign(p) { return b64url(crypto.createHmac("sha256", SECRET).update(p).digest()); }
export function makeToken(days, sub) { const exp = Date.now() + days * 86400000; const p = b64url(JSON.stringify(sub ? { exp, sub } : { exp })); return p + "." + sign(p); }
// 유효하면 payload({exp, sub?}) 반환, 아니면 null
export function verifyTokenPayload(tok) {
  try {
    if (!SECRET || !tok) return null;
    const i = String(tok).indexOf("."); if (i < 0) return null;
    const p = String(tok).slice(0, i), sig = String(tok).slice(i + 1);
    if (!p || !sig) return null;
    const a = Buffer.from(sign(p)), b = Buffer.from(sig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const obj = JSON.parse(Buffer.from(p.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
    return (obj && obj.exp && Date.now() < obj.exp) ? obj : null;
  } catch { return null; }
}
export function verifyToken(tok) { return !!verifyTokenPayload(tok); }
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST만 허용됩니다." });
  if (!SECRET || !CODES.length) return res.status(503).json({ error: "서버 결제 검증이 설정되지 않았어요.", unconfigured: true });
  let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  if (!(await allow("redeem:" + clientIp(req), 10, 3600))) return res.status(429).json({ ok: false, limited: true, error: "시도가 너무 많아요. 1시간 뒤에 다시 시도해 주세요." });
  const code = String((body && body.code) || "").trim();
  if (!code || !CODES.includes(code)) return res.status(200).json({ ok: false });
  return res.status(200).json({ ok: true, token: makeToken(30), exp: Date.now() + 30 * 86400000 });
}
