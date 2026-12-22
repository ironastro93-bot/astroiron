// 종목 비교 페이지·ETF 정보·같은 업종 (api/finance.js에서 분리)
import { usd2 } from "./_fin_official.js";
import { escH, fmtWhen, padDesc, relShell } from "./_fin_html.js";
import { stockNames } from "./_fin_market.js";
import { divHist } from "./_fin_calendar.js";
import { addDays, etDayOf } from "./_fin_recap.js";
import { SECTOR_KO, capFmt, fundMap, fundOne, pctF } from "./_fin_screens.js";
import { curMoney, stockData, stockTemplate } from "./_fin_stock.js";

// ── 종목 비교 페이지 (/compare/{a}-vs-{b}, /compare) : 많이 찾는 비교 쌍을 데이터로 자동 생성 ──
const CMP_PAIRS = [
  ["반도체·AI", "AI & chips", ["nvda-amd", "nvda-avgo", "amd-intc", "tsm-intc", "nvda-tsm", "avgo-mrvl", "arm-qcom", "asml-amat", "amat-lrcx", "mu-amd", "smci-dell", "amd-avgo", "nvda-mu", "avgo-qcom", "txn-intc", "anet-csco", "vrt-anet", "crwv-nbis", "tsm-asml", "nvda-intc"]],
  ["빅테크", "Big Tech", ["aapl-msft", "msft-googl", "googl-meta", "amzn-msft", "aapl-googl", "nflx-dis", "now-crm", "adbe-crm", "aapl-amzn", "meta-amzn", "msft-orcl", "orcl-crm", "ibm-msft", "msft-nvda", "googl-amzn", "spot-nflx", "intu-adbe", "aapl-nvda"]],
  ["소프트웨어·보안·데이터", "Software & security", ["pltr-snow", "crwd-panw", "net-crwd", "ddog-snow", "shop-amzn", "pltr-crwd", "app-pltr", "rddt-meta", "soun-bbai", "panw-net"]],
  ["전기차·모빌리티", "EVs & mobility", ["tsla-rivn", "rivn-lcid", "tsla-nio", "f-gm", "joby-achr", "uber-tsla", "tsla-gm", "tsla-lcid", "rivn-nio", "tsll-tsla"]],
  ["양자컴퓨터·우주·원전", "Quantum, space & nuclear", ["ionq-rgti", "rgti-qbts", "ionq-qbts", "rklb-asts", "oklo-smr", "ceg-vst", "oklo-ceg", "gev-vst", "ionq-ibm"]],
  ["금융·핀테크·코인", "Finance, fintech & crypto", ["v-ma", "jpm-bac", "jpm-gs", "coin-hood", "hood-sofi", "pypl-v", "mstr-coin", "ibit-mstr", "gld-ibit", "v-axp", "ma-axp", "mara-mstr", "crcl-coin", "afrm-pypl", "sofi-upst"]],
  ["소비재·헬스케어·에너지", "Consumer, health & energy", ["ko-pep", "wmt-cost", "amzn-wmt", "mcd-sbux", "lly-nvo", "pfe-mrk", "jnj-pg", "xom-cvx", "baba-pdd", "cpng-amzn", "abbv-lly", "mrk-lly", "jnj-pfe", "hims-nvo", "xom-oxy", "cvx-oxy", "pg-ko"]],
  ["산업·방산", "Industrials & defense", ["lmt-rtx", "ba-rtx", "lmt-ba", "cat-gev"]],
  ["ETF", "ETFs", ["spy-voo", "voo-vti", "qqq-qqqm", "spy-qqq", "schd-jepi", "jepi-jepq", "schd-voo", "tqqq-soxl", "soxx-smh", "qqq-tqqq", "qqq-voo", "vti-qqq", "spy-iwm", "spy-dia", "tqqq-sqqq", "soxl-soxx", "arkk-qqq", "gld-tlt", "schd-jepq", "schd-qqq", "nvdl-nvda", "schd-vym", "schd-dgro", "vig-dgro", "schd-vig", "vym-hdv", "spyd-schd", "nobl-vig", "jepi-divo", "qyld-jepq", "jepi-qyld"]],
];
for (const g of CMP_PAIRS) g[2] = g[2].map((s) => s.replace("-", "-vs-"));
const CMP_ALL = CMP_PAIRS.flatMap((g) => g[2]);
// 한국어 조사: 마지막 글자 받침 유무로 선택 (한글이 아니면 받침 없음으로 처리)
function josa(w, withB, noB) { const c = String(w).trim().slice(-1).charCodeAt(0); const has = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; return w + (has ? withB : noB); }
async function cmpTplInfo(t, en) {
  const tpl = await stockTemplate(t, en); if (!tpl) return null;
  const full = ((tpl.match(/<h1>([^<]+?)\s*<span/) || [])[1] || t.toUpperCase()).trim().replace(/&amp;/g, "&");
  const name = /ETF|Trust/.test(full) ? t.toUpperCase() : full; // ETF는 티커로 부르는 경우가 많음 (SCHD vs JEPI)
  const about = ((tpl.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
  return { name, full, about };
}
async function comparePage(slug, en) {
  const mm = /^([a-z0-9-]{1,8})-vs-([a-z0-9-]{1,8})$/.exec(slug); if (!mm) return null;
  const [a, b] = [mm[1], mm[2]];
  if (!CMP_ALL.includes(slug)) return CMP_ALL.includes(`${b}-vs-${a}`) ? { redirect: `${en ? "/en" : ""}/compare/${b}-vs-${a}` } : null;
  const [ia, ib] = await Promise.all([cmpTplInfo(a, en), cmpTplInfo(b, en)]); if (!ia || !ib) return null;
  const A = a.toUpperCase(), B = b.toUpperCase();
  const [da, db] = await Promise.all([stockData(A).catch(() => null), stockData(B).catch(() => null)]);
  const X = [{ t: a, sym: A, ...ia, d: da || {} }, { t: b, sym: B, ...ib, d: db || {} }];
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  for (const x of X) {
    const m = x.d.m || {}, q = x.d.q || {}, h = x.d.hist || [];
    x.price = num(q.price); x.cp = num(q.changePercent);
    x.r3 = h.length >= 5 ? ((h[h.length - 1][1] - h[0][1]) / h[0][1]) * 100 : null;
    x.cap = num(m.marketCapitalization); x.pe = num(m.peTTM) > 0 ? m.peTTM : null; x.pb = num(m.pbQuarterly) > 0 ? m.pbQuarterly : null;
    x.roe = num(m.roeTTM); x.eps = num(m.epsTTM); x.dy = num(m.dividendYieldIndicatedAnnual) > 0 ? m.dividendYieldIndicatedAnnual : null; x.beta = num(m.beta);
    x.off = num(m["52WeekHigh"]) && x.price ? ((x.price - m["52WeekHigh"]) / m["52WeekHigh"]) * 100 : null;
    const r = x.d.rec; const tot = r ? (r.strongBuy || 0) + (r.buy || 0) + (r.hold || 0) + (r.sell || 0) + (r.strongSell || 0) : 0;
    x.buyPct = tot ? (((r.strongBuy || 0) + (r.buy || 0)) / tot) * 100 : null; x.nAn = tot;
    x.beat = (x.d.earn || []).length ? `${x.d.earn.filter((e) => num(e.actual) != null && num(e.estimate) != null && e.actual > e.estimate).length}/${x.d.earn.length}` : null;
    x.next = x.d.next || null;
  }
  // 배당: Yahoo 배당 이력으로 최근 12개월 배당금·수익률·주기 (ETF는 Finnhub 지표에 배당이 없음)
  const dh = await Promise.all(X.map((x) => divHist(x.sym).catch(() => null)));
  const yearAgo = addDays(etDayOf(Date.now()), -365);
  X.forEach((x, i) => {
    const h = dh[i], last12 = h ? h.divs.filter((v) => v.d > yearAgo) : [];
    if (!last12.length) return;
    const n = last12.length, px = x.price || h.price;
    x.ttmDiv = last12.reduce((s, v) => s + v.a, 0); x.freq = n >= 10 ? 12 : n >= 3 ? 4 : n === 2 ? 2 : 1;
    if (px) x.dy = (x.ttmDiv / px) * 100; // 연 배당금과 같은 출처로 맞춤 (배당 일정 페이지와 동일 기준)
  });
  const fd = await Promise.all(X.map((x) => fundOne(x.sym).catch(() => null))); // ETF 총보수·운용자산·보유 종목
  X.forEach((x, i) => { x.f = fd[i] || {}; });
  const fL = (f) => (!f ? "–" : en ? { 12: "Monthly", 4: "Quarterly", 2: "Semiannual", 1: "Annual" }[f] : { 12: "월배당", 4: "분기배당", 2: "반기배당", 1: "연배당" }[f]);
  const [P, Q] = X, nmP = P.name, nmQ = Q.name;
  const pct = (v, s = true, dg = 2) => (v == null ? "–" : (s && v > 0 ? "+" : "") + v.toFixed(dg) + "%");
  const capS = (mil) => { if (mil == null) return "–"; const v = mil * 1e6; return en ? (v >= 1e12 ? "$" + (v / 1e12).toFixed(2) + "T" : "$" + (v / 1e9).toFixed(1) + "B") : v >= 1e12 ? (v / 1e12).toFixed(2) + "조 달러" : Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러"; };
  const xS = (v) => (v == null ? "–" : v.toFixed(1) + (en ? "x" : "배"));
  // 요약 문장
  const S = [];
  if (P.r3 != null && Q.r3 != null) { const w = P.r3 >= Q.r3 ? P : Q, l = w === P ? Q : P;
    S.push(en ? `Over the last three months ${w.name} returned ${pct(w.r3, true, 1)} versus ${pct(l.r3, true, 1)} for ${l.name}.` : `최근 3개월 주가는 ${w.name} ${pct(w.r3, true, 1)}, ${l.name} ${pct(l.r3, true, 1)}로 ${w.name} 쪽이 더 좋았습니다.`); }
  if (P.cap && Q.cap) { const big = P.cap >= Q.cap ? P : Q, sm = big === P ? Q : P, k = big.cap / sm.cap;
    S.push(en ? `${big.name} is the larger company, with a market cap about ${k >= 10 ? Math.round(k) : k.toFixed(1)} times ${sm.name}'s.` : `시가총액은 ${josa(big.name, "이", "가")} ${sm.name}의 약 ${k >= 10 ? Math.round(k) : k.toFixed(1)}배입니다.`); }
  if (P.pe && Q.pe) { const ch = P.pe <= Q.pe ? P : Q, ex = ch === P ? Q : P;
    S.push(en ? `On trailing earnings, ${ch.name} looks cheaper at ${xS(ch.pe)} P/E versus ${xS(ex.pe)}.` : `PER로 보면 ${ch.name} ${xS(ch.pe)}, ${ex.name} ${xS(ex.pe)}로 ${ch.name} 쪽이 이익 대비 주가가 낮습니다.`); }
  else if (P.pe || Q.pe) { const has = P.pe ? P : Q, no = has === P ? Q : P; S.push(en ? `${has.name} trades at ${xS(has.pe)} trailing earnings; ${no.name} has no meaningful P/E (losses or an ETF).` : `${has.name}의 PER은 ${xS(has.pe)}이고, ${josa(no.name, "은", "는")} 적자이거나 ETF라 PER을 비교하기 어렵습니다.`); }
  const dvS = (x) => (x.dy ? pct(x.dy, false) + (x.freq ? (en ? ` (${fL(x.freq).toLowerCase()})` : ` (${fL(x.freq)})`) : "") : en ? "none" : "없음");
  if (P.dy || Q.dy) S.push(en ? `Dividend yield: ${nmP} ${dvS(P)}, ${nmQ} ${dvS(Q)}.` : `배당수익률은 ${nmP} ${dvS(P)}, ${nmQ} ${dvS(Q)}입니다.`);
  if (P.buyPct != null && Q.buyPct != null) S.push(en ? `Analysts rating it a buy: ${nmP} ${Math.round(P.buyPct)}%, ${nmQ} ${Math.round(Q.buyPct)}%.` : `애널리스트 매수 의견 비율은 ${nmP} ${Math.round(P.buyPct)}%, ${nmQ} ${Math.round(Q.buyPct)}%입니다.`);
  // 3개월 상대 수익률 차트 (시작=0%)
  let chart = "";
  const ha = P.d.hist || [], hb = Q.d.hist || [];
  if (ha.length >= 5 && hb.length >= 5) {
    const days = ha.map((x) => x[0]).filter((d) => hb.some((y) => y[0] === d));
    if (days.length >= 5) {
      const ma = new Map(ha), mb = new Map(hb), a0 = ma.get(days[0]), b0 = mb.get(days[0]);
      const va = days.map((d) => (ma.get(d) / a0 - 1) * 100), vb = days.map((d) => (mb.get(d) / b0 - 1) * 100);
      const mn = Math.min(0, ...va, ...vb), mx = Math.max(0, ...va, ...vb), rg = mx - mn || 1, W = 600, H = 180, pad = 8;
      const Y = (v) => (pad + (1 - (v - mn) / rg) * (H - 2 * pad)).toFixed(1), Xp = (i) => ((i / (days.length - 1)) * W).toFixed(1);
      const path = (vs) => vs.map((v, i) => `${i ? "L" : "M"}${Xp(i)} ${Y(v)}`).join(" ");
      const md = (iso) => (en ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(iso + "T12:00:00Z")) : `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`);
      chart = `<div class="card"><div class="cmp-lg"><span><i style="background:#2F6BFF"></i>${escH(nmP)} ${escH(pct(va[va.length - 1], true, 1))}</span><span><i style="background:#F59E0B"></i>${escH(nmQ)} ${escH(pct(vb[vb.length - 1], true, 1))}</span></div>`
        + `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="cmp-svg" role="img" aria-label="${en ? "3-month relative performance" : "3개월 수익률 비교 차트"}"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/><path d="${path(va)}" fill="none" stroke="#2F6BFF" stroke-width="2.4" vector-effect="non-scaling-stroke"/><path d="${path(vb)}" fill="none" stroke="#F59E0B" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>`
        + `<div class="spk-x"><span>${md(days[0])}</span><span>${en ? "Return since start (0%)" : "시작일 대비 수익률(0% 기준)"}</span><span>${md(days[days.length - 1])}</span></div></div>`;
    }
  }
  const rows = [
    [en ? "Price" : "현재가", (x) => (x.price == null ? "–" : usd2(x.price))], [en ? "Day change" : "전일 대비", (x) => pct(x.cp)],
    [en ? "3-month return" : "3개월 수익률", (x) => pct(x.r3, true, 1)], [en ? "vs. 52-week high" : "52주 최고가 대비", (x) => pct(x.off, true, 1)],
    [en ? "Market cap" : "시가총액", (x) => capS(x.cap)], [en ? "P/E (TTM)" : "PER(TTM)", (x) => xS(x.pe)], [en ? "P/B" : "PBR", (x) => xS(x.pb)],
    [en ? "ROE (TTM)" : "ROE(TTM)", (x) => pct(x.roe, false, 1)], [en ? "EPS (TTM)" : "EPS(TTM)", (x) => (x.eps == null ? "–" : curMoney(x.eps, x.d.cur))],
    [en ? "Dividend yield" : "배당수익률", (x) => (x.dy ? pct(x.dy, false) : "–")],
    [en ? "Dividends (12M)" : "연 배당금(12개월)", (x) => (x.ttmDiv ? usd2(x.ttmDiv) : "–")], [en ? "Payout frequency" : "배당 주기", (x) => fL(x.freq)], [en ? "Beta" : "베타", (x) => (x.beta == null ? "–" : x.beta.toFixed(2))],
    [en ? "Buy ratings" : "매수 의견 비율", (x) => (x.buyPct == null ? "–" : Math.round(x.buyPct) + "% (" + x.nAn + (en ? ")" : "명)"))],
    [en ? "EPS beats (last 4 qtrs)" : "최근 실적 예상 상회", (x) => x.beat || "–"], [en ? "Next earnings" : "다음 실적 발표", (x) => x.next || "–"],
    [en ? "Expense ratio" : "총보수", (x) => (x.f.etf && x.f.er != null ? (x.f.er * 100).toFixed(2) + "%" : "–")], [en ? "Fund assets" : "운용자산", (x) => (x.f.etf ? capFmt(x.f.ta, en) : "–")],
    [en ? "Issuer" : "운용사", (x) => (x.f.etf && x.f.fam ? x.f.fam : "–")], [en ? "Category" : "유형", (x) => (x.f.etf && x.f.cat ? x.f.cat : "–")],
    [en ? "3-year avg. return" : "3년 연평균 수익률", (x) => (x.f.etf && x.f.y3 != null ? pctF(x.f.y3 * 100, true) : "–")], [en ? "5-year avg. return" : "5년 연평균 수익률", (x) => (x.f.etf && x.f.y5 != null ? pctF(x.f.y5 * 100, true) : "–")],
  ].filter(([, f]) => f(P) !== "–" || f(Q) !== "–");
  const lnk = (x) => `${en ? "/en" : ""}/stocks/${x.t}.html`;
  let body = `<style>.ct{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.ct th,.ct td{padding:9px 6px;border-bottom:1px solid var(--line);text-align:right}.ct th:first-child,.ct td:first-child{text-align:left;color:var(--sub);font-weight:600}.ct th{font-size:14.5px}.cmp-lg{display:flex;flex-wrap:wrap;gap:14px;font-weight:700;font-size:14px;margin-bottom:8px}.cmp-lg i{display:inline-block;width:12px;height:4px;border-radius:2px;margin-right:6px;vertical-align:middle}.cmp-svg{display:block;width:100%;height:170px;color:var(--ink)}.spk-x{display:flex;justify-content:space-between;font-size:11.5px;color:var(--faint);margin-top:4px}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.two{grid-template-columns:1fr}}.two p{margin:6px 0 0;color:var(--sub);font-size:13.5px;line-height:1.65}</style>`;
  if (S.length) body += `<div class="card"><p style="margin:0;line-height:1.8"><b>${en ? "In short" : "한눈에 보기"}</b> — ${escH(S.join(" "))}</p></div>`;
  if (chart) body += `<h2>${en ? "3-month performance" : "최근 3개월 주가 흐름"}</h2>` + chart;
  if (rows.length) body += `<h2>${en ? "Side-by-side numbers" : "주요 지표 비교"}</h2><table class="ct"><tr><th></th><th><a href="${lnk(P)}">${escH(nmP)}</a></th><th><a href="${lnk(Q)}">${escH(nmQ)}</a></th></tr>`
    + rows.map(([k, f]) => `<tr><td>${escH(k)}</td><td>${escH(f(P))}</td><td>${escH(f(Q))}</td></tr>`).join("") + `</table><p class="note">${en ? "Updated automatically; data may be delayed." : "수치는 자동으로 갱신되며 지연될 수 있습니다."} ${escH(fmtWhen(Math.max(P.d.at || 0, Q.d.at || 0) || Date.now(), en, true))}</p>`;
  if ((P.f.hold || []).length || (Q.f.hold || []).length) { // ETF 상위 보유 종목 + 겹치는 종목
    const hp = P.f.hold || [], hq = Q.f.hold || [], sq = new Map(hq.map((h) => [h[0], h[2]]));
    const both = hp.filter((h) => h[0] && sq.has(h[0])), ov = both.reduce((s, h) => s + Math.min(h[2] || 0, sq.get(h[0]) || 0), 0) * 100;
    const hl = (list) => list.length ? "<ol class=\"hl\">" + list.map((h) => "<li><span>" + escH(h[1] || h[0]) + (h[0] ? " <span class=\"meta\">" + escH(h[0]) + "</span>" : "") + "</span><b>" + (h[2] != null ? (h[2] * 100).toFixed(1) + "%" : "–") + "</b></li>").join("") + "</ol>" : "<p class=\"note\">" + (en ? "Not a fund." : "ETF가 아닙니다.") + "</p>";
    body += "<style>.hl{margin:6px 0 0;padding-left:20px;font-size:13.5px}.hl li{padding:4px 0;border-bottom:1px solid var(--line)}.hl li>span{display:inline-block;max-width:75%}.hl b{float:right;font-variant-numeric:tabular-nums}</style>";
    body += "<h2>" + (en ? "Top holdings" : "상위 보유 종목") + "</h2>";
    if (hp.length && hq.length) body += "<p>" + escH(en ? both.length + " of the top " + hp.length + " holdings overlap, about " + ov.toFixed(0) + "% of " + nmP + "'s top-holding weight in common." : "두 ETF의 상위 보유 종목 중 " + both.length + "개가 겹치며, 겹치는 비중은 약 " + ov.toFixed(0) + "%입니다.") + "</p>";
    body += "<div class=\"two\">" + X.map((x) => "<div class=\"card\"><b>" + escH(x.name) + "</b>" + hl(x.f.hold || []) + "</div>").join("") + "</div>";
  }
  body += `<h2>${en ? "About each" : "어떤 회사(상품)인가요?"}</h2><div class="two">` + X.map((x) => `<div class="card"><b><a href="${lnk(x)}">${escH(x.full)} (${x.sym})</a></b><p>${escH(x.about)}</p></div>`).join("") + `</div>`;
  const faq = [];
  if (P.r3 != null && Q.r3 != null) faq.push(en ? [`Which has performed better lately, ${nmP} or ${nmQ}?`, `Over the last three months ${nmP} returned ${pct(P.r3, true, 1)} and ${nmQ} ${pct(Q.r3, true, 1)}. Past performance does not predict future returns.`] : [`${josa(nmP, "과", "와")} ${nmQ} 중 최근 어느 쪽이 더 올랐나요?`, `최근 3개월 기준 ${nmP} ${pct(P.r3, true, 1)}, ${nmQ} ${pct(Q.r3, true, 1)}입니다. 과거 수익률이 미래 수익을 보장하지는 않습니다.`]);
  if (P.pe && Q.pe) faq.push(en ? [`Which is cheaper on valuation?`, `By trailing P/E, ${nmP} trades at ${xS(P.pe)} and ${nmQ} at ${xS(Q.pe)}. A lower P/E is not automatically better: growth expectations differ.`] : [`밸류에이션은 어느 쪽이 더 싼가요?`, `최근 12개월 이익 기준 PER은 ${nmP} ${xS(P.pe)}, ${nmQ} ${xS(Q.pe)}입니다. PER이 낮다고 무조건 좋은 것은 아니며 성장 기대치 차이를 함께 봐야 합니다.`]);
  faq.push(en ? [`Should I buy ${nmP} or ${nmQ}?`, "This page compares public data only and is not a recommendation. Consider your goals, time horizon and diversification, and check each company's filings."] : [`${josa(nmP, "과", "와")} ${nmQ} 중 무엇을 사야 하나요?`, "이 페이지는 공개 데이터를 나란히 비교한 것으로 매수·매도 추천이 아닙니다. 투자 목적과 기간, 분산을 고려하고 각 회사 공시를 함께 확인하세요."]);
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a2]) => `<details><summary>${escH(q)}</summary><p>${escH(a2)}</p></details>`).join("");
  const others = CMP_ALL.filter((s) => s !== slug && (s.split("-vs-").includes(a) || s.split("-vs-").includes(b))).slice(0, 8);
  const pairName = async (s) => { const [x, y] = s.split("-vs-"); const [nx, ny] = await Promise.all([cmpTplInfo(x, en), cmpTplInfo(y, en)]); return `${nx ? nx.name : x.toUpperCase()} vs ${ny ? ny.name : y.toUpperCase()}`; };
  const oNames = await Promise.all(others.map(pairName));
  body += `<div class="rel"><div class="rt">${en ? "More comparisons" : "다른 비교 보기"}</div>` + others.map((s, i) => `<a href="${en ? "/en" : ""}/compare/${s}">${escH(oNames[i])}</a>`).join("")
    + `<a href="${en ? "/en" : ""}/compare">${en ? "All stock comparisons →" : "종목 비교 전체 보기 →"}</a><a href="${lnk(P)}">${escH(nmP)} ${en ? "stock page" : "종목 페이지"}</a><a href="${lnk(Q)}">${escH(nmQ)} ${en ? "stock page" : "종목 페이지"}</a></div>`;
  const base = "https://astroiron.com", k = `compare/${slug}`, url = `${base}${en ? "/en/" : "/"}${k}`;
  const tk = nmP === A && nmQ === B ? "" : ` (${A} vs ${B})`;
  const title = (en ? (tk ? `${A} vs ${B} Stock Comparison — ${nmP} vs ${nmQ}` : `${nmP} vs ${nmQ} — Stock Comparison`) : `${nmP} vs ${nmQ} 비교${tk} · 주가·실적·PER`) + " | ASTRO IRON";
  const desc = padDesc(S.slice(0, 2).join(" "), en ? `Compare ${nmP} and ${nmQ}: price, returns, valuation, dividends and analyst ratings.` : `${josa(nmP, "과", "와")} ${nmQ}의 주가·수익률·PER·배당·애널리스트 의견을 비교합니다.`);
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a2]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a2 } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Stock comparisons" : "종목 비교", item: `${base}${en ? "/en/" : "/"}compare` }, { "@type": "ListItem", position: 3, name: `${nmP} vs ${nmQ}`, item: url }] },
  ];
  const complete = P.price != null && Q.price != null;
  return { ttl: complete ? 3600 : 300, html: relShell({ en, k, title, desc, url, ld, ogImage: "https://astroiron.com/og/compare/" + slug + (en ? "-en" : "") + ".png",
    kw: en ? `${A} vs ${B},${nmP} vs ${nmQ},${A} or ${B},${A} ${B} comparison` : `${nmP} vs ${nmQ},${nmP} ${nmQ} 비교,${A} ${B} 비교,${A} vs ${B},${nmP} ${nmQ} 뭐 살까`,
    ogTitle: `${nmP} vs ${nmQ}`, name: en ? "Comparison" : "종목 비교",
    h1: en ? `${nmP} vs ${nmQ}: Stock Comparison` : `${nmP} vs ${nmQ} 비교`,
    lead: en ? `${A} and ${B} side by side: recent returns, valuation, dividends, earnings and analyst views, from live market data.` : `${A}, ${B}의 최근 주가 흐름, 밸류에이션, 배당, 실적, 애널리스트 의견을 실시간 데이터로 나란히 비교했습니다.`,
    body, disc: en ? "Not investment advice. Data from third-party providers may be delayed or revised." : "투자 권유가 아닙니다. 외부 데이터 기준이며 지연·수정될 수 있습니다." }) };
}
async function compareIndexPage(en) {
  const names = await stockNames(), nm = (t) => { const n = (en ? names.en : names.ko)[t.toUpperCase()] || t.toUpperCase(); return /ETF|Trust/.test(n) ? t.toUpperCase() : n; };
  let body = "";
  for (const [ko, enL, list] of CMP_PAIRS) {
    body += `<h2>${escH(en ? enL : ko)}</h2><ul class="past">` + list.map((s) => { const [x, y] = s.split("-vs-"); return `<li><a href="${en ? "/en" : ""}/compare/${s}">${escH(nm(x))} vs ${escH(nm(y))}</a>&nbsp;<span class="meta" style="min-width:0">${x.toUpperCase()} · ${y.toUpperCase()}</span></li>`; }).join("") + `</ul>`;
  }
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${en ? "/en" : ""}/stocks/">${en ? "All US stock pages" : "미국주식 종목 전체 보기"}</a><a href="${en ? "/en/" : "/"}dividends">${en ? "US dividend calendar" : "미국 배당 일정"}</a><a href="${en ? "/en/" : "/"}earnings">${en ? "Earnings calendar this week" : "이번 주 실적 발표 일정"}</a></div>`;
  const base = "https://astroiron.com", url = `${base}${en ? "/en/" : "/"}compare`;
  const title = (en ? "US Stock Comparisons — NVDA vs AMD, AAPL vs MSFT and more" : "미국주식 종목 비교 · 엔비디아 vs AMD, 애플 vs 마이크로소프트 등") + " | ASTRO IRON";
  const desc = en ? `${CMP_ALL.length} side-by-side comparisons of popular US stocks and ETFs: returns, valuation, dividends and analyst ratings.` : `많이 비교하는 미국 주식·ETF ${CMP_ALL.length}쌍을 주가 흐름·PER·배당·애널리스트 의견으로 나란히 비교합니다.`;
  return { ttl: 86400, html: relShell({ en, k: "compare", title, desc, url, ld: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "Stock comparisons" : "종목 비교", item: url }] }],
    kw: en ? "stock comparison,compare stocks,NVDA vs AMD,AAPL vs MSFT,SPY vs VOO" : "미국주식 비교,종목 비교,엔비디아 AMD 비교,SPY VOO 비교,SCHD JEPI 비교",
    ogTitle: en ? "US stock comparisons" : "미국주식 종목 비교", name: en ? "Comparisons" : "종목 비교",
    h1: en ? "US Stock & ETF Comparisons" : "미국 주식·ETF 종목 비교", lead: en ? "Pick a pair to compare live numbers side by side." : "비교하고 싶은 쌍을 고르면 실시간 데이터로 나란히 비교해 드립니다.",
    body, disc: en ? "Not investment advice." : "투자 권유가 아닙니다." }) };
}
// ETF 종목 페이지: 총보수·운용자산·분배율·수익률·상위 보유 종목 + 데이터로 채운 FAQ
async function etfInfoBlock(sym, en) {
  const [f, names] = await Promise.all([fundOne(sym).catch(() => null), stockNames()]);
  if (!f || !f.etf) return { html: "", faq: [] };
  const L = en ? "/en" : "", pc = (v, dg = 2) => (v == null ? null : (v * 100).toFixed(dg) + "%");
  const rows = [
    [en ? "Issuer" : "운용사", f.fam], [en ? "Category" : "유형", f.cat], [en ? "Expense ratio" : "총보수(연)", pc(f.er)], [en ? "Fund assets" : "운용자산", f.ta ? capFmt(f.ta, en) : null],
    [en ? "Distribution yield (12M)" : "분배율(최근 12개월)", f.dy != null && f.dy > 0 ? pc(f.dy) : null], [en ? "3-year avg. return" : "3년 연평균 수익률", f.y3 != null ? pctF(f.y3 * 100, true) : null], [en ? "5-year avg. return" : "5년 연평균 수익률", f.y5 != null ? pctF(f.y5 * 100, true) : null],
  ].filter(([, v]) => v);
  const hold = (f.hold || []).filter((h) => h[1] || h[0]);
  const link = (h) => (h[0] && names.ko[h[0].toUpperCase()] ? '<a href="' + L + "/stocks/" + h[0].toLowerCase() + '.html">' + escH(en ? names.en[h[0].toUpperCase()] || h[1] : names.ko[h[0].toUpperCase()]) + "</a>" : escH(h[1] || h[0]));
  let html = '<div class="card"><h2>' + (en ? "ETF facts" : "ETF 기본 정보") + "</h2>";
  if (rows.length) html += '<table class="pt" style="width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums">' + rows.map(([k, v]) => '<tr><td style="color:var(--sub)">' + escH(k) + "</td><td>" + escH(String(v)) + "</td></tr>").join("") + "</table>";
  if (hold.length) {
    const sum = hold.reduce((s, h) => s + (h[2] || 0), 0);
    html += '<h3 style="font-size:15px;margin:16px 0 6px">' + (en ? "Top " + hold.length + " holdings" : "상위 보유 종목 " + hold.length + "개") + (sum > 0 ? ' <span class="meta">(' + (en ? "together " : "합계 ") + (sum * 100).toFixed(1) + "%)</span>" : "") + "</h3>"
      + '<ol style="margin:0;padding-left:20px;font-size:14px">' + hold.map((h) => '<li style="padding:4px 0;border-bottom:1px solid var(--line)">' + link(h) + (h[0] ? ' <span class="meta">' + escH(h[0]) + "</span>" : "") + '<b style="float:right;font-variant-numeric:tabular-nums">' + (h[2] != null ? (h[2] * 100).toFixed(2) + "%" : "–") + "</b></li>").join("") + "</ol>";
  }
  html += '<p style="margin:12px 0 0"><a href="' + L + '/etf" style="font-weight:700">' + (en ? "Compare with other ETFs →" : "다른 ETF와 총보수·분배율 비교하기 →") + '</a></p><p class="meta" style="margin:6px 0 0">' + (en ? "Fund data: Yahoo Finance, refreshed every few days." : "펀드 데이터: Yahoo Finance, 며칠마다 갱신.") + "</p>"
    + "<style>.pt td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.pt td:first-child{text-align:left}</style></div>";
  const faq = [];
  if (f.er != null) faq.push(en ? ["What is " + sym + "'s expense ratio?", sym + " charges " + pc(f.er) + " a year" + (f.fam ? " (" + f.fam + ")" : "") + ", or about $" + (f.er * 10000).toFixed(f.er * 10000 < 10 ? 1 : 0) + " per $10,000 invested."] : [sym + " 총보수는 얼마인가요?", sym + "의 총보수는 연 " + pc(f.er) + "입니다" + (f.fam ? "(운용사 " + f.fam + ")" : "") + ". 1,000만 원을 1년 맡기면 약 " + Math.round(f.er * 1e7).toLocaleString("ko-KR") + "원입니다."]);
  if (hold.length >= 3) faq.push(en ? ["What are " + sym + "'s top holdings?", hold.slice(0, 5).map((h) => (h[1] || h[0]) + (h[2] != null ? " " + (h[2] * 100).toFixed(1) + "%" : "")).join(", ") + "."] : [sym + " 상위 보유 종목은 무엇인가요?", hold.slice(0, 5).map((h) => (h[0] && names.ko[h[0].toUpperCase()] ? names.ko[h[0].toUpperCase()] : h[1] || h[0]) + (h[2] != null ? " " + (h[2] * 100).toFixed(1) + "%" : "")).join(", ") + " 순입니다."]);
  if (f.dy != null && f.dy > 0) faq.push(en ? ["What is " + sym + "'s yield?", "Its distribution yield over the past 12 months is about " + pc(f.dy) + "."] : [sym + " 분배율(배당수익률)은?", "최근 12개월 분배율은 약 " + pc(f.dy) + "입니다."]);
  return { html, faq };
}
// 종목 페이지: 같은 섹터 종목 (시가총액 큰 순) — 저장된 상세 데이터만 사용(추가 요청 없음)
async function sectorPeersHtml(sym, en) {
  const [m, names] = await Promise.all([fundMap(), stockNames()]), me = m[sym];
  if (!me || me.etf || !me.sec) return "";
  const L = en ? "/en" : "", secN = en ? me.sec : SECTOR_KO[me.sec] || me.sec;
  const peers = Object.keys(m).filter((s) => s !== sym && names.ko[s] && m[s] && !m[s].etf && m[s].sec === me.sec && m[s].mc).sort((a, b) => m[b].mc - m[a].mc).slice(0, 8);
  if (peers.length < 2) return "";
  const row = (s) => { const f = m[s]; return "<tr><td><a href=\"" + L + "/stocks/" + s.toLowerCase() + ".html\">" + escH(en ? names.en[s] || s : names.ko[s]) + "</a> <span class=\"meta\">" + s + "</span></td><td>" + escH(capFmt(f.mc, en)) + "</td><td>" + (f.pe > 0 ? f.pe.toFixed(1) + (en ? "x" : "배") : "–") + "</td><td>" + (f.dy > 0 ? (f.dy * 100).toFixed(2) + "%" : "–") + "</td></tr>"; };
  return "<div class=\"card\"><h2>" + escH(en ? "Other " + secN + " stocks" : secN + " 섹터의 다른 종목") + "</h2><table class=\"pt\" style=\"width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums\"><tr><th style=\"text-align:left\">" + (en ? "Stock" : "종목") + "</th><th>" + (en ? "Market cap" : "시가총액") + "</th><th>PER</th><th>" + (en ? "Yield" : "배당") + "</th></tr>"
    + row(sym).replace("<tr>", "<tr style=\"font-weight:700;background:var(--soft)\">") + peers.map(row).join("") + "</table><p style=\"margin:10px 0 0\"><a href=\"" + L + "/screener?t=stock&amp;sec=" + encodeURIComponent(secN) + "\" style=\"font-weight:700\">" + escH(en ? "See all " + secN + " stocks in the screener →" : secN + " 섹터 전체를 종목 찾기에서 보기 →") + "</a></p>"
    + "<style>.pt th,.pt td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.pt td:first-child{text-align:left}.pt th{font-size:12.5px;color:var(--sub)}</style></div>";
}
function compareLinksHtml(t, en) {
  const list = CMP_ALL.filter((s) => s.split("-vs-").includes(t)); if (!list.length) return "";
  return `<div class="card"><h2>${en ? "Compare" : "비교해 보기"}</h2><p style="margin:0;line-height:2">` + list.map((s) => { const [x, y] = s.split("-vs-"); return `<a href="${en ? "/en" : ""}/compare/${s}" style="margin-right:14px;font-weight:700">${x.toUpperCase()} vs ${y.toUpperCase()}</a>`; }).join("") + `</p></div>`;
}

export { CMP_ALL, CMP_PAIRS, compareIndexPage, compareLinksHtml, comparePage, etfInfoBlock, josa, sectorPeersHtml };
