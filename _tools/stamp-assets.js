// 앱 본체 JS(/js/app-ko.js, /js/app-en.js)의 버전 표시(?v=해시)를 갱신한다.
// 이 파일들은 1년 캐시(immutable)로 내려가므로, JS를 고친 뒤에는 반드시 실행: node _tools/stamp-assets.js
// 처음 실행 시(index.html 안에 큰 인라인 스크립트가 있으면) 그 스크립트를 js/ 파일로 옮긴다.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { buildLang } from "./build-lang.mjs";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAIRS = [["index.html", "js/app-ko.js"], ["en/index.html", "js/app-en.js"]];
fs.mkdirSync(path.join(R, "js"), { recursive: true });
// 한·영 공용 원본(_tools/app-src)에서 js/*-ko.js·*-en.js 생성 (가장 먼저)
buildLang();
// 0) 나중에 불러오는 조각(js/paper-ko.js 등)의 ?v=해시를 앱 본체 안에서 먼저 갱신 (그다음 본체 해시)
for (const [app, part] of [["js/app-ko.js", "js/paper-ko.js"], ["js/app-en.js", "js/paper-en.js"], ["js/app-ko.js", "js/portfolio-ko.js"], ["js/app-en.js", "js/portfolio-en.js"]]) {
  const ap = path.join(R, app), pp = path.join(R, part); if (!fs.existsSync(pp)) continue;
  const v = crypto.createHash("sha1").update(fs.readFileSync(pp)).digest("hex").slice(0, 10);
  const s0 = fs.readFileSync(ap, "utf8"), s1 = s0.split(`/${part}?v=`).map((p, i) => (i === 0 ? p : p.replace(/^[0-9a-f]*/, v))).join(`/${part}?v=`);
  if (s1 !== s0) fs.writeFileSync(ap, s1);
  console.log(app, "->", part, "v=" + v);
}
for (const [html, js] of PAIRS) {
  const hp = path.join(R, html), jp = path.join(R, js);
  let s = fs.readFileSync(hp, "utf8");
  const eol = s.includes("\r\n") ? "\r\n" : "\n";
  // 1) 큰 인라인 스크립트 → 외부 파일 (한 번만)
  const re = /<script>([\s\S]*?)<\/script>/g; let m, big = null;
  while ((m = re.exec(s))) if (m[1].length > 100000) { big = m; break; }
  if (big) {
    fs.writeFileSync(jp, big[1].replace(/^\r?\n/, ""));
    s = s.slice(0, big.index) + `<script src="/${js}?v=0"></script>` + s.slice(big.index + big[0].length);
    s = s.replace("</head>", `<link rel="preload" href="/${js}?v=0" as="script"/>` + eol + "</head>");
    console.log("extracted", html, "->", js, big[1].length);
  }
  // 2) 해시 갱신
  const v = crypto.createHash("sha1").update(fs.readFileSync(jp)).digest("hex").slice(0, 10);
  const n0 = s;
  s = s.split(`/${js}?v=`).map((part, i) => (i === 0 ? part : part.replace(/^[0-9a-f]*/, v))).join(`/${js}?v=`);
  if (s !== n0 || big) fs.writeFileSync(hp, s);
  console.log(html, js, "v=" + v, (s.match(new RegExp(`/${js.replace(/[/.]/g, "\\$&")}\\?v=`, "g")) || []).length, "refs");
}
// 3) 공용 파일(home.js·account.js·track.js·app.css)도 ?v=해시 → 1년 캐시 (vercel.json의 v 쿼리 조건 헤더)
const SHARED = ["home.js", "account.js", "track.js", "app.css"];
for (const html of ["index.html", "en/index.html"]) {
  const hp = path.join(R, html); let s = fs.readFileSync(hp, "utf8"); const n0 = s;
  for (const f of SHARED) {
    const v = crypto.createHash("sha1").update(fs.readFileSync(path.join(R, f))).digest("hex").slice(0, 10);
    const ef = f.replace(".", "[.]");
    s = s.replace(new RegExp("([\"'])/" + ef + "(?:[?]v=[0-9a-f]*)?(?=[\"'])", "g"), (m0, q) => `${q}/${f}?v=${v}`);
  }
  if (s !== n0) fs.writeFileSync(hp, s);
  console.log(html, SHARED.map((f) => (s.match(new RegExp("/" + f.replace(".", "[.]") + "[?]v=([0-9a-f]+)")) || [])[1] || "-").join(" "));
}
