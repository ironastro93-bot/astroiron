// 정적 HTML 페이지에 공통 상단바·하단바·GA4를 입힘 (api/_fin_html.js의 applyShell 사용)
// 다시 돌리면 예전에 넣은 틀을 지우고 최신으로 다시 넣음:  node _tools/apply-shell.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { applyShell } from "../api/_fin_html.js";
const SKIP = new Set(["index.html", "en/index.html", "offline.html", "en/offline.html"]);
const dirs = ["", "en/", "blog/", "en/blog/", "stocks/", "en/stocks/"];
function strip(h) {
  h = h.replace(/<script defer src="\/consent\.js"><\/script>/g, "").replace(/<style data-shell>[\s\S]*?<\/style>/g, "")
    .replace(/(?:<script async src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=[^"]*"><\/script>)?<script data-shell>window\.dataLayer[\s\S]*?<\/script>/g, "")
    .replace(/<header class="sh" data-shell>[\s\S]*?<\/header>/g, "")
    .replace(/<footer class="sf" data-shell>[\s\S]*?<\/footer><script data-shell>[\s\S]*?<\/script>/g, "");
  h = h.replace(/<style data-ph>[\s\S]*?<\/style>/g, "").replace(/<div class="sh-ph"><img[^>]*>(<h1>[\s\S]*?<\/h1>)<\/div>/, "$1");
  h = h.replace('<div class="sh-main" role="main">', '<div class="sh-main">');
  if (h.includes('<div class="sh-main">')) {
    h = h.replace('<div class="sh-main">', "").replace(/<\/div>(\s*<\/body>)/, "$1")
      .replace(/body\{margin:0;padding:0;max-width:none\}\.sh-main\{/, "body{");
  }
  return h;
}
let n = 0;
for (const d of dirs) {
  if (!existsSync(d || ".")) continue;
  for (const f of readdirSync(d || ".")) {
    const p = d + f; if (!f.endsWith(".html") || SKIP.has(p)) continue;
    const src = readFileSync(p, "utf8"), out = applyShell(strip(src));
    if (out !== src) { writeFileSync(p, out); n++; }
  }
}
console.log("shell applied:", n);
