// 사이트맵 lastmod 갱신: 각 주소의 원본 파일(정적 html·종목 템플릿 stock-tpl)의 마지막 커밋 날짜를 <lastmod>로 넣음
// 기존 lastmod보다 최근일 때만 바꿈(뒤로 가지 않음). 원본 파일이 없는 동적 주소(/fomc 등)는 그대로 둠
// 사용: 페이지 내용을 바꾼 커밋 뒤에 node _tools/sitemap-lastmod.cjs → sitemap.xml 커밋
// 효과: 구글이 바뀐 페이지를 먼저 다시 읽고, IndexNow 예약 작업(api/finance.js indexNowRun)이 날짜가 바뀐 주소를 다시 보냄
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const R = path.join(__dirname, "..");
const F = path.join(R, "sitemap.xml");

// 커밋 최신순으로 파일별 첫 날짜 = 마지막 수정일
const out = execFileSync("git", ["log", "--format=@%cs", "--name-only", "--", "*.html"], { cwd: R, encoding: "utf8", maxBuffer: 256 << 20 });
const last = new Map();
let d = "";
for (const line of out.split(/\r?\n/)) {
  if (line.startsWith("@")) d = line.slice(1);
  else if (line && !last.has(line)) last.set(line, d);
}

const src = (loc) => {
  const p = decodeURI(loc.replace(/^https:\/\/astroiron\.com/, ""));
  let m = p.match(/^\/(en\/)?stocks\/([a-z0-9.-]+)\.html$/);
  if (m) return `stock-tpl/${m[1] ? "en" : "ko"}/${m[2]}.html`;
  const f = p.slice(1);
  if (p.endsWith("/")) return f + "index.html";
  return p.endsWith(".html") ? f : f + ".html";
};

const s = fs.readFileSync(F, "utf8");
const n = { added: 0, newer: 0, same: 0, none: 0 };
const res = s.replace(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g, (all, loc, old) => {
  const g = last.get(src(loc));
  if (!g) { n.none++; return all; }
  if (old && old >= g) { n.same++; return all; }
  old ? n.newer++ : n.added++;
  return `<url><loc>${loc}</loc><lastmod>${g}</lastmod>`;
});
if (res !== s) fs.writeFileSync(F, res);
console.log(`sitemap lastmod: 새로 넣음 ${n.added} · 최신으로 바꿈 ${n.newer} · 그대로 ${n.same} · 원본 없음 ${n.none}`);
