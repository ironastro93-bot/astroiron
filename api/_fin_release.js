// 발표 페이지: CPI·FOMC·PPI·PCE·GDP·캘린더 (api/finance.js에서 분리)
import "../js/market-clock.js";
import { withTimeout } from "./_fin_core.js";
import { OFFICIAL_UA, officialDetail, parseFeed, releaseCalendar, splitS, toKo } from "./_fin_official.js";
import { escH, fmtWhen, relShell } from "./_fin_html.js";

const REL_PAGES = {
  fomc: {
    feed: "https://www.federalreserve.gov/feeds/press_monetary.xml", src: { source: "Federal Reserve", kind: "fed" }, pick: /FOMC statement/i, cal: /^fomc-/,
    ko: { h1: "FOMC 성명 한국어 번역 · 직전 성명과 달라진 문장", title: "FOMC 성명 한국어 번역·변화 비교", name: "FOMC 성명", kw: "FOMC 성명,FOMC 번역,연준 금리 결정,FOMC 결과,미국 기준금리,파월",
      lead: "미국 연준(Fed)이 기준금리를 결정한 뒤 내는 FOMC 성명을 원문 그대로 한국어로 옮기고, 직전 성명과 비교해 새로 들어간 문장과 빠진 문장을 보여 줍니다.",
      faq: [["FOMC는 언제 열리나요?", "1년에 8번 정례회의가 열리고, 마지막 날 미 동부시간 오후 2시(한국 시간 다음 날 새벽 3~4시)에 성명이 나옵니다."], ["성명에서 무엇을 봐야 하나요?", "금리 결정 자체보다 '직전 성명과 달라진 표현'이 시장을 움직입니다. 경기·물가 평가 문구, 향후 정책 방향, 반대표 여부를 확인하세요."], ["번역은 정확한가요?", "연준 원문 문장을 요약 없이 그대로 기계 번역(Microsoft Translator)했습니다. 중요한 판단 전에는 원문 링크를 함께 확인하세요."]] },
    en: { h1: "FOMC Statement — What Changed vs. the Previous Statement", title: "FOMC Statement Changes, Line by Line", name: "FOMC statement", kw: "FOMC statement,FOMC statement changes,Fed rate decision,FOMC redline,Federal Reserve",
      lead: "The latest Federal Reserve FOMC statement, quoted verbatim, with every sentence that was added or removed compared with the previous statement.",
      faq: [["When does the FOMC meet?", "Eight scheduled meetings a year; the statement is released at 2:00 p.m. ET on the final day."], ["What matters most in the statement?", "Markets react to wording changes more than to the decision itself: the assessment of growth and inflation, forward guidance and dissents."], ["Where does the text come from?", "Directly from federalreserve.gov, quoted without summarisation. The source link is always shown."]] },
  },
  cpi: {
    feed: "https://www.bls.gov/feed/cpi.rss", src: { source: "BLS", kind: "bls" }, pick: /./, cal: /-cpi-/,
    ko: { h1: "미국 CPI(소비자물가) 발표 결과 한국어 정리", title: "미국 CPI 발표 결과 한국어 정리", name: "CPI", kw: "미국 CPI,CPI 발표,미국 소비자물가,CPI 결과,CPI 발표일,근원 CPI",
      lead: "미국 노동통계국(BLS)이 매달 발표하는 소비자물가지수(CPI) 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. 다음 발표 일정과 지난 발표 결과도 함께 확인하세요.",
      faq: [["CPI는 언제 발표되나요?", "보통 매달 둘째 주에 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 발표됩니다."], ["CPI가 주식에 왜 중요한가요?", "물가가 예상보다 높으면 금리 인하가 늦어질 수 있어 성장주에 부담이 되고, 낮으면 반대로 안도 랠리가 나오기도 합니다."], ["근원 CPI는 무엇인가요?", "변동이 큰 식품·에너지를 뺀 물가로, 연준이 추세를 볼 때 중요하게 봅니다."]] },
    en: { h1: "US CPI Report — Latest Release, Key Paragraphs", title: "US CPI Report: Latest Results", name: "CPI", kw: "CPI report,US CPI,CPI release date,core CPI,inflation report",
      lead: "Key paragraphs from the latest US Consumer Price Index release by the Bureau of Labor Statistics, the next release date and recent headlines.",
      faq: [["When is CPI released?", "Usually in the second week of each month at 8:30 a.m. ET."], ["Why does CPI move stocks?", "A hotter-than-expected print can delay rate cuts and weigh on growth stocks; a cooler print often does the opposite."], ["What is core CPI?", "CPI excluding food and energy, which the Fed watches for the underlying trend."]] },
  },
  jobs: {
    feed: "https://www.bls.gov/feed/empsit.rss", src: { source: "BLS", kind: "bls" }, pick: /./, cal: /-jobs-/,
    ko: { h1: "미국 고용보고서(비농업 고용·실업률) 발표 결과 한국어 정리", title: "미국 고용보고서·비농업 고용 결과 한국어 정리", name: "고용보고서", kw: "미국 고용보고서,비농업 고용,미국 실업률,고용지표 발표,NFP",
      lead: "미국 노동통계국(BLS)이 매달 발표하는 고용보고서(Employment Situation)의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. 비농업 고용과 실업률, 다음 발표 일정을 확인하세요.",
      faq: [["고용보고서는 언제 발표되나요?", "보통 매달 첫째 금요일 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 발표됩니다."], ["무엇을 봐야 하나요?", "비농업 고용 증가 수, 실업률, 평균 시간당 임금이 핵심입니다. 임금이 빠르게 오르면 물가 압력으로 해석됩니다."], ["주식에는 어떤 영향이 있나요?", "고용이 너무 강하면 금리 인하 기대가 줄고, 너무 약하면 경기 둔화 우려가 커집니다. 예상치와의 차이가 중요합니다."]] },
    en: { h1: "US Jobs Report (Nonfarm Payrolls) — Latest Release", title: "US Jobs Report: Latest Nonfarm Payrolls", name: "jobs report", kw: "jobs report,nonfarm payrolls,unemployment rate,Employment Situation,NFP release date",
      lead: "Key paragraphs from the latest BLS Employment Situation release — payrolls, the unemployment rate and wages — plus the next release date.",
      faq: [["When is the jobs report released?", "Usually on the first Friday of each month at 8:30 a.m. ET."], ["What are the key numbers?", "Nonfarm payroll growth, the unemployment rate and average hourly earnings."], ["How does it affect stocks?", "Very strong hiring can push back rate-cut hopes; very weak hiring raises growth worries. The surprise versus expectations matters most."]] },
  },
  ppi: {
    feed: "https://www.bls.gov/feed/ppi.rss", src: { source: "BLS", kind: "bls" }, pick: /./, cal: /-ppi-/,
    ko: { h1: "미국 PPI(생산자물가) 발표 결과 한국어 정리", title: "미국 PPI 생산자물가 발표 결과 한국어 정리", name: "PPI", kw: "미국 PPI,PPI 발표,생산자물가지수,PPI 결과,PPI 발표일",
      lead: "미국 노동통계국(BLS)이 매달 발표하는 생산자물가지수(PPI) 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. CPI보다 먼저 물가 흐름을 보여 주는 지표입니다.",
      faq: [["PPI는 언제 발표되나요?", "보통 CPI 발표 전후로 매달 중순, 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 발표됩니다."], ["PPI와 CPI는 무엇이 다른가요?", "PPI는 기업이 받는 판매 가격, CPI는 소비자가 내는 가격입니다. PPI가 오르면 시간이 지나 소비자물가로 옮겨 갈 수 있습니다."], ["시장은 PPI를 어떻게 보나요?", "예상보다 높으면 물가 압력이 남아 있다는 신호로, 금리 인하 기대를 낮출 수 있습니다."]] },
    en: { h1: "US PPI Report — Latest Producer Prices", title: "US PPI Report: Latest Results", name: "PPI", kw: "PPI report,producer price index,PPI release date,PPI final demand",
      lead: "Key paragraphs from the latest US Producer Price Index release by the Bureau of Labor Statistics, the next release date and recent headlines.",
      faq: [["When is PPI released?", "Monthly, usually mid-month around the CPI release, at 8:30 a.m. ET."], ["How is PPI different from CPI?", "PPI measures prices received by producers; CPI measures prices paid by consumers. Producer price changes can pass through to consumers later."], ["How do markets read PPI?", "A hotter print signals lingering inflation pressure and can trim rate-cut expectations."]] },
  },
  pce: {
    feed: "https://apps.bea.gov/rss/rss.xml", src: { source: "BEA", kind: "bea" }, pick: /^Personal Income and Outlays/i, cal: /-pce-/,
    ko: { h1: "미국 PCE 물가(개인소득·지출) 발표 결과 한국어 정리", title: "미국 PCE 물가 발표 결과 한국어 정리", name: "PCE 물가", kw: "미국 PCE,PCE 물가,근원 PCE,PCE 발표,개인소비지출",
      lead: "연준이 가장 중요하게 보는 물가 지표인 PCE 가격지수가 담긴 미국 경제분석국(BEA) 개인소득·지출 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다.",
      faq: [["PCE는 언제 발표되나요?", "보통 매달 말, 미 동부시간 오전 8시 30분(한국 시간 밤 9시 30분~10시 30분)에 개인소득·지출 보고서와 함께 발표됩니다."], ["왜 연준은 PCE를 중시하나요?", "연준의 2% 물가 목표가 PCE 기준입니다. 특히 식품·에너지를 뺀 근원 PCE를 추세 판단에 씁니다."], ["CPI와 무엇이 다른가요?", "PCE는 소비 범위가 더 넓고 소비자의 대체 행동을 반영해, 보통 CPI보다 조금 낮게 나옵니다."]] },
    en: { h1: "US PCE Inflation — Personal Income and Outlays", title: "US PCE Inflation Report: Latest Results", name: "PCE", kw: "PCE inflation,core PCE,PCE release date,personal income and outlays",
      lead: "Key paragraphs from the latest BEA Personal Income and Outlays release, which includes the PCE price index — the Fed's preferred inflation gauge.",
      faq: [["When is PCE released?", "Usually near the end of each month at 8:30 a.m. ET, in the Personal Income and Outlays report."], ["Why does the Fed focus on PCE?", "The Fed's 2% inflation target is defined in PCE terms, and core PCE is its key trend measure."], ["How is it different from CPI?", "PCE covers a broader basket and reflects substitution, so it usually runs a bit below CPI."]] },
  },
  gdp: {
    feed: "https://apps.bea.gov/rss/rss.xml", src: { source: "BEA", kind: "bea" }, pick: /^GDP(?! by)|^Gross Domestic Product/i, cal: /-gdp-/,
    ko: { h1: "미국 GDP 성장률 발표 결과 한국어 정리", title: "미국 GDP 성장률 발표 결과 한국어 정리", name: "GDP", kw: "미국 GDP,GDP 성장률,GDP 발표,GDP 속보치,미국 경제성장률",
      lead: "미국 경제분석국(BEA)이 발표하는 분기 GDP(국내총생산) 보도자료의 핵심 문단을 원문 그대로 한국어로 옮겼습니다. 속보치·잠정치·확정치 순으로 세 번 발표됩니다.",
      faq: [["미국 GDP는 언제 발표되나요?", "분기마다 속보치(분기 종료 약 1달 뒤), 잠정치, 확정치가 차례로 미 동부시간 오전 8시 30분에 발표됩니다."], ["성장률 숫자는 무엇을 뜻하나요?", "미국 GDP 성장률은 전 분기 대비 성장을 1년 기준으로 환산한 연율입니다."], ["주식에는 어떤 영향이 있나요?", "예상보다 강하면 경기 자신감이 커지지만 금리 인하 기대가 줄 수 있고, 약하면 경기 둔화 우려가 커집니다."]] },
    en: { h1: "US GDP Report — Latest Growth Estimate", title: "US GDP Report: Latest Results", name: "GDP", kw: "US GDP,GDP report,GDP release date,advance GDP estimate,GDP growth",
      lead: "Key paragraphs from the latest BEA GDP release — advance, second or third estimate — and the next release date.",
      faq: [["When is US GDP released?", "Each quarter in three estimates — advance, second and third — at 8:30 a.m. ET."], ["What does the headline rate mean?", "It is the quarter-over-quarter change expressed at an annual rate."], ["How does it affect stocks?", "Stronger growth boosts confidence but can trim rate-cut hopes; weaker growth raises slowdown concerns."]] },
  },
};
async function feedItems(cfg) {
  const t = withTimeout();
  try { const r = await fetch(cfg.feed, { signal: t.signal, headers: OFFICIAL_UA }); if (!r.ok) return []; return parseFeed(await r.text(), cfg.src).filter((x) => cfg.pick.test(x.title)).sort((a, b) => b.datetime - a.datetime); }
  catch { return []; } finally { t.done(); }
}
// ── 이번 주 미국 경제지표 발표 일정 (/calendar) ──
const CAL_KIND = {
  fomc: { en: "FOMC rate decision", page: "fomc", star: 3 }, jobs: { en: "Jobs report (nonfarm payrolls)", page: "jobs", star: 3 },
  cpi: { en: "CPI inflation", page: "cpi", star: 3 }, ppi: { en: "PPI producer prices", page: "ppi", star: 2 },
  pce: { en: "PCE inflation (personal income & outlays)", page: "pce", star: 2 }, gdp: { en: "GDP", page: "gdp", star: 2 },
  jolts: { en: "JOLTS job openings", page: "", star: 1 },
};
async function calendarPage(en) {
  const cal = await releaseCalendar().catch(() => []);
  const now = Date.now(), tz = en ? "America/New_York" : "Asia/Seoul";
  const dayKey = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  const dayLabel = (ms) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: tz, month: "long", day: "numeric", weekday: "short" }).format(new Date(ms));
  const tm = (ms) => new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(ms));
  const today = dayKey(now), horizon = now + 35 * 86400e3;
  const evs = cal.filter((e) => e.at <= horizon).map((e) => {
    const kind = e.id.startsWith("fomc-") ? "fomc" : e.id.split("-")[1], K = CAL_KIND[kind] || { en: e.note, page: "", star: 1 };
    let name = en ? K.en : e.t.replace(/^\S+\s/, "");
    if (en && kind === "gdp") name += /Advance/i.test(e.note) ? " (advance)" : /Second/i.test(e.note) ? " (second)" : /Third/i.test(e.note) ? " (third)" : "";
    return { ...e, kind, K, name };
  });
  // 증시 휴장·조기 마감(뉴욕 날짜)도 같은 목록에: 그날 정규장이 열렸을 시각 순서로 끼움
  const N = globalThis.nyClock, off = N.closures(N.at(now).date, N.at(horizon).date).map((x) => ({ at: N.openAt(x.d), off: x }));
  let body = "", last = "";
  if (!evs.length) body += `<p class="note">${en ? "The official schedules could not be reached right now." : "지금 공식 일정에 연결하지 못했습니다. 잠시 후 다시 확인해 주세요."}</p>`;
  for (const e of [...evs, ...off].sort((a, b) => a.at - b.at)) {
    const d = dayKey(e.at);
    if (d !== last) { body += `<div class="cal-day${d === today ? " today" : ""}">${escH(dayLabel(e.at))}${d === today ? (en ? " · Today" : " · 오늘") : ""}</div>`; last = d; }
    if (e.off) {
      const half = e.off.k === "half", nm = N.nameOf(e.off, en);
      body += `<div class="cal-row"><span class="tm">${half ? (en ? "1:00 PM" : "조기 마감") : en ? "Closed" : "휴장"}</span><span class="nm"><b>${escH(en ? (half ? "Early close: " : "US markets closed: ") + nm : nm + (half ? " · 미국 증시 조기 마감" : " · 미국 증시 휴장"))}</b><span class="sub">${escH(half ? (en ? "The regular session ends at 1:00 PM ET" : "정규장이 " + N.when(e.off.close, 0, true) + "에 끝나요(뉴욕 오후 1시)") : (en ? "Next regular session: " : "다음 정규장 ") + N.when(e.off.next, en, true))}</span></span><a class="go" href="${en ? "/en" : ""}/market-hours">${en ? "Hours →" : "장 시간 →"}</a></div>`;
      continue;
    }
    const done = e.at < now, href = e.K.page ? (en ? "/en/" : "/") + e.K.page : "";
    const sub = en ? (e.src === "fed" ? "Federal Reserve" : e.src.toUpperCase()) : (e.kind === "fomc" ? e.note : e.c + " · " + (e.src === "bls" ? "노동통계국(BLS)" : "경제분석국(BEA)"));
    body += `<div class="cal-row${done ? " done" : ""}"><span class="tm">${escH(tm(e.at))}</span><span class="nm"><b>${escH(e.name)}</b><span class="st">${"★".repeat(e.K.star)}</span><span class="sub">${escH(sub)}</span></span>`
      + (href ? `<a class="go" href="${href}">${done ? (en ? "Results →" : "결과 보기 →") : (en ? "Details →" : "자세히 →")}</a>` : "") + `</div>`;
  }
  body += `<a class="cta" href="${en ? "/en/" : "/"}#news">🔔 ${en ? "Get an alert when they're released →" : "발표되면 바로 알림 받기 →"}</a>`;
  const faq = en
    ? [["What time zone are these times in?", "US Eastern Time (ET), the time zone in which the agencies publish their schedules."], ["Where does the schedule come from?", "Directly from the official BLS and BEA release calendars and the Federal Reserve's FOMC meeting calendar, refreshed automatically."], ["Which releases move markets most?", "The FOMC decision, CPI and the jobs report (★★★) usually cause the biggest moves, followed by PCE, PPI and GDP."]]
    : [["시간은 어느 기준인가요?", "모두 한국 시간입니다. 미국 서머타임(3월~11월)이 끝나면 같은 발표도 한국 시간으로 1시간 늦어집니다."], ["일정은 어디서 가져오나요?", "미국 노동통계국(BLS)·경제분석국(BEA) 공식 발표 일정과 연준 FOMC 회의 일정을 자동으로 가져와 보여 줍니다."], ["어떤 발표가 가장 중요한가요?", "FOMC 금리 결정, CPI, 고용보고서(★★★)가 보통 시장을 가장 크게 움직이고, 그다음이 PCE·PPI·GDP입니다."]];
  body += `<h2>${en ? "FAQ" : "자주 묻는 질문"}</h2>` + faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  body += `<div class="rel"><div class="rt">${en ? "Latest releases" : "최신 발표 결과"}</div><a href="${en ? "/en/" : "/"}earnings">${en ? "US earnings calendar this week" : "이번 주 미국 실적 발표 일정"}</a>` + Object.keys(REL_PAGES).map((x) => `<a href="${en ? "/en/" : "/"}${x}">${escH((en ? REL_PAGES[x].en : REL_PAGES[x].ko).title)}</a>`).join("") + `</div>`;
  const nextE = evs.find((e) => e.at > now);
  const title = (en ? "US Economic Calendar This Week — CPI, Jobs, FOMC Release Times" : "이번 주 미국 경제지표 발표 일정 (한국 시간) · FOMC·CPI·고용") + " | ASTRO IRON";
  const desc = (nextE ? (en ? `Next: ${nextE.name}, ${dayLabel(nextE.at)} ${tm(nextE.at)} ET. ` : `다음 발표: ${nextE.name} ${dayLabel(nextE.at)} ${tm(nextE.at)}. `) : "")
    + (en ? "FOMC, CPI, jobs, PPI, PCE and GDP release times from official US schedules." : "FOMC·CPI·고용·PPI·PCE·GDP 미국 공식 발표 일정을 한국 시간으로 정리했습니다.");
  const base = "https://astroiron.com", url = base + (en ? "/en/" : "/") + "calendar";
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: en ? "US economic calendar" : "미국 경제지표 일정", item: url }] },
  ];
  let ttl = !cal.length || cal.partial ? 300 : 21600; // 일정 일부를 못 받았으면 5분 뒤 다시 만듦
  if (nextE) ttl = Math.min(ttl, Math.max(300, Math.round((nextE.at - now) / 1000) + 60));
  return { ttl, html: relShell({ en, k: "calendar", title, desc: desc.slice(0, 158), url, ld,
    kw: en ? "US economic calendar,CPI release date,jobs report date,FOMC schedule,economic events this week" : "미국 경제지표 일정,이번주 경제지표,CPI 발표일,고용지표 발표일,FOMC 일정,미국 경제 캘린더",
    ogTitle: en ? "US economic calendar this week" : "이번 주 미국 경제지표 발표 일정", name: en ? "Economic calendar" : "경제지표 일정",
    h1: en ? "US Economic Calendar — Release Times (ET)" : "미국 경제지표 발표 일정 (한국 시간)",
    lead: en ? "Official release times for the FOMC decision, CPI, jobs report, PPI, PCE and GDP, pulled automatically from US government schedules, plus US market holidays and early closes." : "FOMC 금리 결정, CPI, 고용보고서, PPI, PCE, GDP 등 미국 증시를 움직이는 공식 발표 시각을 미국 정부 일정에서 자동으로 가져와 한국 시간으로 보여 줍니다. 미국 증시 휴장일과 조기 마감일도 함께 표시합니다.",
    body, disc: en ? "Schedules from BLS, BEA and the Federal Reserve. For information only — not investment advice." : "일정 출처: 미국 노동통계국(BLS)·경제분석국(BEA)·연준. 정보 제공용이며 투자 권유가 아닙니다." }) };
}
async function releasePage(k, en) {
  const cfg = REL_PAGES[k], L = en ? cfg.en : cfg.ko;
  const [items, cal] = await Promise.all([feedItems(cfg), releaseCalendar().catch(() => [])]);
  const latest = items[0] || null;
  const det = latest ? await officialDetail(latest.url) : null;
  let paras = (det && det.paras || []).slice(0, k === "fomc" ? 8 : 4), diff = det && det.diff;
  const past = items.slice(0, 8);
  let parasKo = [], addKo = [], delKo = [], pastKo = [];
  if (!en) {
    const units = [].concat(...paras.map(splitS), diff ? diff.added.concat(diff.removed) : [], past.map((x) => x.title));
    const tr = await toKo(units), m = new Map(units.map((u, i) => [u, tr[i]]));
    const ko = (s) => m.get(s) || "";
    parasKo = paras.map((p) => { const ss = splitS(p); return ss.every((s) => ko(s)) ? ss.map(ko).join(" ") : ""; });
    if (diff) { addKo = diff.added.map(ko); delKo = diff.removed.map(ko); }
    pastKo = past.map((x) => ko(x.title));
  }
  const now = Date.now(), mine = cal.filter((e) => cfg.cal.test(e.id)), next = mine.find((e) => e.at > now);
  // 캐시 수명: 평소 6시간. 다음 발표 시각을 넘기지 않게 자르고, 발표 후 6시간은 짧게(반영 전 3분·반영 후 15분)
  let ttl = !cal.length || cal.partial || !latest || !det ? 300 : 21600; // 일정·발표 목록·원문을 못 받았으면 5분 뒤 다시 만듦
  if (next) ttl = Math.min(ttl, Math.max(60, Math.round((next.at - now) / 1000) + 60));
  const recent = mine.filter((e) => e.at <= now && now - e.at < 6 * 3600e3).pop();
  if (recent) ttl = Math.min(ttl, latest && latest.datetime * 1000 >= recent.at - 12 * 3600e3 ? 900 : 180);
  const base = "https://astroiron.com", path = (en ? "/en/" : "/") + k, url = base + path;
  const relDate = latest ? fmtWhen(latest.datetime * 1000, en, false) : "";
  const title = L.title + (relDate ? (en ? " (" + relDate + ")" : " (" + relDate + " 발표)") : "") + " | ASTRO IRON";
  const head = latest && k !== "fomc" ? (en ? latest.title : pastKo[0] || "") : "";
  const noKo = !en && !parasKo.some(Boolean); // 번역이 안 된 때: 소개 글을 원문 기준으로 바꾸고 30분 뒤 다시 만듦
  if (noKo) ttl = Math.min(ttl, 1800);
  const lead = noKo ? L.lead.replace("원문 그대로 한국어로 옮기고", "영어 원문 그대로 싣고").replace("원문 그대로 한국어로 옮겼습니다", "영어 원문 그대로 실었습니다") : L.lead;
  const desc = ((head ? (en ? "Latest: " : "최신 발표: ") + head + " — " : "") + lead).slice(0, 158);
  const S = en
    ? { home: "Home", latest: "Latest release", released: "Released", src: "Source", orig: "Read the original", changed: "What changed vs. the previous statement", added: "Added", removed: "Removed", nochg: "No sentence-level changes found.", prev: "Previous statement", key: "Key paragraphs (verbatim)", next: "Next release", nextNone: "The next date has not been published yet.", pastH: "Recent releases", faqH: "FAQ", cta: "Get an alert when it's released →", other: "Other releases", tr: "", none: "The official source could not be reached right now. Please try again shortly.", disc: "Text quoted verbatim from U.S. government / Federal Reserve public-domain sources. For information only — not investment advice." }
    : { home: "홈", latest: "최신 발표", released: "발표일", src: "출처", orig: "원문 보기", changed: "직전 성명과 달라진 문장", added: "새로 들어감", removed: "빠짐", nochg: "문장 단위로 바뀐 내용이 없습니다.", prev: "직전 성명", key: "핵심 문단 (원문 번역)", next: "다음 발표", nextNone: "다음 일정이 아직 공개되지 않았습니다.", pastH: "지난 발표", faqH: "자주 묻는 질문", cta: "발표되면 바로 알림 받기 →", other: "다른 발표 보기", tr: "자동 번역: Microsoft Translator · 원문 문장을 요약 없이 옮겼습니다.", none: "지금 공식 출처에 연결하지 못했습니다. 잠시 후 다시 확인해 주세요.", disc: "미국 정부·연준 공공 저작물 원문을 인용했습니다. 정보 제공용이며 투자 권유가 아닙니다." };
  const pair = (enTxt, koTxt) => en || !koTxt ? `<p>${escH(enTxt)}</p>` : `<p>${escH(koTxt)}</p><p class="orig">${escH(enTxt)}</p>`;
  let body = "";
  if (latest) {
    body += `<div class="card"><div class="meta"><span class="pill">${S.latest}</span> ${S.released} ${escH(relDate)} · ${S.src} ${escH(latest.source === "BLS" ? (en ? "U.S. Bureau of Labor Statistics" : "미국 노동통계국(BLS)") : latest.source === "BEA" ? (en ? "U.S. Bureau of Economic Analysis" : "미국 경제분석국(BEA)") : (en ? "Federal Reserve Board" : "미국 연준(Federal Reserve)"))}</div>`;
    body += `<h2 class="hl">${escH(en ? latest.title : pastKo[0] || latest.title)}</h2>${!en && pastKo[0] ? `<p class="orig">${escH(latest.title)}</p>` : ""}<a class="src" href="${escH(latest.url)}" rel="noopener" target="_blank">${S.orig} ↗</a>`
      + `<div class="share"><button type="button" onclick="shareRelease()">📤 ${en ? "Share" : "공유하기"}</button><button type="button" id="cardBtn" onclick="saveReleaseCard()">🖼 ${en ? "Image card" : "이미지 카드"}</button></div></div>`;
    const pick = (arr, ko) => arr.map((s, i) => (en ? s : ko[i] || s));
    const adds = diff ? pick(diff.added, addKo) : [], dels = diff ? pick(diff.removed, delKo) : [], lines = [];
    if (k === "fomc" && diff) for (let i = 0; i < Math.max(adds.length, dels.length); i++) { if (adds[i]) lines.push({ t: "add", s: adds[i] }); if (dels[i]) lines.push({ t: "del", s: dels[i] }); }
    else pick(paras.slice(0, 3), parasKo).forEach((s) => lines.push({ t: "p", s }));
    const share = { k, lang: en ? "en" : "ko", url, date: relDate, lines,
      tag: k === "fomc" ? (en ? "FOMC statement · vs. previous" : "FOMC 성명 · 직전 대비") : (en ? "US " : "미국 ") + L.name,
      title: k === "fomc" ? (en ? "FOMC statement: what changed" : "FOMC 성명, 이렇게 바뀌었다") : (en ? latest.title : pastKo[0] || latest.title) };
    body += `<script id="share-data" type="application/json">${JSON.stringify(share).replace(/</g, "\\u003c")}</script><script src="/share-card.js" defer></script>`;
    if (k === "fomc") {
      body += `<h2>${S.changed}</h2>`;
      if (diff && (diff.added.length || diff.removed.length)) {
        body += `<div class="diff">` + diff.added.map((s, i) => `<div class="add"><b>+ ${S.added}</b>${pair(s, addKo[i])}</div>`).join("") + diff.removed.map((s, i) => `<div class="del"><b>− ${S.removed}</b>${pair(s, delKo[i])}</div>`).join("") + `</div>`;
        body += `<p class="note">${S.prev}: <a href="${escH(diff.prevUrl)}" rel="noopener" target="_blank">${escH(diff.prevUrl.replace(/^https:\/\/www\./, ""))}</a></p>`;
      } else body += `<p class="note">${S.nochg}</p>`;
    }
    if (paras.length) body += `<h2>${noKo ? "핵심 문단 (원문)" : S.key}</h2>${noKo ? `<p class="note">지금은 번역이 되지 않아 영어 원문만 보여 드려요. 번역이 되면 한국어를 함께 실을게요.</p>` : ""}<div class="paras">` + paras.map((p, i) => pair(p, parasKo[i])).join("") + `</div>` + (en || noKo ? "" : `<p class="note">${S.tr}</p>`);
  } else body += `<p class="note">${S.none}</p>`;
  body += `<h2>${S.next}</h2><div class="card next">` + (next ? `<b>${escH(fmtWhen(next.at, en, true))}</b>${next.note && !en ? `<div class="note">${escH(next.note)}</div>` : ""}` : `<span class="note">${S.nextNone}</span>`) + `<div class="note" style="margin-top:6px"><a href="${en ? "/en/" : "/"}calendar">📅 ${en ? "Full release calendar →" : "전체 발표 일정 보기 →"}</a></div></div>`;
  body += `<a class="cta" href="${en ? "/en/" : "/"}#news">🔔 ${S.cta}</a>`;
  if (past.length > 1) body += `<h2>${S.pastH}</h2><ul class="past">` + past.map((x, i) => `<li><span>${escH(fmtWhen(x.datetime * 1000, en, false))}</span><a href="${escH(x.url)}" rel="noopener" target="_blank">${escH(en ? x.title : pastKo[i] || x.title)}</a></li>`).join("") + `</ul>`;
  body += `<h2>${S.faqH}</h2>` + L.faq.map(([q, a]) => `<details><summary>${escH(q)}</summary><p>${escH(a)}</p></details>`).join("");
  const others = Object.keys(REL_PAGES).filter((x) => x !== k).map((x) => `<a href="${en ? "/en/" : "/"}${x}">${escH((en ? REL_PAGES[x].en : REL_PAGES[x].ko).title)}</a>`).join("");
  body += `<div class="rel"><div class="rt">${S.other}</div><a href="${en ? "/en/" : "/"}calendar">📅 ${en ? "This week's US economic calendar" : "이번 주 미국 경제지표 발표 일정"}</a>${others}</div>`;
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: L.h1, description: desc, inLanguage: en ? "en" : "ko", mainEntityOfPage: url, image: base + (en ? "/og-v2-en.png" : "/og-v2.png"),
      ...(latest ? { datePublished: new Date(latest.datetime * 1000).toISOString(), dateModified: new Date(latest.datetime * 1000).toISOString(), isBasedOn: latest.url } : {}),
      author: { "@type": "Organization", name: "ASTRO IRON", url: base }, publisher: { "@type": "Organization", name: "ASTRO IRON", logo: { "@type": "ImageObject", url: base + "/icon-512.png" } } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: L.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ASTRO IRON", item: base + (en ? "/en/" : "/") }, { "@type": "ListItem", position: 2, name: L.title, item: url }] },
  ];
  return { ttl, html: relShell({ en, k, title, desc, url, ld, kw: L.kw, ogTitle: L.title, name: L.name, h1: L.h1, lead, body, disc: S.disc }) };
}

export { CAL_KIND, REL_PAGES, calendarPage, releasePage };
