// 뉴욕 증시 시계: 지금 장 상태, 다음 개장·마감, 휴장일과 오후 1시 조기 마감일.
// 계산은 이 파일에만 둔다. 쓰는 곳: 앱(만들 때 js/app-*.js 안에 들어감), 장 시간 페이지, 둘러보기, 서버(캘린더·마감 시황·배당)
// 휴장일은 거래소 규칙으로 계산한다(NYSE 공지 2026~2029년 표와 대조: node _tools/data-check.mjs --unit). 서머타임은 시간대 자료를 따른다.
// 야간 거래: 2026-12-06부터 NYSE Arca·나스닥 등이 뉴욕 21시~다음 날 4시에 연다. 다음 날이 거래일인 밤에만 열린다(금요일 밤·휴장일 전날 밤 없음).
// 국가 애도일 같은 임시 휴장은 계산할 수 없다. 공지가 나오면 SPECIAL에 적는다.
(function (g) {
  var SPECIAL = {}, DAY = 864e5, MIN = 6e4, NIGHT0 = Date.UTC(2026, 11, 7, 2), fmt, OFF = {}, offN = 0; // SPECIAL 예: "2025-01-09": { k: "holi", n: "mourn" }
  var STATE = { pre: ["프리마켓", "Pre-market"], reg: ["정규장", "Regular session"], post: ["애프터마켓", "After-hours"], night: ["야간 거래", "Overnight"], closed: ["장 마감", "Closed"] };
  var NAME = {
    ny: ["새해 첫날", "New Year's Day"], mlk: ["마틴 루터 킹 데이", "Martin Luther King Jr. Day"], pres: ["대통령의 날", "Presidents' Day"], gf: ["성금요일", "Good Friday"],
    mem: ["메모리얼 데이", "Memorial Day"], june: ["준틴스", "Juneteenth"], ind: ["독립기념일", "Independence Day"], lab: ["노동절", "Labor Day"], thx: ["추수감사절", "Thanksgiving Day"], xmas: ["크리스마스", "Christmas Day"],
    ind0: ["독립기념일 전날", "Day before Independence Day"], thx1: ["추수감사절 다음 날", "Day after Thanksgiving"], xmas0: ["크리스마스이브", "Christmas Eve"], mourn: ["국가 애도일", "National Day of Mourning"]
  };

  function ny(t) { // UTC 밀리초 → 뉴욕의 그날(D = 그 날짜의 UTC 0시)과 0시부터 지난 분
    // 시간대 계산은 느리고 화면을 그릴 때 수백 번 불림. 뉴욕과 UTC의 차이는 정각에만 바뀌므로 한 시간에 한 번만 계산해 둠
    var h = Math.floor(t / 36e5), d = OFF[h], x;
    if (d == null) {
      fmt = fmt || new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
      var o = {}; fmt.formatToParts(new Date(h * 36e5)).forEach(function (p) { o[p.type] = +p.value; });
      if (++offN > 5000) { OFF = {}; offN = 1; } // 오래 켜 둔 서버에서 끝없이 쌓이지 않게
      d = OFF[h] = Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute) - h * 36e5;
    }
    x = t + d;
    return { D: Math.floor(x / DAY) * DAY, min: Math.floor((x - Math.floor(x / DAY) * DAY) / MIN) };
  }
  function utc(D, min) { var t = D + min * MIN + 4 * 36e5; return ny(t).min === min ? t : t + 36e5; } // 뉴욕 시각 → UTC(서머타임 4시간, 겨울 5시간)
  function iso(D) { return new Date(D).toISOString().slice(0, 10); }
  function goodFriday(y) { // 부활절(그레고리력 계산식) 이틀 전
    var a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, q = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * q + 114;
    return Date.UTC(y, (n / 31 | 0) - 1, n % 31 + 1) - 2 * DAY;
  }
  // 그날의 종류: k = "" 보통 거래일 | "half" 13시 조기 마감 | "holi" 휴장 | "wknd" 주말. n = 이름 열쇠, obs = 날짜를 옮겨 쉬는 날
  function info(D) {
    var x = new Date(D), y = x.getUTCFullYear(), m = x.getUTCMonth() + 1, d = x.getUTCDate(), w = x.getUTCDay(), nth = Math.ceil(d / 7), moved;
    function holi(n, obs) { return { k: "holi", n: n, obs: !!obs }; }
    function on(a, b) { var q = new Date(Date.UTC(y, a - 1, b)).getUTCDay(), s = q === 6 ? -1 : q === 0 ? 1 : 0; moved = s; return m === a && d === b + s; } // 토요일이면 금요일, 일요일이면 월요일에 쉼
    if (SPECIAL[iso(D)]) return SPECIAL[iso(D)];
    if (w === 0 || w === 6) return { k: "wknd", n: "" };
    if (m === 1 && (d === 1 || (d === 2 && w === 1))) return holi("ny", d === 2); // 1월 1일이 토요일인 해는 쉬지 않음
    if (m === 1 && w === 1 && nth === 3) return holi("mlk");
    if (m === 2 && w === 1 && nth === 3) return holi("pres");
    if (D === goodFriday(y)) return holi("gf");
    if (m === 5 && w === 1 && d > 24) return holi("mem");
    if (on(6, 19)) return holi("june", moved);
    if (on(7, 4)) return holi("ind", moved);
    if (m === 9 && w === 1 && nth === 1) return holi("lab");
    if (m === 11 && w === 4 && nth === 4) return holi("thx");
    if (on(12, 25)) return holi("xmas", moved);
    if (m === 7 && d === 3) return { k: "half", n: "ind0" };
    if (m === 11 && w === 5 && d > 22 && d < 30) return { k: "half", n: "thx1" };
    if (m === 12 && d === 24) return { k: "half", n: "xmas0" };
    return { k: "", n: "" };
  }
  function isOpen(D) { var k = info(D).k; return k === "" || k === "half"; } // 정규장이 열리는 날
  function endOf(D) { return info(D).k === "half" ? 780 : 960; }
  function toD(s) { return typeof s === "number" ? s : Date.parse(s + "T00:00:00Z"); }

  // 지금(또는 t)의 상태. k = pre | reg | post | night | closed, to = 그 상태가 끝나는 때, open = 다음 정규장이 열리는 때
  function at(t) {
    t = t == null ? Date.now() : +t;
    var p = ny(t), D = p.D, m = p.min, f = info(D), end = endOf(D), day = isOpen(D), s = { k: "closed", day: f.k, n: f.n, obs: !!f.obs, date: iso(D), to: null }, N = D;
    if (day && m >= 240 && m < end + 240) { s.k = m < 570 ? "pre" : m < end ? "reg" : "post"; s.to = utc(D, m < 570 ? 570 : m < end ? end : end + 240); }
    else if (t >= NIGHT0 && (m < 240 ? day : m >= 1260 && isOpen(D + DAY))) { s.k = "night"; s.to = utc(m < 240 ? D : D + DAY, 240); }
    if (!(day && m < 570)) do N += DAY; while (!isOpen(N));
    s.open = utc(N, 570);
    return s;
  }
  function lastOpen(t) { // 가장 최근에 정규장이 열린 때
    var p = ny(t == null ? Date.now() : +t), D = p.D;
    if (p.min < 570) D -= DAY;
    while (!isOpen(D)) D -= DAY;
    return utc(D, 570);
  }
  function open(d) { var D = toD(d); return D === D && (typeof d === "number" || iso(D) === d) && isOpen(D); } // 없는 날짜(2026-13-45)는 거래일이 아님
  // 정규장 시세의 시각: 정규장 밖의 시각으로 적혀 오면 그 값이 정해진 마감 시각으로(조기 마감일에도 16시로 주는 곳, 전날 기준가를 다음 날 아침에 올리는 뮤추얼펀드). 개장 10분 전부터는 그날 값으로 봄
  function regT(t) {
    var p = ny(t), D = p.D, d = isOpen(D);
    if (d && p.min >= 560 && p.min <= endOf(D)) return t;
    if (!d || p.min < 560) do D -= DAY; while (!isOpen(D));
    return utc(D, endOf(D));
  }
  function closures(from, to) { // from~to(YYYY-MM-DD, 양 끝 포함)의 휴장일과 조기 마감일
    var out = [], D = toD(from), E = toD(to), f;
    for (; D <= E; D += DAY) { f = info(D); if (f.k === "holi" || f.k === "half") out.push({ d: iso(D), k: f.k, n: f.n, obs: !!f.obs, close: f.k === "half" ? utc(D, 780) : null, next: at(utc(D, 1200)).open }); }
    return out;
  }

  // 화면 문구. t = 상태 이름, u = 다음 개장·마감까지. 한국어는 한국 시간, 영어는 뉴욕 시간
  function dur(ms, en) {
    var m = Math.max(1, Math.ceil(ms / MIN)), h = m / 60 | 0, r = m % 60, d = h / 24 | 0;
    if (d > 1) return d + (en ? "d" : "일") + (h % 24 ? " " + h % 24 + (en ? "h" : "시간") : "");
    return (h ? h + (en ? "h" : "시간") : "") + (h && r ? " " : "") + (r ? r + (en ? "m" : "분") : "");
  }
  function when(t, en, long) {
    var o = { timeZone: en ? "America/New_York" : "Asia/Seoul", weekday: "short", hour: en ? "numeric" : "2-digit", minute: "2-digit", hourCycle: en ? "h12" : "h23" };
    if (long) { o.month = en ? "short" : "long"; o.day = "numeric"; }
    var x = new Intl.DateTimeFormat(en ? "en-US" : "ko-KR", o).format(new Date(t));
    return en ? x + " ET" : long ? x : x.replace(/[()]/g, "");
  }
  function nameOf(x, en) { var n = (NAME[x.n] || ["", ""])[en ? 1 : 0]; return n && x.obs ? n + (en ? " (observed)" : " 대체") : n; }
  function text(s, en, now) {
    now = now == null ? Date.now() : +now; en = en ? 1 : 0;
    var L = function (a, b) { return en ? b : a; }, t = STATE[s.k][en], n = "", u; // n: t 안의 휴장 이유(좁은 곳에서는 빼고 보임)
    if (s.k === "closed") { if (s.day === "wknd") n = L("주말 ", " for the weekend"); else if (s.day === "holi") n = L(nameOf(s) + " ", " for " + nameOf(s, 1)); if (n) t = L(n + "휴장", "Closed" + n); }
    if (s.k === "reg") u = s.day === "half" ? L("조기 마감까지 ", "Early close in ") + dur(s.to - now, en) : L("마감까지 ", "Closes in ") + dur(s.to - now, en);
    else if (s.k === "post") u = L("종료까지 ", "Ends in ") + dur(s.to - now, en);
    else if (s.k === "closed" && s.open - now > 12 * 36e5) u = L("다음 개장 ", "Opens ") + when(s.open, en);
    else u = L("개장까지 ", "Opens in ") + dur(s.open - now, en);
    return { t: t, u: u, n: n };
  }

  g.nyClock = { at: at, text: text, info: function (d) { return info(toD(d)); }, isOpen: open, regT: regT, openAt: function (d) { return utc(toD(d), 570); }, closures: closures, lastOpen: lastOpen, nameOf: nameOf, when: when, dur: dur, STATE: STATE };
})(typeof globalThis === "object" ? globalThis : window);
