// 검색 노출 점검(읽기 전용): node _tools/seo-check.mjs [--base http://localhost:5178] [--sample 60]
//   사이트맵의 모든 주소(700여 쪽, 약 45초)에서 상태·noindex·canonical·hreflang 짝·제목·설명·h1·대표 이미지·alt·구조화 데이터를 본다.
//   --sample N  고르게 N쪽만. --base로 로컬 서버(_tools/serve.mjs)를 주면 운영 주소를 로컬에서 읽는다.
// ✗는 고칠 것(종료 코드 1), !는 참고.
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const SITE = "https://astroiron.com", BASE = opt("--base", SITE).replace(/\/$/, ""), SAMPLE = +opt("--sample", 0);
const short = (u) => u.replace(SITE, "") || "/", width = (s) => [...s].reduce((n, c) => n + (/[\u1100-\uffdc]/.test(c) ? 2 : 1), 0);
async function get(url) {
  for (let i = 0; ; i++) try {
    const r = await fetch(url.replace(SITE, BASE), { redirect: "manual", headers: { "User-Agent": "astroiron-audit" }, signal: AbortSignal.timeout(25000) });
    return { status: r.status, robots: r.headers.get("x-robots-tag") || "", html: await r.text() };
  } catch (e) { if (i) return { status: 0, robots: "", html: "", error: String(e) }; }
}

const urls = new Set(), maps = [];
async function readMap(u) {
  const r = await get(u), locs = [...r.html.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
  maps.push(`${short(u)} ${r.status} ${locs.length}`);
  if (/<sitemapindex/.test(r.html)) for (const l of locs) await readMap(l); else locs.forEach((l) => urls.add(l));
}
for (const m of (await get(SITE + "/robots.txt")).html.matchAll(/^Sitemap:\s*(\S+)/gim)) await readMap(m[1]);
const all = [...urls], list = SAMPLE && SAMPLE < all.length ? all.filter((_, i) => i % Math.ceil(all.length / SAMPLE) === 0) : all;
console.log(`사이트맵 ${maps.join(" | ")} → 주소 ${all.length}개 중 ${list.length}개 확인`);

const pages = []; let next = 0;
await Promise.all(Array.from({ length: 10 }, async () => {
  while (next < list.length) {
    const url = list[next++], r = await get(url), h = r.html, one = (re) => ((h.match(re) || [])[1] || "").replace(/\s+/g, " ").trim();
    const ld = [...h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { JSON.parse(m[1]); return "ok"; } catch { return "bad"; } });
    pages.push({
      url, status: r.status, noindex: /noindex/i.test(r.robots + one(/<meta[^>]+name="robots"[^>]+content="([^"]+)/i)),
      canonical: one(/<link[^>]+rel="canonical"[^>]+href="([^"]+)/i), title: one(/<title>([\s\S]*?)<\/title>/i), desc: one(/<meta[^>]+name="description"[^>]+content="([^"]*)/i),
      h1: (h.match(/<h1[\s>]/g) || []).length, og: /property="og:image"/.test(h), noAlt: (h.match(/<img(?![^>]*\balt=)[^>]*>/g) || []).length, lang: one(/<html[^>]+lang="([^"]+)/i), ld,
      alt: [...h.matchAll(/<link[^>]+hreflang="([^"]+)"[^>]*href="([^"]+)/g)].map((m) => [m[1], m[2]]),
      text: h.replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").trim().length,
    });
  }
}));

let bad = 0;
const report = (mark, name, rows, f = (x) => short(x.url)) => { if (rows.length && mark === "✗") bad++; console.log(rows.length ? mark : "✓", `${name}: ${rows.length}`, rows.slice(0, 6).map(f).join(" | ")); };
const ok = pages.filter((x) => x.status === 200), by = new Map(ok.map((x) => [x.url, x])), same = (k) => { const g = Map.groupBy(ok.filter((x) => x[k]), (x) => x[k]); return [...g.values()].filter((v) => v.length > 1).map((v) => v[0]); };
report("✗", "200이 아님", pages.filter((x) => x.status !== 200), (x) => `${short(x.url)} ${x.status}`);
report("✗", "사이트맵에 있는데 noindex", ok.filter((x) => x.noindex));
report("✗", "canonical이 자기 주소가 아님", ok.filter((x) => x.canonical !== x.url), (x) => `${short(x.url)} → ${short(x.canonical)}`);
report("✗", "제목·설명 없음", ok.filter((x) => !x.title || !x.desc));
report("✗", "h1이 1개가 아님", ok.filter((x) => x.h1 !== 1), (x) => `${short(x.url)} ${x.h1}개`);
report("✗", "대표 이미지 없음", ok.filter((x) => !x.og));
report("✗", "alt 없는 그림", ok.filter((x) => x.noAlt), (x) => `${short(x.url)} ${x.noAlt}개`);
report("✗", "html lang이 주소와 다름", ok.filter((x) => x.lang.slice(0, 2) !== (/^\/en(\/|$)/.test(short(x.url)) ? "en" : "ko")));
report("✗", "hreflang 짝이 서로를 가리키지 않음", ok.filter((x) => x.alt.some(([l, u]) => l !== "x-default" && by.has(u) && !by.get(u).alt.some(([, v]) => v === x.url))));
report("✗", "hreflang이 있는데 x-default 없음", ok.filter((x) => x.alt.length && !x.alt.some(([l]) => l === "x-default")));
report("✗", "같은 제목", same("title")); report("✗", "같은 설명", same("desc"));
report("✗", "깨진 구조화 데이터", ok.filter((x) => x.ld.includes("bad")));
report("!", "구조화 데이터 없음", ok.filter((x) => !x.ld.length));
report("!", "hreflang 없음(한 언어만 있는 글이면 정상)", ok.filter((x) => !x.alt.length));
report("!", "본문 700자 미만", ok.filter((x) => x.text < 700), (x) => `${short(x.url)} ${x.text}자`);
report("!", "제목이 검색 결과에서 잘릴 수 있음(폭 62 초과)", ok.filter((x) => width(x.title) > 62));
report("!", "설명이 잘릴 수 있음(폭 165 초과)", ok.filter((x) => width(x.desc) > 165));
console.log(bad ? `고칠 항목 ${bad}가지` : "통과");
process.exitCode = bad ? 1 : 0;
