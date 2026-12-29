// 서버 HTML 공통: 상단바·하단바·광고 칸·이스케이프 (api/finance.js에서 분리)
import { stockNames } from "./_fin_market.js";

const escH = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function fmtWhen(ms, en, withTime) {
  const o = en ? { timeZone: "America/New_York", year: "numeric", month: "short", day: "numeric", weekday: "short" } : { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "short" };
  if (withTime) { o.hour = "numeric"; o.minute = "2-digit"; }
  return new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", o).format(new Date(ms)) + (withTime ? (en ? " ET" : " (한국 시간)") : "");
}
// 설명이 너무 짧으면 보충 문장을 붙여 검색 결과 설명을 채움
function padDesc(s, tail) { s = String(s || "").trim(); return (s.length < 90 ? (s ? s + " " : "") + tail : s).slice(0, 158); }
// ── 사이트 공통 틀: 상단바(로고·종목 검색·메뉴)·하단바·GA4 — API 페이지는 응답 때, 정적 페이지는 _tools/apply-shell.mjs로 넣음 ──
const GA4 = "G-9GQYWQ2GEQ";
const AD_CLIENT = "ca-pub-9617531470345660", AD_SLOT = /^\d{10}$/.test(process.env.ADSENSE_SLOT_ID || "") ? process.env.ADSENSE_SLOT_ID : ""; // AdSense 본문 광고 단위 ID — Vercel 환경변수 ADSENSE_SLOT_ID(숫자 10자리). 없거나 형식이 틀리면 자동 광고만
const SHELL_CSS = '<style data-shell>.sh{position:sticky;top:0;z-index:50;background:color-mix(in srgb,var(--bg,#fff) 92%,transparent);backdrop-filter:saturate(1.4) blur(10px);-webkit-backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid var(--line,#E5E8ED)}.sh-in{max-width:1080px;margin:0 auto;padding:10px 16px 4px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}.sh-logo{display:flex;align-items:center;gap:7px;font-weight:900;letter-spacing:.02em;color:var(--ink,#0F172A)!important;text-decoration:none!important;font-size:15px;white-space:nowrap}.sh-logo img{border-radius:6px}.sh-q{flex:1 1 220px;position:relative;display:flex;max-width:520px}.sh-q input{flex:1;min-width:0;height:38px;border:1px solid var(--line-d,#D3D8E0);border-radius:10px 0 0 10px;padding:0 12px;font:500 14px var(--font,system-ui,sans-serif);background:var(--soft,#F5F7FA);color:var(--ink,#0F172A);outline:none}.sh-q input:focus{border-color:var(--accent,#2563EB);background:var(--card,#fff)}.sh-q button{height:38px;border:0;border-radius:0 10px 10px 0;padding:0 14px;background:var(--accent,#2563EB);color:#fff;font:700 13.5px var(--font,system-ui,sans-serif);cursor:pointer}.sh-sug{position:absolute;top:42px;left:0;right:0;background:var(--card,#fff);border:1px solid var(--line,#E5E8ED);border-radius:12px;box-shadow:var(--sh-3,0 8px 28px rgba(15,23,42,.12));list-style:none;margin:0;padding:6px;display:none;max-height:340px;overflow:auto}.sh-sug.on{display:block}.sh-sug a{display:flex;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;color:var(--ink,#0F172A)!important;text-decoration:none!important;font-size:14px}.sh-sug a:hover,.sh-sug a.act{background:var(--accent-soft,#EFF4FF)}.sh-sug b{font-weight:700}.sh-sug span{color:var(--faint,#677284);font-size:12.5px;font-weight:700}.sh-nav{order:4;flex-basis:100%;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;white-space:nowrap;margin:0 -6px}.sh-nav::-webkit-scrollbar{display:none}.sh-nav a{margin:0;padding:7px 10px;border-radius:9px;font-size:13.5px;font-weight:700;color:var(--sub,#4B5565)!important;text-decoration:none!important}.sh-nav a:hover{background:var(--soft,#F5F7FA);color:var(--ink,#0F172A)!important}.sh-cta{margin-left:auto;padding:8px 14px;border-radius:10px;font-size:13.5px;font-weight:800;background:var(--ink,#0F172A);color:var(--bg,#fff)!important;text-decoration:none!important;white-space:nowrap}@media(max-width:720px){.sh-in{gap:8px 10px}.sh-q{order:3;flex-basis:100%;max-width:none}}.sf{margin-top:48px;border-top:1px solid var(--line,#E5E8ED);background:var(--soft,#F5F7FA)}.sf-in{max-width:1080px;margin:0 auto;padding:28px 16px 36px;display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:22px;font-size:13.5px}.sf-h{margin:0 0 8px;font-size:13px;font-weight:700;color:var(--ink,#0F172A)}.ds-page{overflow-wrap:break-word}.top>a,.nav>a,.go,.wrap>footer>a{display:inline-block;padding:5px 0;margin-top:-5px;margin-bottom:-5px}.sf a{display:block;padding:4px 0;min-height:24px;color:var(--sub,#4B5565)!important;text-decoration:none!important}.sf a:hover{color:var(--accent,#2563EB)!important}.sf p{margin:6px 0;color:var(--faint,#677284);font-size:12.5px;line-height:1.6}@media(max-width:720px){.sf-in{grid-template-columns:1fr 1fr}.sf-in>div:first-child{grid-column:1/-1}}.ad-box{margin:22px 0;min-height:120px}.ad-box .ad-l{font-size:11px;color:var(--faint,#677284);margin-bottom:4px}</style>';
function shellParts(en) {
  const L = en ? "/en" : "";
  const nav = en
    ? [["/en/stocks/", "Stocks"], ["/en/screener", "Screener"], ["/en/etf", "ETFs"], ["/en/earnings", "Earnings"], ["/en/calendar", "Calendar"], ["/en/daily", "Recaps"], ["/en/compare", "Compare"]]
    : [["/stocks/", "종목"], ["/screener", "종목 찾기"], ["/etf", "ETF"], ["/earnings", "실적 일정"], ["/calendar", "경제지표"], ["/daily", "마감 시황"], ["/compare", "비교"]];
  const links = nav.map(([h, t]) => '<a href="' + h + '">' + t + "</a>").join("");
  const head = SHELL_CSS + '<script defer src="/consent.js"></script><script data-shell>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' + GA4 + '");</script>';
  const header = '<header class="sh" data-shell><div class="sh-in"><a class="sh-logo" href="' + (en ? "/en/" : "/") + '"><img src="/favicon.svg" alt="" width="22" height="22">ASTRO IRON</a>'
    + '<form class="sh-q" action="' + L + '/go" method="get" role="search" autocomplete="off"><input name="q" type="search" placeholder="' + (en ? "Search stocks (e.g. Nvidia, TSLA)" : "종목 검색 (예: 엔비디아, TSLA)") + '" aria-label="' + (en ? "Search stocks" : "종목 검색") + '" maxlength="40"><button type="submit">' + (en ? "Search" : "검색") + '</button><ul class="sh-sug" role="listbox"></ul></form>'
    + '<a class="sh-cta" href="' + (en ? "/en/" : "/") + '">' + (en ? "Open app" : "앱 열기") + "</a>"
    + '<nav class="sh-nav" aria-label="' + (en ? "Main" : "주요 메뉴") + '">' + links + "</nav></div></header>";
  const col = (t, a) => '<div><div class="sf-h" role="heading" aria-level="2">' + t + "</div>" + a.map(([h, x]) => '<a href="' + h + '">' + x + "</a>").join("") + "</div>";
  const footer = '<footer class="sf" data-shell><div class="sf-in"><div><a class="sh-logo" href="' + (en ? "/en/" : "/") + '"><img src="/favicon.svg" alt="" width="22" height="22">ASTRO IRON</a>'
    + (en ? "<p>US stock prices, charts, earnings and market recaps with AI summaries. Data may be delayed. Nothing on this site is investment advice.</p>" : "<p>미국 주식 시세·차트·실적·시황 정리와 AI 요약을 한국어로 제공합니다. 데이터는 지연될 수 있으며, 이 사이트의 어떤 내용도 투자 권유가 아닙니다.</p>")
    + '<p>© ASTRO IRON · <a href="mailto:ironastro93@gmail.com" style="display:inline">ironastro93@gmail.com</a></p></div>'
    + (en
      ? col("Markets", [["/en/daily", "Daily recap"], ["/en/weekly", "Weekly recap"], ["/en/monthly", "Monthly recap"], ["/en/calendar", "Economic calendar"], ["/en/earnings", "Earnings calendar"], ["/en/dividends", "Dividends"]])
        + col("Stocks", [["/en/stocks/", "All stock pages"], ["/en/screener", "Stock screener"], ["/en/etf", "ETF comparison"], ["/en/compare", "Compare stocks"], ["/en/52-week-highs", "52-week highs & lows"], ["/en/market-hours", "Market hours"], ["/en/exchange", "Exchange rates"]])
        + col("About", [["/en/about.html", "About"], ["/en/data-sources.html", "Data sources & editorial policy"], ["/en/faq.html", "FAQ"], ["/en/contact.html", "Contact"], ["/en/advertise.html", "Advertise"], ["/en/terms.html", "Terms"], ["/en/privacy.html", "Privacy"], ["/", "한국어"]])
      : col("시장", [["/daily", "마감 시황"], ["/weekly", "주간 정리"], ["/monthly", "월간 정리"], ["/calendar", "경제지표 일정"], ["/earnings", "실적 발표 일정"], ["/dividends", "배당 일정"]])
        + col("종목", [["/stocks/", "전체 종목"], ["/screener", "종목 찾기"], ["/etf", "ETF 비교"], ["/compare", "종목 비교"], ["/52-week-highs", "52주 신고가·신저가"], ["/market-hours", "미국 장 시간"], ["/exchange", "환율"]])
        + col("정보", [["/about.html", "서비스 소개"], ["/data-sources.html", "데이터 출처·편집 원칙"], ["/faq.html", "자주 묻는 질문"], ["/contact.html", "문의"], ["/advertise.html", "광고·제휴"], ["/terms.html", "이용약관"], ["/privacy.html", "개인정보처리방침"], ["/en/", "English"]]))
    + "</div></footer>"
    + '<script data-shell>(function(){var f=document.querySelector(".sh-q");if(!f)return;var i=f.querySelector("input"),u=f.querySelector(".sh-sug"),D=null,en=' + (en ? "true" : "false") + ',k=-1;'
    + 'function load(){if(D)return Promise.resolve(D);return fetch("/api/finance?type=search_index").then(function(r){return r.json()}).then(function(j){D=j.items||[];return D}).catch(function(){D=[];return D})}'
    + 'function esc(s){return String(s).replace(/[&<>]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;"}[c]})}'
    + 'function show(){var q=i.value.trim().toLowerCase();k=-1;if(!q){u.classList.remove("on");return}load().then(function(d){var a=[],b=[];d.forEach(function(x){var t=x[0].toLowerCase(),n=(en?x[2]:x[1]).toLowerCase(),o=(en?x[1]:x[2]).toLowerCase();if(t===q||n.indexOf(q)===0||t.indexOf(q)===0)a.push(x);else if(n.indexOf(q)>=0||o.indexOf(q)>=0)b.push(x)});var r=a.concat(b).slice(0,8);'
    + 'u.innerHTML=r.map(function(x){return\'<li><a href="\'+(en?"/en":"")+"/stocks/"+x[0].toLowerCase()+\'.html"><b>\'+esc(en?x[2]:x[1])+"</b><span>"+x[0]+"</span></a></li>"}).join("");u.classList.toggle("on",r.length>0)})}'
    + 'i.addEventListener("input",show);i.addEventListener("focus",function(){load();show()});'
    + 'i.addEventListener("keydown",function(e){var a=u.querySelectorAll("a");if(!a.length)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();k=(k+(e.key==="ArrowDown"?1:-1)+a.length)%a.length;a.forEach(function(x,j){x.classList.toggle("act",j===k)})}else if(e.key==="Enter"&&k>=0){e.preventDefault();location.href=a[k].href}else if(e.key==="Escape"){u.classList.remove("on")}});'
    + 'document.addEventListener("click",function(e){if(!f.contains(e.target))u.classList.remove("on")})})();</script>';
  return { head, header, footer };
}
function adBox(en) {
  if (!AD_SLOT) return "";
  return '<div class="ad-box" data-shell><div class="ad-l">' + (en ? "Advertisement" : "광고") + '</div><ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="' + AD_SLOT + '" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>';
}
// HTML 문서에 공통 틀을 입힘 (이미 입혀져 있으면 그대로). 앱 화면(index.html)에는 쓰지 않음.
// 정보 페이지 제목 뒤 사진: 주소(canonical)로 고름. 목록에 없는 페이지(종목·비교 상세·글)는 그대로
const PHOTO = [[/^(daily|weekly|monthly)(\/|$)/, "newsmap"], [/^(calendar|fomc|cpi|jobs|ppi|pce|gdp)$/, "fomc"], [/^etf$/, "etf"], [/^dividends$/, "dividend"],
  [/^earnings$/, "earnings"], [/^screener$/, "screener"], [/^compare$/, "compare"], [/^(52-week-highs|stocks\/)$/, "per"], [/^exchange(\.html)?$/, "fx"], [/^market-hours(\.html)?$/, "seoul"], [/^tax-calculator$/, "tax"]];
const PHOTO_Y = { newsmap: 6, earnings: 24, compare: 40, tax: 20 }; // 제목 띠에서 보일 세로 위치(%). 없으면 가운데
const PHOTO_CSS = '<style data-ph>.sh-ph{position:relative;display:flex;align-items:flex-end;min-height:176px;margin:8px 0 14px;border-radius:18px;overflow:hidden;isolation:isolate;background:#0B1220}.sh-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}.sh-ph::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(7,9,13,.08) 20%,rgba(7,9,13,.62) 62%,rgba(7,9,13,.92) 100%)}.sh-ph h1{margin:0!important;padding:18px 20px;color:#F2F4F7!important;word-break:keep-all}.sh-ph h1 span{color:rgba(242,244,247,.82)!important}@media(max-width:640px){.sh-ph{min-height:148px}.sh-ph h1{padding:14px 16px}}</style>';
function photoHead(html) {
  const c = (html.match(/rel="canonical" href="https:\/\/[^/"]+\/([^"?#]*)/) || [])[1]; if (c == null) return html;
  const p = c.replace(/^en\//, ""), hit = PHOTO.find(([re]) => re.test(p)); if (!hit) return html;
  const f = "/img/cover/" + hit[1];
  return html.replace("</head>", PHOTO_CSS + "</head>").replace(/<h1>([\s\S]*?)<\/h1>/, (m) => '<div class="sh-ph"><img src="' + f + '.webp" srcset="' + f + "-s.webp 640w, " + f + '.webp 1200w" sizes="(max-width:760px) 100vw, 728px" width="1200" height="800" alt=""' + (PHOTO_Y[hit[1]] ? ' style="object-position:50% ' + PHOTO_Y[hit[1]] + '%"' : "") + ' fetchpriority="high" decoding="async">' + m + "</div>");
}
export function applyShell(html) {
  if (typeof html !== "string" || !/^\s*<!doctype html/i.test(html) || html.includes("data-shell")) return html;
  if (!/<body[^>]*class="[^"]*ds-page/.test(html)) return html;
  const en = /<html[^>]*lang="en"/i.test(html), p = shellParts(en); html = photoHead(html);
  // 본문 폭을 body에 직접 건 옛 페이지: 그 규칙을 본문 감싸개(.sh-main)로 옮겨 상단바·하단바는 화면 전체 폭으로
  let s = html, wrapMain = false;
  s = s.replace(/(<style[^>]*>[^<]*?)\bbody\{([^}]*max-width[^}]*)\}/, (m0, pre, rule) => { wrapMain = true; return pre + "body{margin:0;padding:0;max-width:none}.sh-main{" + rule + "}"; });
  s = s.replace("</head>", p.head + "</head>").replace(/<body([^>]*)>/, (m) => m + p.header + (wrapMain ? "<div class=\"sh-main\"" + (/<main|role="main"/.test(s) ? "" : " role=\"main\"") + ">" : ""));
  if (wrapMain) { const ci = s.lastIndexOf("</body>"); s = s.slice(0, ci) + "</div>" + s.slice(ci); }
  if (!/<main|role="main"/.test(s)) s = s.replace('<div class="wrap">', '<div class="wrap" role="main">');
  const fi = s.indexOf('<div class="foot">'); const ad = adBox(en);
  if (ad && fi > 0) s = s.slice(0, fi) + ad + s.slice(fi);
  const bi = s.lastIndexOf("</body>");
  return bi > 0 ? s.slice(0, bi) + p.footer + s.slice(bi) : s + p.footer;
}
// 종목 검색: 이름·티커로 정적 종목 페이지로 보내고, 목록에 없는 티커는 앱 종목 화면으로
async function goTarget(q, en) {
  const L = en ? "/en" : "", s = String(q || "").trim().slice(0, 40);
  if (!s) return L + "/stocks/";
  const names = await stockNames(), T = Object.keys(names.ko), up = s.toUpperCase().replace(/\s+/g, ""), lo = s.toLowerCase().replace(/\s+/g, "");
  const norm = (x) => String(x || "").toLowerCase().replace(/\s+/g, "").replace(/&amp;/g, "&");
  let hit = T.find((t) => t === up) || T.find((t) => norm(names.ko[t]) === lo || norm(names.en[t]) === lo)
    || T.find((t) => norm(names.ko[t]).startsWith(lo) || norm(names.en[t]).startsWith(lo)) || T.find((t) => norm(names.ko[t]).includes(lo) || norm(names.en[t]).includes(lo));
  if (hit) return L + "/stocks/" + hit.toLowerCase() + ".html";
  if (/^[A-Z][A-Z0-9.]{0,5}$/.test(up)) return L + "/stock/" + up;
  return L + "/stocks/";
}
// 없는 페이지: 공통 상단바(검색창)·하단바가 붙는 404 화면, 검색 색인 제외
function notFoundHtml(en) {
  const links = en
    ? [["/en/stocks/", "All stocks"], ["/en/screener", "Stock screener"], ["/en/etf", "ETF comparison"], ["/en/earnings", "Earnings calendar"], ["/en/", "Home"]]
    : [["/stocks/", "전체 종목"], ["/screener", "종목 찾기"], ["/etf", "ETF 비교"], ["/earnings", "실적 일정"], ["/", "홈"]];
  return `<!doctype html><html lang="${en ? "en" : "ko"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${en ? "Page not found (404) | ASTRO IRON" : "페이지를 찾을 수 없어요 (404) | ASTRO IRON"}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/ds.css">
<script>try{var m=localStorage.getItem("theme");if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-theme","dark")}catch(e){}</script>
<style>.nf{max-width:640px;margin:48px auto 64px;padding:0 20px}.nf h1{font-size:24px;margin:0 0 10px}.nf p{color:var(--sub,#667085);line-height:1.6}.nf ul{list-style:none;padding:0;margin:18px 0 0;display:flex;flex-wrap:wrap;gap:8px}.nf li a{display:inline-block;padding:8px 14px;border:1px solid var(--line,#e4e7ec);border-radius:999px;text-decoration:none;font-weight:600}</style>
</head><body class="ds-page"><main class="nf"><h1>${en ? "We couldn't find that page" : "찾는 페이지가 없어요"}</h1><p>${en ? "The ticker or address may be wrong, or the page isn't available yet. Search for a stock above, or try one of these:" : "티커나 주소가 틀렸거나 아직 준비되지 않은 페이지예요. 위 검색창에서 종목을 찾거나 아래로 이동해 보세요."}</p><ul>${links.map(([h, t]) => '<li><a href="' + h + '">' + t + "</a></li>").join("")}</ul></main></body></html>`;
}
function relShell(o) {
  const { en, k, title, desc, url, ld, body } = o, base = "https://astroiron.com";
  const ldS = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="${en ? "en" : "ko"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escH(title.length > 70 ? title.replace(/ \| ASTRO IRON$/, "") : title)}</title>
<meta name="description" content="${escH(desc)}">
<meta name="keywords" content="${escH(o.kw)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="ko" href="${base}/${k}"><link rel="alternate" hreflang="en" href="${base}/en/${k}"><link rel="alternate" hreflang="x-default" href="${base}/en/${k}">
<meta property="og:type" content="article"><meta property="og:site_name" content="ASTRO IRON"><meta property="og:title" content="${escH(o.ogTitle)}"><meta property="og:description" content="${escH(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${o.ogImage || base + (en ? "/og-v2-en.png" : "/og-v2.png")}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/icon-180.png">
${ld.map((o) => `<script type="application/ld+json">${ldS(o)}</script>`).join("\n")}
<link rel="stylesheet" href="/ds.css">
<script>try{var m=localStorage.getItem("theme");if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-theme","dark")}catch(e){}</script>
<style>.ds-page h1{font-size:25px;line-height:1.35;margin:6px 0 10px;letter-spacing:-.02em}.lead{color:var(--sub);margin:0 0 18px}.ds-page h2{font-size:18px;margin:28px 0 10px}.card{border:1px solid var(--line);border-radius:14px;padding:16px 18px;background:var(--card);box-shadow:var(--sh-1)}.meta{font-size:12.5px;color:var(--faint)}.pill{display:inline-block;background:var(--accent-soft);color:var(--accent);font-weight:800;border-radius:999px;padding:2px 9px;margin-right:4px}.ds-page h2.hl{margin:10px 0 4px;font-size:19px}.orig{color:var(--faint);font-size:13px;margin:-4px 0 10px}.src{font-size:13px;font-weight:700}.share{display:flex;gap:8px;margin-top:14px}.share button{flex:1;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:700 14px var(--font);padding:11px 8px;border-radius:12px;cursor:pointer}.share button:hover{border-color:var(--accent);color:var(--accent)}.share button:disabled{opacity:.5}.diff>div{border-radius:12px;padding:10px 14px;margin:8px 0}.diff b{font-size:12px}.diff p{margin:4px 0}.add{background:rgba(22,163,74,.09);border-left:3px solid #16A34A}.add b{color:#15803D}.del{background:rgba(220,38,38,.07);border-left:3px solid #DC2626}.del b{color:#C81E1E}.del p:first-of-type{text-decoration:line-through;text-decoration-color:rgba(220,38,38,.5)}.note{font-size:13px;color:var(--faint)}.paras p{margin:0 0 10px}.next b{font-size:17px}.cta{display:inline-block;background:linear-gradient(135deg,#2F6BFF,#4F46E5);color:#fff!important;font-weight:800;padding:13px 22px;border-radius:13px;margin:22px 0 4px;box-shadow:0 8px 22px rgba(47,107,255,.28)}.past{list-style:none;padding:0;margin:0}.past li{display:flex;gap:12px;padding:9px 0;border-bottom:1px solid var(--line);font-size:14px}.past span{flex:0 0 auto;color:var(--faint);min-width:118px}.past .up{color:var(--up)}.past .dn{color:var(--down)}.past a{min-width:0;overflow-wrap:anywhere}details{border-top:1px solid var(--line);padding:12px 0}summary{font-weight:700;cursor:pointer}details p{color:var(--sub);margin:8px 0 0}.rel{border-top:1px solid var(--line);margin-top:26px;padding-top:14px}.rel .rt{font-weight:800;margin-bottom:4px}.rel a{display:block;padding:7px 0;font-weight:600}.cal-day{margin:22px 0 6px;font-weight:800;font-size:15px}.cal-day.today{color:var(--accent)}.cal-row{display:flex;gap:12px;align-items:flex-start;padding:11px 14px;border:1px solid var(--line);border-radius:12px;margin:6px 0;background:var(--card)}.cal-row.done{background:var(--soft)}.cal-row.done .tm{color:var(--sub)}.cal-row .tm{flex:0 0 auto;min-width:74px;font-weight:800;font-variant-numeric:tabular-nums}.cal-row .nm{flex:1;min-width:0;overflow-wrap:anywhere}.cal-row .st{color:#B45309;font-size:12px;letter-spacing:1px;margin-left:4px}.cal-row .sub{display:block;font-size:12.5px;color:var(--faint)}.cal-row a.go{flex:0 0 auto;font-size:13px;font-weight:700}.foot{margin-top:24px;padding-top:14px;border-top:1px solid var(--line);font-size:12px;color:var(--faint)}</style>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9617531470345660" crossorigin="anonymous"></script></head><body class="ds-page"><div class="wrap">
<div class="top"><a href="${en ? "/en/" : "/"}"><img src="/favicon.svg" alt="" width="20" height="20" style="border-radius:5px;vertical-align:-4px;margin-right:6px">ASTRO IRON</a> › <span>${escH(o.name)}</span> · <a href="${en ? "/" + k : "/en/" + k}" style="font-weight:600">${en ? "한국어" : "English"}</a></div>
<h1>${escH(o.h1)}</h1>
<p class="lead">${escH(o.lead)}</p>
${body}
<div class="foot">${o.disc}</div>
</div></body></html>`;
}

const SHARE_BAR = { ko: "<div class=\"ax-share\" style=\"display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:20px 0;font-size:14px\"><b style=\"margin-right:2px\">공유하기</b><button type=\"button\" data-s=\"native\" hidden>카톡·앱으로 보내기</button><a data-s=\"naver\" target=\"_blank\" rel=\"noopener nofollow\">네이버</a><a data-s=\"x\" target=\"_blank\" rel=\"noopener nofollow\">X</a><a data-s=\"fb\" target=\"_blank\" rel=\"noopener nofollow\">페이스북</a><button type=\"button\" data-s=\"copy\">링크 복사</button></div><style>.ax-share a,.ax-share button{border:1px solid #E7EAF0;background:#fff;color:#1A1D24;border-radius:10px;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}.ax-share a:hover,.ax-share button:hover{border-color:#2F6BFF;color:#2F6BFF}</style><script>(function(){var b=document.currentScript.previousElementSibling.previousElementSibling,c=document.querySelector('link[rel=canonical]'),u=c?c.href:location.href.split('#')[0],t=document.title.replace(/ [|·] (ASTRO IRON|AstroIron)$/,''),E=encodeURIComponent,h={naver:'https://share.naver.com/web/shareView?url='+E(u)+'&title='+E(t),x:'https://twitter.com/intent/tweet?url='+E(u)+'&text='+E(t),fb:'https://www.facebook.com/sharer/sharer.php?u='+E(u)};function ev(v){try{window.va&&va('event',{name:'share',data:{via:v,page:location.pathname}})}catch(e){}}b.querySelectorAll('a[data-s]').forEach(function(a){a.href=h[a.dataset.s];a.addEventListener('click',function(){ev(a.dataset.s)})});var n=b.querySelector('[data-s=native]');if(navigator.share){n.hidden=false;n.onclick=function(){ev('native');navigator.share({title:t,url:u}).catch(function(){})}}var k=b.querySelector('[data-s=copy]');k.onclick=function(){ev('copy');var d=function(){var o=k.textContent;k.textContent='복사됨 ✓';setTimeout(function(){k.textContent=o},1600)};navigator.clipboard?navigator.clipboard.writeText(u).then(d,function(){prompt('',u)}):prompt('',u)}})();</script>", en: "<div class=\"ax-share\" style=\"display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:20px 0;font-size:14px\"><b style=\"margin-right:2px\">Share</b><button type=\"button\" data-s=\"native\" hidden>Share…</button><a data-s=\"naver\" target=\"_blank\" rel=\"noopener nofollow\">Naver</a><a data-s=\"x\" target=\"_blank\" rel=\"noopener nofollow\">X</a><a data-s=\"fb\" target=\"_blank\" rel=\"noopener nofollow\">Facebook</a><button type=\"button\" data-s=\"copy\">Copy link</button></div><style>.ax-share a,.ax-share button{border:1px solid #E7EAF0;background:#fff;color:#1A1D24;border-radius:10px;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}.ax-share a:hover,.ax-share button:hover{border-color:#2F6BFF;color:#2F6BFF}</style><script>(function(){var b=document.currentScript.previousElementSibling.previousElementSibling,c=document.querySelector('link[rel=canonical]'),u=c?c.href:location.href.split('#')[0],t=document.title.replace(/ [|·] (ASTRO IRON|AstroIron)$/,''),E=encodeURIComponent,h={naver:'https://share.naver.com/web/shareView?url='+E(u)+'&title='+E(t),x:'https://twitter.com/intent/tweet?url='+E(u)+'&text='+E(t),fb:'https://www.facebook.com/sharer/sharer.php?u='+E(u)};function ev(v){try{window.va&&va('event',{name:'share',data:{via:v,page:location.pathname}})}catch(e){}}b.querySelectorAll('a[data-s]').forEach(function(a){a.href=h[a.dataset.s];a.addEventListener('click',function(){ev(a.dataset.s)})});var n=b.querySelector('[data-s=native]');if(navigator.share){n.hidden=false;n.onclick=function(){ev('native');navigator.share({title:t,url:u}).catch(function(){})}}var k=b.querySelector('[data-s=copy]');k.onclick=function(){ev('copy');var d=function(){var o=k.textContent;k.textContent='Copied ✓';setTimeout(function(){k.textContent=o},1600)};navigator.clipboard?navigator.clipboard.writeText(u).then(d,function(){prompt('',u)}):prompt('',u)}})();</script>" }; // 종목 페이지 공유 버튼

export { SHARE_BAR, escH, fmtWhen, goTarget, notFoundHtml, padDesc, relShell };
