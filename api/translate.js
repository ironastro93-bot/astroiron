// ASTRO IRON — 번역 서버 (뉴스 제목 영→한)
//  공식: Microsoft Azure AI Translator (F0 무료 플랜: 월 200만 자, 초과 시 과금 없이 403으로 멈춤)
//    Vercel 환경변수: AZURE_TRANSLATOR_KEY, AZURE_TRANSLATOR_REGION (예: koreacentral)
//    키가 설정되면 Azure만 사용한다(비공식 엔드포인트는 쓰지 않음).
//  임시(키 미설정 시에만): Google 비공식 엔드포인트 → MyMemory. 상업 이용 근거가 없으므로 키 설정 후 자동 중단.
// 실패 시 빈 문자열 반환 → 프론트는 원문(영어) 유지.

import { allow, clientIp } from "./_ratelimit.js";
const TIMEOUT = 7000;
const UA = { "User-Agent": "Mozilla/5.0 ASTRO IRON" };

function withTimeout() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

async function gtx(text) {
  const t = withTimeout();
  try {
    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q=" + encodeURIComponent(text);
    const r = await fetch(url, { headers: UA, signal: t.signal });
    if (!r.ok) return "";
    const j = await r.json();
    const out = (Array.isArray(j) && Array.isArray(j[0]) ? j[0] : []).map((seg) => (seg && seg[0]) || "").join("");
    return out && out.trim() ? out.trim() : "";
  } catch { return ""; } finally { t.done(); }
}

async function myMemory(text) {
  const t = withTimeout();
  try {
    const url = "https://api.mymemory.translated.net/get?langpair=en|ko&q=" + encodeURIComponent(text);
    const r = await fetch(url, { headers: UA, signal: t.signal });
    if (!r.ok) return "";
    const j = await r.json();
    const out = j && j.responseData && j.responseData.translatedText;
    return out && out.trim() ? out.trim() : "";
  } catch { return ""; } finally { t.done(); }
}

// 복사할 때 섞이기 쉬운 공백·줄바꿈·따옴표는 떼고 씀
const envVal = (v) => String(v || "").replace(/[\s\u200b-\u200d\ufeff]+/g, "").replace(/^["'`]+|["'`]+$/g, "");
const AZ_KEY = envVal(process.env.AZURE_TRANSLATOR_KEY);
const AZ_REGION = envVal(process.env.AZURE_TRANSLATOR_REGION).toLowerCase();
// 저장된 값이 키 모양인지(종류만 알려 줌. 값·글자 수는 드러내지 않음)
function keyShape(k) {
  if (/^https?:/i.test(k) || /\.(com|net)\b/i.test(k)) return "키가 아니라 주소(엔드포인트)가 저장됨";
  if (/[•●∙·*]/.test(k)) return "가려진 점이 저장됨";
  if (/^[a-z]+\d?$/i.test(k) && k.length < 25) return "키가 아니라 지역 이름이 저장됨";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(k)) return "키가 아니라 구독 ID 같은 값이 저장됨";
  if (/^[A-Za-z0-9]{32}$|^[A-Za-z0-9]{84}$/.test(k)) return "정상";
  return /^[A-Za-z0-9]+$/.test(k) ? "키가 잘렸거나 두 번 붙음" : "키에 없는 글자가 섞임";
}
// per-instance cache to save the free quota (same headlines are requested by many visitors)
const cache = new Map();
function cGet(k) { return cache.get(k) || ""; }
function cSet(k, v) { if (!v) return; if (cache.size > 3000) cache.delete(cache.keys().next().value); cache.set(k, v); }

// 마지막 Azure 실패 이유(상태 코드·오류 번호만. 키·번역 내용은 남기지 않음)
let azFail = null;
const AZ_WHY = { 401: "키 또는 지역 설정이 맞지 않음", 403: "무료 한도를 다 썼거나 사용이 막힘", 429: "요청이 너무 잦거나 한도 초과" };
async function azureBatch(texts) {
  const t = withTimeout();
  try {
    const h = { "Ocp-Apim-Subscription-Key": AZ_KEY, "Content-Type": "application/json" };
    if (AZ_REGION) h["Ocp-Apim-Subscription-Region"] = AZ_REGION;
    const r = await fetch("https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=ko", {
      method: "POST", headers: h, signal: t.signal, body: JSON.stringify(texts.map((x) => ({ Text: x }))),
    });
    if (!r.ok) {
      const code = Number((await r.json().catch(() => null))?.error?.code) || null;
      azFail = { status: r.status, code, why: AZ_WHY[r.status] || "Azure 오류" };
      console.error("[translate] azure", r.status, code);
      return texts.map(() => "");
    }
    const j = await r.json(); azFail = null;
    return texts.map((_, i) => { const o = j && j[i] && j[i].translations && j[i].translations[0]; return o && o.text ? String(o.text).trim() : ""; });
  } catch (e) { azFail = { status: 0, code: null, why: e?.name === "AbortError" ? "응답 시간 초과" : "연결 실패" }; console.error("[translate] azure", azFail.why); return texts.map(() => ""); } finally { t.done(); }
}

async function translateMany(list) {
  const src = list.map((x) => String(x || "").slice(0, 1000).trim());
  const out = src.map((s) => (s ? cGet(s) : ""));
  const need = [...new Set(src.filter((s, i) => s && !out[i]))];
  if (need.length) {
    let got;
    if (AZ_KEY) got = await azureBatch(need);
    else got = await Promise.all(need.map(async (s) => (await gtx(s)) || (await myMemory(s)) || ""));
    need.forEach((s, i) => cSet(s, got[i]));
    src.forEach((s, i) => { if (s && !out[i]) out[i] = cGet(s); });
  }
  return out;
}
async function translateOne(text) { return (await translateMany([text]))[0]; }

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    if (req.query && req.query.config) {
      res.setHeader("Cache-Control", "public, s-maxage=300");
      return res.status(200).json({ azure: !!AZ_KEY });
    }
    if (req.query && req.query.health) {
      if (!(await allow("tr:h:" + clientIp(req), 5, 600))) return res.status(429).json({ ok: false, limited: true });
      // 저장된 번역이 장애를 가리지 않게 Azure에 직접 물음
      const text = "Market rallies on Fed decision", sample = AZ_KEY ? (await azureBatch([text]))[0] : await translateOne(text);
      return res.status(200).json({ ok: !!sample, ...(AZ_KEY && !sample ? { fail: azFail, key: keyShape(AZ_KEY), region: !AZ_REGION ? "없음" : /^[a-z]{4,20}\d?$/.test(AZ_REGION) ? AZ_REGION : "지역 이름이 아님" } : {}), provider: AZ_KEY ? "azure" : "legacy(gtx+mymemory)", sample });
    }

    let titles = [];
    if (req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body || "{}"); } catch { body = {}; } }
      body = body || {};
      if (Array.isArray(body.titles)) titles = body.titles;
    } else if (req.query && req.query.q) {
      titles = [String(req.query.q)];
    }

    titles = titles.slice(0, 20).map((x) => String(x || ""));
    if (titles.length) { // 남용 방지(Azure 무료 한도 보호): IP당 10분 60회, 하루 15만 자
      const ip = clientIp(req), chars = titles.reduce((s, t) => s + Math.min(t.length, 1000), 0);
      if (!(await allow("tr:n:" + ip, 60, 600)) || !(await allow("tr:c:" + ip + ":" + new Date().toISOString().slice(0, 10), 150000, 86400, chars))) return res.status(429).json({ items: [], limited: true });
    }
    const items = await translateMany(titles);
    return res.status(200).json({ items });
  } catch (e) {
    // 절대 죽지 않게 — 실패해도 200 + 빈 배열
    return res.status(200).json({ items: [], error: String((e && e.message) || e) });
  }
}
