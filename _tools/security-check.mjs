// 보안 점검(읽기 전용): node _tools/security-check.mjs [--history] [--live]
//   기본       저장소 파일의 비밀값 모양, 저장소에 넣지 않을 파일, 서버 외부 요청의 시간 제한
//   --history  지금까지의 모든 커밋 기록에서도 비밀값을 찾음(약 20초)
//   --live     운영 사이트에서 내부 파일이 막혀 있는지, 보안 헤더가 붙는지 확인
// 찾은 비밀값은 앞 4글자만 표시한다. 비밀값·내부 파일 노출이나 시간 제한 없는 요청이 있으면 종료 코드 1.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SECRETS, isSecretPath } from "../.claude/hooks/guard.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), has = (k) => process.argv.includes(k);
const PUBLIC = /^AIza/; // Firebase 웹 키: 브라우저에 공개되는 값(보호는 firestore.rules와 허용 도메인이 함)
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1.5e9 });
const show = (v) => `${v.slice(0, 4)}…(${v.length}자)`;
let bad = 0; const line = (ok, text) => { if (!ok) bad++; console.log(ok ? "✓" : "✗", text); };
const scan = (text, add) => { for (const [kind, re] of Object.entries(SECRETS)) for (const [v] of text.matchAll(re)) if (!PUBLIC.test(v)) add(kind, v); };

// 1. 지금 파일
const files = git("ls-files", "-z").split("\0").filter(Boolean), found = new Map();
for (const f of files) {
  if (/\.(png|jpe?g|webp|gif|ico|woff2?|mp4|pdf)$/i.test(f) || !fs.existsSync(path.join(ROOT, f))) continue;
  scan(fs.readFileSync(path.join(ROOT, f), "utf8"), (kind, v) => found.set(v, `${kind} ${show(v)} ${f}`));
}
line(!found.size, `저장소 파일 ${files.length}개의 비밀값: ${found.size}건${[...found.values()].map((x) => "\n    " + x).join("")}`);
const secretFiles = files.filter(isSecretPath);
line(!secretFiles.length, `저장소에 들어간 비밀 파일: ${secretFiles.length}개 ${secretFiles.join(", ")}`);

// 2. 커밋 기록
if (has("--history")) {
  const old = new Map(); let commit = "";
  for (const l of git("log", "-p", "--all", "--no-color", "-U0", "--", ".", ":!img", ":!*.png", ":!js", ":!worldmap.js").split("\n")) {
    if (l.startsWith("commit ")) commit = l.slice(7, 14); else if (l[0] === "+") scan(l, (kind, v) => old.set(v, `${kind} ${show(v)} 커밋 ${commit}`));
  }
  line(!old.size, `커밋 기록 전체의 비밀값: ${old.size}건${[...old.values()].map((x) => "\n    " + x).join("")}`);
}

// 3. 서버가 밖으로 보내는 요청의 시간 제한(없으면 상대 서버가 멈출 때 우리 화면도 함께 멈춤)
let all = 0; const open = [];
for (const f of fs.readdirSync(path.join(ROOT, "api")).filter((x) => x.endsWith(".js"))) {
  const s = fs.readFileSync(path.join(ROOT, "api", f), "utf8"), rows = s.split("\n");
  for (const m of s.matchAll(/\bfetch\(/g)) {
    const n = s.slice(0, m.index).split("\n").length;
    if (/^\s*(\/\/|\*)/.test(rows[n - 1]) || /['"]function |\+ '|return ready/.test(rows[n - 1])) continue; // 주석과 브라우저로 보내는 글자
    let i = m.index + m[0].length, depth = 1, q = "";
    while (i < s.length && depth) { const c = s[i]; if (q) { if (c === "\\") i++; else if (c === q) q = ""; } else if (/["'`]/.test(c)) q = c; else if (c === "(") depth++; else if (c === ")") depth--; i++; }
    all++; if (!/signal/.test(s.slice(m.index, i))) open.push(`api/${f}:${n}`);
  }
}
line(!open.length, `서버 외부 요청 ${all}곳 중 시간 제한이 없는 곳: ${open.length}${open.length ? "\n    " + open.join(" ") : ""}`);

// 4. 운영 사이트
if (has("--live")) {
  const B = "https://astroiron.com", get = (p) => fetch(B + p, { redirect: "manual", headers: { "User-Agent": "astroiron-audit" }, signal: AbortSignal.timeout(20000) });
  const inner = ["/package.json", "/vercel.json", "/firestore.rules", "/.gitignore", "/.env", "/.git/config", "/CLAUDE.md", "/.claude/settings.json", "/docs/ASTROIRON_AUDIT.md", "/_tools/smoke.mjs", "/api/_fin_core.js", "/marketing/", "/_archive/"];
  const st = await Promise.all(inner.map(async (p) => [p, (await get(p)).status])), leak = st.filter(([, s]) => s === 200);
  line(!leak.length, `내부 파일 ${inner.length}곳이 막혀 있음${leak.length ? " — 열림: " + leak.map(([p]) => p).join(", ") : ""}`);
  const h = (await get("/")).headers, miss = ["content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"].filter((k) => !h.get(k));
  line(!miss.length, `보안 헤더 6종${miss.length ? " — 빠짐: " + miss.join(", ") : ""}`);
}
console.log(bad ? `실패 ${bad}건` : "통과");
process.exitCode = bad ? 1 : 0;
