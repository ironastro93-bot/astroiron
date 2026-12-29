// guard.mjs 시험: node .claude/hooks/guard.test.mjs (인터넷 불필요, 명령은 실제로 실행하지 않음)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WEIGHT, file, findSecrets, firstWeight, isSecretPath, missingImports, newCtx, rules } from "./guard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../.."), GUARD = path.join(HERE, "guard.mjs");
const HOME = os.homedir().replace(/\\/g, "/"), TMP = os.tmpdir().replace(/\\/g, "/");
const key = "gsk" + "_" + "a1B2".repeat(8), site = "https://astroiron.com", push = "/api/push-" + "daily"; // 시험용 가짜 값
let ok = 0; const bad = [];
const is = (name, got, want) => { if (got === want) ok++; else bad.push(`${name} → ${got} (기대 ${want})`); };
const sh = (want, cmd, ps = false, dir = ROOT) => is((ps ? "PS " : "") + cmd.replace(/\n/g, "⏎").slice(0, 100), (rules(cmd, newCtx(dir, ps)) || ["-"])[0], want);

// 평소 명령은 건드리지 않음
for (const c of [
  "git status --short && git log --oneline -5", "git fetch origin && git rebase origin/main", "git commit -m 'main에 git push --force 하지 않기'",
  "git push --dry-run origin HEAD:main", "git push -u origin feat/a", "git push --force-with-lease origin feat/a", `export S="${TMP}/s"; for d in a b; do rm -rf "$S/x-$d"; done`, "git checkout -b feat/x origin/main", "git restore --staged a.js", "git stash list", "git branch -d old", "git diff HEAD -- .env",
  "node _tools/smoke.mjs --browser 2>&1 | tail -5", "node _tools/stamp-assets.js", `rm -rf "${TMP}/x" && mkdir -p out`, `S="${TMP}/scratchpad/a"; rm -rf "$S/out"`,
  `cd "${TMP}/scratchpad" && rm -rf out`, "rm -f a.txt", "rm -rf node_modules", "grep -rn '\\.env' api | head", "grep -n .env .gitignore", "echo '.env*' >> .gitignore", "ls -la .env",
  `for p in .env .git/config; do curl -s "${site}/$p"; done`, `curl -s ${site}/.env`, "cat > a.mjs <<'EOF'\nrm -rf /\ngit push --force origin main\nEOF", "grep -rn push-daily api vercel.json",
  `git commit -m "$(cat <<'EOF'\n배포 명령 git push origin main 설명\n\nrm -rf / 금지\nEOF\n)"`, "vercel ls", "firebase --version", "node -e 'console.log(process.env.HOME)'", "npm audit", "find . -name '*.js' | xargs grep -l fetch",
]) sh("-", c);
// 소유자에게 물음
for (const c of [
  "git push origin HEAD:main", "git push origin main 2>&1 | tail -3", "git fetch && git push origin feat/a:main", "git push --force origin feat/a", "git push origin --delete old",
  "git reset --hard origin/main", "git clean -fd", "git checkout -- $f", "git branch -D old", "git stash drop", "git worktree remove --force ../w",
  "npx vercel --prod", "npx -y vercel@latest deploy", "vercel env add X", "firebase deploy --only firestore:rules", "gh pr merge 3", "gh api -X DELETE repos/a/b", "npm publish", "rm -rf docs", 'rm -rf "$UNKNOWN/x"',
  "find docs -name '*.md' -delete", "ls | xargs rm -rf", "redis-cli FLUSHALL", "curl -X POST https://a-b-1.upstash.io/set/x/y", "printenv", "env | sort", "bash -c 'git push origin main'", 'echo "$(git push origin HEAD:main)"', "bash <<EOF\ngit push origin main\nEOF",
]) sh("ask", c);
// 막음
for (const c of [
  "git push --force origin main", "git push -f origin HEAD:main", "git push --force-with-lease origin HEAD:main", "git push origin +HEAD:main", "git push origin :main", "git add .env", "cat .env", "cat config/.env.local | head", "head -3 < .env.production", "source .env",
  "cp .env /tmp/x", "node --env-file=x a.js .env", "sed -n 1p .env", "cat firebase-adminsdk-x.json", "vercel env pull", `curl -s ${site}${push}`, `B=${site}; curl "$B${push}"`, `node -e 'fetch("${site}${push}")'`,
  "rm -rf /", "rm -rf ~", 'rm -rf "$HOME"', "rm -rf .", "rm -rf *", "rm -rf ./*", "rm -rf .git", `rm -rf "${ROOT.replace(/\\/g, "/")}"`, "rm -r -f ..", "node build.mjs > js/app-ko.js",
]) sh("deny", c);
// PowerShell
for (const [w, c] of [
  ["-", "Get-ChildItem docs | Select-Object Name"], ["-", `Remove-Item -Recurse -Force "$env:TEMP\\x"`], ["-", "Remove-Item a.txt"], ["ask", "git push origin HEAD:main"], ["ask", "Remove-Item -Recurse -Force docs -ErrorAction SilentlyContinue"],
  ["ask", "Get-ChildItem Env:"], ["deny", "Get-Content .env"], ["deny", "Set-ExecutionPolicy RemoteSigned"], ["deny", "Remove-Item -Recurse -Force $HOME"], ["deny", `Invoke-WebRequest ${site}${push}`], ["-", "git commit -m @'\nrm -rf / 설명\n'@"],
]) sh(w, c, true);
is("홈 폴더를 가리키는 /c 경로", (rules(`rm -rf ${HOME.replace(/^([A-Za-z]):/, (m, d) => "/" + d.toLowerCase())}`, newCtx(ROOT)) || ["-"])[0], "deny");

// 파일 도구
const f = (want, tool_name, tool_input) => is(`${tool_name} ${tool_input.file_path}`, (file({ tool_name, tool_input }) || ["-"])[0], want);
f("-", "Edit", { file_path: ROOT + "/home.js", new_string: "const a = 1;" });
f("deny", "Edit", { file_path: ROOT + "/js/app-ko.js", new_string: "x" });
f("deny", "Write", { file_path: ROOT + "/.env.local", content: "A=1" });
f("deny", "Write", { file_path: ROOT + "/api/x.js", content: `const k = "${key}";` });
f("-", "Write", { file_path: ROOT + "/api/x.js", content: "const KEY = process.env.GROQ_API_KEY;" });
for (const [p, w] of [[".env", true], [".env.local", true], ["a/.env.production", true], [".env*", true], [".env.example", false], ["process.env", false], ["x.pem", true], ["service-account.json", true], ["package.json", false], [".environment", false]]) is("비밀 파일 " + p, isSecretPath(p), w);
is("이미 공개된 웹 키는 통과", findSecrets(execFileSync("git", ["-C", ROOT, "grep", "-ohE", "AIza[0-9A-Za-z_-]{35}", "HEAD", "--", "*.js", "*.html"], { encoding: "utf8" }), ROOT).length, 0);
is("지금 저장소에 비밀 파일 없음", execFileSync("git", ["-C", ROOT, "ls-files"], { encoding: "utf8" }).split("\n").filter((x) => x && isSecretPath(x)).join(), "");

// 실제 훅처럼 표준 입력으로 실행. 경우마다 임시 저장소를 따로 만들어 동시에 돌림
const hook = (mode, input) => new Promise((done, fail) => {
  const p = spawn(process.execPath, [GUARD, mode], { env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT } }); let o = "", e = "";
  p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (e += d)); p.on("close", (c) => (c ? fail(new Error(e || "종료 코드 " + c)) : done(o ? JSON.parse(o) : null)));
  p.stdin.end(JSON.stringify(input));
});
const GOOD = "const a = 1;\n", BROKEN = "const a = ;\n";
const commits = [ // 이름, 파일, 미리 담을 파일, 명령, 기대, 이유
  ["정상 커밋", { "a.js": GOOD + "// 2\n" }, [], "git add a.js && git commit -m x", "-"],
  ["문법 오류(add와 함께)", { "a.js": BROKEN }, [], "git add a.js && git commit -m x", "deny", /a\.js/],
  ["문법 오류(-am)", { "a.js": BROKEN }, [], "git commit -am x", "deny", /a\.js/],
  ["담지 않은 파일의 오류는 무관", { "a.js": BROKEN }, [], "git commit -m x", "-"],
  ["bash -c 안의 커밋", { "a.js": BROKEN }, [], "bash -c 'git commit -am x'", "deny"],
  ["비밀값", { "a.js": `const a = "${key}";\n` }, [], "git commit -am x", "deny", /Groq/],
  ["깨진 JSON(add -A)", { "b.json": "{ bad }" }, [], "git add -A && git commit -m x", "deny", /b\.json/],
  ["비밀 파일이 담긴 커밋", { ".env.local": "A=1" }, [".env.local"], "git commit -m x", "deny", /\.env\.local/],
];
const oneCommit = async ([name, files, staged, command, want, why]) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-test-")), g = (...a) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { stdio: "ignore" });
  try {
    g("init", "-q"); fs.writeFileSync(path.join(dir, "a.js"), GOOD); g("add", "."); g("commit", "-qm", "1");
    for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), t);
    if (staged.length) g("add", "-f", ...staged);
    const r = (await hook("shell", { tool_name: "Bash", cwd: dir, tool_input: { command } }))?.hookSpecificOutput, text = r?.permissionDecisionReason || "";
    is(name, r ? r.permissionDecision : "-", want);
    if (why) is(name + " 이유", why.test(text), true);
    is(name + " 비밀값을 그대로 보여 주지 않음", text.includes(key), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
const lost = async () => { // 되돌리기: 사라질 변경이 있을 때만 물음
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-test-")), g = (...a) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { stdio: "ignore" });
  try {
    fs.mkdirSync(path.join(dir, "js")); for (const f of ["a.css", "b.css", "js/app-ko.js"]) fs.writeFileSync(path.join(dir, f), "1");
    g("init", "-q"); g("add", "."); g("commit", "-qm", "1"); for (const f of ["a.css", "js/app-ko.js"]) fs.writeFileSync(path.join(dir, f), "22");
    for (const [w, c] of [["ask", "git checkout -- a.css"], ["ask", "git checkout a.css"], ["ask", "git restore ."], ["ask", "git checkout HEAD -- a.css b.css"], ["-", "git checkout -- b.css"], ["-", "git restore js/app-ko.js"]]) sh(w, c, false, dir);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
const say = (mode, input) => hook(mode, { cwd: ROOT, ...input });
await Promise.all([...commits.map(oneCommit), lost(),
  say("shell", { tool_name: "Bash", tool_input: { command: "git push origin HEAD:main" } }).then((r) => is("푸시 안내에 배포 대상이 나옴", /astroiron\.com/.test(r.hookSpecificOutput.permissionDecisionReason), true)),
  say("shell", { tool_name: "Bash", tool_input: { command: "ls" } }).then((r) => is("평소 명령은 아무것도 내보내지 않음", r, null)),
  say("edited", { tool_name: "Edit", tool_input: { file_path: path.join(ROOT, "home.js") } }).then((r) => is("정상 파일 수정 뒤에는 조용함", r, null)),
  say("edited", { tool_name: "Edit", tool_input: { file_path: path.join(ROOT, "_tools/app-src/app.js") } }).then((r) => is("원본(⟦한국어¦English⟧)도 두 언어로 검사", r, null)),
]);

{ // 서버 파일이 가져오지 않고 쓴 함수를 잡는지(문법 검사는 통과하는 오류)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-test-")), put = (f, s) => fs.writeFileSync(path.join(dir, f), s);
  put("_a.js", "export function limit() {}\r\nexport const one = 1, pick = 2;\r\n");
  put("b.js", "export default async () => { await limit(); };\r\n"); is("가져오지 않고 쓴 함수를 잡음", missingImports(dir).join(), "api/b.js: limit 함수를 가져오지(import) 않고 씀");
  put("b.js", 'import { limit } from "./_a.js";\r\n// limit() 설명\r\nexport default async () => { await limit(); };\r\n'); is("가져온 함수는 그대로 둠", missingImports(dir).join(), "");
  put("b.js", "const x = { limit() {} }; x.limit(); // limit()\r\n"); is("같은 이름의 자기 함수는 그대로 둠", missingImports(dir).join(), "");
  is("지금 저장소의 서버 파일에는 없음", missingImports(path.join(ROOT, "api")).join(), ""); fs.rmSync(dir, { recursive: true, force: true });
}
{ // 첫 화면 크기: 화면이 부르는 파일만 한 번씩 더하고, 지금 저장소는 예산 안
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-test-")), put = (f, s) => fs.writeFileSync(path.join(dir, f), s), junk = (n) => Array.from({ length: n }, () => Math.random().toString(36)[3] || "x").join("");
  put("i.html", '<link href="/a.js?v=1"><script src="/a.js?v=1"></script><script src="https://x.com/c.js"></script>'); put("a.js", junk(60000)); put("b.js", junk(60000));
  const k = firstWeight(dir, "i.html"); is("첫 화면이 부르는 파일만 한 번 셈", k > 30 && k < 60, true); is("지금 첫 화면은 예산 안", firstWeight(ROOT, "index.html") <= WEIGHT && firstWeight(ROOT, "en/index.html") <= WEIGHT, true); fs.rmSync(dir, { recursive: true, force: true });
}
for (const b of bad) console.log("✗", b);
console.log(`훅 시험: ${ok}개 통과, ${bad.length}개 실패`);
process.exitCode = bad.length ? 1 : 0;
