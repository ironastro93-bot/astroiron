// ASTRO IRON — Kakao / Naver login → Firebase custom token
//
// Flow:  /api/auth-social?p=kakao&start=1   → provider sign-in page
//        provider → /api/auth-social?p=kakao&code=…&state=…  → verify, mint Firebase custom token
//        → redirect to /#ct=<token>&n=<name>  (the app signs in with signInWithCustomToken)
//        /api/auth-social?config=1  → { kakao: bool, naver: bool }  (which buttons to show)
//
// Vercel environment variables (server only):
//   FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY   service account (Firebase console > Project settings > Service accounts)
//   KAKAO_REST_KEY  (+ optional KAKAO_CLIENT_SECRET)   Kakao Developers > My app > App keys
//   NAVER_CLIENT_ID, NAVER_CLIENT_SECRET                Naver Developers > Application
//   SITE_URL (optional, default https://astroiron.com)
import crypto from "crypto";

const SITE = (process.env.SITE_URL || "https://astroiron.com").replace(/\/+$/, "");
// 서비스 계정: FIREBASE_CLIENT_EMAIL/PRIVATE_KEY가 없으면 FIREBASE_SERVICE_ACCOUNT(JSON 전체)에서 읽음
const SA_JSON = (() => { try { return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "") || {}; } catch { return {}; } })();
const SA_EMAIL = process.env.FIREBASE_CLIENT_EMAIL || SA_JSON.client_email || "";
const SA_KEY = (process.env.FIREBASE_PRIVATE_KEY || SA_JSON.private_key || "").replace(/\\n/g, "\n");
const KAKAO = { id: process.env.KAKAO_REST_KEY || "", secret: process.env.KAKAO_CLIENT_SECRET || "" };
const NAVER = { id: process.env.NAVER_CLIENT_ID || "", secret: process.env.NAVER_CLIENT_SECRET || "" };

const enabled = (p) => !!(SA_EMAIL && SA_KEY && (p === "kakao" ? KAKAO.id : p === "naver" ? NAVER.id && NAVER.secret : false));
const b64url = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const callback = (p) => SITE + "/api/auth-social?p=" + p;

// Firebase custom token (RS256 JWT signed with the service account key)
export function firebaseCustomToken(uid, claims) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({
    iss: SA_EMAIL, sub: SA_EMAIL,
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
    iat: now, exp: now + 3600, uid, claims: claims || {},
  }));
  const sig = crypto.sign("RSA-SHA256", Buffer.from(head + "." + body), SA_KEY);
  return head + "." + body + "." + b64url(sig);
}

function cookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach((c) => { const i = c.indexOf("="); if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); });
  return out;
}
function back(res, lang, hash) {
  res.setHeader("Set-Cookie", "as_state=; Path=/api/auth-social; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
  res.statusCode = 302;
  res.setHeader("Location", SITE + (lang === "en" ? "/en/" : "/") + "#" + hash);
  res.end();
}

async function kakaoProfile(code) {
  const form = new URLSearchParams({ grant_type: "authorization_code", client_id: KAKAO.id, redirect_uri: callback("kakao"), code });
  if (KAKAO.secret) form.set("client_secret", KAKAO.secret);
  const t = await fetch("https://kauth.kakao.com/oauth/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" }, body: form, signal: AbortSignal.timeout(8000) });
  const tj = await t.json();
  if (!tj.access_token) throw new Error("kakao token");
  const u = await (await fetch("https://kapi.kakao.com/v2/user/me", { headers: { Authorization: "Bearer " + tj.access_token }, signal: AbortSignal.timeout(8000) })).json();
  if (!u || !u.id) throw new Error("kakao profile");
  const acc = u.kakao_account || {};
  return { id: String(u.id), email: acc.email || "", name: (acc.profile && acc.profile.nickname) || (u.properties && u.properties.nickname) || "" };
}
async function naverProfile(code, state) {
  const q = new URLSearchParams({ grant_type: "authorization_code", client_id: NAVER.id, client_secret: NAVER.secret, code, state });
  const tj = await (await fetch("https://nid.naver.com/oauth2.0/token?" + q, { signal: AbortSignal.timeout(8000) })).json();
  if (!tj.access_token) throw new Error("naver token");
  const u = await (await fetch("https://openapi.naver.com/v1/nid/me", { headers: { Authorization: "Bearer " + tj.access_token }, signal: AbortSignal.timeout(8000) })).json();
  const r = (u && u.response) || {};
  if (!r.id) throw new Error("naver profile");
  return { id: String(r.id), email: r.email || "", name: r.nickname || r.name || "" };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const q = req.query || {};
  if (q.config) return res.status(200).json({ kakao: enabled("kakao"), naver: enabled("naver") });

  const p = String(q.p || "");
  if (p !== "kakao" && p !== "naver") return res.status(400).json({ error: "unknown provider" });
  const lang = q.lang === "en" ? "en" : "ko";
  if (!enabled(p)) return back(res, lang, "loginerr=unconfigured");

  // 1) start: remember state in a short-lived cookie, go to the provider
  if (q.start) {
    const state = b64url(crypto.randomBytes(18));
    res.setHeader("Set-Cookie", "as_state=" + p + "." + lang + "." + state + "; Path=/api/auth-social; Max-Age=600; HttpOnly; Secure; SameSite=Lax");
    const url = p === "kakao"
      ? "https://kauth.kakao.com/oauth/authorize?" + new URLSearchParams({ response_type: "code", client_id: KAKAO.id, redirect_uri: callback("kakao"), state })
      : "https://nid.naver.com/oauth2.0/authorize?" + new URLSearchParams({ response_type: "code", client_id: NAVER.id, redirect_uri: callback("naver"), state });
    res.statusCode = 302; res.setHeader("Location", url); return res.end();
  }

  // 2) callback: check state, exchange code, mint Firebase token
  const saved = String(cookies(req).as_state || "").split(".");
  const savedLang = saved[1] === "en" ? "en" : "ko";
  if (q.error) return back(res, savedLang, "loginerr=cancelled");
  if (!q.code || saved.length !== 3 || saved[0] !== p || saved[2] !== String(q.state || "")) return back(res, savedLang, "loginerr=state");
  try {
    const prof = p === "kakao" ? await kakaoProfile(String(q.code)) : await naverProfile(String(q.code), String(q.state));
    const token = firebaseCustomToken(p + ":" + prof.id, { provider: p, pemail: prof.email });
    return back(res, savedLang, "ct=" + encodeURIComponent(token) + "&n=" + encodeURIComponent(prof.name.slice(0, 40)));
  } catch (e) {
    return back(res, savedLang, "loginerr=failed");
  }
}
