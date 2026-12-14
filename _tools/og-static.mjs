// 정적 페이지 대표 이미지(1200×630) 만들기 + 검색·공유용 태그 채우기
//   node _tools/og-static.mjs          → img/og/*.png 생성(없는 것만) + HTML 태그 보충
//   node _tools/og-static.mjs --force  → 이미지 다시 생성
// 블로그 글: og:image(전용 카드)·og:title·og:description·Article 구조화 데이터
// FAQ: FAQPage 구조화 데이터 / 약관·정책 등: og 태그
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const FORCE = process.argv.includes("--force");
const BASE = "https://astroiron.com";
const OUT = "img/og";
mkdirSync(OUT, { recursive: true });

const PAGES = [
  ...["", "en/"].flatMap((p) => ["faq.html", "terms.html", "privacy.html", "community-policy.html", "contact.html", "about.html", "data-sources.html"].map((f) => p + f)),
  ...readdirSync("blog").filter((f) => f.endsWith(".html") && f !== "index.html").map((f) => "blog/" + f),
  ...(existsSync("en/blog") ? readdirSync("en/blog").filter((f) => f.endsWith(".html") && f !== "index.html").map((f) => "en/blog/" + f) : []),
].filter((f) => existsSync(f));
// 동적 페이지(서버에서 만드는 페이지)용 카드
const EXTRA = [
  { key: "screener", en: false, label: "종목 찾기", title: "미국 주식 종목 찾기", sub: "PER·배당·시가총액·섹터로 247개 종목·ETF를 거르기" },
  { key: "screener-en", en: true, label: "Screener", title: "US Stock Screener", sub: "Filter 247 stocks & ETFs by P/E, yield, market cap and sector" },
  { key: "etf", en: false, label: "ETF 비교", title: "미국 ETF 비교", sub: "총보수·운용자산·분배율·수익률을 한 표에서" },
  { key: "etf-en", en: true, label: "ETFs", title: "Compare US ETFs", sub: "Expense ratio, assets, yield and returns side by side" },
];

const req = createRequire(import.meta.url);
const ogDir = path.dirname(req.resolve("@vercel/og"));
const { ImageResponse } = await import("@vercel/og");
const latinB = readFileSync(path.join(ogDir, "noto-sans-v27-latin-regular.ttf"));
const latin = latinB.buffer.slice(latinB.byteOffset, latinB.byteOffset + latinB.byteLength);
async function koFont(text) {
  const key = [...new Set(text.replace(/[^가-힣]/g, ""))].sort().join("");
  if (!key) return null;
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(key)}`, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1; rv:2.0) Gecko/20100101 Firefox/4.0" } })).text();
  const src = (css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype|woff)'\)/) || [])[1];
  if (!src) throw new Error("font css");
  return await (await fetch(src)).arrayBuffer();
}
const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
async function card({ label, title, sub, en }, w = 1200, ht = 630) {
  const kf = await koFont(label + title + sub);
  const ff = kf ? { fontFamily: "sans serif, KR" } : {};
  const big = title.length > 26 ? 56 : 68;
  const el = h("div", { style: { width: w, height: ht, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: ht > 700 ? "80px 72px" : "56px 64px", background: "linear-gradient(135deg,#0b1020 0%,#14204a 60%,#1e2a5a 100%)", color: "#fff", ...ff } },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, color: "#9fb0d0" } },
      h("div", { style: { display: "flex", alignItems: "center" } }, h("div", { style: { width: 18, height: 18, borderRadius: 5, background: "#2F6BFF", marginRight: 12 } }, ""), h("span", {}, "ASTRO IRON")),
      h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", flexDirection: "column" } },
      h("div", { style: { display: "flex" } }, h("span", { style: { fontSize: 26, color: "#c7d2fe", background: "rgba(91,155,255,.18)", padding: "6px 16px", borderRadius: 999, ...ff } }, label)),
      h("div", { style: { fontSize: big, fontWeight: 700, lineHeight: 1.25, marginTop: 22, ...ff } }, title),
      sub ? h("div", { style: { fontSize: 30, color: "#aeb9d6", lineHeight: 1.45, marginTop: 18, ...ff } }, sub) : h("div", {}, "")),
    h("div", { style: { display: "flex", height: 8, width: 160, borderRadius: 4, background: "linear-gradient(90deg,#2F6BFF,#7c3aed)" } }, ""));
  const fonts = kf ? [{ name: "sans serif", data: latin, weight: 400, style: "normal" }, { name: "KR", data: kf, weight: 700, style: "normal" }] : undefined;
  const img = new ImageResponse(el, { width: w, height: ht, ...(fonts ? { fonts } : {}) });
  return Buffer.from(await img.arrayBuffer());
}
export { card };

const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const gitDate = (f, first) => { try { const o = execSync(`git log ${first ? "--diff-filter=A --format=%cs" : "-1 --format=%cs"} -- "${f}"`, { encoding: "utf8" }).trim().split("\n"); return (first ? o[o.length - 1] : o[0]) || null; } catch { return null; } };

let made = 0, patched = 0;
for (const x of EXTRA) { const p = `${OUT}/${x.key}.png`; if (FORCE || !existsSync(p)) { writeFileSync(p, await card(x)); made++; } }
for (const f of PAGES) {
  let s = readFileSync(f, "utf8"); const orig = s;
  const en = /<html[^>]*lang="en"/.test(s), blog = /(^|\/)blog\//.test(f);
  const title = strip((s.match(/<title>([^<]*)<\/title>/) || [])[1]).replace(/\s*[|·—-]\s*(ASTRO IRON|AstroIron).*$/i, "");
  const h1 = strip((s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]) || title;
  const desc = strip((s.match(/<meta name="description" content="([^"]*)"/) || [])[1]);
  const canon = (s.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || `${BASE}/${f}`;
  const slug = f.replace(/\.html$/, "").replace(/\//g, "-");
  const img = `${BASE}/${OUT}/${slug}.png`, imgPath = `${OUT}/${slug}.png`;
  const label = blog ? (en ? "Guide" : "미국주식 가이드") : (en ? "ASTRO IRON" : "ASTRO IRON 안내");
  const sub = desc.length > 64 ? desc.slice(0, 62).replace(/\s+\S*$/, "") + "…" : desc;
  if (FORCE || !existsSync(imgPath)) { writeFileSync(imgPath, await card({ label, title: h1.length > 40 ? h1.slice(0, 39) + "…" : h1, sub, en })); made++; }
  const tags = [];
  const want = (prop, val) => { if (!new RegExp(`<meta property="${prop}"`).test(s)) tags.push(`<meta property="${prop}" content="${attr(val)}">`); };
  // 블로그 글은 사이트 공통 이미지 대신 글 전용 카드
  s = s.replace(/<meta property="og:image" content="https:\/\/astroiron\.com\/og(-v2)?(-en)?\.png">/, () => `<meta property="og:image" content="${img}">`);
  want("og:type", blog ? "article" : "website"); want("og:site_name", "ASTRO IRON"); want("og:title", h1 || title); want("og:description", desc); want("og:url", canon); want("og:image", img);
  if (!/<meta name="twitter:card"/.test(s)) tags.push('<meta name="twitter:card" content="summary_large_image">');
  if (blog && !/"@type":"(Blog|News)?Article"/.test(s)) {
    tags.push(ld({ "@context": "https://schema.org", "@type": "Article", headline: h1.slice(0, 110), description: desc, image: img, inLanguage: en ? "en" : "ko", mainEntityOfPage: canon,
      ...(gitDate(f, true) ? { datePublished: gitDate(f, true) } : {}), ...(gitDate(f) ? { dateModified: gitDate(f) } : {}),
      author: { "@type": "Organization", name: "ASTRO IRON", url: BASE + "/" }, publisher: { "@type": "Organization", name: "ASTRO IRON", logo: { "@type": "ImageObject", url: BASE + "/icon-512.png" } } }));
  }
  if (/(^|\/)faq\.html$/.test(f) && !/"FAQPage"/.test(s)) {
    const qa = [...s.matchAll(/<h2>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [strip(m[1]), strip(m[2])]).filter(([q, a]) => q && a);
    if (qa.length) tags.push(ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }));
  }
  if (tags.length) s = s.replace(/(<link rel="canonical"[^>]*>)/, (m) => m + "\n" + tags.join("\n"));
  if (s !== orig) { writeFileSync(f, s); patched++; }
}
console.log({ pages: PAGES.length, made, patched });
