// 한·영 공용 원본(_tools/app-src/*.js) → js/<이름>-ko.js, js/<이름>-en.js 생성
// 원본에서 언어마다 다른 곳은 ⟦한국어¦English⟧ 로 적는다(문구뿐 아니라 코드도 가능, 한쪽은 비워도 됨). 나머지는 두 언어가 같은 코드.
// 앱·페이지·서버가 함께 쓰는 코드는 원본에 `// @include js/파일.js` 한 줄로 적고, 만들 때 그 파일 내용이 들어간다(그 파일을 고치면 앱도 다시 만들어야 함)
//   만들기: node _tools/stamp-assets.js (이 파일도 함께 실행됨)
//   검사만: node _tools/build-lang.mjs --check
//   js/ 파일을 직접 고쳤을 때 원본으로 되가져오기: node _tools/build-lang.mjs --import app   (app·paper·portfolio)
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath, pathToFileURL } from "url";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SRC = path.join(R, "_tools/app-src");
const lf = (s) => s.replace(/\r\n/g, "\n");
export const sum = (s) => crypto.createHash("sha1").update(lf(String(s))).digest("hex").slice(0, 10); // 줄바꿈 방식(CRLF·LF)과 무관하게 같은 값
const HEAD = /^\/\/ 자동 생성 파일[^\n]*내용 ([0-9a-f]{10})[^\n]*\n/;
const PART = /(\/js\/(\w+)-(ko|en)\.js\?v=)[0-9a-f]*/g; // 나중에 불러오는 조각의 버전 표시
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "");
const jsPath = (name, lang) => path.join(R, `js/${name}-${lang}.js`);
const INC = /^\/\/ @include (\S+)[^\n]*\n/gm;
const VER = /__APPV__/g; // 원본 전체의 해시로 바뀜: 앱과 나중에 불러오는 조각이 같은 배포의 것인지 서로 확인
const shared = (line, f) => lf(fs.readFileSync(path.join(R, f), "utf8")).trimEnd().split("\n").concat("").join(line.endsWith("\r\n") ? "\r\n" : "\n");
const include = (s) => s.replace(INC, shared);

// 버전 표시(?v=내용 해시)를 붙이는 곳: 페이지 → 파일. stamp-assets.js가 고치고 커밋 검사(guard.mjs)가 확인
const COMMON = ["home.js", "account.js", "track.js", "app.css"], CLOCK = ["js/market-clock.js"];
export const STAMPS = { "index.html": ["js/app-ko.js", ...COMMON], "en/index.html": ["js/app-en.js", ...COMMON], "market-hours.html": CLOCK, "en/market-hours.html": CLOCK, "tour.html": CLOCK, "en/tour.html": CLOCK };

// 홈의 맨 위 화면: home.js의 <first> 블록을 그대로 실행해 만들고 #app 안에 미리 넣음(앱 스크립트를 받는 동안에도 보이게). 앱이 뜨면 home.js의 renderHome이 이어서 씀
const MAIN = /(<main id="app">)[\s\S]*?(<\/main>)/;
export function withFirst(html) { // html: "index.html" | "en/index.html" → 새 내용
  const block = (read(path.join(R, "home.js")).match(/\/\* <first>[\s\S]*?\/\* <\/first> \*\//) || [])[0], page = read(path.join(R, html)), EN = html.startsWith("en/");
  if (!block || !MAIN.test(page)) throw new Error("home.js의 <first> 블록이나 " + html + "의 #app을 찾지 못함");
  const top = new Function("EN", "T", block + "\nreturn firstHome({ p: false, mk: '<span class=\"mk\" data-mk></span>', q: '', dl: '' });")(EN, (ko, en) => (EN ? en : ko));
  return page.replace(MAIN, (_, a, b) => a + top + '<i id="hFirst" aria-hidden="true"></i>' + b);
}

export function pick(src, lang) {
  const out = src.replace(/⟦([^⟦⟧¦]*)¦([^⟦⟧¦]*)⟧/g, (_, ko, en) => (lang === "en" ? en : ko));
  const bad = out.search(/[⟦⟧¦]/);
  if (bad >= 0) throw new Error(`⟦한국어¦English⟧ 짝이 맞지 않음: …${out.slice(Math.max(0, bad - 40), bad + 40)}…`);
  return out;
}
const edited = (s) => { const t = lf(s), m = t.match(HEAD); return !!t && (!m || sum(t.replace(HEAD, "")) !== m[1]); };

export function buildLang(check) {
  const names = fs.readdirSync(SRC).filter((x) => x.endsWith(".js")).map((x) => x.slice(0, -3)).sort((a, b) => (a === "app") - (b === "app")); // app은 조각들의 버전을 담으므로 마지막
  const made = {}, todo = [], errors = [], ver = sum(names.map((n) => include(fs.readFileSync(path.join(SRC, n + ".js"), "utf8"))).join(""));
  for (const n of names) for (const lang of ["ko", "en"]) {
    const body = pick(include(fs.readFileSync(path.join(SRC, n + ".js"), "utf8")), lang).replace(VER, ver)
      .replace(PART, (m, pre, part, l) => { const t = made[`${part}-${l}`]; if (!t) throw new Error(`${n}: ${part}-${l}.js 원본이 없음`); return pre + sum(t); });
    const eol = body.includes("\r\n") ? "\r\n" : "\n";
    const text = made[`${n}-${lang}`] = `// 자동 생성 파일 — 직접 고치지 말고 _tools/app-src/${n}.js를 고친 뒤 node _tools/stamp-assets.js 실행 (내용 ${sum(body)})${eol}` + body;
    const p = jsPath(n, lang), old = read(p);
    if (lf(old) === lf(text)) continue;
    if (edited(old)) { errors.push(`js/${n}-${lang}.js: 직접 고친 내용이 있음 → node _tools/build-lang.mjs --import ${n} (js/의 내용을 원본으로 가져옴)`); continue; } // 덮어써서 잃지 않게 멈춤
    todo.push([p, text, `js/${n}-${lang}.js`]);
  }
  if (errors.length) throw new Error("한·영 파일 생성 중단\n" + errors.join("\n"));
  if (check && todo.length) throw new Error("원본과 다른 파일(node _tools/stamp-assets.js 필요): " + todo.map((x) => x[2]).join(", "));
  if (check) for (const h of ["index.html", "en/index.html"]) if (lf(withFirst(h)) !== lf(read(path.join(R, h)))) throw new Error(h + "의 맨 위 화면이 home.js와 다름(node _tools/stamp-assets.js 필요)");
  for (const [p, text, name] of todo) { fs.writeFileSync(p, text); console.log("생성", name); }
  return todo.length;
}

// ── 되가져오기: 두 파일을 줄끼리 맞춘 뒤 다른 부분만 ⟦한국어¦English⟧로 표시 ──
const tok = (s) => s.match(/<\/?[a-zA-Z][\w-]*|[<>"'`{}$]|[^<>"'`{}$]+/g) || [];
const both = (u, v) => { // 앞뒤 같은 공백은 표시 밖으로
  let s = 0; while (s < u.length && s < v.length && u[s] === v[s] && /\s/.test(u[s])) s++;
  let e = 0; while (e < u.length - s && e < v.length - s && u[u.length - 1 - e] === v[v.length - 1 - e] && /\s/.test(u[u.length - 1 - e])) e++;
  return u.slice(0, s) + "⟦" + u.slice(s, u.length - e) + "¦" + v.slice(s, v.length - e) + "⟧" + u.slice(u.length - e);
};
function mergeLine(x, y) {
  if (x === y) return x;
  const a = tok(x), b = tok(y), n = a.length, m = b.length, d = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + a[i].length : Math.max(d[i + 1][j], d[i][j + 1]);
  let i = 0, j = 0, o = "", u = "", v = "";
  const flush = () => { if (u || v) o += both(u, v); u = v = ""; };
  while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) { flush(); o += a[i++]; j++; } else if (j >= m || (i < n && d[i + 1][j] >= d[i][j + 1])) u += a[i++]; else v += b[j++]; }
  flush(); return o;
}
function differ(x, y) { // 0 = 같은 줄, 1 = 전혀 다른 줄
  if (x === y) return 0;
  const a = new Map(); let same = 0; for (const t of tok(x)) a.set(t, (a.get(t) || 0) + 1);
  for (const t of tok(y)) if (a.get(t) > 0) { a.set(t, a.get(t) - 1); same += t.length; }
  return 1 - (2 * same) / (x.length + y.length || 1);
}
export function merge(ko, en) {
  const A = ko.split(/(?<=\n)/), B = en.split(/(?<=\n)/), n = A.length, m = B.length, W = Math.abs(n - m) + 60, GAP = 0.55; // 줄 끝(\n)을 포함한 줄 단위
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity)), S = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)); D[n][m] = 0;
  for (let i = n; i >= 0; i--) for (let j = Math.min(m, i + W); j >= Math.max(0, i - W); j--) {
    if (i < n && j < m) { const c = D[i + 1][j + 1] + differ(A[i], B[j]); if (c < D[i][j]) { D[i][j] = c; S[i][j] = 1; } }
    if (i < n && D[i + 1][j] + GAP < D[i][j]) { D[i][j] = D[i + 1][j] + GAP; S[i][j] = 2; }
    if (j < m && D[i][j + 1] + GAP < D[i][j]) { D[i][j] = D[i][j + 1] + GAP; S[i][j] = 3; }
  }
  let i = 0, j = 0, o = "", u = "", v = "";
  const flush = () => { if (u || v) o += "⟦" + u + "¦" + v + "⟧"; u = v = ""; };
  while (i < n || j < m) { const s = S[i][j]; if (s === 1) { flush(); o += mergeLine(A[i++], B[j++]); } else if (s === 2) u += A[i++]; else if (s === 3) v += B[j++]; else throw new Error("줄 맞추기 실패"); }
  flush(); return o;
}
export function importLang(name) {
  const get = (lang) => { const s = read(jsPath(name, lang)); if (!s) throw new Error(`js/${name}-${lang}.js 없음`); return s.replace(/^\/\/ 자동 생성 파일[^\n]*\n/, "").replace(PART, (m, pre) => pre + "0").replace(/(\bAPPV={1,3}")[0-9a-f]{10}(?=")/g, "$1__APPV__"); };
  const ko = get("ko"), en = get("en"); let src = merge(ko, en);
  for (const [line, f] of read(path.join(SRC, name + ".js")).matchAll(INC)) { // 넣었던 파일은 다시 한 줄로
    const t = shared(line, f); if (!src.includes(t)) throw new Error(`js/${name}-*.js 안의 ${f} 내용이 바뀜 → ${f}을(를) 고칠 것`);
    src = src.replace(t, () => line);
  }
  if (pick(include(src), "ko") !== ko || pick(include(src), "en") !== en) throw new Error("되가져온 원본이 두 파일과 다름(저장하지 않음)");
  fs.writeFileSync(path.join(SRC, name + ".js"), src);
  for (const [lang, body] of [["ko", ko], ["en", en]]) fs.writeFileSync(jsPath(name, lang), `// 자동 생성 파일 — 내용 ${sum(body)}\n` + body); // 원본에 옮겼으므로 다시 만들어도 됨
  return buildLang();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const k = process.argv.indexOf("--import");
  try {
    if (k > 0) { importLang(String(process.argv[k + 1] || "")); console.log("원본으로 가져옴. 이어서 node _tools/stamp-assets.js 실행"); }
    else { const n = buildLang(process.argv.includes("--check")); console.log(n ? `${n}개 생성` : "한·영 파일이 원본과 일치"); }
  } catch (e) { console.error(e.message); process.exit(1); }
}
