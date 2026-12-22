// 공유 이미지(OG) 만들기 (api/finance.js에서 분리)
import { withTimeout } from "./_fin_core.js";
import { usd2 } from "./_fin_official.js";
import { stockNames } from "./_fin_market.js";
import { CMP_ALL } from "./_fin_compare.js";
import { DAILY_START, WEEKLY_START, addDays, dailyData, isTradeDay, latestTradeDay, latestWeekMonday, weeklyData } from "./_fin_recap.js";
import { sparkPath, stockData, stockHist } from "./_fin_stock.js";

// 한글 글꼴: Google Fonts에서 필요한 글자만 담은 TTF를 받아 씀 (전체 글꼴은 수 MB라 함수에 넣지 않음)
const _koFont = new Map();
async function koFont(text) {
  const key = [...new Set(text.replace(/[^가-힣]/g, ""))].sort().join(""); // 한글 글자만 (영문·숫자는 기본 글꼴 유지)
  if (_koFont.has(key)) return _koFont.get(key);
  const t = withTimeout();
  try {
    // 오래된 브라우저 UA로 요청하면 woff2 대신 woff/TTF 주소를 줌 (이미지 렌더러는 woff2를 못 읽음)
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500&text=${encodeURIComponent(key)}`, { signal: t.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1; rv:2.0) Gecko/20100101 Firefox/4.0" } })).text();
    const src = (css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype|woff)'\)/) || [])[1];
    if (!src) return null;
    const r = await fetch(src, { signal: t.signal });
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    if (_koFont.size > 300) _koFont.clear();
    _koFont.set(key, buf);
    return buf;
  } catch { return null; }
  finally { t.done(); }
}
let _ogLatin = null;
async function ogLatinFont() {
  if (_ogLatin) return _ogLatin;
  const [{ readFile }, { fileURLToPath }, path] = await Promise.all([import("fs/promises"), import("url"), import("path")]);
  const dir = path.dirname(fileURLToPath(import.meta.resolve("@vercel/og")));
  const b = await readFile(path.join(dir, "noto-sans-v27-latin-regular.ttf"));
  return (_ogLatin = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
// 종목 공유 이미지 (1200×630 PNG). 한국어 페이지용은 한글 이름(글꼴을 못 받으면 영문 이름), 영어 페이지용(-en)은 영문 이름
async function stockOgPng(t, en) {
  const sym = t.toUpperCase(), names = await stockNames();
  if (!names.ko[sym]) return null;
  const [d, { ImageResponse }] = await Promise.all([stockData(sym), import("@vercel/og")]);
  const koName = String(names.ko[sym] || "");
  let kf = !en && /[가-힣]/.test(koName) ? await koFont(koName) : null;
  // 글꼴을 직접 넘기면 기본 라틴 글꼴이 빠지므로 @vercel/og에 들어 있는 Noto Sans를 첫 글꼴로 같이 넘긴다 (줄 높이·숫자 모양 유지)
  let latin = null;
  if (kf) { try { latin = await ogLatinFont(); } catch { kf = null; } }
  const q = d.q || {}, cp = typeof q.changePercent === "number" ? q.changePercent : null, up = cp == null || cp >= 0, col = up ? "#22c55e" : "#ef4444";
  const vals = (d.hist || []).map((x) => x[1]);
  const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
  const name = (kf ? koName.slice(0, 22) : String(names.en[sym] || sym).slice(0, 38));
  const chart = vals.length >= 5
    ? h("svg", { width: 1080, height: 230, viewBox: "0 0 1080 230", style: { marginTop: 18 } },
        h("path", { d: sparkPath(vals, 1080, 230, 8) + " L1080 230 L0 230 Z", fill: col, fillOpacity: 0.14 }),
        h("path", { d: sparkPath(vals, 1080, 230, 8), fill: "none", stroke: col, strokeWidth: 5 }))
    : h("div", { style: { height: 248 } });
  const el = h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", padding: "52px 60px", background: "linear-gradient(135deg,#0b1020 0%,#111a33 100%)", color: "#fff", fontFamily: "sans-serif" } },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, color: "#9fb0d0" } }, h("span", {}, "ASTRO IRON"), h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", alignItems: "baseline", marginTop: 26 } }, h("span", { style: { fontSize: 76, fontWeight: 800 } }, sym), h("span", { style: { fontSize: kf ? 38 : 36, color: "#c7d2fe", marginLeft: 22, ...(kf ? { fontFamily: "NotoKR" } : {}) } }, name)),
    h("div", { style: { display: "flex", alignItems: "baseline", marginTop: 6 } },
      h("span", { style: { fontSize: 64, fontWeight: 800 } }, typeof q.price === "number" ? usd2(q.price) : "—"),
      cp == null ? h("span", {}, "") : h("span", { style: { fontSize: 44, fontWeight: 800, color: col, marginLeft: 24 } }, (cp >= 0 ? "+" : "") + cp.toFixed(2) + "%"),
      vals.length >= 5 ? h("span", { style: { fontSize: 26, color: "#9fb0d0", marginLeft: 24 } }, "3M " + ((vals[vals.length - 1] - vals[0]) / vals[0] * 100 >= 0 ? "+" : "") + ((vals[vals.length - 1] - vals[0]) / vals[0] * 100).toFixed(1) + "%") : h("span", {}, "")),
    chart);
  const img = new ImageResponse(el, { width: 1200, height: 630, ...(kf ? { fonts: [{ name: "sans serif", data: latin, weight: 700, style: "normal" }, { name: "NotoKR", data: kf, weight: 400, style: "normal" }] } : {}) });
  return Buffer.from(await img.arrayBuffer());
}
// 종목 비교 공유 이미지 (1200×630): 두 티커, 3개월 수익률, 수익률 선 두 개
async function compareOgPng(slug, en) {
  if (!CMP_ALL.includes(slug)) return null;
  const [a, b] = slug.split("-vs-").map((x) => x.toUpperCase());
  const [ha, hb, { ImageResponse }] = await Promise.all([stockHist(a).catch(() => []), stockHist(b).catch(() => []), import("@vercel/og")]);
  if (ha.length < 5 || hb.length < 5) return null;
  const days = ha.map((x) => x[0]).filter((d) => hb.some((y) => y[0] === d)); if (days.length < 5) return null;
  const ma = new Map(ha), mb = new Map(hb), va = days.map((d) => (ma.get(d) / ma.get(days[0]) - 1) * 100), vb = days.map((d) => (mb.get(d) / mb.get(days[0]) - 1) * 100);
  const mn = Math.min(0, ...va, ...vb), mx = Math.max(0, ...va, ...vb), rg = mx - mn || 1, W = 1072, H = 250;
  const P = (vs) => vs.map((v, i) => (i ? "L" : "M") + ((i / (vs.length - 1)) * W).toFixed(1) + " " + (8 + (1 - (v - mn) / rg) * (H - 16)).toFixed(1)).join(" ");
  const y0 = (8 + (1 - (0 - mn) / rg) * (H - 16)).toFixed(1);
  const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
  const sg = (v) => (v >= 0 ? "+" : "") + v.toFixed(1) + "%";
  const tk = (sym, v, col) => h("div", { style: { display: "flex", alignItems: "center" } }, h("div", { style: { width: 22, height: 22, borderRadius: 6, background: col, marginRight: 14 } }, ""), h("span", { style: { fontSize: 72, fontWeight: 800 } }, sym), h("span", { style: { fontSize: 40, marginLeft: 18, color: v >= 0 ? (en ? "#22c55e" : "#f05252") : (en ? "#ef4444" : "#4f86f7"), fontWeight: 800 } }, sg(v)));
  const el = h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", padding: "48px 64px", background: "linear-gradient(135deg,#0b1020 0%,#111a33 100%)", color: "#fff" } },
    h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9fb0d0" } }, h("span", {}, "ASTRO IRON · " + (en ? "Compare" : "COMPARE")), h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", alignItems: "center", marginTop: 26 } }, tk(a, va[va.length - 1], "#2F6BFF"), h("span", { style: { fontSize: 40, color: "#9fb0d0", margin: "0 34px" } }, "vs"), tk(b, vb[vb.length - 1], "#F59E0B")),
    h("div", { style: { fontSize: 26, color: "#9fb0d0", marginTop: 6 } }, "3M return"),
    h("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, style: { marginTop: 18 } },
      h("line", { x1: 0, x2: W, y1: y0, y2: y0, stroke: "#3a4566", strokeWidth: 2, strokeDasharray: "6 6" }),
      h("path", { d: P(va), fill: "none", stroke: "#2F6BFF", strokeWidth: 6 }), h("path", { d: P(vb), fill: "none", stroke: "#F59E0B", strokeWidth: 6 })));
  const img = new ImageResponse(el, { width: 1200, height: 630 });
  return Buffer.from(await img.arrayBuffer());
}
// 마감·주간 정리 공유 이미지 (1200×630): 날짜, 3대 지수 등락, 가장 강한·약한 섹터
async function recapOgPng(kind, key, en) {
  let d, label;
  if (kind === "daily") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isTradeDay(key) || key < DAILY_START || key > latestTradeDay()) return null;
    d = await dailyData(key);
    label = en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(key + "T12:00:00Z")) : new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date(key + "T12:00:00Z"));
  } else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || new Date(key + "T12:00:00Z").getUTCDay() !== 1 || key < WEEKLY_START || key > latestWeekMonday()) return null;
    d = await weeklyData(key);
    const f = addDays(key, 4), fm = (iso, o) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", ...o }).format(new Date(iso + "T12:00:00Z"));
    label = en ? `${fm(key, { month: "short", day: "numeric" })} – ${fm(f, { month: "short", day: "numeric", year: "numeric" })}` : `${fm(key, { year: "numeric", month: "long", day: "numeric" })} ~ ${fm(f, { month: "long", day: "numeric" })}`;
  }
  const A = Object.fromEntries((d.assets || []).map((a) => [a.sym, a])), idx = ["^GSPC", "^IXIC", "^DJI"].map((s) => A[s]).filter(Boolean);
  if (!idx.length) return null;
  const UP = en ? "#22c55e" : "#f05252", DN = en ? "#ef4444" : "#4f86f7";
  const title = kind === "daily" ? (en ? "US Market Close" : "미국 증시 마감 정리") : (en ? "US Market Weekly Recap" : "미국 증시 주간 정리");
  const nm = (x) => (en ? x.en : x.ko), sg = (v) => (v >= 0 ? "+" : "") + v.toFixed(2) + "%";
  const sec = d.sectors || [], b = sec[0], w = sec[sec.length - 1];
  const secLine = b && w && sec.length > 1 ? (en ? `Best: ${b.en} ${sg(b.m.pct)}   ·   Worst: ${w.en} ${sg(w.m.pct)}` : `강세 ${b.ko} ${sg(b.m.pct)}   ·   약세 ${w.ko} ${sg(w.m.pct)}`) : "";
  const allText = title + label + idx.map(nm).join("") + secLine;
  const { ImageResponse } = await import("@vercel/og");
  let fonts;
  if (!en) { const kf = await koFont(allText), lat = kf ? await ogLatinFont().catch(() => null) : null; if (!kf || !lat) return null; fonts = [{ name: "sans serif", data: lat, weight: 700, style: "normal" }, { name: "NotoKR", data: kf, weight: 400, style: "normal" }]; }
  const h = (type, props, ...children) => ({ type, props: { ...props, children: children.length <= 1 ? children[0] : children } });
  const ff = en ? {} : { fontFamily: "sans serif, NotoKR" };
  const row = (a) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "18px 0", borderTop: "1px solid #26304a" } },
    h("span", { style: { fontSize: 40, color: "#e5e9f5", ...ff } }, nm(a)),
    h("span", { style: { fontSize: 54, fontWeight: 800, color: a.m.pct >= 0 ? UP : DN } }, sg(a.m.pct)));
  const el = h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", padding: "46px 64px", background: "linear-gradient(135deg,#0b1020 0%,#111a33 100%)", color: "#fff", ...ff } },
    h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 26, color: "#9fb0d0" } }, h("span", {}, "ASTRO IRON"), h("span", {}, "astroiron.com")),
    h("div", { style: { display: "flex", alignItems: "baseline", marginTop: 20 } }, h("span", { style: { fontSize: 52, fontWeight: 800, ...ff } }, title), h("span", { style: { fontSize: 30, color: "#c7d2fe", marginLeft: 24, ...ff } }, label)),
    h("div", { style: { display: "flex", flexDirection: "column", marginTop: 22 } }, ...idx.map(row)),
    secLine ? h("div", { style: { display: "flex", marginTop: 14, fontSize: 28, color: "#9fb0d0", ...ff } }, secLine) : h("div", {}, ""));
  const img = new ImageResponse(el, { width: 1200, height: 630, ...(fonts ? { fonts } : {}) });
  return { png: Buffer.from(await img.arrayBuffer()), latest: kind === "daily" ? key === latestTradeDay() : key === latestWeekMonday() };
}

export { compareOgPng, recapOgPng, stockOgPng };
