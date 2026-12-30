// 이용자 화면에서 난 오류를 종류별 횟수로만 셈. 누가 냈는지 알 수 있는 값(IP·로그인·주소·검색어)은 받지도 저장하지도 않음
const FILE = /^[\w.-]{1,40}:\d{1,6}$/, VIEW = /^[a-z]{1,14}$/, VER = /^[\w-]{1,16}$/, BROWSER = /^(chrome|safari|firefox|edge|samsung|inapp|other)$/;
export const MAX_KINDS = 200, KEEP_DAYS = 14;
export const errKey = (at = Date.now()) => "err:" + new Date(at + 9 * 36e5).toISOString().slice(0, 10); // 한국 날짜

// 오류 글에 섞일 수 있는 개인 정보(주소·전자우편·적은 글·긴 숫자)를 지우고 정해진 모양만 통과. 안 맞으면 null
export function cleanErr(body) {
  let b = body; if (Buffer.isBuffer(b)) b = b.toString("utf8");
  if (typeof b === "string") { if (b.length > 1500) return null; try { b = JSON.parse(b); } catch { return null; } }
  if (!b || typeof b !== "object" || typeof b.m !== "string") return null;
  const m = b.m.slice(0, 600)
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, "<주소>").replace(/\S+@\S+/g, "<메일>")
    .replace(/"[^"]*"?|'[^']*'?|`[^`]*`?/g, (q, i, s) => (/^["'`][\w$.\[\]-]{0,40}["'`]$/.test(q) && /(reading|setting|property|evaluating) $/.test(s.slice(0, i)) ? q : '"…"')) // 따옴표 안은 코드 이름이 오는 자리에서만 남김(이용자가 친 말이 섞이지 않게)
    .replace(/[^\x20-\x7e가-힣<>…]+/g, " ").replace(/\d{4,}/g, "#").replace(/\s+/g, " ").trim().slice(0, 140);
  if (!m) return null;
  const pick = (v, re) => (typeof v === "string" && re.test(v) ? v : "?");
  return [pick(b.f, FILE), m, pick(b.w, VIEW) + "/" + (b.l === "en" ? "en" : "ko"), pick(b.b, BROWSER), pick(b.v, VER)].join(" | ");
}

// store(명령) = Upstash 요청. 하루 200종류까지만 이름을 남기고 그 뒤로는 합계만 셈
export async function saveErr(line, store) {
  const k = errKey(); const [n, known] = await Promise.all([store(["HLEN", k]), store(["HEXISTS", k, line])]);
  const room = known || n < MAX_KINDS + 1;
  await store(["HINCRBY", k, "합계", 1]); if (room) await store(["HINCRBY", k, line, 1]);
  if (!n) await store(["EXPIRE", k, KEEP_DAYS * 86400]);
  if (room && !known) console.warn("[화면 오류] " + line); // 처음 본 종류만 서버 기록에 한 줄
}
export async function readErr(day, store) {
  const a = (await store(["HGETALL", "err:" + day])) || [], o = []; let total = 0;
  for (let i = 0; i + 1 < a.length; i += 2) if (a[i] === "합계") total = +a[i + 1]; else o.push({ n: +a[i + 1], what: a[i] });
  return { day, total, kinds: o.length, list: o.sort((x, y) => y.n - x.n) };
}
