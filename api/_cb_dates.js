// 미국 밖 중앙은행의 금리 결정일. 은행이 공개한 일정을 그대로 옮긴 것이고 추정한 날짜는 없음(미국 일정은 _fin_official.js가 자동으로 받아 옴)
// 해마다 할 일: 은행이 다음 해 일정을 내는 가을에 아래에 더한다. 빠지면 _tools/health.mjs가 알린다.
// 은행 달력과의 대조는 'node _tools/data-check.mjs --cal'로 직접 돌린다(은행 페이지에 아직 없는 해는 '못 봄'으로 표시)
//   at   발표 시각(현지). 은행이 시각을 공개하지 않으면 적지 않음
//   rep  보고서가 함께 나오는 달
import { zoneToMs } from "./_metrics.js";

export const CB_BANKS = {
  // 결정문 14:15: https://www.ecb.europa.eu/press/govcdec/mopo/html/index.en.html
  ecb: { name: "유럽중앙은행", tz: "Europe/Berlin", at: [14, 15], src: "https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html",
    days: { 2027: "02-04 03-18 04-29 06-10 07-22 09-09 10-28 12-16" } },
  // 결정 낮 12시: https://www.bankofengland.co.uk/monetary-policy
  boe: { name: "영란은행", tz: "Europe/London", at: [12, 0], rep: [2, 4, 7, 11], src: "https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates",
    days: { 2027: "02-04 03-18 04-29 06-17 07-29 09-16 11-04 12-16" } },
  // 이틀 회의의 둘째 날
  boj: { name: "일본은행", rep: [1, 4, 7, 10], src: "https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm",
    days: { 2027: "01-22 03-18 04-28 06-11 07-22 09-22 10-29 12-17" } },
  // 2026-10-29 한국은행 발표 '2027년 금융통화위원회 정기회의 개최 및 의사록 공개 예정일정'
  bok: { name: "한국은행", src: "https://www.bok.or.kr/portal/bbs/B0000502/view.do?nttId=11066075&menuNo=201265",
    days: { 2027: "01-14 02-25 04-09 05-27 07-15 08-26 10-15 11-25" } },
  // 매달 20일 오전 9시, 쉬는 날이면 다음 근무일. 연휴 대신 일하는 주말에는 그날 나옴(예: 2026-09-20 일요일)
  // 2027년 휴일·대체 근무일: https://www.gov.cn/zhengce/content/202611/content_7085101.htm
  lpr: { name: "중국 LPR", tz: "Asia/Shanghai", at: [9, 0], src: "https://www.chinamoney.com.cn/english/bmklpr/",
    days: { 2027: "01-20 02-22 03-22 04-20 05-20 06-21 07-20 08-20 09-20 10-20 11-22 12-20" } },
};

// 빠진 일정: 은행마다 75일 안에 다음 일정이 있어야 하고, 12월에는 다음 해 일정도 있어야 함
export function cbGaps(world, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0, 10), soon = new Date(now + 75 * 86400e3).toISOString().slice(0, 10), y = +today.slice(0, 4), out = [];
  for (const [b, k] of Object.entries(CB_BANKS)) {
    const d = (world || []).filter((e) => e.b === b && e.d >= today).map((e) => e.d);
    if (!d.some((x) => x <= soon)) out.push(k.name + " 다음 일정"); else if (today.slice(5, 7) === "12" && !d.some((x) => x.startsWith(String(y + 1)))) out.push(k.name + " " + (y + 1) + "년 일정");
  }
  return out;
}

// 지난 35일부터 정해진 끝까지. at이 없는 일정은 날짜만 있음
export function worldCalendar(now = Date.now()) {
  const from = new Date(now - 35 * 86400e3).toISOString().slice(0, 10), out = [];
  for (const [b, k] of Object.entries(CB_BANKS)) for (const [y, list] of Object.entries(k.days)) for (const md of list.split(" ")) {
    const d = y + "-" + md, [m, day] = md.split("-").map(Number); if (d < from) continue;
    out.push({ id: `${b}-${d.replace(/-/g, "")}`, b, d, ...(k.at ? { at: zoneToMs(k.tz, +y, m, day, ...k.at) } : {}), ...((k.rep || []).includes(m) ? { rep: 1 } : {}) });
  }
  return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0)));
}
