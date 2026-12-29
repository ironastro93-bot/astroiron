// Claude Code 훅. 막기(deny)와 묻기(ask)만 내보내고 허용(allow)은 내보내지 않으므로 기존 권한이 넓어지지 않는다.
//   shell   명령 실행 전: 배포·파괴적 명령·비밀 파일·알림 발송 주소 확인, git commit이면 핵심 검사
//   file    파일 수정 전: 비밀 파일, 만들어지는 파일(js/*-ko.js 등), 글 속의 비밀값
//   edited  파일 수정 뒤: 그 파일의 문법
//   stop    답변을 끝낼 때: 바뀐 코드가 핵심 검사를 통과하는지(같은 실패로는 한 번만 막음)
//   check   손으로 실행: node .claude/hooks/guard.mjs check
// 시험: node .claude/hooks/guard.test.mjs
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { execFile, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = process.env.CLAUDE_PROJECT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const slash = (p) => String(p).replace(/\\/g, "/").replace(/^\/([a-zA-Z])(?=\/|$)/, "$1:"); // Git Bash의 /c/… → c:/…
const abs = (dir, p) => slash(path.resolve(slash(dir), slash(p) || "."));
const asked = new Map();
const git = (dir, ...a) => { // 읽기 전용 질문만. 실패하면 null, 한 번 실행되는 동안 같은 질문은 다시 묻지 않음
  const k = [dir, ...a].join("\0");
  if (!asked.has(k)) { let v = null; try { v = execFileSync("git", ["-C", dir, "-c", "core.quotepath=off", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 28 }); } catch { /* null */ } asked.set(k, v); }
  return asked.get(k);
};
const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);

// ── 비밀 파일과 비밀값 ──
export const isSecretPath = (p) => {
  const b = slash(p).split("/").pop().toLowerCase();
  if (/^\.env\.(example|sample|template)$/.test(b)) return false;
  return /^\.env($|[.*?[{])|\.(pem|p12|pfx|key)$|^id_(rsa|dsa|ecdsa|ed25519)$|service-?account.*\.json$|firebase-adminsdk.*\.json$|^credentials\.json$/.test(b);
};
export const SECRETS = {
  "비공개 키": /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----(?:\\n|\s)*[A-Za-z0-9+/=]{20,}/g,
  "Anthropic 키": /sk-ant-[A-Za-z0-9_-]{20,}/g,
  "OpenAI류 키": /\bsk-(?:proj-|or-v1-)?[A-Za-z0-9]{32,}/g,
  "NVIDIA 키": /nvapi-[A-Za-z0-9_-]{20,}/g,
  "Groq 키": /\bgsk_[A-Za-z0-9]{20,}/g,
  "GitHub 토큰": /\bgh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/g,
  "AWS 키": /\bAKIA[0-9A-Z]{16}\b/g,
  "토스 비밀키": /\b(?:live|test)_g?sk_[A-Za-z0-9]{10,}/g,
  "구글 키": /\bAIza[0-9A-Za-z_-]{35}/g,
  "Slack 토큰": /\bxox[baprs]-[A-Za-z0-9-]{10,}/g,
  "이름에 SECRET·TOKEN 등이 붙은 값": /(?:SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY)["']?\s*[:=]\s*["'][A-Za-z0-9_\-/+=]{24,}["']/g,
};
export function findSecrets(text, root) { // 이미 저장소에 있는 값(공개용 Firebase 웹 키 등)은 새로 새는 것이 아니므로 뺌. 값은 앞 4글자만 보여 줌
  const hit = new Map();
  for (const [kind, re] of Object.entries(SECRETS)) for (const [v] of String(text).matchAll(re)) hit.set(v, kind);
  return [...hit].filter(([v]) => git(root, "grep", "-lF", "-e", v, "HEAD") === null).map(([v, kind]) => `${kind}(${v.slice(0, 4)}…, ${v.length}자)`);
}

// ── 만들어지는 파일 ──
const generated = (p) => /(^|\/)js\/(app|paper|portfolio)-(ko|en)\.js$/.exec(slash(p));
const genWhy = (m) => `${m[0].replace(/^\//, "")}은(는) 만들어지는 파일이라 직접 고치면 다음 생성 때 막힙니다. _tools/app-src/${m[2]}.js를 고친 뒤 node _tools/stamp-assets.js를 실행하세요.`;

// ── 셸 명령을 단순 명령 목록으로 나눔: 따옴표를 지키고, heredoc 본문은 뺌(셸에 넣는 것만 남김) ──
export function parse(text, ps) {
  const src = ps
    ? String(text).replace(/@(['"])\r?\n[\s\S]*?\n\1@/g, "''")
    : String(text).replace(/(?<!<)<<(?!<)-?[ \t]*(['"]?)([\w.-]+)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2[ \t]*(?=\n|$|\))/g, (m, q, t, rest, body, at, all) =>
      rest + (/(^|[\s;&|(])(ba|da|z)?sh(\s+-\w+)*\s*$/.test(all.slice(all.lastIndexOf("\n", at) + 1, at)) ? "\n" + body : ""));
  const out = []; let cur = [], redir = [], tok = "", has = false, q = "", op = "";
  const endTok = () => { if (has) { if (op) { redir.push([op, tok]); op = ""; } else cur.push(tok); } tok = ""; has = false; };
  const endCmd = () => { endTok(); op = ""; if (cur.length || redir.length) out.push(Object.assign(cur, { redir })); cur = []; redir = []; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (q) {
      if (c === q) q = "";
      else if (q === '"' && c === "$" && n === "(") {
        let e = i + 2, d = 1; while (e < src.length && d) { if (src[e] === "(") d++; else if (src[e] === ")") d--; e++; }
        out.push(...parse(src.slice(i + 2, e - 1), ps)); tok += "$"; i = e - 1;
      }
      else if (q === '"' && ((!ps && c === "\\" && /["\\$`\n]/.test(n || "")) || (ps && c === "`"))) { tok += n ?? ""; i++; }
      else tok += c;
    } else if (c === "'" || c === '"') { q = c; has = true; }
    else if (c === (ps ? "`" : "\\")) { i++; if (n === "\r" && src[i + 1] === "\n") i++; else if (n !== "\n") { tok += n ?? ""; has = true; } }
    else if (c === "#" && !has) { const e = src.indexOf("\n", i); i = (e < 0 ? src.length : e) - 1; }
    else if (c === "$" && n === "{") { const e = src.indexOf("}", i); tok += src.slice(i, e < 0 ? src.length : e + 1); i = e < 0 ? src.length : e; has = true; }
    else if (c === "<" || c === ">" || (c === "&" && n === ">")) {
      if (/^\d+$/.test(tok)) { tok = ""; has = false; }
      endTok(); let e = i + 1; while (/[<>&|]/.test(src[e] || "")) e++; op = src.slice(i, e); i = e - 1;
    }
    else if (/[ \t\r]/.test(c)) endTok();
    else if (/[;&|\n()`]/.test(c) || (/[{}]/.test(c) && !has && /[\s;]|^$/.test(n || ""))) endCmd();
    else { tok += c; has = true; }
  }
  endCmd();
  return out;
}

const KEEP_ENV = /^(HOME|USERPROFILE|TMP|TEMP|TMPDIR|PWD)$/;
const expand = (s, vars) => s
  .replace(/\$\{?(?:env:)?([A-Za-z_]\w*)\}?/g, (m, n) => vars[n] ?? (KEEP_ENV.test(n) ? process.env[n] ?? m : m))
  .replace(/^~(?=[/\\]|$)/, () => os.homedir());

// 폴더째 지우기: 임시 폴더는 통과, 프로젝트·사용자 폴더 전체는 막음, 나머지는 물음
function removal(targets, dir) {
  if (!targets.length) return ["ask", "폴더째 지우는 명령인데 대상을 미리 알 수 없습니다."];
  const ask = [];
  for (const t of targets) {
    const full = abs(dir, slash(t).replace(/\/?\.?\*$/, "") || "."), low = (full.replace(/\/$/, "") + "/").toLowerCase();
    if (/\/\.git\/$/.test(low) || [ROOT, os.homedir()].some((x) => (slash(x) + "/").toLowerCase().startsWith(low))) return ["deny", `프로젝트나 사용자 폴더 전체를 지우는 명령이라 막습니다: ${t}`];
    if (!/\/(tmp|temp|scratchpad|node_modules)\//.test(low.split("$")[0]) || (/\$/.test(t) && /\.\./.test(t))) ask.push(t);
  }
  return ask.length ? ["ask", `폴더째 지웁니다. 되돌릴 수 없으니 대상을 확인하세요: ${ask.slice(0, 4).join(", ")}`] : null;
}

function gitRule(t, ctx) {
  let dir = ctx.dir, i = 1;
  while (/^-/.test(t[i] || "")) { if (t[i] === "-C") dir = abs(dir, t[i + 1] || "."); i += t[i] === "-C" || t[i] === "-c" ? 2 : 1; }
  const sub = t[i], a = t.slice(i + 1), rest = a.filter((x) => !x.startsWith("-"));
  const long = (...f) => a.some((x) => f.includes(x.split("=")[0])), short = (ch) => a.some((x) => /^-[a-zA-Z]+$/.test(x) && x.includes(ch));
  if (sub === "push") {
    if (long("--dry-run") || short("n")) return null;
    const refs = rest.slice(1).map((r) => r.replace(/^\+/, "")), to = (r) => (r.split(":")[1] ?? r).replace(/^refs\/heads\//, "");
    const cur = (git(dir, "branch", "--show-current") || "").trim();
    const main = long("--all", "--mirror") || (refs.length ? refs.some((r) => to(r) === "main" || (to(r) === "HEAD" && cur === "main")) : cur === "main");
    const hard = long("--force", "--force-with-lease", "--mirror", "--delete") || short("f") || short("d") || rest.some((r, k) => k && /^[+:]/.test(r));
    if (main && hard) return ["deny", "운영 브랜치(main)를 강제로 덮어쓰거나 지우는 명령은 막습니다. 되돌리려면 git revert 커밋을 새로 올리세요."];
    if (!main) return hard && !(long("--force-with-lease") && !long("--delete", "--mirror") && !short("f") && !short("d")) ? ["ask", "원격 브랜치를 덮어쓰거나 지웁니다."] : null;
    const from = refs.map((r) => r.split(":")[0]).find((r) => /^[\w./-]+$/.test(r)) || "HEAD";
    const log = (git(dir, "log", "--oneline", "-10", `origin/main..${from}`) || "").trim();
    return ["ask", "운영 배포입니다. 승인하면 astroiron.com에 바로 반영됩니다.\n올라갈 커밋:\n" + (log || "(없거나 확인하지 못함)")];
  }
  if (sub === "add") { ctx.adds.push({ dir, args: a }); return rest.some(isSecretPath) ? ["deny", "비밀 파일은 저장소에 넣지 않습니다."] : null; }
  if (sub === "commit") { const k = a.indexOf("--"); ctx.commit = { dir, all: long("--all") || short("a"), paths: k < 0 ? [] : a.slice(k + 1) }; return null; }
  const loses = (paths) => paths.some((x) => /\$/.test(x)) || (paths.length > 0 && (git(dir, "diff", "HEAD", "--name-only", "-z", "--", ...paths) ?? "?").split("\0").some((f) => f && !generated(f)));
  const lose = {
    reset: () => long("--hard"), clean: () => (short("f") || long("--force")) && !short("n") && !long("--dry-run"),
    checkout: () => long("--force") || short("f") || loses(a.includes("--") ? a.slice(a.indexOf("--") + 1) : rest.filter((x) => fs.existsSync(abs(dir, x)))),
    restore: () => (long("--worktree") || short("W") || !(long("--staged") || short("S"))) && loses(rest),
    switch: () => long("--force", "--discard-changes") || short("f"), branch: () => short("D"), stash: () => /^(drop|clear)$/.test(rest[0] || ""),
    worktree: () => rest[0] === "remove" && (long("--force") || short("f")), "update-ref": () => short("d"), reflog: () => /^(expire|delete)$/.test(rest[0] || ""),
    "filter-branch": () => true, "filter-repo": () => true,
  }[sub];
  return lose && lose() ? ["ask", `저장하지 않은 작업이나 기록이 사라질 수 있는 명령입니다: git ${[sub, ...a].join(" ").slice(0, 90)}\n이 폴더는 여러 채팅이 함께 쓰므로 다른 채팅의 작업이 섞여 있는지 확인하세요.`] : null;
}

const PUSH_API = /\/api\/push-(daily|earnings)\b/;
const NET = /^(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod|start-bitstransfer)$/;
const NAMES_ONLY = /^(ls|dir|get-childitem|gci|test|\[|\[\[|test-path|echo|printf|write-output|write-host|rm|remove-item|touch|find|for|case|mkdir)$/; // 파일 이름만 다루고 내용은 내보내지 않는 명령

function oneRule(cmd, ctx) {
  let t = [...cmd];
  for (;;) { // 앞에 붙은 변수 대입과 감싸는 명령을 벗김
    const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(t[0] || "");
    if (m && !ctx.ps) { ctx.vars[m[1]] = expand(m[2], ctx.vars); t.shift(); }
    else if (ctx.ps && /^\$[A-Za-z_]\w*$/.test(t[0] || "") && t[1] === "=") { if (t.length === 3) ctx.vars[t[0].slice(1)] = expand(t[2], ctx.vars); t = t.slice(2); }
    else if (/^(time|nohup|command|builtin|exec|sudo|then|do|else|elif|if|while|until|!)$/.test(t[0] || "")) t.shift();
    else if (t[0] === "env" && t.length > 1) { t.shift(); while (/^-/.test(t[0] || "")) t.shift(); }
    else if (t[0] === "timeout") { t.shift(); while (/^-/.test(t[0] || "")) t.shift(); t.shift(); }
    else if (t[0] === "xargs") { t.shift(); while (/^-/.test(t[0] || "")) if (/^-[IndPLs]$/.test(t.shift())) t.shift(); }
    else if (/^(npx|bunx|pnpx)$/.test(t[0] || "")) { t.shift(); while (/^-/.test(t[0] || "")) if (/^(-p|--package)$/.test(t.shift())) t.shift(); }
    else break;
  }
  t = t.map((x) => expand(x, ctx.vars));
  for (const [op, f] of cmd.redir || []) {
    const file = expand(f, ctx.vars);
    if (op.startsWith("<") && isSecretPath(file)) return ["deny", `비밀 파일은 읽지 않습니다: ${path.basename(file)}`];
    if (op.includes(">") && generated(file)) return ["deny", genWhy(generated(file))];
  }
  if (!t.length) return null;
  const name = slash(t[0]).split("/").pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1)$|@[\w.^~-]+$/, ""), a = t.slice(1), all = a.join(" "), first = a.find((x) => !x.startsWith("-")) || "";

  if (/^(export|declare|local|readonly)$/.test(name)) { for (const x of cmd.slice(1)) { const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(x); if (m) ctx.vars[m[1]] = expand(m[2], ctx.vars); } return null; }
  if (/^(cd|pushd|set-location|sl)$/.test(name)) { if (first && !/\$/.test(first)) ctx.dir = abs(ctx.dir, first); return null; }
  if (/^(ba|da|z)?sh$/.test(name) && a.some((x) => /^-\w*c$/.test(x))) return inner(a[a.findIndex((x) => /^-\w*c$/.test(x)) + 1] || "", ctx, false);
  if (/^(pwsh|powershell)$/.test(name)) { const k = a.findIndex((x) => /^-c(ommand)?$/i.test(x)); return k < 0 ? null : inner(a.slice(k + 1).join(" "), ctx, true); }
  if (name === "git") return gitRule(t, ctx);

  if (PUSH_API.test(all) && (NET.test(name) || (/^(node|bun|deno|python3?)$/.test(name) && /https?:|fetch|request/.test(all)))) return ["deny", "이용자에게 알림을 보내는 주소라 확인용으로도 부르지 않습니다(/api/push-daily, /api/push-earnings)."];
  if (name === "set-executionpolicy") return ["deny", "PowerShell 실행 정책은 바꾸지 않습니다."];
  if (/^(vercel|vc)$/.test(name)) {
    if (first === "env" && a.includes("pull")) return ["deny", "운영 환경변수를 내려받으면 비밀값이 이 PC에 파일로 남습니다. 값은 소유자가 Vercel에서 직접 다룹니다."];
    return /^(ls|list|inspect|logs?|whoami|help)$/.test(first) || (!first && a.every((x) => /^(--version|-v|--help|-h)$/.test(x)) && a.length) ? null : ["ask", "Vercel 배포나 설정을 바꾸는 명령입니다."];
  }
  if (name === "firebase" && /^(deploy|firestore:|auth:import|functions:delete|hosting:|database:)/.test(first)) return ["ask", "운영 Firebase(규칙·데이터·배포)를 바꾸는 명령입니다. 변경 요약·영향·되돌리는 방법을 먼저 알리세요."];
  if (name === "gh" && (/^(pr merge|release (create|delete|edit)|secret|variable|repo (delete|edit|archive|rename)|workflow (run|disable))/.test(a.filter((x) => !x.startsWith("-")).join(" ")) || (first === "api" && a.some((x) => /^(-X|--method|-f|-F|--field|--raw-field|--input)/.test(x))))) return ["ask", "GitHub 저장소의 상태를 바꾸는 명령입니다."];
  if (/^(npm|pnpm|yarn)$/.test(name) && /^(publish|unpublish)$/.test(first)) return ["ask", "패키지를 공개로 올리는 명령입니다."];
  if ((NET.test(name) && /upstash\.io/i.test(all)) || (/^redis-cli$/.test(name)) || (!/^(echo|printf|grep|rg)$/.test(name) && /\bflush(all|db)\b/i.test(all))) return ["ask", "운영 저장소(Upstash)에 직접 보내는 명령입니다."];

  const rmLike = ctx.ps ? /^(rm|ri|del|rd|rmdir|erase|remove-item)$/ : /^(rm|remove-item)$/;
  if (rmLike.test(name) && (a.some((x) => (ctx.ps ? /^-r/i : /^(-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)$/).test(x)) || /(^| )\/s( |$)/i.test(all))) {
    const drop = new Set(); a.forEach((x, k) => { if (/^-(erroraction|ea|include|exclude|filter|warningaction)$/i.test(x)) drop.add(k + 1); });
    return removal(a.filter((x, k) => !drop.has(k) && !/^-|^\/[sq]$/i.test(x)).flatMap((x) => (ctx.ps ? x.split(",").filter(Boolean) : [x])), ctx.dir);
  }
  if (name === "find" && (a.includes("-delete") || /-exec(dir)? (rm|\S*\/rm) /.test(all))) return removal(a.slice(0, Math.max(0, a.findIndex((x) => /^[-(!]/.test(x)))), ctx.dir);

  if ((/^(printenv|env)$/.test(name) && !a.length) || (/^(get-childitem|gci|ls|dir)$/.test(name) && /^env:/i.test(first))) return ["ask", "환경변수 전체를 화면에 내보냅니다. 비밀값이 섞여 있을 수 있습니다."];
  if (!NAMES_ONLY.test(name)) {
    const skip = /^(grep|egrep|rg|sed|awk|select-string)$/.test(name) ? a.indexOf(first) : -1; // 찾을 글자
    const bad = a.find((x, k) => k !== skip && !/^https?:/i.test(x) && isSecretPath(x));
    if (bad) return ["deny", `비밀 파일은 읽거나 옮기지 않습니다: ${path.basename(slash(bad))}`];
  }
  return null;
}

// 명령 전체의 판단: 하나라도 막을 것이면 막고, 아니면 물을 것을 모아 물음
export function rules(command, ctx) {
  const asks = [];
  for (const c of parse(command, ctx.ps)) {
    const r = oneRule(c, ctx);
    if (r && r[0] === "deny") return r;
    if (r) asks.push(r[1]);
  }
  return asks.length ? ["ask", [...new Set(asks)].join("\n")] : null;
}
function inner(text, ctx, ps) { const was = ctx.ps; ctx.ps = ps; const r = rules(text, ctx); ctx.ps = was; return r; } // bash -c "…" 안쪽
export const newCtx = (dir, ps = false) => ({ dir: slash(dir), ps, vars: {}, adds: [], commit: null });

// ── 핵심 검사 ──
const run = (cwd, args) => new Promise((ok) => execFile(process.execPath, args, { cwd, encoding: "utf8", timeout: 45000 }, (e, so, se) => ok(e ? (String(se).trim() || String(so).trim() || e.message) : "")));
const isProject = (root) => fs.existsSync(path.join(root, "_tools/build-lang.mjs"));
const langTool = (root) => import(pathToFileURL(path.join(root, "_tools/build-lang.mjs")).href);
const brief = (s, n = 6) => String(s).split(/\r?\n/).filter((x) => x.trim() && !/^\s+at |^Node\.js v/.test(x)).slice(0, n).join("\n").slice(0, 700);

export async function syntax(root, f) { // 문제 없으면 ""
  const p = path.join(root, f);
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return "";
  if (/^_tools\/app-src\/\w+\.js$/.test(f)) {
    const { pick } = await langTool(root), s = fs.readFileSync(p, "utf8");
    for (const lang of ["ko", "en"]) try { new vm.Script(pick(s, lang), { filename: f }); } catch (e) { return `${f} (${lang}): ${brief(e.stack || e.message, 5)}`; }
    return "";
  }
  if (/\.(m|c)?js$/.test(f)) { const e = await run(root, ["--check", p]); return e && `${f}: ${brief(e)}`; }
  if (/\.json$/.test(f)) try { JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "")); } catch (e) { return `${f}: ${e.message}`; }
  if (/\.html$/.test(f)) for (const m of fs.readFileSync(p, "utf8").matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { return `${f}: 구조화 데이터(JSON-LD)가 깨짐 — ${e.message}`; }
  return "";
}
async function stamps(root) { // HTML의 ?v=가 실제 파일과 맞는지. 어긋나면 이용자가 옛 파일을 봄. 목록은 build-lang.mjs의 STAMPS
  const { sum, STAMPS = {} } = await langTool(root), bad = [];
  for (const [html, files] of Object.entries(STAMPS)) {
    const s = fs.readFileSync(path.join(root, html), "utf8");
    for (const f of files) {
      const v = (s.match(new RegExp(`/${f.replace(".", "\\.")}\\?v=([0-9a-f]+)`)) || [])[1];
      if (v && v !== sum(fs.readFileSync(path.join(root, f)))) bad.push(`${html}의 ${f} 버전 표시가 옛 값`);
    }
  }
  return bad.length ? bad.join(", ") + " → node _tools/stamp-assets.js" : "";
}
// 홈 첫 화면에서 받는 우리 파일(HTML·JS·CSS)의 압축 뒤 크기. 늘려야 할 이유가 있으면 WEIGHT를 고치고 docs/ASTROIRON_QA.md에 남김
export const WEIGHT = 205;
export function firstWeight(root, html) {
  const s = fs.readFileSync(path.join(root, html), "utf8"), size = (b) => zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length;
  const files = new Set([...s.matchAll(/(?:src|href)="\/([^"?]+\.(?:js|css))[?"]/g)].map((m) => m[1]).filter((f) => fs.existsSync(path.join(root, f))));
  return [...files].reduce((n, f) => n + size(fs.readFileSync(path.join(root, f))), size(Buffer.from(s))) / 1024;
}
const weights = (root) => ["index.html", "en/index.html"].filter((h) => fs.existsSync(path.join(root, h))).map((h) => [h, firstWeight(root, h)]).filter(([, k]) => k > WEIGHT).map(([h, k]) => `${h}의 첫 화면 파일이 ${k.toFixed(0)}KB로 예산 ${WEIGHT}KB를 넘음`);
// 서버 파일이 다른 파일의 함수를 가져오지 않고 쓰는 곳(문법 검사로는 안 잡히고 실행해야 드러남)
export function missingImports(dir) {
  if (!fs.existsSync(dir)) return [];
  const src = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|\s\/\/ .*$/gm, "")]), names = new Set(), out = [];
  for (const [, s] of src) {
    for (const m of s.matchAll(/^export (?:async )?(?:function\*?|const|let|class) (\w+)/gm)) names.add(m[1]);
    for (const m of s.matchAll(/^export \{([^}]*)\}/gm)) m[1].split(",").forEach((x) => names.add(x.trim().split(/\s+as\s+/).pop()));
  }
  for (const [f, s] of src) for (const n of names) if (n && new RegExp(`(?<![\\w.$"'\`])${n}\\((?![^()]*\\)\\s*\\{)`).test(s) && !new RegExp(`(?:function\\*?|const|let|var|class)\\s+${n}\\b|import\\s*\\{[^}]*\\b${n}\\b[^}]*\\}|[{,(]\\s*${n}\\s*[,}=)]`).test(s)) out.push(`api/${f}: ${n} 함수를 가져오지(import) 않고 씀`);
  return out;
}

export async function coreChecks(root, files) {
  const bad = [], any = (re) => files.some((f) => re.test(f));
  for (let i = 0; i < files.length; i += 8) bad.push(...await Promise.all(files.slice(i, i + 8).map((f) => syntax(root, f))));
  if (!isProject(root)) return bad.filter(Boolean);
  const test = (name, args) => run(root, args).then((e) => e && `${name} 실패: ${brief(e.split(/\r?\n/).filter((x) => /✗|실패|Error|FAIL/i.test(x)).join("\n") || e)}`);
  bad.push(...await Promise.all([
    run(root, ["_tools/build-lang.mjs", "--check"]).then((e) => e && `한·영 파일이 원본과 다름: ${brief((e.match(/Error: ([\s\S]*?)(?:\n\s+at |$)/) || [, e])[1], 4)}`),
    stamps(root),
    ...missingImports(path.join(root, "api")),
    ...weights(root),
    any(/^api\/|^_tools\/data-check/) && test("계산식 검사", ["_tools/data-check.mjs", "--unit"]),
    any(/^_tools\/(app-src\/app\.js|userdata-check)/) && test("사용자 데이터 검사", ["_tools/userdata-check.mjs"]),
    any(/^api\/(ai|_trust)\.js|^_tools\/qa\.mjs/) && test("AI 서버 검사", ["_tools/qa.mjs", "ai"]),
    any(/^api\/|^_tools\/qa\.mjs/) && test("서버 보호 검사", ["_tools/qa.mjs", "guard"]),
    any(/^api\/(_pay|pay|me|redeem|_ratelimit)\.js|^_tools\/qa\.mjs/) && test("결제 검사", ["_tools/qa.mjs", "pay"]),
  ]));
  return bad.filter(Boolean);
}

// 이번 커밋에 들어갈 파일을 git에 물어 비밀값·로컬 전용 파일·핵심 검사를 확인
const LOCAL_ONLY = /^(\.claude\/(settings\.local\.json|launch\.json|[^/]+\.lock)|docs\/owner-todo\.md|node_modules\/)/;
export async function commitGate({ commit, adds }) {
  const root = (git(commit.dir, "rev-parse", "--show-toplevel") || "").trim();
  if (!root) return [];
  const z = (...a) => (git(root, "diff", "--name-only", "-z", "--diff-filter=ACMR", ...a) || "").split("\0").filter(Boolean);
  const files = new Set(z("--cached"));
  if (commit.all) z().forEach((f) => files.add(f));
  if (commit.paths.length) z("HEAD", "--", ...commit.paths).forEach((f) => files.add(f));
  for (const { dir, args } of adds) {
    const o = git(dir, "add", "--dry-run", ...args);
    if (o === null) z("HEAD").forEach((f) => files.add(f)); // 대상을 미리 알 수 없으면 바뀐 파일 전부
    else for (const m of o.matchAll(/^add '(.*)'$/gm)) files.add(m[1]);
  }
  const list = [...files], bad = [];
  for (const f of list) {
    if (isSecretPath(f) || LOCAL_ONLY.test(f)) { bad.push(`${f}: 저장소에 넣지 않는 파일`); continue; }
    const p = path.join(root, f);
    if (/\.(png|jpe?g|webp|gif|ico|woff2?|pdf|mp4)$/i.test(f) || !fs.existsSync(p) || fs.statSync(p).size > 3e6) continue;
    const s = findSecrets(fs.readFileSync(p, "utf8"), root);
    if (s.length) bad.push(`${f}: 비밀값으로 보이는 글자 ${s.join(", ")}`);
  }
  return [...bad, ...await coreChecks(root, list)];
}

export async function shell(input) {
  const i = input.tool_input || {}, ctx = newCtx(i.cwd || input.cwd || ROOT, input.tool_name !== "Bash"), r = rules(i.command || "", ctx); // 터미널 패널·Desktop Commander도 이 PC에서는 PowerShell
  if (r && r[0] === "deny") return r;
  if (ctx.commit) {
    const bad = await commitGate(ctx);
    if (bad.length) return ["deny", "커밋 전 검사에서 걸렸습니다. 고친 뒤 다시 커밋하세요.\n- " + bad.slice(0, 8).join("\n- ")];
  }
  return r;
}

export function file(input) {
  const i = input.tool_input || {}, p = i.file_path || i.notebook_path || "";
  if (isSecretPath(p)) return ["deny", `비밀 파일은 다루지 않습니다: ${path.basename(slash(p))}. 값은 소유자가 Vercel 환경변수에 직접 넣습니다.`];
  if (generated(p)) return ["deny", genWhy(generated(p))];
  const s = findSecrets([i.content, i.new_string, i.new_source, ...(i.edits || []).map((e) => e.new_string)].filter(Boolean).join("\n"), ROOT);
  return s.length ? ["deny", `비밀값으로 보이는 글자가 있어 파일에 쓰지 않습니다: ${s.join(", ")}. 환경변수 이름으로 바꾸세요.`] : null;
}

const rootOf = (dir) => { const r = (git(dir, "rev-parse", "--show-toplevel") || "").trim(); return r && isProject(r) ? r : ""; };
export async function edited(input) {
  const p = slash(input.tool_input?.file_path || ""), root = p && fs.existsSync(p) ? rootOf(path.dirname(p)) : "";
  const e = root ? await syntax(root, slash(path.relative(root, p))) : "";
  return e ? "방금 고친 파일에 문법 오류가 있습니다. 다른 작업보다 먼저 고치세요.\n" + e : "";
}

const changed = (root, all) => [...new Set([(git(root, ...(all ? ["ls-files", "-z"] : ["diff", "--name-only", "-z", "--diff-filter=ACMR", "HEAD"])) || ""), (git(root, "ls-files", "--others", "--exclude-standard", "-z") || "")].join("\0").split("\0"))].filter((f) => /\.((m|c)?js|json|html|css)$/.test(f));
export async function stop(input) {
  const root = rootOf(input.cwd || ROOT);
  if (!root || input.stop_hook_active) return "";
  const files = changed(root);
  if (!files.length) return "";
  const memo = path.join(os.tmpdir(), `astroiron-guard-${hash(root + (input.session_id || ""))}.json`);
  let m = {}; try { m = JSON.parse(fs.readFileSync(memo, "utf8")); } catch { /* 처음 */ }
  const now = hash(files.map((f) => { const s = fs.statSync(path.join(root, f)); return f + s.size + s.mtimeMs; }).join("|"));
  if (m.seen === now) return ""; // 이미 확인한 상태
  const bad = await coreChecks(root, files), sig = hash(bad.join("|"));
  const again = bad.length && m.told === sig;
  try { fs.writeFileSync(memo, JSON.stringify({ seen: now, told: bad.length ? sig : "" })); } catch { /* 기억하지 못해도 됨 */ }
  return !bad.length || again ? "" : "바뀐 코드가 핵심 검사를 통과하지 못했습니다. 고치거나, 이 채팅이 고친 파일이 아니면 그 사실을 사용자에게 알리고 끝내세요.\n- " + bad.slice(0, 6).join("\n- ");
}

if (/[\\/]guard\.mjs$/i.test(process.argv[1] || "")) {
  const mode = process.argv[2], say = (o) => process.stdout.write(JSON.stringify(o));
  const pre = ([permissionDecision, permissionDecisionReason]) => say({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision, permissionDecisionReason } });
  if (mode === "check") {
    const all = process.argv.includes("--all"), files = changed(ROOT, all), bad = await coreChecks(ROOT, files);
    console.log(bad.length ? "✗ " + bad.join("\n✗ ") : `✓ 핵심 검사 통과(${all ? "전체" : "바뀐"} 코드 ${files.length}개)`);
    process.exitCode = bad.length ? 1 : 0;
  } else {
    let input = {};
    try {
      input = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
      if (mode === "shell") { const r = await shell(input); if (r) pre(r); }
      if (mode === "file") { const r = file(input); if (r) pre(r); }
      if (mode === "edited") { const r = await edited(input); if (r) say({ decision: "block", reason: r }); }
      if (mode === "stop") { const r = await stop(input); if (r) say({ decision: "block", reason: r }); }
    } catch (e) { // 검사 도구 자체의 오류: 배포·커밋만 사람에게 묻고 나머지는 평소 절차대로
      if (mode === "shell" && /\bgit\b[^\n]*\b(push|commit)\b/.test(input.tool_input?.command || "")) pre(["ask", "검사 도구에 오류가 나서 확인하지 못했습니다: " + e.message]);
      else { console.error("guard.mjs:", e.message); process.exitCode = 1; }
    }
  }
}
