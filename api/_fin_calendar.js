// 실적·배당 캘린더 페이지 (api/finance.js에서 분리)
import { KEY, divHist, divTtm, earnCal, shareGet, shareSet, yahooJson } from "./_fin_core.js";
import { usd2 } from "./_fin_official.js";
import { escH, relShell } from "./_fin_html.js";
import { earnBook, stockNames } from "./_fin_market.js";
import { addDays, etDayOf, pooled } from "./_fin_recap.js";
import { nextEarn } from "./_fin_stock.js";

// 종목별 다음 실적 발표일 (실적 페이지가 있는 종목 전체): Finnhub 확정일 → 없으면 지난 발표 주기로 추정
let _upEarn = null;
async function upcomingEarnList(names) {
  if (_upEarn && Date.now() - _upEarn.t < 6 * 3600e3) return _upEarn.d;
  const today = etDayOf(Date.now()), tks = Object.keys(names.ko);
  const sh = await shareGet("upearn2:" + today, 6 * 3600); if (sh) { _upEarn = sh; return sh.d; }
  let conf = {}, miss = 0;
  if (KEY) { try { for (const r of await earnCal(today, addDays(today, 100))) if (r && names.ko[r.symbol] && (!conf[r.symbol] || r.date < conf[r.symbol])) conf[r.symbol] = r.date; } catch { conf = {}; miss = tks.length; } }
  const book = await earnBook(tks, 4000);
  const list = tks.map((t) => {
    const b = book[t]; if (!b) miss++; if (!b || !b.e.length) return null; // 실적 페이지가 없는 종목(ETF 등) 제외
    const ne = nextEarn({ ev: { earn: b.e }, next: conf[t] || null }); return ne ? { t, day: ne.day, est: ne.est } : null;
  }).filter(Boolean).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.t < b.t ? -1 : 1));
  const full = list.length > 0 && !miss; // 하나라도 못 받았으면 다음 방문에서 이어 받게 짧게만 저장
  if (list.length) _upEarn = { t: full ? Date.now() : Date.now() - 6 * 3600e3 + 60e3, d: list }; // 덜 받은 자료는 1분만
  if (full) await shareSet("upearn2:" + today, 6 * 3600, list); else list.partial = true;
  return list;
}
async function earningsPage(en) {
  const now = Date.now(), etDay = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  const today = etDay(now), dow = new Date(today + "T12:00:00Z").getUTCDay();
  const mon = new Date(Date.parse(today + "T12:00:00Z") - ((dow + 6) % 7) * 86400e3), sun2 = new Date(mon.getTime() + 13 * 86400e3);
  const iso = (d) => d.toISOString().slice(0, 10);
  const names = await stockNames();
  const upP = upcomingEarnList(names).catch((e) => { if (process.env.DEBUG_FIN) console.error(e); return []; });
  let rows = [], failed = !KEY; // 불러오기 실패와 '발표가 없는 주'를 구분
  if (KEY) { try { rows = await earnCal(iso(mon), iso(sun2)); } catch { failed = true; } }
  const up = await upP;
  const has = (s) => !!names.ko[s];
  rows = rows.filter((r) => r && r.symbol && /^[A-Z.]{1,6}$/.test(r.symbol) && (has(r.symbol) || (r.revenueEstimate || 0) >= 3e9))
    .sort((a, b) => (a.date === b.date ? (has(b.symbol) - has(a.symbol)) || (b.revenueEstimate || 0) - (a.revenueEstimate || 0) : a.date < b.date ? -1 : 1)).slice(0, 120);
  const dayLabel = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "short" }).format(new Date(d + "T12:00:00Z"));
  const hourL = (h) => en ? ({ bmo: "Before open", amc: "After close", dmh: "During market" }[h] || "Time TBA")
                          : ({ bmo: "장 시작 전 · 한국 밤", amc: "장 마감 후 · 한국 새벽", dmh: "장중" }[h] || "시간 미정");
  const money = (v) => (typeof v !== "number" ? "–" : en ? (v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + "B" : "$" + Math.round(v / 1e6) + "M")
    : v >= 1e8 ? Math.round(v / 1e8).toLocaleString("ko-KR") + "억 달러" : Math.round(v / 1e6).toLocaleString("ko-KR") + "백만 달러");
  const eps = (v) => (typeof v === "number" ? usd2(v) : "–");
  // 불러온 결과가 비었을 때만 '발표 없음'과 가장 가까운 발표를 알림. 실패는 따로 안내
  const none = !rows.length && !failed, soon = none ? up.find((x) => x.day >= today) : null;
  const upName = (x) => (en ? names.en[x.t.toUpperCase()] : names.ko[x.t.toUpperCase()]) || x.t;
  const upDay = (x) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: "short", day: "numeric", weekday: "short" }).format(new Date(x.day + "T12:00:00Z"));
  const upRow = (x) => `<div class="cal-row"><span class="tm">${escH(upDay(x))}</span><span class="nm"><b>${escH(upName(x))}</b> <span class="sub">${escH(x.t)}${x.est ? (en ? " · est." : " · 추정") : ""}</span></span><a class="go" href="${en ? "/en" : ""}/earnings/${x.t.toLowerCase()}">${en ? "Earnings →" : "실적 →"}</a></div>`;
  let body = "", last = "", nReported = 0, nNext = 0, nSet = 0, nEst = 0;
  const thisWeekEnd = iso(new Date(mon.getTime() + 6 * 86400e3));
  if (failed) body += `<p class="note">${en ? "This week's and next week's schedule could not be loaded right now."+(up.length ? " The dates by stock below are still available." : "") : "지금 이번 주·다음 주 일정을 불러오지 못했습니다."+(up.length ? " 아래 종목별 발표일은 그대로 볼 수 있습니다." : "")}</p>`;
  else if (none) body += `<p>${en ? "No major US companies have a confirmed earnings date this week or next week." : "이번 주와 다음 주에는 날짜가 확정된 주요 기업 실적 발표가 없습니다."}${soon ? (en ? ` The next one is ${escH(upName(soon))} on ${escH(upDay(soon))}${soon.est ? " (estimated)" : ""}.` : ` 가장 가까운 발표는 ${escH(upDay(soon))} ${escH(upName(soon))}${soon.est ? "(추정)" : ""}입니다.`) : ""}</p>`;
  for (const r of rows) {
    if (r.date !== last) {
      if (last <= thisWeekEnd && r.date > thisWeekEnd) body += `<h2>${en ? "Next week" : "다음 주"}</h2>`;
      else if (!last) body += `<h2>${en ? "This week" : "이번 주"}</h2>`;
      body += `<div class="cal-day${r.date === today ? " today" : ""}">${escH(dayLabel(r.date))}${r.date === today ? (en ? " · Today" : " · 오늘") : ""}</div>`; last = r.date;
    }
    const done = typeof r.epsActual === "number";
    if (done) nReported++; else if (r.date >= today) nNext++;
    const nm = (en ? names.en[r.symbol] : names.ko[r.symbol]) || "";
    const link = has(r.symbol) ? `${en ? "/en" : ""}/stocks/${r.symbol.toLowerCase()}.html` : "";
    const sur = done && typeof r.epsEstimate === "number" && r.epsEstimate !== 0 ? ((r.epsActual - r.epsEstimate) / Math.abs(r.epsEstimate)) * 100 : null;
    const sub = done
      ? `EPS ${eps(r.epsActual)} (${en ? "est." : "예상"} ${eps(r.epsEstimate)}${sur != null ? `, ${sur >= 0 ? "+" : ""}${sur.toFixed(1)}%` : ""})` + (r.revenueActual ? ` · ${en ? "Revenue" : "매출"} ${money(r.revenueActual)}` : "")
      : `${en ? "EPS est." : "EPS 예상"} ${eps(r.epsEstimate)}` + (r.revenueEstimate ? ` · ${en ? "Revenue est." : "매출 예상"} ${money(r.revenueEstimate)}` : "");
    body += `<div class="cal-row${done ? " done" : ""}"><span class="tm">${escH(r.symbol)}</span><span class="nm">${nm ? `<b>${escH(nm)}</b> ` : ""}<span class="sub">${escH(hourL(r.hour))} · ${escH(r.year + " Q" + r.quarter)}</span><span class="sub">${escH(sub)}${done && sur != null ? (sur >= 0 ? (en ? " ✅ beat" : " ✅ 예상 상회") : (en ? " ⚠️ miss" : " ⚠️ 예상 하회")) : ""}</span></span>`
      + (link ? `<a class="go" href="${link}">${en ? "Stock →" : "종목 →"}</a>` : "") + `</div>`;
  }
  if (!up.length) body += `<p class="note">${en ? "The dates by stock could not be loaded right now. Please check back in a few minutes." : "지금 종목별 발표일을 불러오지 못했습니다. 몇 분 뒤 다시 확인해 주세요."}</p>`;
  // 종목별 다음 실적 발표일 (달별)
  try {
    nSet = up.filter((x) => !x.est).length; nEst = up.length - nSet;
    if (up.length) {
      const mL = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", year: "numeric", month: "long" }).format(new Date(d + "T12:00:00Z"));
      body += `<h2 id="by-stock">${en ? `Next earnings date by stock (${up.length})` : `종목별 다음 실적 발표일 (${up.length}개)`}</h2><p class="note">${en ? `${nSet} scheduled, ${nEst} estimated. “Est.” = estimated from the company's past report dates because no date is listed yet. Tap a stock for its earnings history and how the stock reacted.` : `예정일이 나온 종목 ${nSet}개, 추정 ${nEst}개입니다. ‘추정’은 아직 예정일이 없어 지난 발표 주기로 계산한 날짜입니다. 종목을 누르면 지난 실적과 발표 후 주가 반응을 볼 수 있습니다.`}</p>`;
      let lm = "";
      for (const x of up) {
        const m = x.day.slice(0, 7); if (m !== lm) { body += `<div class="cal-day">${escH(mL(x.day))}</div>`; lm = m; }
        body += upRow(x);
      }
    }
  } catch (e) { console.error("earnings by-stock", e); }
  body += `<a class="cta" href="${en ? "/en/" : "/"}">📈 ${en ? "Open live quotes & AI analysis →" : "실시간 시세·AI 분석 열기 →"}</a>`;
  const faq = en
    ? [["What do 'before open' and 'after close' mean?", "Most US companies report either before the 9:30 a.m. ET open or after the 4:00 p.m. ET close. The stock usually reacts in pre-market or after-hours trading."], ["What is an EPS surprise?", "The difference between reported earnings per share and the analyst consensus estimate. A beat or miss often moves the stock more than the absolute number."], ["Where does the schedule come from?", "From a market-data earnings calendar (Finnhub), refreshed hourly. Companies can change dates; check investor-relations pages before trading."]]
    : [["'장 시작 전/장 마감 후'는 한국 시간으로 언제인가요?", "미국 장 시작 전 발표는 한국 시간 밤 10시 무렵(미국 서머타임 기간엔 9시 무렵), 장 마감 후 발표는 한국 시간 다음 날 새벽 6시 무렵(서머타임 기간엔 5시 무렵)입니다. 주가는 프리마켓·애프터마켓에서 먼저 반응합니다."], ["EPS 서프라이즈가 뭔가요?", "실제 주당순이익(EPS)이 애널리스트 예상치보다 얼마나 높거나 낮은지입니다. 숫자 자체보다 예상 대비 상회·하회 여부가 주가를 더 크게 움직이는 경우가 많습니다."], ["일정은 어디서 가져오나요?", "시장 데이터 제공사(Finnhub)의 실적 캘린더를 1시간마다 자동으로 가져옵니다. 기업 사정으로 날짜가 바뀔 수 있으니 중요한 판단 전에는 기업 IR 공지를 함께 확인하세요."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${en ? "/en/" : "/"}calendar">${en ? "US economic calendar (CPI, jobs, FOMC)" : "미국 경제지표 발표 일정 (CPI·고용·FOMC)"}</a><a href="${en ? "/en" : ""}/stocks/">${en ? "All US stock pages" : "미국주식 종목 전체 보기"}</a><a href="${en ? "/en" : ""}/weekly">${en ? "Last week's market recap" : "지난주 미국 증시 주간 정리"}</a><a href="${en ? "/en/" : "/"}dividends">${en ? "US dividend calendar" : "미국 배당 일정 (배당락일)"}</a></div>`;
  const big = rows.filter((r) => r.date >= today && typeof r.epsActual !== "number" && has(r.symbol)).slice(0, 4).map((r) => (en ? names.en[r.symbol] : names.ko[r.symbol]) || r.symbol);
  const cnt = rows.length > 0; // 일정이 없거나 못 받았으면 개수는 적지 않음
  const title = (en ? "US Earnings Calendar This Week — Dates, EPS Estimates & Results" : "이번 주 미국 실적 발표 일정 · EPS 예상치와 결과") + " | ASTRO IRON";
  const desc = (big.length ? (en ? `Coming up: ${big.join(", ")}. ` : `발표 예정: ${big.join("·")}. `) : "")
    + (en ? "This week's and next week's US earnings dates with EPS estimates, results and surprises." : "이번 주·다음 주 미국 기업 실적 발표일과 EPS 예상치, 발표 결과와 서프라이즈를 한국어로 정리했습니다.");
  const base = "https://astroiron.com", url = base + (en ? "/en/" : "/") + "earnings";
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "US earnings calendar" : "미국 실적 발표 일정", item: url }] },
  ];
  return { ttl: !failed && up.length && !(_upEarn && _upEarn.d.partial) ? 3600 : 120, html: relShell({ en, k: "earnings", title, desc: desc.slice(0, 158), url, ld,
    kw: en ? "earnings calendar,earnings this week,earnings dates,EPS estimates,earnings results" : "미국 실적 발표 일정,이번주 실적발표,미국주식 실적,실적 발표일,EPS 예상치,어닝 서프라이즈",
    ogTitle: en ? "US earnings calendar this week" : "이번 주 미국 실적 발표 일정", name: en ? "Earnings calendar" : "실적 발표 일정",
    h1: en ? "US Earnings Calendar — This Week & Next" : "미국 기업 실적 발표 일정 (이번 주·다음 주)",
    lead: en ? `Dates are US dates. ${nReported ? nReported + (nReported === 1 ? " company has" : " companies have") + " already reported; " : ""}${failed || !nNext ? "" : nNext + " more are scheduled. "}Updated hourly.` : `날짜는 미국 현지 날짜 기준입니다. ${nReported ? "이미 발표한 기업 " + nReported + "곳, " : ""}${failed || !nNext ? "" : "발표 예정 " + nNext + "곳 · "}1시간마다 갱신됩니다.`,
    body, disc: en ? "Not investment advice. Dates and estimates come from third-party data and may change." : "투자 권유가 아닙니다. 날짜와 예상치는 외부 데이터 기준이며 바뀔 수 있습니다." }) };
}
// ── 미국 배당 일정 (/dividends): 종목 페이지가 있는 종목의 배당 이력(Yahoo)으로 다음 배당락일 추정·배당수익률 정리 ──
let _divCache = null, _divTs = 0;
async function dividendData() {
  if (_divCache && Date.now() - _divTs < 6 * 3600e3) return _divCache;
  const today = etDayOf(Date.now()), sh = await shareGet("div:" + today, 6 * 3600);
  if (sh) { _divCache = sh.d; _divTs = sh.t; return sh.d; }
  const names = await stockNames(), tks = Object.keys(names.ko);
  const res = await pooled(tks, 24, (t) => divHist(t));
  const out = [];
  tks.forEach((t, i) => {
    const h = res[i]; if (!h || !h.divs.length || !h.price) return;
    const y1 = divTtm(h.divs, h.price); if (!y1) return; // 최근 1년 배당 없음 → 제외
    const { ttm, freq, yld } = y1;
    const gaps = []; for (let k = 1; k < h.divs.length; k++) gaps.push((Date.parse(h.divs[k].d) - Date.parse(h.divs[k - 1].d)) / 86400e3);
    const recent = gaps.slice(-6).sort((a, b) => a - b), med = recent.length ? recent[Math.floor(recent.length / 2)] : 365 / freq;
    const gap = Math.round(Math.min(400, Math.max(25, med)));
    const lastDiv = h.divs[h.divs.length - 1];
    let next = addDays(lastDiv.d, gap); while (next < today) next = addDays(next, gap);
    for (let k = 0; k < 4; k++) { const wd = new Date(next + "T12:00:00Z").getUTCDay(); if (wd === 0 || wd === 6 || /-(01-01|12-25|07-04)$/.test(next)) next = addDays(next, 1); else break; } // 주말·휴장일 → 다음 평일
    out.push({ sym: t, ko: names.ko[t], en: names.en[t] || t, price: h.price, freq, last: lastDiv, next, ttm, yld, hist: h.divs.slice(-8) });
  });
  const full = out.length > 0 && res.filter(Boolean).length >= tks.length * 0.95;
  if (out.length) { _divCache = out; _divTs = full ? Date.now() : Date.now() - 6 * 3600e3 + 300e3; } // 덜 받은 자료는 5분만
  if (full) await shareSet("div:" + today, 6 * 3600, out); else out.partial = true;
  return out;
}
// 종목별 최근 12개월 배당수익률(없으면 키 없음). 종목 찾기·ETF 표가 배당 일정 페이지와 같은 값을 쓰게 함
async function divYields() { const o = {}; for (const r of await dividendData().catch(() => [])) o[r.sym] = r.yld; return o; }
async function dividendsPage(en) {
  const rows = await dividendData(), today = etDayOf(Date.now()), in45 = addDays(today, 45), ago30 = addDays(today, -30);
  const nm = (r) => (en ? r.en : r.ko);
  const link = (r) => `${en ? "/en" : ""}/stocks/${r.sym.toLowerCase()}.html`;
  const dL = (d) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: "UTC", month: "short", day: "numeric", weekday: "short" }).format(new Date(d + "T12:00:00Z"));
  const fL = (f) => en ? ({ 12: "Monthly", 4: "Quarterly", 2: "Semiannual", 1: "Annual" }[f]) : ({ 12: "월배당", 4: "분기배당", 2: "반기배당", 1: "연배당" }[f]);
  const a4 = (v) => "$" + (v >= 1 ? v.toFixed(2) : v.toFixed(4).replace(/0+$/, "").replace(/\.$/, ""));
  const up = rows.filter((r) => r.next <= in45).sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : b.yld - a.yld));
  const past = rows.filter((r) => r.last.d >= ago30 && r.last.d <= today).sort((a, b) => (a.last.d < b.last.d ? 1 : -1));
  const rank = rows.slice().sort((a, b) => b.yld - a.yld);
  let body = "";
  if (!rows.length) body += `<p class="note">${en ? "Dividend data could not be loaded right now. Please check back shortly." : "지금 배당 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  if (up.length) {
    body += `<h2>${en ? "Expected ex-dividend dates (next 45 days)" : "다가오는 배당락일 (45일 이내, 예상)"}</h2><p class="note" style="margin:0 0 6px">${en ? "Estimated from each stock's past dividend schedule. To receive the dividend you must own the shares before the ex-dividend date." : "지난 배당 주기로 추정한 날짜입니다. 배당을 받으려면 배당락일 전날까지 주식을 보유해야 합니다."}</p>`;
    let lastD = "";
    for (const r of up) {
      if (r.next !== lastD) { body += `<div class="cal-day${r.next === today ? " today" : ""}">${escH(dL(r.next))}${r.next === today ? (en ? " · Today" : " · 오늘") : ""}</div>`; lastD = r.next; }
      body += `<div class="cal-row"><span class="tm">${escH(r.sym)}</span><span class="nm"><b>${escH(nm(r))}</b><span class="sub">${escH(fL(r.freq))} · ${en ? "last" : "직전"} ${escH(a4(r.last.a))}/${en ? "share" : "주"} · ${en ? "yield" : "배당수익률"} ${r.yld.toFixed(2)}%</span></span><a class="go" href="${link(r)}">${en ? "Stock →" : "종목 →"}</a></div>`;
    }
  }
  if (past.length) {
    body += `<h2>${en ? "Recent ex-dividend dates (last 30 days)" : "최근 배당락 (지난 30일)"}</h2><ul class="past">` + past.map((r) => `<li><span>${escH(dL(r.last.d))}</span><a href="${link(r)}">${escH(nm(r))}</a>&nbsp;<span class="meta" style="min-width:0">${escH(r.sym)} · ${escH(a4(r.last.a))}</span></li>`).join("") + `</ul>`;
  }
  if (rank.length) {
    body += `<h2>${en ? "Dividend yield ranking (trailing 12 months)" : "배당수익률 순위 (최근 12개월 배당 기준)"}</h2><table class="wt"><tr><th>${en ? "Stock / ETF" : "종목"}</th><th>${en ? "Yield" : "수익률"}</th><th>${en ? "12M div." : "연 배당"}</th><th>${en ? "Freq." : "주기"}</th></tr>`
      + rank.map((r) => `<tr><td><a href="${link(r)}">${escH(nm(r))}</a> <span class="meta">${escH(r.sym)}</span></td><td><b>${r.yld.toFixed(2)}%</b></td><td>${escH(a4(r.ttm))}</td><td>${escH(fL(r.freq))}</td></tr>`).join("") + `</table>`;
  }
  body += `<a class="cta" href="${en ? "/en/" : "/"}">📈 ${en ? "Open live quotes & AI analysis →" : "실시간 시세·AI 분석 열기 →"}</a>`;
  const faq = en
    ? [["What is the ex-dividend date?", "The first trading day on which a stock trades without its upcoming dividend. You must own the shares at the close of the trading day before the ex-dividend date to receive the payment."], ["How are the dates on this page estimated?", "From each stock's own dividend history: we take the most recent ex-dividend date and add its usual interval (about 30 days for monthly payers, about 91 days for quarterly). Companies announce the official dates a few weeks ahead, so always check the issuer's announcement."], ["How is the dividend yield calculated?", "Dividends paid over the last 12 months divided by the latest share price. Future dividends can be higher or lower."]]
    : [["배당락일이 뭔가요? 언제까지 사야 배당을 받나요?", "배당락일은 그 회차 배당을 받을 권리가 사라진 채로 거래되는 첫날입니다. 배당을 받으려면 배당락일 전 거래일 장 마감까지 주식을 보유하고 있어야 합니다. 한국 시간으로는 배당락일 전날 밤 미국 장 마감(한국 시간 다음 날 새벽 6시, 서머타임 기간 5시)까지입니다."], ["이 페이지의 날짜는 어떻게 정해지나요?", "종목별 과거 배당 이력에서 가장 최근 배당락일에 평소 배당 간격(월배당 약 30일, 분기배당 약 91일)을 더해 추정한 날짜입니다. 공식 날짜는 보통 몇 주 전에 회사·운용사가 발표하므로 매수 전에 꼭 공지를 확인하세요."], ["배당수익률은 어떻게 계산하나요? 세금은요?", "최근 12개월 동안 지급된 주당 배당금 합계를 현재 주가로 나눈 값입니다. 한국 투자자는 미국 배당에 대해 보통 15%가 원천징수된 금액을 받습니다."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Related" : "함께 보기"}</div><a href="${en ? "/en/" : "/"}earnings">${en ? "Earnings calendar this week" : "이번 주 실적 발표 일정"}</a><a href="${en ? "/en/" : "/"}calendar">${en ? "US economic calendar" : "미국 경제지표 발표 일정"}</a><a href="${en ? "/en" : ""}/weekly">${en ? "Last week's market recap" : "지난주 미국 증시 주간 정리"}</a><a href="${en ? "/en" : ""}/stocks/">${en ? "All US stock pages" : "미국주식 종목 전체 보기"}</a></div>`;
  body = `<style>.wt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.wt td,.wt th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right}.wt td:first-child,.wt th:first-child{text-align:left}</style>` + body;
  const PRI = ["SCHD", "JEPI", "JEPQ", "O", "KO", "PG", "JNJ", "PEP", "ABBV", "MRK", "VOO", "SPY", "MSFT", "AAPL"];
  const big = up.slice().sort((a, b) => ((PRI.indexOf(a.sym) + 1 || 99) - (PRI.indexOf(b.sym) + 1 || 99))).slice(0, 4).map((r) => (/ETF/.test(nm(r)) ? r.sym : nm(r)));
  const title = (en ? "US Dividend Calendar — Upcoming Ex-Dividend Dates & Yields" : "미국 배당 일정 · 배당락일·배당수익률 (SCHD·JEPI·배당주)") + " | ASTRO IRON";
  const desc = (big.length ? (en ? `Coming up: ${big.join(", ")}. ` : `배당락 예정: ${big.join("·")}. `) : "")
    + (en ? "Expected ex-dividend dates, dividend per share, payout frequency and yield for popular US stocks and ETFs." : "인기 미국 배당주·ETF의 다가오는 배당락일, 주당 배당금, 배당 주기와 배당수익률을 한국어로 정리했습니다.");
  const base = "https://astroiron.com", url = base + (en ? "/en/" : "/") + "dividends";
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "US dividend calendar" : "미국 배당 일정", item: url }] },
  ];
  return { ttl: rows.length && !rows.partial ? 21600 : 600, html: relShell({ en, k: "dividends", title, desc: desc.slice(0, 158), url, ld,
    kw: en ? "dividend calendar,ex-dividend date,dividend yield,monthly dividend ETF,SCHD ex-dividend date" : "미국 배당 일정,배당락일,미국 배당주,배당수익률,월배당 ETF,SCHD 배당락일,JEPI 배당",
    ogTitle: en ? "US dividend calendar" : "미국 배당 일정 · 배당락일", name: en ? "Dividend calendar" : "배당 일정",
    h1: en ? "US Dividend Calendar — Ex-Dividend Dates & Yields" : "미국 배당 일정 · 배당락일과 배당수익률",
    lead: en ? `${rows.length} dividend-paying stocks and ETFs from our stock pages. ${up.length} expected to go ex-dividend in the next 45 days. Dates are US dates.` : `ASTRO IRON 종목 중 배당을 주는 ${rows.length}개 종목·ETF를 정리했습니다. 45일 안에 배당락 예정 ${up.length}개 · 날짜는 미국 현지 기준입니다.`,
    body, disc: en ? "Not investment advice. Upcoming dates are estimates based on past schedules; dividends and yields come from third-party data and may change." : "투자 권유가 아닙니다. 다가오는 날짜는 과거 주기로 추정한 값이며, 배당금·수익률은 외부 데이터 기준으로 바뀔 수 있습니다." }) };
}

export { upcomingEarnList, divYields, dividendsPage, earningsPage };
