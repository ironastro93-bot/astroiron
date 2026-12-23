// "그때 샀다면" (/what-if, /en/what-if) + 종목 페이지의 원화 1주 가격·과거 수익 카드
// Yahoo 월별 종가(액면분할 반영, 배당 제외) 10년치. 한국어는 투자 시점과 지금의 환율 차이까지 반영
import { divTtm, shareGet, shareSet, yahooJson } from "./_fin_core.js";
import { usd2 } from "./_fin_official.js";
import { SHARE_BAR, escH, relShell } from "./_fin_html.js";
import { stockNames } from "./_fin_market.js";
import { josa } from "./_fin_compare.js";
import { etDayOf, pooled } from "./_fin_recap.js";

const FX = "KRW=X", YEARS = [1, 3, 5, 10];
const isLev = (ko) => /\d배|인버스|레버리지/.test(ko || "");

// 여러 종목의 월말 종가 { SYM: { "2021-12": 29.41, … } } (이번 달은 최근 가격). Yahoo는 한 번에 10개까지
async function monthly(syms) {
  const j = await yahooJson(`https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(syms.join(","))}&range=10y&interval=1mo`);
  const rows = Array.isArray(j?.spark?.result) ? Object.fromEntries(j.spark.result.map((x) => [x.symbol, x.response?.[0] ? { timestamp: x.response[0].timestamp, close: x.response[0].indicators?.quote?.[0]?.close, chartPreviousClose: x.response[0].meta?.chartPreviousClose } : x])) : j || {};
  const out = {};
  for (const s of syms) {
    const r = rows[s], o = {}; if (!r || !Array.isArray(r.timestamp)) continue;
    // 달의 이름은 봉이 시작한 날로 정함. 환율 봉은 런던 자정(미국은 전날)에 시작하므로 12시간 뒤 날짜를 씀
    r.timestamp.forEach((t, i) => { const c = r.close?.[i]; if (typeof c === "number" && c > 0) o[etDayOf(t * 1000 + 12 * 3600e3).slice(0, 7)] = +c.toPrecision(6); });
    // 10년을 꽉 채운 종목은 첫 봉 직전 달의 종가(chartPreviousClose)도 씀 → '10년 전' 비교용
    const ks = Object.keys(o).sort(), pc = r.chartPreviousClose;
    if (ks.length >= 119 && pc > 0) { const y = +ks[0].slice(0, 4), m = +ks[0].slice(5); o[m > 1 ? `${y}-${String(m - 1).padStart(2, "0")}` : `${y - 1}-12`] = +pc.toPrecision(6); }
    // 환율은 한 달에 1.5배씩 변하지 않음 → 튀는 달은 잘못된 자료로 보고 뺌 (Yahoo 2017년 9월이 0.115원으로 옴)
    if (s === FX) { const mid = Object.values(o).sort((a, b) => a - b)[Object.keys(o).length >> 1]; for (const k of Object.keys(o)) if (o[k] < mid / 1.6 || o[k] > mid * 1.6) delete o[k]; }
    // 거래가 끊긴 종목(상장 폐지·합병)은 마지막 가격이 '지금'이 아니므로 뺌. 달이 막 바뀐 며칠은 지난달까지 허용
    if (ks.length > 1 && ks[ks.length - 1] >= etDayOf(Date.now() - 5 * 86400e3).slice(0, 7)) out[s] = o;
  }
  return out;
}
// N년 전과 가장 가까운 월말. 15일 전이면 지난달 말을 기준으로 셈
function monthAgo(years, now = etDayOf(Date.now())) {
  let y = +now.slice(0, 4) - years, m = +now.slice(5, 7);
  if (+now.slice(8, 10) < 15 && --m < 1) { m = 12; y--; }
  return `${y}-${String(m).padStart(2, "0")}`;
}
const lastOf = (o) => { const k = Object.keys(o).sort(); return o[k[k.length - 1]]; };
// 넣은 돈이 몇 배가 됐는지. fx가 있으면 원화 기준(환율 변화 포함)
function growth(px, fx, from) {
  const a = px?.[from], b = px && lastOf(px); if (!(a > 0) || !(b > 0)) return null;
  if (!fx) return b / a;
  const f0 = fx[from], f1 = lastOf(fx); return f0 > 0 && f1 > 0 ? (b / a) * (f1 / f0) : null;
}
// 원화 금액: 1억 2,345만원 · 465만원 · 9,800원
function won(v) {
  if (v < 10000) return Math.round(v).toLocaleString("ko-KR") + "원";
  const m = Math.round(v / 10000), e = Math.floor(m / 10000), r = m % 10000;
  return (e ? `${e.toLocaleString("ko-KR")}억${r ? " " : ""}` : "") + (r || !e ? r.toLocaleString("ko-KR") + "만" : "") + "원";
}
const money = (v, en) => (en ? "$" + Math.round(v).toLocaleString("en-US") : won(v));
const base0 = (en) => (en ? 1000 : 1000000);
const monL = (ym, en) => (en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" }).format(new Date(ym + "-15T12:00:00Z")) : `${+ym.slice(0, 4)}년 ${+ym.slice(5)}월`);
const pctL = (g) => { const v = (g - 1) * 100; return (v >= 0 ? "+" : "") + (Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : v.toFixed(1)) + "%"; };
const cls = (g) => (g >= 1 ? "up" : "dn");

let _wif = null;
async function whatIfData() {
  if (_wif && Date.now() - _wif.t < 3600e3) return _wif.d;
  const sh = await shareGet("whatif", 6 * 3600);
  if (sh) { _wif = { t: Date.now(), d: sh.d }; return sh.d; }
  const names = await stockNames(), tks = Object.keys(names.ko), all = [FX, ...tks], chunks = [];
  for (let i = 0; i < all.length; i += 10) chunks.push(all.slice(i, i + 10));
  const px = Object.assign({}, ...(await pooled(chunks, 6, (c) => monthly(c).catch(() => ({})))).filter(Boolean)), fx = px[FX] || null;
  delete px[FX];
  const d = { px, fx, at: Date.now() };
  if (fx && Object.keys(px).length >= tks.length * 0.9) { _wif = { t: Date.now(), d }; await shareSet("whatif", 6 * 3600, d); } // 일부만 받은 자료는 나눠 쓰지 않음
  return d;
}
// 계산기가 쓰는 자료: 달 목록 + 종목별 가격 배열(없는 달은 0)
async function whatIfJson() {
  const d = await whatIfData(), names = await stockNames(), months = [...new Set(Object.values(d.px).flatMap((o) => Object.keys(o)))].sort();
  const s = {}; for (const k of Object.keys(d.px)) s[k] = { k: names.ko[k] || k, e: names.en[k] || k, l: isLev(names.ko[k]) ? 1 : 0, p: months.map((m) => d.px[k][m] || 0) };
  return { ok: !!(d.fx && Object.keys(s).length), months, fx: d.fx ? months.map((m) => d.fx[m] || 0) : null, s };
}

// 종목 페이지 카드: 원화 1주 가격, 100주 배당금, 1·3·5·10년 전에 넣었다면
async function whatIfCard(sym, name, d, en) {
  const px = await monthly([sym, FX]).catch(() => ({})), P = px[sym], fx = en ? null : px[FX], price = d.q?.price, rate = px[FX] && lastOf(px[FX]);
  const rows = [], faq = [], L = en ? "/en" : "", t = sym.toLowerCase(), dv = divTtm(d.ev?.div, price), B = base0(en);
  if (!en && price > 0 && rate > 0) {
    const w = Math.round(price * rate).toLocaleString("ko-KR"), r = Math.round(rate).toLocaleString("ko-KR");
    rows.push(["1주 가격(원화)", `약 ${w}원 · ${usd2(price)}`]);
    faq.push([`${name} 1주 가격은 한국 돈으로 얼마인가요?`, `최근 가격 ${usd2(price)}에 환율 ${r}원을 곱하면 약 ${w}원입니다. 증권사 환전 수수료와 매매 수수료는 넣지 않은 금액입니다.`]);
  }
  if (dv && dv.ttm > 0) {
    const y = dv.ttm * 100, kr = !en && rate > 0 ? ` · 약 ${won(y * rate)}` : "";
    rows.push([en ? "Dividends on 100 shares (12M)" : "100주 배당금(최근 1년)", `$${y.toFixed(2)}${kr}`]);
    faq.push([en ? `How much would 100 shares of ${name} pay in dividends?` : `${name} 100주를 가지고 있으면 배당금은 얼마인가요?`,
      en ? `Over the last 12 months it paid $${dv.ttm.toFixed(2)} per share, so 100 shares received $${y.toFixed(2)} before tax. Future dividends can change.`
         : `최근 12개월 배당금이 주당 $${dv.ttm.toFixed(2)}이므로 100주면 $${y.toFixed(2)}${kr}입니다. 세금을 떼기 전 금액이며, 미국에서 보통 15%를 먼저 뗍니다. 앞으로의 배당은 달라질 수 있습니다.`]);
  }
  const G = P ? YEARS.map((y) => ({ y, from: monthAgo(y), g: growth(P, en ? null : fx, monthAgo(y)) })).filter((x) => x.g != null && (en || fx)) : [];
  let html = "";
  if (rows.length) html += `<dl class="up-k">` + rows.map(([k, v]) => `<div><dt>${escH(k)}</dt><dd>${escH(v)}</dd></div>`).join("") + `</dl>`;
  if (G.length) {
    const best = G.find((x) => x.y === 5) || G[G.length - 1];
    html += `<h3 style="font-size:15px;margin:16px 0 4px">${en ? `If you had invested $1,000 in ${escH(name)}` : `${escH(name)}에 100만원을 넣었다면`}</h3><table class="et"><tr><th>${en ? "When" : "넣은 때"}</th><th>${en ? "Worth now" : "지금"}</th><th>${en ? "Return" : "수익률"}</th></tr>`
      + G.map((x) => `<tr><td>${en ? `${x.y} year${x.y > 1 ? "s" : ""} ago` : `${x.y}년 전`} <span class="asof">${escH(monL(x.from, en))}</span></td><td>${money(B * x.g, en)}</td><td class="${cls(x.g)}">${pctL(x.g)}</td></tr>`).join("") + `</table>`
      + `<p class="asof" style="margin:8px 0 0">${en ? "Month-end closing prices, adjusted for splits. Dividends, taxes and fees are not included. Past returns do not predict future returns." : "월말 종가 기준이며 액면분할과 환율 변화를 반영했습니다. 배당·세금·수수료는 뺀 금액입니다. 과거 수익이 앞으로의 수익을 뜻하지 않습니다."} <a href="${L}/what-if?s=${sym}">${en ? "Try another date or amount" : "다른 날짜·금액으로 계산"} ›</a></p>`;
    faq.push([en ? `What if I had invested $1,000 in ${name} ${best.y} year${best.y > 1 ? "s" : ""} ago?` : `${best.y}년 전 ${name}에 100만원을 넣었다면 지금 얼마인가요?`,
      en ? `Based on month-end prices, $1,000 invested in ${monL(best.from, true)} would be worth about ${money(B * best.g, true)} now (${pctL(best.g)}), excluding dividends, taxes and fees.`
         : `${monL(best.from)} 말 종가로 계산하면 지금 약 ${won(B * best.g)}(${pctL(best.g)})입니다. 환율 변화를 반영했고 배당·세금·수수료는 뺐습니다.`]);
  }
  if (html) html = `<div class="card"><h2>${en ? (rows.length ? "Dividends and past returns" : "Past returns") : "1주 가격과 과거 수익"}</h2>${html}</div>`;
  return { html, faq, g5: G.find((x) => x.y === 5) || null, past: G.length > 0 };
}

async function whatIfPage(en) {
  const [d, names] = await Promise.all([whatIfData(), stockNames()]), L = en ? "/en" : "", nm = (s) => (en ? names.en[s] : names.ko[s]) || s, B = base0(en), fx = en ? null : d.fx;
  const ok = Object.keys(d.px).length >= 50 && (en || fx);
  const rank = (y) => { const f = monthAgo(y); return Object.keys(d.px).filter((s) => !isLev(names.ko[s])).map((s) => ({ s, g: growth(d.px[s], fx, f) })).filter((x) => x.g != null).sort((a, b) => b.g - a.g); };
  const R5 = ok ? rank(5) : [], R1 = ok ? rank(1) : [], f5 = monthAgo(5), pick = R5.find((x) => x.s === "NVDA") || R5[0], spy = R5.find((x) => x.s === "VOO") || R5.find((x) => x.s === "SPY");
  const unit = en ? "$1,000" : "100만원", S = [];
  if (pick) S.push(en ? `$1,000 put into ${nm(pick.s)} at the end of ${monL(f5, true)} would be worth about ${money(B * pick.g, true)} now.` : `${monL(f5)} 말 ${nm(pick.s)}에 100만원을 넣었다면 지금 약 ${won(B * pick.g)}입니다.`);
  if (spy) S.push(en ? `The same amount in an S&P 500 ETF (${spy.s}) would be about ${money(B * spy.g, true)}.` : `같은 돈을 S&P 500 ETF(${spy.s})에 넣었다면 약 ${won(B * spy.g)}입니다.`);
  const table = (l) => `<table class="wt"><tr><th>${en ? "Stock" : "종목"}</th><th>${unit} →</th><th>${en ? "Return" : "수익률"}</th></tr>` + l.map((x) => `<tr><td><a href="${L}/stocks/${x.s.toLowerCase()}.html">${escH(nm(x.s))}</a> <span class="meta">${x.s}</span></td><td>${money(B * x.g, en)}</td><td class="${cls(x.g)}">${pctL(x.g)}</td></tr>`).join("") + `</table>`;
  let body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:9px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}.up{color:var(--up);font-weight:700}.dn{color:var(--down);font-weight:700}
.wi label{display:block;font-size:13px;font-weight:700;color:var(--sub);margin:0 0 5px}.wi-f{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr))}@media(max-width:640px){.wi-y button{flex:1;padding:0 4px!important}.wi-f{grid-template-columns:1fr 1fr}.wi-f>div:first-child{grid-column:1/-1}}.wi select,.wi input{width:100%;box-sizing:border-box;min-height:46px;font:600 16px var(--font);color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
.wi-y{display:flex;gap:8px;margin:12px 0 0;flex-wrap:wrap}.wi-y button{min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:700 14px var(--font);cursor:pointer}.wi-y button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.wi-r{margin:20px 0 0;padding:18px 0 0;border-top:1px solid var(--line)}.wi-r .q{margin:0;color:var(--sub)}.wi-r .v{font-size:clamp(30px,9vw,44px);font-weight:800;letter-spacing:-.03em;line-height:1.2;margin:4px 0;font-variant-numeric:tabular-nums}.wi-r .n{font-size:13.5px;color:var(--sub);margin:4px 0 0}.wi svg{display:block;width:100%;height:auto;margin:14px 0 0}</style>`;
  if (!ok) body += `<div class="card"><p style="margin:0">${en ? "Price history could not be loaded right now. Please check back shortly." : "지금 과거 가격을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p></div>`;
  else {
    const opts = Object.keys(d.px).sort((a, b) => nm(a).localeCompare(nm(b), en ? "en" : "ko")), months = Object.keys(d.px[pick.s]).filter((m) => en || fx[m]).sort().slice(0, -1).reverse();
    body += `<div class="card wi" id="wi"><div class="wi-f"><div><label for="wiS">${en ? "Stock or ETF" : "종목"}</label><select id="wiS">${opts.map((s) => `<option value="${s}"${s === pick.s ? " selected" : ""}>${escH(nm(s))} (${s})</option>`).join("")}</select></div>`
      + `<div><label for="wiM">${en ? "Bought at the end of" : "산 때(월말)"}</label><select id="wiM">${months.map((m) => `<option value="${m}"${m === f5 ? " selected" : ""}>${escH(monL(m, en))}</option>`).join("")}</select></div>`
      + `<div><label for="wiA">${en ? "Amount ($)" : "넣은 돈(만원)"}</label><input id="wiA" type="number" inputmode="numeric" min="1" max="${en ? 100000000 : 1000000}" value="${en ? 1000 : 100}"></div></div>`
      + `<div class="wi-y" role="group" aria-label="${en ? "Quick periods" : "기간 바로 고르기"}">${YEARS.map((y) => `<button type="button" data-m="${monthAgo(y)}" aria-pressed="${y === 5}">${en ? `${y}Y ago` : `${y}년 전`}</button>`).join("")}</div>`
      + `<div class="wi-r" aria-live="polite"><p class="q" id="wiQ">${escH(en ? `$1,000 in ${nm(pick.s)}, ${monL(f5, true)}` : `${monL(f5)} 말 ${nm(pick.s)}에 100만원`)}</p><p class="v ${cls(pick.g)}" id="wiV">${money(B * pick.g, en)}</p><p class="n" id="wiN">${escH(en ? `Return ${pctL(pick.g)}` : `수익률 ${pctL(pick.g)}`)}</p><div id="wiC"></div></div></div>`
      + `<p class="note">${en ? "Month-end closing prices, adjusted for splits. Dividends, taxes and fees are not included. Past returns do not predict future returns." : "월말 종가 기준이며 액면분할과 환율 변화를 반영했습니다. 배당·세금·수수료는 뺀 금액입니다. 과거 수익이 앞으로의 수익을 뜻하지 않습니다."}</p>` + SHARE_BAR[en ? "en" : "ko"];
    body += `<h2>${en ? `$1,000 invested 5 years ago: largest gains` : "5년 전 100만원, 가장 많이 불어난 종목"}</h2>` + table(R5.slice(0, 15));
    body += `<h2>${en ? "$1,000 invested 5 years ago: largest losses" : "5년 전 100만원, 가장 많이 줄어든 종목"}</h2>` + table(R5.slice(-10).reverse());
    body += `<h2>${en ? "$1,000 invested 1 year ago: largest gains" : "1년 전 100만원, 가장 많이 불어난 종목"}</h2>` + table(R1.slice(0, 10));
    body += `<p class="note">${en ? `Ranked among the ${R5.length} US stocks and ETFs on ASTRO IRON with enough history; leveraged and inverse ETFs are excluded. These are stocks that are popular today, so past returns look better than they would for a list chosen back then.` : `ASTRO IRON에 있는 종목 중 5년 이상 가격이 있는 ${R5.length}개로 매긴 순위이며, 레버리지·인버스 ETF는 뺐습니다. 지금 인기 있는 종목을 모은 목록이라, 그때 골랐을 때보다 과거 수익이 좋아 보일 수 있습니다.`}</p>`;
  }
  const faq = en ? [["How is the result calculated?", "The amount is divided by the month-end closing price of the month you pick and multiplied by the latest price. Prices are adjusted for stock splits. Dividends, taxes and fees are not included."], ["Why does it differ from my broker's figure?", "Your broker uses your actual purchase price and date and may add dividends, fees and taxes. This tool uses month-end prices only."]]
    : [["환율은 어떻게 반영하나요?", "산 달의 월말 환율로 원화를 달러로 바꿔 주식을 사고, 지금 환율로 다시 원화로 바꾼 금액을 계산합니다. 그래서 주가가 같아도 환율이 오르면 원화 금액이 늘어납니다."], ["증권사 앱의 수익률과 왜 다른가요?", "증권사는 실제로 산 날의 가격을 쓰고 배당·수수료·세금을 넣기도 합니다. 이 계산기는 월말 종가만 쓰고 배당·세금·수수료는 넣지 않습니다."], ["액면분할은 반영되나요?", "네. 엔비디아나 테슬라처럼 주식을 나눈 종목도 지금 주식 수에 맞춰 바꾼 과거 가격으로 계산합니다."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${L}/52-week-highs">${en ? "52-week highs & lows" : "52주 신고가·신저가"}</a><a href="${L}/screener">${en ? "Stock screener" : "종목 찾기"}</a><a href="${L}/etf">${en ? "Compare ETFs" : "ETF 비교"}</a><a href="${L}/exchange">${en ? "Exchange rate" : "달러 환율 계산기"}</a></div>`;
  if (ok) body += `<script>(${clientCalc.toString()})(${en ? "true" : "false"})</script>`;
  const base = "https://astroiron.com", k = "what-if", url = `${base}${L}/${k}`;
  const title = en ? "What If You Had Invested in Nvidia, Apple or Tesla? Stock Return Calculator" : "5년 전 엔비디아에 100만원 넣었다면? 미국 주식 수익률 계산기";
  const desc = (S.join(" ") + (en ? " Pick any stock, month and amount to see what it would be worth." : " 종목·날짜·금액을 바꿔 환율까지 반영한 결과를 바로 확인하세요.")).trim();
  const ld = [{ "@context": "https://schema.org", "@type": "WebApplication", name: en ? "Stock return calculator" : "미국 주식 수익률 계산기", url, applicationCategory: "FinanceApplication", operatingSystem: "Any", inLanguage: en ? "en" : "ko", offers: { "@type": "Offer", price: "0", priceCurrency: en ? "USD" : "KRW" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "What if you had invested" : "그때 샀다면", item: url }] }];
  const html = relShell({ en, k, title, desc, url, ld, ogTitle: title, name: en ? "What if you had invested" : "그때 샀다면",
    kw: en ? "what if i had invested calculator,stock return calculator,nvidia 5 years ago 1000 dollars" : "그때 샀다면,주식 수익률 계산기,엔비디아 5년 전,미국 주식 과거 수익률,100만원 투자",
    h1: en ? "What if you had invested back then?" : "그때 샀다면 지금 얼마일까", lead: en ? "Pick a US stock, a month and an amount to see what it would be worth today." : "미국 주식과 날짜, 금액을 고르면 환율 변화까지 반영해 지금 얼마인지 계산합니다.",
    body, disc: en ? "For information only, not investment advice. Prices come from Yahoo Finance and may be delayed." : "참고용 정보이며 투자 권유가 아닙니다. 가격은 Yahoo Finance 자료이며 지연될 수 있습니다." });
  return { html, ttl: ok ? 3600 : 60 };
}

/* 브라우저에서 도는 계산기. 문자열로 페이지에 넣으므로 바깥 변수를 쓰지 않는다 */
function clientCalc(en) {
  var $ = function (i) { return document.getElementById(i); }, S = $("wiS"), M = $("wiM"), A = $("wiA"), B = document.querySelectorAll(".wi-y button"), D = null, q = new URLSearchParams(location.search), ready = null;
  function won(v) { if (v < 1e4) return Math.round(v).toLocaleString("ko-KR") + "원"; var m = Math.round(v / 1e4), e = Math.floor(m / 1e4), r = m % 1e4; return (e ? e.toLocaleString("ko-KR") + "억" + (r ? " " : "") : "") + (r || !e ? r.toLocaleString("ko-KR") + "만" : "") + "원"; }
  function money(v) { return en ? "$" + Math.round(v).toLocaleString("en-US") : won(v); }
  function pct(g) { var v = (g - 1) * 100; return (v >= 0 ? "+" : "") + (Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : v.toFixed(1)) + "%"; }
  function load() { return ready || (ready = fetch("/api/finance?type=whatif").then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw 0; D = j; }).catch(function () { ready = null; throw 0; })); }
  function fail(t) { $("wiV").textContent = "–"; $("wiV").className = "v"; $("wiN").textContent = t; $("wiC").innerHTML = ""; }
  function draw() {
    [].forEach.call(B, function (b) { b.setAttribute("aria-pressed", String(b.dataset.m === M.value)); });
    var x = D.s[S.value], i = D.months.indexOf(M.value), amt = parseFloat(A.value), name = en ? x.e : x.k, when = M.options[M.selectedIndex].text;
    if (!(amt > 0)) return fail(en ? "Enter an amount." : "금액을 입력해 주세요.");
    var put = en ? amt : amt * 1e4;
    $("wiQ").textContent = en ? money(put) + " in " + name + ", " + when : when + " 말 " + name + "에 " + won(put);
    if (!(x.p[i] > 0) || (!en && !(D.fx[i] > 0))) { var f = x.p.findIndex(function (v) { return v > 0; }); return fail(en ? name + " has no price for that month. The earliest month is " + D.months[f] + "." : "그때는 가격 자료가 없습니다. " + D.months[f].replace("-", "년 ").replace(" 0", " ") + "월부터 고를 수 있습니다."); }
    var n = x.p.length - 1; while (n > i && !(x.p[n] > 0)) n--;
    var fn = n; while (!en && fn > i && !(D.fx[fn] > 0)) fn--;
    var pts = []; for (var k = i; k <= n; k++) { var f1 = en ? 1 : D.fx[k] > 0 ? D.fx[k] : k > fn ? D.fx[fn] : 0; if (x.p[k] > 0 && f1 > 0) pts.push([k, put * (x.p[k] / x.p[i]) * (en ? 1 : f1 / D.fx[i])]); }
    var v = pts[pts.length - 1][1], g = v / put, st = x.p[n] / x.p[i], lo = pts.reduce(function (a, b) { return b[1] < a[1] ? b : a; });
    $("wiV").textContent = money(v); $("wiV").className = "v " + (g >= 1 ? "up" : "dn");
    $("wiN").textContent = (en ? "Return " + pct(g) : "수익률 " + pct(g) + " (주가 " + pct(st) + ", 환율 " + pct(D.fx[fn] / D.fx[i]) + ")")
      + (lo[1] < put * 0.95 ? (en ? ". At the lowest month-end it was " : ". 중간에 가장 낮았던 월말에는 ") + money(lo[1]) + (en ? "." : "이었습니다.") : "")
      + (x.l ? (en ? " Leveraged and inverse ETFs can move very differently from their index over long periods." : " 레버리지·인버스 ETF는 오래 들고 있으면 지수와 크게 달라질 수 있습니다.") : "");
    if (pts.length < 3) { $("wiC").innerHTML = ""; return; }
    var W = 600, H = 180, mx = Math.max.apply(null, pts.map(function (p) { return p[1]; })), mn = Math.min(put, lo[1]), X = function (j) { return 4 + j / (pts.length - 1) * (W - 8); }, Y = function (u) { return 8 + (1 - (u - mn) / (mx - mn || 1)) * (H - 34); };
    $("wiC").innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + (en ? "Value over time" : "금액 변화") + '"><line x1="4" x2="' + (W - 4) + '" y1="' + Y(put).toFixed(1) + '" y2="' + Y(put).toFixed(1) + '" stroke="var(--faint)" stroke-dasharray="4 4"/><polyline fill="none" stroke="var(--' + (g >= 1 ? "up" : "down") + ')" stroke-width="2.5" stroke-linejoin="round" points="' + pts.map(function (p, j) { return X(j).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join(" ") + '"/><text x="4" y="' + (H - 4) + '" font-size="15" fill="var(--faint)">' + D.months[i].replace("-", ".") + '</text><text x="' + (W - 4) + '" y="' + (H - 4) + '" font-size="15" text-anchor="end" fill="var(--faint)">' + D.months[n].replace("-", ".") + "</text></svg>";
  }
  function run(save) { load().then(function () { draw(); if (save) { try { history.replaceState(null, "", "?s=" + S.value + "&m=" + M.value + "&a=" + A.value); } catch (e) {} } }).catch(function () { fail(en ? "Price history could not be loaded. Please try again." : "과거 가격을 불러오지 못했습니다. 다시 시도해 주세요."); }); }
  function has(sel, v) { return [].some.call(sel.options, function (o) { return o.value === v; }); }
  var s0 = (q.get("s") || "").toUpperCase(), m0 = q.get("m") || "", a0 = parseFloat(q.get("a"));
  if (has(S, s0)) S.value = s0; if (has(M, m0)) M.value = m0; if (a0 > 0) A.value = Math.min(a0, +A.max);
  S.addEventListener("change", function () { run(1); }); M.addEventListener("change", function () { run(1); }); A.addEventListener("input", function () { run(1); });
  [].forEach.call(B, function (b) { b.addEventListener("click", function () { if (has(M, b.dataset.m)) { M.value = b.dataset.m; run(1); } }); });
  run(0);
}

export { growth, monthAgo, whatIfCard, whatIfData, whatIfJson, whatIfPage, won };
