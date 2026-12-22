// rss.xml 만들기: 검색 노출용 블로그 글 + 직접 쓴 해설이 있는 종목 페이지
// 사용: node _tools/build-rss.cjs  (블로그 글이나 종목 해설을 추가·커밋한 뒤 다시 실행 → rss.xml과 sitemap.xml 날짜(lastmod)를 함께 갱신)
const fs = require("fs"), path = require("path"), cp = require("child_process");
const R = path.join(__dirname, "..");
const SITE = "https://astroiron.com";
const esc = (s) => String(s).replace(/&amp;/g, "&").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const meta = (s, re) => ((s.match(re) || [])[1] || "").trim();
// 파일마다 git을 부르면 몇 분 걸리므로 기록을 한 번에 읽어 파일별 처음 추가일·마지막 수정일을 모음
const added = new Map(), last = new Map();
{
  const out = cp.execFileSync("git", ["log", "--no-renames", "--name-status", "--format=@%aI", "--", "blog", "stock-tpl/ko"], { cwd: R, encoding: "utf8", maxBuffer: 256 << 20 });
  let d = "";
  for (const line of out.split(/\r?\n/)) {
    if (line.startsWith("@")) { d = line.slice(1); continue; }
    const [st, p] = line.split("\t");
    if (!p) continue;
    if (!last.has(p)) last.set(p, d);
    if (st === "A") added.set(p, d); // 최신순이라 마지막에 남는 값이 처음 추가일
  }
}
const gitDate = (rel, first) => { const d = (first ? added : last).get(rel); return d ? new Date(d) : new Date(); };
const items = [];
for (const f of fs.readdirSync(path.join(R, "blog")).filter((x) => x.endsWith(".html"))) {
  const s = fs.readFileSync(path.join(R, "blog", f), "utf8");
  if (/noindex/.test(s) || f === "index.html" || f === "per-pbr.html") continue;
  items.push({
    title: meta(s, /<title>([^<]+?)(?: [·|] (?:ASTRO IRON|AstroIron))?<\/title>/),
    link: `${SITE}/blog/${f}`,
    desc: meta(s, /<meta name="description" content="([^"]*)"/),
    date: gitDate(`blog/${f}`, true),
    cat: "가이드",
  });
}
for (const f of fs.readdirSync(path.join(R, "stock-tpl/ko")).filter((x) => x.endsWith(".html"))) {
  const s = fs.readFileSync(path.join(R, "stock-tpl/ko", f), "utf8");
  if (!s.includes('<div class="card note">')) continue; // 직접 쓴 해설이 있는 종목만
  items.push({
    title: meta(s, /<title>([^<]+?)(?: \| ASTRO IRON)?<\/title>/),
    link: `${SITE}/stocks/${f}`,
    desc: meta(s, /<meta name="description" content="([^"]*)"/),
    date: gitDate(`stock-tpl/ko/${f}`, false),
    cat: "종목 해설",
  });
}
items.sort((a, b) => b.date - a.date);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>ASTRO IRON · 미국주식 가이드와 종목 해설</title>
<link>${SITE}/</link>
<atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
<description>서학개미를 위한 미국주식 기초 가이드, 세금·환율·장 시간 정리, 주요 종목 한국어 해설</description>
<language>ko</language>
<lastBuildDate>${new Date(Math.max(...items.map((i) => +i.date))).toUTCString()}</lastBuildDate>
${items.map((i) => `<item><title>${esc(i.title)}</title><link>${i.link}</link><guid isPermaLink="true">${i.link}</guid><category>${i.cat}</category><description>${esc(i.desc)}</description><pubDate>${i.date.toUTCString()}</pubDate></item>`).join("\n")}
</channel>
</rss>
`;
fs.writeFileSync(path.join(R, "rss.xml"), xml);
console.log(`rss.xml: ${items.length} items`);
require("./sitemap-lastmod.cjs");
