// 아이언봇 공개 답변: 토론방 글(board/{postId})을 서버가 직접 읽고, 답변을 서버 계정(uid "__ironbot__")으로 게시
// 필요 환경변수: FIREBASE_SERVICE_ACCOUNT(또는 FIREBASE_CLIENT_EMAIL+FIREBASE_PRIVATE_KEY). 없으면 공개 게시 없이 질문자에게만 표시
import { loadServiceAccount, getAccessToken } from "./push-daily.js"; // 함수만 사용(발송 주소는 부르지 않음)
import { allow } from "./_ratelimit.js";

const BOT_UID = "__ironbot__";
const USER_DAILY = 5, ALL_DAILY = 200, FRESH_MS = 10 * 60 * 1000;
let _tok = null; // { v, exp }
async function auth() {
  const sa = loadServiceAccount(); if (!sa) return null;
  if (!_tok || _tok.exp < Date.now()) _tok = { v: await getAccessToken(sa), exp: Date.now() + 50 * 60 * 1000 };
  return { token: _tok.v, root: "projects/" + sa.project_id + "/databases/(default)/documents" };
}
const fsFetch = (url, token, init = {}) => fetch("https://firestore.googleapis.com/v1/" + url, { ...init, signal: AbortSignal.timeout(6000), headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" } });

// 답변할 수 있는 글이면 {id, uid, text}, 아니면 null. 방금 올라온, 로그인 사용자의, 아이언봇을 부른 글만
export async function readQuestion(postId) {
  if (typeof postId !== "string" || !/^[A-Za-z0-9]{10,40}$/.test(postId)) return null;
  try {
    const a = await auth(); if (!a) return null;
    const r = await fsFetch(a.root + "/board/" + postId, a.token); if (!r.ok) return null;
    const f = (await r.json()).fields || {}, uid = f.uid && f.uid.stringValue, text = (f.text && f.text.stringValue) || "";
    const age = Date.now() - Date.parse((f.ts && f.ts.timestampValue) || 0);
    if (!uid || uid === BOT_UID || f.bot || !/아이언\s*봇|iron\s*bot/i.test(text) || !(age > -60000 && age < FRESH_MS)) return null;
    return { id: postId, uid, text: text.slice(0, 500) };
  } catch (e) { console.error("[board] 글 읽기 실패", String((e && e.message) || e).slice(0, 120)); return null; }
}
// 글마다 한 번, 사용자마다 하루 5번, 전체 하루 200번. "ok" | "dup" | "limit"
export async function claimAnswer(q) {
  if (!(await allow("bot:post:" + q.id, 1, 86400))) return "dup";
  if (!(await allow("bot:uid:" + q.uid, USER_DAILY, 86400))) return "limit";
  return (await allow("bot:all", ALL_DAILY, 86400)) ? "ok" : "limit";
}
// 문서 이름을 글 번호로 고정하고 '없을 때만 만들기'로 저장 → 같은 글에 답변이 두 번 올라가지 않음
export async function publishAnswer(postId, text, lang) {
  try {
    const a = await auth(); if (!a) return false;
    const r = await fsFetch(a.root + ":commit", a.token, { method: "POST", body: JSON.stringify({ writes: [{
      update: { name: a.root + "/board/bot_" + postId, fields: {
        uid: { stringValue: BOT_UID }, name: { stringValue: lang === "en" ? "Ironbot" : "아이언봇" }, text: { stringValue: text },
        bot: { booleanValue: true }, reports: { integerValue: "0" }, replyTo: { stringValue: postId } } },
      updateTransforms: [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false } }] }) });
    if (!r.ok) console.error("[board] 답변 게시 실패", r.status);
    return r.ok;
  } catch (e) { console.error("[board] 답변 게시 실패", String((e && e.message) || e).slice(0, 120)); return false; }
}

// 질문 속 종목 찾기: $NVDA, 대문자 티커, 자주 묻는 한글 이름
const NOT_TICKER = new Set("AI ETF ETFS PER PBR ROE EPS CEO CFO IPO FOMC CPI PPI PCE GDP USD KRW US USA UK EU FED SEC NYSE API FAQ OK Q A I PEG RSI MACD DCA YOY QOQ EV IT PC TV VS IRA IRP ISA IRON BOT IRONBOT REIT ADR ATH LLM GPU CPU FCF SPAC HTS MTS ROI BTC ETH LOL WHAT WHY HOW IS THE AND OR BUY SELL".split(" "));
const KO_NAME = { "엔비디아": "NVDA", "테슬라": "TSLA", "애플": "AAPL", "마이크로소프트": "MSFT", "구글": "GOOGL", "알파벳": "GOOGL", "아마존": "AMZN", "메타": "META", "넷플릭스": "NFLX", "브로드컴": "AVGO", "팔란티어": "PLTR", "인텔": "INTC", "마이크론": "MU", "코카콜라": "KO", "일라이릴리": "LLY", "코스트코": "COST", "스타벅스": "SBUX", "디즈니": "DIS" };
export function findTicker(text) {
  const m = /\$([A-Za-z]{1,5}(?:\.[A-Za-z])?)\b/.exec(text); if (m) return m[1].toUpperCase();
  const t2 = text.replace(/애플러빈|메타버스|인텔리/g, " "); // 짧은 이름이 다른 낱말 속에서 걸리지 않게
  for (const k in KO_NAME) if (t2.includes(k)) return KO_NAME[k];
  return (text.match(/(?<![A-Za-z])[A-Z]{2,5}(?![A-Za-z])/g) || []).find((t) => !NOT_TICKER.has(t)) || null;
}
// 공개해도 되는 답변인지 규칙으로 확인: 링크·연락처·매매 지시·수익 보장 금지
export function publicSafe(t) {
  return !!t && t.length >= 10 && !/https?:|www\.|\b[\w-]+\.(com|net|org|io|kr|me|gg)\b|t\.me|카카오톡|카톡|텔레그램|telegram|whatsapp|@[a-z0-9_]{3,}|\d{2,4}-\d{3,4}-\d{4}/i.test(t)
    && !/(매수|매도)\s*(하세요|하십시오|추천|권유드|권합)|사세요|파세요|수익\s*(을)?\s*보장|무조건\s*(오르|상승|수익)|\b(you should (buy|sell)|guaranteed (return|profit)|buy now|sell now)\b/i.test(t);
}
