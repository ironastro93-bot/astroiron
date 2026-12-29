// 앱 본체 JS(/js/app-ko.js, /js/app-en.js)의 버전 표시(?v=해시)를 갱신한다.
// 이 파일들은 브라우저에 1시간 저장되므로, 고친 내용이 바로 보이려면 JS를 고친 뒤 반드시 실행: node _tools/stamp-assets.js
// 처음 실행 시(index.html 안에 큰 인라인 스크립트가 있으면) 그 스크립트를 js/ 파일로 옮긴다.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { STAMPS, buildLang, sum, withFirst } from "./build-lang.mjs";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAIRS = [["index.html", "js/app-ko.js"], ["en/index.html", "js/app-en.js"]];
fs.mkdirSync(path.join(R, "js"), { recursive: true });
// 한·영 공용 원본(_tools/app-src)에서 js/*-ko.js·*-en.js 생성 (가장 먼저)
buildLang();
// 홈의 맨 위 화면(home.js의 <first> 블록)을 #app에 미리 넣음
for (const [html] of PAIRS) { const p = path.join(R, html), s = withFirst(html); if (s !== fs.readFileSync(p, "utf8")) { fs.writeFileSync(p, s); console.log("첫 화면", html); } }
// 나중에 불러오는 조각(paper·portfolio)의 ?v=는 buildLang이 app 파일을 만들 때 넣음. 해시는 줄바꿈 방식과 무관(sum)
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
  const v = sum(fs.readFileSync(jp));
  const n0 = s;
  s = s.split(`/${js}?v=`).map((part, i) => (i === 0 ? part : part.replace(/^[0-9a-f]*/, v))).join(`/${js}?v=`);
  if (s !== n0 || big) fs.writeFileSync(hp, s);
  console.log(html, js, "v=" + v, (s.match(new RegExp(`/${js.replace(/[/.]/g, "\\$&")}\\?v=`, "g")) || []).length, "refs");
}
// 3) 공용 파일(home.js·account.js·track.js·app.css → 1년 캐시, js/market-clock.js)도 ?v=해시 (vercel.json의 v 쿼리 조건 헤더)
for (const [html, all] of Object.entries(STAMPS)) {
  const SHARED = all.filter((f) => !/^js\/app-/.test(f));
  const hp = path.join(R, html); let s = fs.readFileSync(hp, "utf8"); const n0 = s;
  for (const f of SHARED) {
    const v = sum(fs.readFileSync(path.join(R, f)));
    const ef = f.replace(".", "[.]");
    s = s.replace(new RegExp("([\"'])/" + ef + "(?:[?]v=[0-9a-f]*)?(?=[\"'])", "g"), (m0, q) => `${q}/${f}?v=${v}`);
  }
  if (s !== n0) fs.writeFileSync(hp, s);
  console.log(html, SHARED.map((f) => (s.match(new RegExp("/" + f.replace(".", "[.]") + "[?]v=([0-9a-f]+)")) || [])[1] || "-").join(" "));
}
