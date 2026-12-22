// 한·영 공용 원본(_tools/app-src/*.js) → js/<이름>-ko.js, js/<이름>-en.js 생성
// 원본에서 언어마다 다른 곳은 ⟦한국어¦English⟧ 로 적는다. 나머지는 두 언어가 같은 코드.
// 실행: node _tools/stamp-assets.js (이 파일도 함께 실행됨). 검사만: node _tools/build-lang.mjs --check
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath, pathToFileURL } from "url";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SRC = path.join(R, "_tools/app-src");
const lf = (s) => s.replace(/\r\n/g, "\n");
const sum = (s) => crypto.createHash("sha1").update(lf(s)).digest("hex").slice(0, 10);
const HEAD = /^\/\/ 자동 생성 파일[^\n]*내용 ([0-9a-f]{10})[^\n]*\n/;
export function pick(src, lang) {
  const out = src.replace(/⟦([^⟦⟧¦]*)¦([^⟦⟧¦]*)⟧/g, (_, ko, en) => (lang === "en" ? en : ko));
  const bad = out.search(/[⟦⟧¦]/);
  if (bad >= 0) throw new Error(`⟦한국어¦English⟧ 짝이 맞지 않음: …${out.slice(Math.max(0, bad - 40), bad + 40)}…`);
  return out;
}
export function buildLang(check) {
  const todo = [], errors = [];
  for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith(".js"))) for (const lang of ["ko", "en"]) {
    const name = `js/${f.replace(/\.js$/, "")}-${lang}.js`, p = path.join(R, name);
    const body = pick(fs.readFileSync(path.join(SRC, f), "utf8"), lang), eol = body.includes("\r\n") ? "\r\n" : "\n";
    const text = `// 자동 생성 파일 — 직접 고치지 말고 _tools/app-src/${f}를 고친 뒤 node _tools/stamp-assets.js 실행 (내용 ${sum(body)})${eol}` + body;
    const old = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
    if (lf(old) === lf(text)) continue;
    // 생성된 파일을 직접 고친 흔적이 있으면 덮어쓰지 않고 멈춤(고친 내용이 사라지지 않게)
    const m = lf(old).match(HEAD);
    if (old && (!m || sum(lf(old).replace(HEAD, "")) !== m[1])) { errors.push(`${name}: 직접 고친 내용이 있음 → 같은 수정을 _tools/app-src/${f}에 옮긴 뒤 이 파일을 지우고 다시 실행`); continue; }
    todo.push([p, text, name]);
  }
  if (errors.length) throw new Error("한·영 파일 생성 중단\n" + errors.join("\n"));
  if (check && todo.length) throw new Error("원본과 다른 파일(node _tools/stamp-assets.js 필요): " + todo.map((x) => x[2]).join(", "));
  for (const [p, text, name] of todo) { fs.writeFileSync(p, text); console.log("생성", name); }
  return todo.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const n = buildLang(process.argv.includes("--check")); console.log(n ? `${n}개 생성` : "한·영 파일이 원본과 일치"); } catch (e) { console.error(e.message); process.exit(1); }
}
