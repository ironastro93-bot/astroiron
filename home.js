/* ASTRO IRON v3 — new home screen + interactive price chart, shared by the Korean (/) and English (/en/) apps.
   Loaded after the main app script and before it boots, so it replaces renderHome and adds the chart
   to the stock overview. Data, caching and live polling still come from the main script
   (finApi, loadDashboard, pollHome, renderRank, renderMarketScore, paintPulse …). */
(function () {
  "use strict";
  var EN = !!window.EN_SITE;
  function T(ko, en) { return EN ? en : ko; }
  var LOCALE = EN ? "en-US" : "ko-KR";
  var TZ = EN ? "America/New_York" : "Asia/Seoul";
  function money(v, of) { return v == null || isNaN(v) ? "—" : "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(of == null ? v : of) < 1 ? 4 : 2 }); } // of: 변동 금액의 자리수는 주가를 따름
  function r2(v) { return +Number(v).toFixed(2) || 0; } // 화면에 보이는 등락률(−0.004는 0)
  function pct(v) { if (v == null || isNaN(v)) return "—"; v = r2(v); return (v > 0 ? "+" : "") + v.toFixed(2) + "%"; }
  function psg(v) { v = r2(v); return v > 0 ? "up" : v < 0 ? "down" : ""; } // 등락률의 색
  function sgn(v) { return v >= 0 ? "up" : "down"; }
  function e(s) { return typeof esc === "function" ? esc(s) : String(s == null ? "" : s); }
  // 날짜·시각 글. toLocale…String은 부를 때마다 서식 도구를 새로 만들어 느림(일정 80개면 휴대폰이 0.1초 멈춤) → 만든 것을 다시 씀
  var FMT = {};
  function dfmt(v, loc, o) { var d = new Date(v), k = loc + JSON.stringify(o); return isNaN(d) ? "Invalid Date" : (FMT[k] || (FMT[k] = new Intl.DateTimeFormat(loc, o))).format(d); }

  /* ---------- logo with letter fallback ---------- */
  // role="button"/"link"를 준 div도 키보드(Enter·Space)로 눌리게
  document.addEventListener("keydown", function (ev) {
    var t = ev.target; if ((ev.key !== "Enter" && ev.key !== " ") || !t || !t.matches || !t.matches("div[role=button][onclick],div[role=link][onclick]") || t.hasAttribute("onkeydown")) return;
    ev.preventDefault(); t.click();
  });
  // 탭 묶음에서는 방향키·Home·End로 옆 탭으로 옮겨 감(누르는 것은 Enter·Space). 종목 화면의 탭은 app.js가 방향키로 바로 바꿈
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Tab") document.documentElement.classList.add("kb"); // 키보드로 다니면 화면 밖 구역도 미리 그려 초점이 제자리에 멈추게
    if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; // Alt+←(뒤로 가기) 같은 브라우저 단축키
    var t = ev.target, box = t && t.closest && t.closest("[role=tablist]"), d = { ArrowRight: 1, ArrowLeft: -1, Home: "a", End: "z" }[ev.key];
    if (!d || !box || t.getAttribute("role") !== "tab" || box.classList.contains("sd-tabs")) return;
    var L = [].filter.call(box.querySelectorAll("[role=tab]"), function (x) { return x.offsetWidth; }), i = L.indexOf(t); if (i < 0) return;
    ev.preventDefault(); ev.stopPropagation(); L[d === "a" ? 0 : d === "z" ? L.length - 1 : (i + d + L.length) % L.length].focus();
  }, true);
  function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function logo(sym, size) {
    sym = String(sym || "?").toUpperCase(); size = size || 36;
    return '<span class="lg" style="width:' + size + "px;height:" + size + "px;background:hsl(" + hue(sym) + ',45%,33%)"><b>' + e(sym.charAt(0)) +
      '</b><img src="https://financialmodelingprep.com/image-stock/' + encodeURIComponent(sym) + '.png" alt="" loading="lazy" decoding="async" onload="this.parentNode.classList.add(\'ok\')" onerror="this.remove()"></span>';
  }
  window.aiLogo = logo;

  /* ---------- price series for the chart ---------- */
  var PER = [["1D", T("1일", "1D")], ["1W", T("1주", "1W")], ["1M", T("1개월", "1M")], ["3M", T("3개월", "3M")], ["1Y", T("1년", "1Y")], ["5Y", T("5년", "5Y")]];
  var PER_NAME = { "1D": T("오늘", "Today"), "1W": T("1주", "Past week"), "1M": T("1개월", "Past month"), "3M": T("3개월", "Past 3 months"), "1Y": T("1년", "Past year"), "5Y": T("5년", "Past 5 years") };
  var RES = { "1D": "5m", "1W": "1h", "1M": "1d", "3M": "1d", "1Y": "1d", "5Y": "1w" };
  var memo = {}, inflight = {};
  function tod(s) { var m = String(s).match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : -1; }
  var labFmt = null; // 점마다 새로 만들면 느려서 하나를 재사용
  function label(s) {
    s = String(s || "");
    var m = s.match(/^(\d{1,2}):(\d{2})$/);
    if (m) { // intraday labels are UTC
      var d = new Date(); d.setUTCHours(+m[1], +m[2], 0, 0);
      labFmt = labFmt || new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, hour: "numeric", minute: "2-digit" });
      return labFmt.format(d) + (EN ? " ET" : "");
    }
    return s.replace(/(\d+)시$/, "$1:00");
  }
  function series(sym, per) {
    var key = sym + "|" + per, m = memo[key];
    if (m && Date.now() - m.t < 60000) return Promise.resolve(m.d);
    if (inflight[key]) return inflight[key]; // 같은 차트를 동시에 두 번 요청하지 않게
    var p = finApi("candle", { symbol: sym, resolution: RES[per] }).then(function (r) {
      var c = (r && r.candles) || [];
      if (per === "1D") { var st = 0; for (var i = 1; i < c.length; i++) if (tod(c[i].d) < tod(c[i - 1].d)) st = i; c = c.slice(st); }
      else if (per === "1W") c = c.slice(-35); else if (per === "1M") c = c.slice(-22); else if (per === "3M") c = c.slice(-63);
      var d = c.filter(function (x) { return x && x.c != null; }).map(function (x) { return { l: label(x.d), v: +x.c }; });
      memo[key] = { t: Date.now(), d: d }; return d;
    });
    inflight[key] = p;
    p.then(function () { delete inflight[key]; }, function () { delete inflight[key]; });
    return p;
  }

  /* ---------- interactive area chart ---------- */
  function draw(plot, d, base, onHover) {
    if (!d || d.length < 2) { plot.innerHTML = '<div class="hc-empty">' + T("차트 데이터가 없어요", "No chart data yet") + "</div>"; return; }
    var W = 600, H = 200, P = 10, vals = d.map(function (p) { return p.v; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (base != null) { mn = Math.min(mn, base); mx = Math.max(mx, base); }
    var pad = (mx - mn) * 0.08 || mx * 0.01 || 1; mn -= pad; mx += pad;
    function X(i) { return i / (d.length - 1) * W; }
    function Y(v) { return P + (1 - (v - mn) / (mx - mn)) * (H - 2 * P); }
    var ref = base != null ? base : d[0].v, up = d[d.length - 1].v >= ref, col = up ? "var(--up)" : "var(--down)";
    var line = d.map(function (p, i) { return X(i).toFixed(1) + "," + Y(p.v).toFixed(1); }).join(" ");
    var gid = "hg" + Math.random().toString(36).slice(2, 8);
    plot.innerHTML = '<svg class="hc-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + col + ';stop-opacity:.26"/><stop offset="1" style="stop-color:' + col + ';stop-opacity:0"/></linearGradient></defs>' +
      (base != null ? '<line class="hc-base" x1="0" x2="' + W + '" y1="' + Y(base).toFixed(1) + '" y2="' + Y(base).toFixed(1) + '"/>' : "") +
      '<polygon points="0,' + H + " " + line + " " + W + "," + H + '" style="fill:url(#' + gid + ')"/><polyline class="hc-line" points="' + line + '" style="stroke:' + col + '"/></svg>' +
      '<div class="hc-x"></div><div class="hc-dot" style="background:' + col + '"></div><div class="hc-tip"></div><div class="hc-end" style="background:' + col + ";left:100%;top:" + (Y(d[d.length - 1].v) / H * 100).toFixed(2) + '%"></div>';
    var x = plot.querySelector(".hc-x"), dot = plot.querySelector(".hc-dot"), tip = plot.querySelector(".hc-tip");
    function at(ev) {
      var r = plot.getBoundingClientRect(), f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      var i = Math.round(f * (d.length - 1)), xp = i / (d.length - 1) * 100, yp = Y(d[i].v) / H * 100;
      x.style.left = dot.style.left = xp + "%"; dot.style.top = yp + "%";
      tip.textContent = d[i].l; tip.style.left = Math.max(8, Math.min(92, xp)) + "%";
      plot.classList.add("hov"); if (onHover) onHover(d[i]);
    }
    plot.onpointermove = at; plot.onpointerdown = at;
    plot.onpointerleave = plot.onpointercancel = function () { plot.classList.remove("hov"); if (onHover) onHover(null); };
  }

  /* mountChart(id, sym, {name, live, prev, compact}) — header (price/change follow the cursor), plot, period pills */
  var perOf = {};
  // 1일 차트의 값이 언제 것인지: 정규장 중이면 '오늘', 아니면 마지막 정규장의 날짜
  function dayLab() { var a = typeof pxAt === "function" ? pxAt() : null; return !a || a.live ? PER_NAME["1D"] : a.txt; }
  function mountChart(id, sym, o) {
    var box = document.getElementById(id); if (!box) return;
    o = o || {}; var per = perOf[id + sym] || perOf[id] || "1D";
    box.dataset.sym = sym;
    box.innerHTML = (o.compact ? "" : '<div class="hc-head"><div class="hc-name">' + e(o.name || sym) + (o.tag ? ' <span class="hc-sym">' + e(o.tag) + "</span>" : "") + '</div><div class="hc-px num" data-r="px">' + money(o.live) + '</div><div class="hc-ch" data-r="ch"></div></div>') +
      '<div class="hc-plot" data-r="plot"><div class="skel" style="height:100%"></div></div>' +
      '<div class="hc-pers" role="tablist">' + PER.map(function (p) { return '<button type="button" role="tab" aria-selected="' + (p[0] === per) + '" class="hc-per' + (p[0] === per ? " on" : "") + '" data-p="' + p[0] + '">' + p[1] + "</button>"; }).join("") + "</div>";
    box.querySelectorAll(".hc-per").forEach(function (b) { b.onclick = function () { perOf[id + sym] = perOf[id] = b.dataset.p; mountChart(id, sym, o); }; });
    var px = box.querySelector('[data-r="px"]'), ch = box.querySelector('[data-r="ch"]'), plot = box.querySelector('[data-r="plot"]');
    box._state = { per: per, o: o };
    series(sym, per).then(function (d) {
      if (box.dataset.sym !== sym || !document.body.contains(plot)) return;
      var base = per === "1D" ? (o.prev != null ? o.prev : (d[0] && d[0].v)) : (d[0] && d[0].v);
      var last = (per === "1D" && o.live != null) ? o.live : (d.length ? d[d.length - 1].v : o.live);
      box._state.base = base;
      function head(v, lab) {
        if (!px || v == null || base == null) return;
        var diff = v - base, p = base ? diff / base * 100 : 0;
        px.textContent = money(v);
        ch.className = "hc-ch " + sgn(diff);
        ch.innerHTML = (diff >= 0 ? "▲ " : "▼ ") + money(Math.abs(diff), v) + " (" + pct(p) + ') <span class="hc-per-l">' + e(lab || (per === "1D" ? dayLab() : PER_NAME[per])) + "</span>";
      }
      box._head = head;
      head(last);
      draw(plot, d, per === "1D" ? base : null, function (pt) { if (pt) head(pt.v, pt.l); else head(box._live != null && per === "1D" ? box._live : last); });
      if (o.compact) plot.querySelector(".hc-tip") && (plot.onpointermove = (function (prev) { return function (ev) { prev(ev); var t = plot.querySelector(".hc-tip"); var i = Math.round(Math.max(0, Math.min(1, (ev.clientX - plot.getBoundingClientRect().left) / plot.getBoundingClientRect().width)) * (d.length - 1)); t.textContent = d[i].l + " · " + money(d[i].v); }; })(plot.onpointermove));
    }).catch(function () {
      if (box.dataset.sym !== sym || !document.body.contains(plot)) return;
      plot.innerHTML = '<div class="hc-empty" data-fail>' + T("차트를 불러오지 못했어요.", "Couldn't load the chart.") + ' <button type="button" class="btn-g">' + T("다시 시도", "Try again") + "</button></div>";
      plot.querySelector("button").onclick = function () { mountChart(id, sym, o); };
    });
  }
  window.mountChart = mountChart;

  /* ---------- home: index selector (replaces paintIdxBoard) ---------- */
  var IDX = [["SPY", "S&P 500"], ["QQQ", T("나스닥 100", "Nasdaq 100")], ["DIA", T("다우존스", "Dow Jones")], ["IWM", T("러셀 2000", "Russell 2000")]];
  function heroSym() { return window._heroSym || "SPY"; }
  function idxName(s) { for (var i = 0; i < IDX.length; i++) if (IDX[i][0] === s) return IDX[i][1]; return s; }
  function findIdx(s) { var c = window._collected, a = (c && c.indices) || []; for (var i = 0; i < a.length; i++) if (a[i].symbol === s) return a[i]; return null; }
  function mountHero() {
    var s = heroSym(), q = findIdx(s);
    mountChart("homeHero", s, { name: idxName(s), tag: s, live: q && q.price, prev: q && q.price != null && q.changePercent != null ? q.price / (1 + q.changePercent / 100) : null });
  }
  window.heroSet = function (s) { window._heroSym = s; document.querySelectorAll("#idxBoard .idxc").forEach(function (c) { c.classList.toggle("sel", c.dataset.sym === s); c.setAttribute("aria-pressed", c.dataset.sym === s); }); mountHero(); };
  window.paintIdxBoard = function (idx) {
    var el = document.getElementById("idxBoard"); if (!el || !idx || !idx.length) return;
    var list = IDX.map(function (p) { for (var i = 0; i < idx.length; i++) if (idx[i].symbol === p[0]) return idx[i]; return null; }).filter(Boolean);
    if (!list.length) return;
    if (!el.dataset.ready) {
      el.innerHTML = list.map(function (x) {
        return '<button type="button" class="qcell idxc' + (x.symbol === heroSym() ? " sel" : "") + '" aria-pressed="' + (x.symbol === heroSym()) + '" data-sym="' + e(x.symbol) + '" onclick="heroSet(\'' + e(x.symbol) + '\')"><span class="idx-n">' + e(idxName(x.symbol)) + '</span><span class="qp"></span><span class="qc"></span><span class="idx-sp"></span></button>';
      }).join("");
      el.dataset.ready = "1";
    }
    list.forEach(function (x) {
      var c = el.querySelector('.idxc[data-sym="' + x.symbol + '"]'); if (!c) return;
      var has = x.changePercent != null, up = has && x.changePercent >= 0;
      c.querySelector(".qp").textContent = money(x.price);
      var q = c.querySelector(".qc"); q.textContent = has ? pct(x.changePercent) : "—"; q.className = "qc " + (has ? psg(x.changePercent) : "");
      c.querySelector(".idx-sp").innerHTML = typeof idxSpark === "function" ? idxSpark(x.spark, !has || up) : "";
    });
    // keep the hero header live (1D view, not while the user is scrubbing)
    var hb = document.getElementById("homeHero"), hq = findIdx(heroSym());
    if (hb && hq && hq.price != null) {
      // 개장하면 기준이 어제 종가로 바뀜(배당락·분할 때도) → 1일 차트를 새 기준으로 다시 그리고, 다른 기간이면 기준만 바꿔 둠
      var o = hb._state && hb._state.o, np = hq.changePercent != null ? hq.price / (1 + hq.changePercent / 100) : null;
      var moved = o && np != null && hb.dataset.sym === heroSym() && (o.prev == null || Math.abs(np / o.prev - 1) > 0.0005);
      if (moved && hb._state.per !== "1D") { o.prev = np; o.live = hq.price; moved = false; }
      if (!hb.dataset.sym || moved) mountHero();
      else if (hb._state && hb._state.per === "1D" && hb._head) { hb._live = hq.price; var plot = hb.querySelector(".hc-plot"); if (!plot || !plot.classList.contains("hov")) hb._head(hq.price); }
    }
  };

  /* ---------- market mood gauge (wraps renderMarketScore) ---------- */
  var _rms = window.renderMarketScore;
  if (_rms) window.renderMarketScore = function (c) {
    _rms(c);
    var sc = document.getElementById("mktScore"), nd = document.getElementById("hNeedle");
    if (sc && nd) { var v = parseFloat(sc.textContent); if (!isNaN(v)) { nd.style.transform = "rotate(" + (v / 100 * 180 - 90) + "deg)"; var g = document.getElementById("hGaugeV"); if (g) g.textContent = v; } }
    paintBreadth(c);
  };
  // 상승·보합·하락 종목 수 (숫자와 막대). 기준이 되는 종목 범위와 날짜를 함께 적음
  function brRow(name, o) {
    var w = function (k) { return (o[k] / o.n * 100).toFixed(2) + "%"; }, n = function (k) { return Number(o[k]).toLocaleString("en-US"); };
    return '<div class="br-r"><div class="br-h"><span>' + name + '</span><b class="num">' + T("상승 ", "") + Math.round(o.up / o.n * 100) + "%" + T("", " up") + "</b></div>" +
      '<div class="br-bar" aria-hidden="true"><i class="u" style="width:' + w("up") + '"></i><i class="f" style="width:' + w("flat") + '"></i><i class="d" style="width:' + w("down") + '"></i></div>' +
      '<div class="br-n num"><span class="up">' + T("상승 ", "Up ") + n("up") + "</span><span>" + T("보합 ", "Flat ") + n("flat") + '</span><span class="down">' + T("하락 ", "Down ") + n("down") + "</span></div></div>";
  }
  function paintBreadth(c) {
    var el = document.getElementById("hBreadth"), src = document.getElementById("hBrSrc"), b = mktBase(c); if (!el || !b) return;
    el.innerHTML = b.all ? brRow(T("시총 20억 달러 이상", "Market cap $2B+"), b) + brRow(T("대형주 (100억 달러 이상)", "Large caps ($10B+)"), b.large) : brRow(T("주요 대형주 " + b.n + "개", b.n + " major large caps"), b);
    if (src) src.innerHTML = b.all ? "<span>" + T("NYSE·나스닥·아메리칸 상장", "NYSE, Nasdaq, NYSE American") + "</span><span>" + SRC_Y + "</span><span>" + mdOf(b.day) + T(" 거래 기준", " session") + "</span>" + (pxAt().live ? "<span data-delay>" + delayTxt() + "</span>" : "")
      : "<span>" + T("전체 집계를 못 받아 일부 종목만 셈", "Full count unavailable; partial list") + "</span><span>" + SRC_Y + "</span>";
  }
  function gauge() {
    var segs = ["var(--down)", "color-mix(in srgb,var(--down) 55%,var(--hold))", "var(--hold)", "color-mix(in srgb,var(--up) 55%,var(--hold))", "var(--up)"];
    var arcs = segs.map(function (c, i) {
      var a0 = Math.PI * (1 - i / 5) - 0.02, a1 = Math.PI * (1 - (i + 1) / 5) + 0.02, r = 80;
      var x0 = 100 + r * Math.cos(a0), y0 = 100 - r * Math.sin(a0), x1 = 100 + r * Math.cos(a1), y1 = 100 - r * Math.sin(a1);
      return '<path d="M' + x0.toFixed(1) + " " + y0.toFixed(1) + " A" + r + " " + r + " 0 0 1 " + x1.toFixed(1) + " " + y1.toFixed(1) + '" style="stroke:' + c + '" class="g-arc"/>';
    }).join("");
    return '<div class="gauge"><svg viewBox="0 0 200 112" aria-hidden="true">' + arcs + '<g id="hNeedle" class="g-needle"><line x1="100" y1="100" x2="100" y2="34"/><circle cx="100" cy="100" r="7"/></g></svg><div class="g-val num" id="hGaugeV">–</div></div>';
  }

  /* ---------- 받지 못한 칸: 이유와 '다시 시도'. 서버가 돌아오면 다음 갱신 때 저절로 채움 ---------- */
  function failBox(t) { return '<div class="h-empty" data-fail>' + t + ' <button type="button" class="btn-g" onclick="homeRetry()">' + T("다시 시도", "Try again") + "</button></div>"; }
  window.homeRetry = function () {
    if (state.view !== "home") return;
    var n = window._rankShow, rk;
    loadDashboard(1); // 받아 둔 자료는 그대로 쓰고 빠진 것만 다시 요청
    if (n > 6 && (rk = cGet("dash_rank"))) { window._rankShow = n; renderRank(rk.ranking); }
    if (document.querySelector("#hNews [data-fail]")) loadHomeNews();
    if (document.querySelector("#homeHero [data-fail]")) mountHero();
    if (window._relFail && window.relRetry) relRetry();
  };
  // 저절로 다시 받기: 다음 시세 갱신 때 바로, 그 뒤로는 1분부터 간격을 두 배씩 16분까지
  window.homeHeal = function () {
    if (!document.querySelector("#app [data-fail]")) { window._healN = 0; return; }
    var now = Date.now(), n = window._healN || 0; if (n && now < window._healAt) return;
    window._healN = Math.min(n + 1, 5); window._healAt = now + 60000 * Math.pow(2, window._healN - 1); homeRetry();
  };

  /* ---------- movers & sectors (wrap renderHeat) ---------- */
  function spark(v, up) { if (!v || v.length < 2) return ""; var W = 80, H = 28, mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), rg = mx - mn || 1; return '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + v.map(function (x, i) { return (i / (v.length - 1) * W).toFixed(1) + "," + (2 + (1 - (x - mn) / rg) * (H - 4)).toFixed(1); }).join(" ") + '" style="fill:none;stroke:' + (up ? "var(--up)" : "var(--down)") + ';stroke-width:1.6;vector-effect:non-scaling-stroke"/></svg>'; }
  window.mvTab = function (t) { window._mvTab = t; document.querySelectorAll(".mv-tab").forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); b.setAttribute("aria-selected", b.dataset.t === t); }); paintMovers(); };
  function paintMovers(items) {
    if (items) window._movers = items;
    var el = document.getElementById("hMovers"), all = (window._movers || []).filter(function (x) { return x && x.changePercent != null; });
    if (!el) return;
    if (!all.length) { el.innerHTML = failBox(T("데이터를 불러오지 못했어요.", "Couldn't load data.")); return; }
    var up = (window._mvTab || "up") === "up";
    var list = all.slice().sort(function (a, b) { return up ? b.changePercent - a.changePercent : a.changePercent - b.changePercent; }).slice(0, 8);
    el.innerHTML = list.map(function (x) {
      return '<button type="button" class="mv" onclick="loadStock(\'' + e(x.symbol) + '\')">' + logo(x.symbol, 34) + '<span class="mv-sym">' + e(x.symbol) + '</span><span class="mv-nm">' + e(x.name) + '</span><span class="mv-sp">' + spark(x.spark, x.changePercent >= 0) + '</span><span class="mv-px num">' + money(x.price) + '</span><span class="chg ' + sgn(x.changePercent) + '">' + pct(x.changePercent) + "</span></button>";
    }).join("");
  }
  function paintSectors(items) {
    var el = document.getElementById("dashSectors"); if (!el) return;
    var a = (items || []).filter(function (x) { return x; }).sort(function (p, q) { return (q.changePercent || 0) - (p.changePercent || 0); });
    if (!a.length) { el.innerHTML = failBox(T("데이터를 불러오지 못했어요.", "Couldn't load data.")); return; }
    el.innerHTML = '<div class="sec-grid">' + a.map(function (x) {
      var p = x.changePercent, has = p != null, k = has ? Math.min(1, Math.abs(p) / 3) : 0, pc = Math.round(k * 70 + 10);
      var bg = has ? "color-mix(in srgb," + (p >= 0 ? "var(--up)" : "var(--down)") + " " + pc + "%,var(--card))" : "var(--soft)";
      return '<button type="button" class="sec" style="background:' + bg + (k > 0.55 ? ";color:#fff" : "") + '" onclick="loadStock(\'' + e(x.symbol) + '\')"><span class="sec-n">' + e(x.name) + '</span><span class="sec-p num">' + (has ? pct(p) : "—") + '</span><span class="sec-s">' + e(x.symbol) + "</span></button>";
    }).join("") + "</div>";
  }
  var _rh = window.renderHeat;
  window.renderHeat = function (id, items) {
    if (id === "dashMovers") { paintMovers(items); paintStory(); return stampAll(); }
    if (id === "dashSectors") { paintSectors(items); return stampAll(); }
    return _rh && _rh(id, items);
  };

  /* ---------- trending list rows (replaces rankRow) ---------- */
  window.rankRow = function (x, i) {
    var has = x.changePercent != null;
    var vol = typeof volFmt === "function" ? volFmt(x.volume) : "";
    return '<button type="button" class="rk-row" onclick="loadStock(\'' + e(x.symbol) + '\')"><span class="rk-n num">' + (i + 1) + "</span>" + logo(x.symbol, 36) + '<span class="rk-id"><span class="rk-sym">' + e(x.symbol) + '</span><span class="rk-nm">' + e(x.name) + '</span></span><span class="rk-r"><span class="rk-px num">' + money(x.price) + '</span><span class="chg ' + (has ? psg(x.changePercent) : "") + '">' + (has ? pct(x.changePercent) : "—") + '</span></span><span class="rk-vol">' + T("거래량 ", "Vol ") + e(vol) + "</span></button>";
  };

  /* ---------- home news ---------- */
  function rel(t) { return typeof relTime === "function" ? relTime(t) : ""; }
  function pic(x) { return typeof newsPhoto === "function" ? newsPhoto(x) : x.image || ""; }
  function loadHomeNews() {
    var el = document.getElementById("hNews"); if (!el) return;
    var c = typeof cGet === "function" ? cGet("h_news") : null;
    (c ? Promise.resolve(c) : finApi("market_news")).then(function (r) {
      var n = ((r && r.news) || []).filter(function (x) { return x && x.title && x.url; }).slice(0, 5);
      if (typeof cSet === "function" && !c && n.length) cSet("h_news", r);
      if (!document.getElementById("hNews")) return;
      if (!n.length) { el.innerHTML = failBox(T("뉴스를 불러오지 못했어요.", "Couldn't load news.")); return; }
      var top = n[0];
      el.innerHTML = '<a class="nw-top" href="' + e(top.url) + '" target="_blank" rel="noreferrer">' + (pic(top) ? '<img src="' + e(pic(top)) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : "") + '<span class="nw-meta">' + e(top.source || "") + " · " + rel(top.datetime) + '</span><span class="nw-t">' + e(top.title) + "</span></a>" +
        n.slice(1).map(function (x) { return '<a class="nw-row" href="' + e(x.url) + '" target="_blank" rel="noreferrer"><span class="nw-txt"><span class="nw-t2">' + e(x.title) + '</span><span class="nw-meta">' + e(x.source || "") + " · " + rel(x.datetime) + "</span></span>" + (pic(x) ? '<img src="' + e(pic(x)) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : typeof newsMark === "function" ? newsMark(x, 40) : "") + "</a>"; }).join("");
      stampAll();
    }).catch(function () { el.innerHTML = failBox(T("뉴스를 불러오지 못했어요.", "Couldn't load news.")); });
  }

  /* ---------- 출처 · 지연 · 기준 시각 (every home card) ---------- */
  var SRC_Y = "Yahoo Finance";
  function cRaw(k) { try { return JSON.parse(localStorage.getItem((EN ? "en_c_" : "c_") + k) || "null"); } catch (x) { return null; } }
  function cData(k) { var o = cRaw(k); return o ? o.d : null; }
  function hhmm(t) { return dfmt(t, LOCALE, { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }) + (EN ? " ET" : ""); }
  function mdOf(s) { var m = String(s || "").match(/^\d{4}-(\d{2})-(\d{2})$/); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  // 정규장이 아니면 Yahoo 시세는 직전 정규장 종가 → '지연' 대신 '종가 기준'. a = 카드가 받은 값의 기준(없으면 지금)
  function delayTxt(a) { a = a || pxAt(); return a.live ? T("최대 15분 지연", "Up to 15 min delayed") : a.txt; }
  function stamp(parts, key) {
    return '<div class="h-src">' + parts.map(function (p) { return p === "@delay" ? "<span data-delay>" + delayTxt() + "</span>" : "<span>" + p + "</span>"; }).join("") +
      (key ? '<span class="h-asof" data-asof="' + key + '" hidden></span>' : "") + "</div>";
  }
  function stampAll() {
    document.querySelectorAll("[data-asof]").forEach(function (el) {
      var k = el.getAttribute("data-asof"), txt = "", dl = el.parentNode.querySelector("[data-delay]"), o, a, d;
      if (k === "fred") { // FRED는 일별 관측치 → 관측 날짜로 표시
        var ds = [];
        ["dash_tr"].forEach(function (kk) { var d = cData(kk); ((d && d.items) || []).forEach(function (it) { if (it && it.date && it.latest != null) ds.push(it.date); }); });
        if (ds.length) { ds.sort(); var a = mdOf(ds[0]), b = mdOf(ds[ds.length - 1]), r = a === b ? b : a + "~" + b; txt = EN ? "as of " + r : r + " 기준"; }
      } else {
        if (k === "watch") a = pxAtAll((getList("watchlist") || []).slice(0, 8).map(function (w) { return cData("hq_" + w.ticker); }));
        else { o = cRaw(k); a = o && o.t ? pxAt(o.t, o.t) : null; }
        if (dl && a && a.txt) { d = delayTxt(a); if (dl.textContent !== d) dl.textContent = d; txt = a.live ? a.txt : ""; } // 카드마다 값을 받은 때로 판단. 종가는 날짜만 적음
        else if (o && o.t && !dl) txt = asOf(o.t);
      }
      if (el.textContent !== txt) el.textContent = txt;
      el.hidden = !txt;
    });
  }
  window.stampAll = stampAll; // 앱의 pollCards가 카드를 다시 받은 뒤 부름

  /* ---------- 상단 시세 띠 (지수·금리·달러·환율·원자재·코인) ---------- */
  function grp(name, ck, field) { var c = window._collected; if (c && c[name] != null) return c[name]; var d = cData(ck); return d ? d[field] : null; }
  function pick(arr, re) { arr = arr || []; for (var i = 0; i < arr.length; i++) { var x = arr[i]; if (x && re.test(String(x.id || x.symbol || "") + " " + String(x.name || ""))) return x; } return null; }
  function tapeItems() {
    var out = [], idx = grp("indices", "dash_idx", "indices");
    IDX.forEach(function (p) { var q = pick(idx, new RegExp("^" + p[0] + "\\b")); if (q && q.price != null) out.push({ k: p[0], n: p[1], tag: p[0], v: money(q.price), c: q.changePercent, hero: 1 }); });
    var tr = grp("treasury", "dash_tr", "items");
    [["US10Y", /^DGS10\b/, T("미 10년물", "US 10Y")], ["US2Y", /^DGS2\b/, T("미 2년물", "US 2Y")]].forEach(function (p) {
      var q = pick(tr, p[1]); if (q && q.latest != null) out.push({ k: p[0], n: p[2], v: Number(q.latest).toFixed(2) + "%", bp: q.change != null ? Math.round(q.change * 100) : null });
    });
    var dx = pick(grp("dollar", "dash_fxg", "items"), /^DX-Y/);
    if (dx && dx.latest != null) out.push({ k: "USD", n: T("달러지수", "Dollar index"), v: Number(dx.latest).toFixed(2), c: dx.changePercent });
    var krw = grp("usdkrw", "dash_fx", "usdkrw"), fx = cData("dash_fx");
    if (krw != null) out.push({ k: "KRW", n: T("원/달러", "USD/KRW"), v: "₩" + Number(krw).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), c: fx && fx.usdkrwChg != null ? fx.usdkrwChg : null });
    var com = grp("commodity", "dash_com", "items");
    [["GOLD", /^GC=F|^GOLD/, T("금", "Gold")], ["WTI", /^CL=F/, T("WTI 유가", "WTI crude")]].forEach(function (p) { var q = pick(com, p[1]); if (q && q.latest != null) out.push({ k: p[0], n: p[2], v: money(q.latest), c: q.changePercent }); });
    var cr = grp("crypto", "dash_crypto", "crypto");
    [["BTC", /BTC|비트/i, T("비트코인", "Bitcoin")], ["ETH", /ETH|이더/i, T("이더리움", "Ethereum")]].forEach(function (p) { var q = pick(cr, p[1]); if (q && q.price != null) out.push({ k: p[0], n: p[2], v: money(q.price), c: q.changePercent }); });
    return out;
  }
  /* ---------- 자산군 묶음: 금리 / 환율 / 원자재 / 변동성·코인 ---------- */
  function atOf(rows) { var t = 0; rows.forEach(function (r) { if (r.at && r.at > t) t = r.at; }); if (!t) return ""; var d = new Date(t), o = { timeZone: TZ }; return d.toLocaleDateString("en-US", Object.assign({ month: "numeric", day: "numeric" }, o)) + " " + hhmm(t); }
  // 묶음에서 가장 새 시각보다 한 시간 넘게 뒤처진 줄은 그 줄의 시각을 따로 적음(원/달러는 가끔 몇 시간씩 멈춤)
  function lateOf(rows) { var m = Math.max.apply(null, rows.map(function (r) { return r.at || 0; })); return rows.filter(function (r) { return r.at && m - r.at > 36e5; }).map(function (r) { return " · " + r.n.replace(/ ?\(.*/, "") + " " + atOf([r]); }).join(""); }
  function assetGroups() {
    var tr = grp("treasury", "dash_tr", "items"), fx = grp("dollar", "dash_fxg", "items"), com = grp("commodity", "dash_com", "items"), vol = grp("vol", "dash_vol", "items"), cr = grp("crypto", "dash_crypto", "crypto");
    var num = function (v, d) { return Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); };
    var row = function (arr, re, name, f) { var q = pick(arr, re); return q && q.latest != null ? { k: String(q.id), n: name, v: f(q.latest), c: q.changePercent, sp: q.spark, at: q.at, date: q.date, raw: q.latest } : null; };
    var usd = function (v) { return "$" + num(v, 2); }, ok = function (a) { return a.filter(Boolean); };
    var rate = function (re, name) { var r = row(tr, re, name, function (v) { return num(v, 2) + "%"; }), q = pick(tr, re); if (r) { r.c = null; r.bp = q.change != null ? Math.round(q.change * 100) : null; } return r; };
    var r2 = rate(/^DGS2\b/, T("미 국채 2년", "US 2-year")), r10 = rate(/^DGS10\b/, T("미 국채 10년", "US 10-year")), r30 = rate(/^DGS30\b/, T("미 국채 30년", "US 30-year")), rates = ok([r2, r10, r30]);
    if (r2 && r10 && r2.date === r10.date) { var sp = Math.round((r10.raw - r2.raw) * 100); rates.push({ k: "SPREAD", n: T("10년 − 2년 차이", "10Y − 2Y spread"), v: (sp > 0 ? "+" : "") + sp + "bp", bp: r10.bp != null && r2.bp != null ? r10.bp - r2.bp : null }); }
    var fxs = ok([row(fx, /^KRW/, T("원/달러", "USD/KRW"), function (v) { return "₩" + num(v, 1); }), row(fx, /^DX-Y/, T("달러지수(DXY)", "Dollar index (DXY)"), function (v) { return num(v, 2); }), row(fx, /^EURUSD/, T("유로/달러", "EUR/USD"), function (v) { return num(v, 4); }), row(fx, /^JPY/, T("엔/달러", "USD/JPY"), function (v) { return "¥" + num(v, 2); })]);
    var coms = ok([row(com, /^CL=F/, T("WTI 유가 (배럴)", "WTI crude (bbl)"), usd), row(com, /^GC=F/, T("금 (온스)", "Gold (oz)"), usd), row(com, /^SI=F/, T("은 (온스)", "Silver (oz)"), usd), row(com, /^NG=F/, T("천연가스 (MMBtu)", "Natural gas (MMBtu)"), usd)]);
    var coin = function (re, name) { var q = pick(cr, re); return q && q.price != null ? { k: q.symbol, n: name, v: money(q.price), c: q.changePercent, sp: q.spark } : null; };
    var risk = ok([row(vol, /^\^VIX/, T("변동성 지수(VIX)", "Volatility (VIX)"), function (v) { return num(v, 2); }), coin(/BTC/, T("비트코인", "Bitcoin")), coin(/ETH/, T("이더리움", "Ethereum")), coin(/SOL/, T("솔라나", "Solana"))]);
    var ds = rates.map(function (r) { return r.date; }).filter(Boolean).sort(), day = ds.length ? mdOf(ds[ds.length - 1]) : "";
    return [
      { id: "rates", t: T("금리", "Rates"), rows: rates, src: T("연준 FRED", "Fed (FRED)") + (day ? " · " + T(day + " 마감", day + " close") : "") },
      { id: "fx", t: T("환율", "Currencies"), rows: fxs, src: SRC_Y + (atOf(fxs) ? " · " + atOf(fxs) : "") + lateOf(fxs) },
      { id: "com", t: T("원자재 선물", "Commodity futures"), rows: coms, src: SRC_Y + (atOf(coms) ? " · " + atOf(coms) : "") + lateOf(coms) },
      { id: "risk", t: T("변동성 · 코인", "Volatility & crypto"), rows: risk, src: SRC_Y + (atOf(risk) ? " · VIX " + atOf(risk) : "") }
    ];
  }
  window.paintAssets = function () {
    var el = document.getElementById("dashAssets"); if (!el) return;
    var gs = assetGroups(), late = Date.now() - (window._astT || 0) > 12000; // 12초가 지나도 비어 있으면 실패로 안내
    if (!gs.some(function (g) { return g.rows.length; }) && !late) return;
    var h = gs.map(function (g) {
      return '<section class="ast-g" data-g="' + g.id + '"><h3>' + g.t + "</h3>" + (g.rows.length ? g.rows.map(function (r) {
        var ch = tapeChg(r);
        return '<div class="ast-r"><span class="ast-n">' + e(r.n) + '</span><span class="ast-s">' + (r.sp && r.sp.length ? spark(r.sp, r.sp[r.sp.length - 1] >= r.sp[0]) : "") + '</span><span class="ast-v num">' + e(r.v) + '</span><span class="ast-c num ' + ch.cls + '">' + (ch.t || "—") + "</span></div>";
      }).join("") + '<p class="ast-src">' + e(g.src) + "</p>" : late ? '<p class="ast-src" data-fail>' + T("지금은 불러오지 못했어요", "Couldn't load right now") + "</p>" : '<div class="skel" style="height:96px"></div>') + "</section>";
    }).join("");
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  };
  function tapeChg(it) {
    if (it.bp != null) return { t: (it.bp > 0 ? "▲ " : it.bp < 0 ? "▼ " : "") + Math.abs(it.bp) + "bp", cls: it.bp > 0 ? "up" : it.bp < 0 ? "down" : "" };
    if (it.c == null || isNaN(it.c)) return { t: "", cls: "" };
    var c = r2(it.c); return { t: (c > 0 ? "▲ " : c < 0 ? "▼ " : "") + Math.abs(c).toFixed(2) + "%", cls: psg(c) };
  }
  function tapeCell(it, dup) {
    var ch = tapeChg(it), body = '<span class="tp-n">' + e(it.n) + "</span>" + (it.tag ? '<span class="tp-t">' + e(it.tag) + "</span>" : "") +
      '<span class="tp-v num">' + e(it.v) + '</span><span class="tp-c ' + ch.cls + '">' + ch.t + "</span>";
    return it.hero ? '<button type="button" class="tp-i" data-k="' + it.k + '"' + (dup ? ' tabindex="-1"' : "") + ' onclick="heroSet(\'' + it.k + '\')" title="' + T("차트로 보기", "Show chart") + '">' + body + "</button>"
      : '<span class="tp-i" data-k="' + it.k + '">' + body + "</span>";
  }
  function paintTape() {
    var tr = document.getElementById("hTapeTrack"); if (!tr) return;
    var items = tapeItems(); if (!items.length) return;
    var keys = items.map(function (x) { return x.k; }).join("|");
    if (tr.dataset.keys !== keys) { // 항목 구성이 바뀔 때만 다시 그림 (값만 바뀌면 제자리 갱신 → 흐름이 끊기지 않음)
      tr.dataset.keys = keys;
      tr.classList.remove("run");
      tr.innerHTML = '<div class="tp-g">' + items.map(function (x) { return tapeCell(x, 0); }).join("") + '</div><div class="tp-g tp-dup" aria-hidden="true">' + items.map(function (x) { return tapeCell(x, 1); }).join("") + "</div>";
      requestAnimationFrame(function () {
        var g = tr.firstChild, vp = tr.parentNode; if (!g || !vp) return;
        var w = g.getBoundingClientRect().width;
        if (w > vp.getBoundingClientRect().width + 24) { tr.style.animationDuration = Math.max(24, Math.round(w / 40)) + "s"; tr.classList.add("run"); }
      });
      return;
    }
    items.forEach(function (it) {
      var ch = tapeChg(it);
      tr.querySelectorAll('[data-k="' + it.k + '"]').forEach(function (el) {
        var v = el.querySelector(".tp-v"), c = el.querySelector(".tp-c");
        if (v && v.textContent !== it.v) v.textContent = it.v;
        if (c && c.textContent !== ch.t) { c.textContent = ch.t; c.className = "tp-c " + ch.cls; }
      });
    });
  }
  var _tapeRz = 0;
  window.addEventListener("resize", function () { clearTimeout(_tapeRz); _tapeRz = setTimeout(function () { var tr = document.getElementById("hTapeTrack"); if (tr) { tr.dataset.keys = ""; paintTape(); } }, 300); });
  window.tapeToggle = function (b) {
    var t = document.getElementById("hTape"); if (!t) return;
    var p = !t.classList.contains("paused"); t.classList.toggle("paused", p);
    b.setAttribute("aria-label", p ? T("시세 띠 재생", "Play ticker") : T("시세 띠 멈춤", "Pause ticker")); b.innerHTML = p ? PP_PLAY : PP_PAUSE;
    try { localStorage.setItem("tapePaused", p ? "1" : "0"); } catch (x) {}
  };

  /* ---------- 다가오는 일정 (공식 발표 일정 + 관심종목 실적 + 내 일정) ---------- */
  function ymdNow() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function calDays(s) { return Math.round((new Date(s + "T00:00:00") - new Date(ymdNow() + "T00:00:00")) / 864e5); }
  function calRows() {
    var today = ymdNow(), list = [];
    (typeof ECON_EVENTS !== "undefined" ? ECON_EVENTS : []).forEach(function (x) { if (x && x.d >= today) list.push({ d: x.d, at: x.at, t: x.t, kind: "econ" }); });
    var y1 = new Date(); y1.setDate(y1.getDate() + 90);
    // 한국의 새벽은 뉴욕의 어제: 아직 끝나지 않은 조기 마감은 오늘 일정으로 보임
    var ny = nyClock.at(); mktDays(ny.date, y1.toISOString().slice(0, 10)).forEach(function (x) { if (x.d >= today || (x.d === ny.date && ny.day === "half" && (ny.k === "pre" || ny.k === "reg"))) list.push({ d: x.d < today ? today : x.d, t: "🇺🇸 " + x.t, kind: "mkt" }); });
    var em = window._earnCal || {};
    Object.keys(em).forEach(function (d) { if (d >= today) (em[d] || []).forEach(function (tk) { list.push({ d: d, t: tk + T(" 실적 발표", " earnings"), kind: "earn", tk: tk }); }); });
    try { (getList("mycal") || []).forEach(function (x) { if (x && x.d >= today) list.push({ d: x.d, t: x.title, kind: "mine" }); }); } catch (x) {}
    list.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0); });
    return list.slice(0, 6);
  }
  function paintHomeCal() {
    var el = document.getElementById("hCal"); if (!el) return;
    var rows = calRows();
    if (!rows.length) { el.innerHTML = window._relFail ? failBox(T("일정을 불러오지 못했어요.", "Couldn't load the schedule.")) : '<div class="h-empty">' + T("예정된 일정이 없어요", "Nothing scheduled") + "</div>"; return; }
    el.innerHTML = rows.map(function (x) {
      var dd = calDays(x.d), dt = dd <= 0 ? T("오늘", "Today") : dd === 1 ? T("내일", "D-1") : "D-" + dd;
      var tm = x.at ? dfmt(x.at, LOCALE, { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }) : "";
      var act = x.kind === "earn" ? "loadStock('" + e(x.tk) + "')" : x.kind === "econ" ? "evInfo(this.dataset.ev)" : x.kind === "mkt" ? "location.href='" + (EN ? "/en" : "") + "/market-hours'" : "switchView('cal')";
      return '<button type="button" class="cl-row" data-ev="' + e(x.t) + '" onclick="' + act + '"><span class="cl-d' + (dd <= 1 ? " soon" : "") + '">' + dt + '</span><span class="cl-t">' + e(x.t) + '</span><span class="cl-w num">' + (x.at ? dfmt(x.at, "en-US", { timeZone: TZ, month: "numeric", day: "numeric" }) : mdOf(x.d)) + (tm ? " " + tm : "") + "</span></button>";
    }).join("");
  }
  window._homeCalPaint = function () { paintHomeCal(); paintStory(); };

  /* ---------- hooks into the main script's painters ---------- */
  var _pp = window.paintPulse;
  window.paintPulse = function () {
    try { if (_pp) _pp.apply(this, arguments); } catch (x) {}
    var c = window._collected; // 시세 칸(pulseStrip)을 상단 띠로 옮겼으니, 지수 선택 칸은 여기서 직접 갱신
    if (c && c.indices && !document.getElementById("pulseStrip") && document.getElementById("idxBoard")) { try { window.paintIdxBoard(c.indices); } catch (x) {} }
    paintTape(); paintAssets(); stampAll(); paintStory();
  };
  var _rr = window.renderRank;
  if (_rr) window.renderRank = function () { var r = _rr.apply(this, arguments); stampAll(); return r; };
  function blk(o) {
    return '<section class="card h-sec' + (o.pair ? " h-pair" : "") + '" data-o="' + o.o + '"><div class="sec-h"><h2>' + o.title + "</h2>" + (o.extra || "") + "</div>" +
      '<div id="' + o.id + '"' + (o.cls ? ' class="' + o.cls + '"' : "") + ">" + (o.body || '<div class="h-pad"><div class="skel" style="height:120px"></div></div>') + "</div>" +
      (o.src ? stamp(o.src, o.key) : "") + "</section>";
  }

  /* ---------- the home screen ---------- */
  function sec(title, id, extra, body) { return '<section class="card h-sec"><div class="sec-h"><h2>' + title + "</h2>" + (extra || "") + '</div><div id="' + id + '">' + (body || '<div class="h-pad"><div class="skel" style="height:120px"></div></div>') + "</div></section>"; }
  // 서버에서 만드는 정리 페이지(주간 정리·실적 일정·경제지표·종목) 바로가기
  function guide() {
    var pre = EN ? "/en/" : "/";
    var rows = [
      ["what-if", T("그때 샀다면 지금 얼마일까", "What if you had invested back then?"), T("5년 전 100만원이 지금 얼마인지, 환율까지 반영해 계산", "See what a past investment would be worth today")],
      ["tax-calculator", T("미국주식 양도소득세 계산기", "Korea tax calculator for US stocks"), T("250만원 공제 뒤 낼 세금과 연말 손실 정리 효과", "Tax due after the ₩2.5M annual deduction")],
      ["screener", T("종목 찾기 · PER·배당·시가총액으로 거르기", "Stock screener"), T("배당주·저PER·신고가 근접 종목을 바로 찾기", "Find dividend, low-P/E and near-high stocks")],
      ["etf", T("ETF 비교 · 총보수·운용자산·분배율", "Compare ETFs"), T("SPY·VOO·QQQ·SCHD 등 인기 ETF 한 표에", "SPY, VOO, QQQ, SCHD and more in one table")],
      ["daily", T("어젯밤 미국 증시 마감 정리", "Latest market close recap"), T("지수·섹터·종목 등락과 그날 실적·지표", "Index, sector and stock moves for the session")],
      ["weekly", T("지난주 미국 증시 정리", "Last week's market recap"), T("지수·섹터·종목 주간 등락과 실적 결과", "Index, sector and stock moves plus earnings")],
      ["monthly", T("지난달 미국 증시 정리", "Last month's market recap"), T("지수·섹터·종목 월간 등락 TOP 10", "Monthly index, sector and top stock moves")],
      ["earnings", T("이번 주 실적 발표 일정", "Earnings calendar this week"), T("EPS 예상치와 발표 결과·서프라이즈", "EPS estimates, results and surprises")],
      ["52-week-highs", T("52주 신고가·신저가 종목", "52-week highs & lows"), T("오늘 신고가·신저가를 쓴 종목과 근접 종목", "New highs and lows today, and stocks close to them")],
      ["dividends", T("미국 배당 일정 · 배당락일", "US dividend calendar"), T("SCHD·JEPI 등 배당락일 예상과 배당수익률", "Expected ex-dividend dates and yields")],
      ["calendar", T("경제지표 발표 일정", "Economic release schedule"), T("CPI·고용·FOMC 발표 시각(한국 시간)", "CPI, jobs report and FOMC release times")],
      ["compare", T("종목 비교 · 엔비디아 vs AMD 등", "Stock comparisons"), T("많이 비교하는 134쌍을 데이터로 나란히", "134 popular pairs side by side")],
      ["stocks/", T("미국 종목 249개 한눈에", "249 US stock pages"), T("종목별 주가·실적·애널리스트 의견", "Price, earnings and analyst views by stock")]
    ];
    return '<section class="card h-sec" data-o="9"><div class="sec-h"><h2>' + T("시장 정리 · 발표 일정", "Market recaps & schedules") + '</h2></div><div style="padding:0 12px 8px">' +
      rows.map(function (r) { return '<a href="' + pre + r[0] + '" style="display:flex;align-items:center;gap:10px;padding:12px 6px;border-top:1px solid var(--line);text-decoration:none;color:var(--ink)"><span style="flex:1;min-width:0"><span style="display:block;font-weight:700;font-size:14px">' + r[1] + '</span><span style="display:block;font-size:12px;color:var(--faint);margin-top:2px">' + r[2] + '</span></span><span aria-hidden="true" style="color:var(--steel);font-weight:700;font-size:18px">›</span></a>'; }).join("") +
      "</div></section>";
  }
  /* ---------- 첫 화면 정리글 + 표지 이미지 ---------- */
  /* <first> 맨 위 화면(시세 띠·제목·검색·사진 줄·지수 차트 자리). stamp-assets.js가 이 블록만 떼어 실행해 index.html·en/index.html의 #app에
     미리 넣는다(앱 스크립트를 받는 동안에도 제목과 사진이 보이게). 그래서 이 안에서는 EN과 T만 쓰고, 볼 때마다 다른 값은 o로 받는다 */
  var PP_PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="2.6" height="9" rx=".6"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6"/></svg>';
  var PP_PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6v8.8l7.2-4.4z"/></svg>';
  function tapeHtml(p) { // p: 멈춤
    return '<div id="hTape" class="h-tape' + (p ? " paused" : "") + '" role="region" aria-label="' + T("주요 시세", "Market tickers") + '"><div class="h-tape-vp"><div id="hTapeTrack" class="h-tape-track"><span class="skel" style="height:14px;width:640px;margin:0 16px"></span></div></div>' +
      '<button type="button" class="h-tape-pp" aria-label="' + (p ? T("시세 띠 재생", "Play ticker") : T("시세 띠 멈춤", "Pause ticker")) + '" onclick="tapeToggle(this)">' + (p ? PP_PLAY : PP_PAUSE) + "</button></div>";
  }
  var IMG = "/img/cover/", EN_ = EN ? "-en" : "", BP = (EN ? "/en" : "") + "/blog/";
  function stories() {
    return [
      [BP + "fomc-cpi-explained.html", "fomc", T("금리·물가", "Rates"), T("FOMC와 CPI, 왜 시장이 흔들릴까", "Why FOMC and CPI move stocks"), T("발표 전에 알아둘 핵심만", "What to know before the release")],
      [BP + "etf-qqq-spy-schd.html", "etf", "ETF", T("QQQ·SPY·SCHD, 무엇이 다를까", "QQQ vs SPY vs SCHD"), T("담긴 종목과 성향으로 비교", "Compared by holdings and style")],
      [BP + "dividend-us-stocks.html", "dividend", T("배당", "Dividends"), T("미국 배당주 고르는 법", "How to pick dividend stocks"), T("배당수익률보다 먼저 볼 것", "What to check beyond the yield")],
      [BP + "per-pbr-roe-guide.html", "per", T("지표", "Metrics"), T("PER·PBR·ROE 쉽게 읽기", "P/E, P/B and ROE made simple"), T("숫자 세 개로 기업 살펴보기", "Reading a company in three numbers")],
      [BP + "us-market-hours-kst.html", "seoul", T("장 시간", "Hours"), T("미국장, 한국 시간으로 언제 열리나", "US market hours, start to finish"), T("프리·정규·애프터 한눈에", "Pre-market, regular, after-hours")],
      [BP + "usd-krw-exchange.html", "fx", T("환율", "Currency"), T("환율이 내 수익률을 바꾸는 방식", "How exchange rates change returns"), T("원화 환산과 환전 팁", "Conversion basics and tips")],
      [BP + "nvidia-stock-outlook.html", "chip", T("종목", "Stocks"), T("엔비디아 주가를 움직이는 것들", "What moves Nvidia stock"), T("데이터센터·실적·경쟁", "Data center, earnings, competition")],
      [BP + "seohak-ant-start.html", "phone2" + EN_, T("입문", "Start here"), T("미국주식 처음 시작하기", "Getting started with US stocks"), T("계좌·환전·수수료·세금", "Accounts, fees and taxes")],
      [EN ? "/en/tour.html" : "/tour.html", "desk3" + EN_, T("둘러보기", "Tour"), T("한국의 밤, 뉴욕의 시장을 읽다", "Read the US market, after dark"), T("ASTRO IRON 1분 둘러보기", "ASTRO IRON in one minute")]
    ];
  }
  function stCard(a) {
    return '<a class="st-c" href="' + a[0] + '" data-st="' + a[1] + '"><span class="st-im"><img src="' + IMG + a[1] + '-s.webp" width="640" height="427" alt="" loading="lazy" decoding="async"></span>' +
      '<span class="st-b"><span class="st-k">' + a[2] + '</span><b>' + a[3] + '</b><span class="st-s">' + a[4] + "</span></span></a>";
  }
  // 맨 위 묶음의 작은 타일: 글자는 사진 위에 얹음. 큰 사진·글꼴·스크립트가 먼저 오도록 화면이 그려진 다음에 받음(lazy)
  function stTile(a) {
    return '<a class="st-c st-t" href="' + a[0] + '" data-st="' + a[1] + '"><img src="' + IMG + a[1] + '-s.webp" srcset="' + IMG + a[1] + "-s.webp 640w, " + IMG + a[1] + '.webp 1200w" sizes="(max-width:899px) 300px, 375px" width="1200" height="800" alt="" loading="lazy" decoding="async">' +
      '<span class="st-b"><span class="st-k">' + a[2] + '</span><b>' + a[3] + "</b></span></a>";
  }
  function storiesTop() {
    return '<section class="st st-top" aria-labelledby="stH"><div class="st-h"><h2 id="stH">' + T("오늘의 정리", "Today's reads") + '</h2><a href="' + BP + '">' + T("글 전체 보기", "All articles") + ' →</a></div><div class="st-g">' +
      '<a class="st-l" href="' + (EN ? "/en/daily" : "/daily") + '" data-st="daily"><img src="' + IMG + 'newsmap.webp" srcset="' + IMG + "newsmap-s.webp 640w, " + IMG + "newsmap-m.webp 828w, " + IMG + 'newsmap.webp 1200w" sizes="(max-width:899px) 400px, 480px" width="1200" height="800" alt="" fetchpriority="high" decoding="async">' +
      '<span class="st-lb"><span class="st-k">' + T("시장 정리", "Market recap") + '</span><b id="stT">' + T("오늘의 미국 증시 한눈에", "The US market at a glance") + '</b><span class="st-q" id="stQ"></span><span class="st-d" id="stD">' + T("지수·섹터·종목 등락과 그날의 실적·지표를 한 페이지로 정리했어요.", "Indices, sectors, movers and the day's releases on one page.") + '</span><span class="st-go">' + T("정리 읽기", "Read the recap") + " →</span></span></a>" +
      '<div class="st-r">' + stories().slice(0, 4).map(stTile).join("") + "</div></div></section>";
  }
  function firstHome(o) { // o = { p: 시세 띠 멈춤, mk: 장 상태, q: 검색하던 글, dl: 시세 지연 안내 }
    var skelIdx = new Array(5).join('<div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:12px;width:60%"></span><span class="skel" style="height:18px;width:80%;margin-top:8px"></span><span class="skel" style="height:14px;width:45%;margin-top:7px"></span></div>'); // 높이는 실제 칸과 같게(값이 들어올 때 밀리지 않게)
    return tapeHtml(o.p) +
      '<div class="h-top"><div class="h-greet"><h1>' + T("오늘의 미국 증시", "US markets today") + "</h1>" + o.mk + "</div>" +
      '<div class="srow h-search" id="searchWrap"><svg class="h-sic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="tin" placeholder="' + T("종목·티커 검색 (예: 엔비디아, TSLA)", "Search stocks (e.g. NVDA, Apple)") + '" value="' + o.q + '" autocomplete="off" aria-label="' + T("종목 검색", "Search stocks") + '"/><button class="btn" onclick="loadStock()">' + T("검색", "Search") + "</button></div></div>" +
      '<div id="pulseStatus" role="button" tabindex="0" onclick="pollHome()" title="' + T("지금 새로고침", "Refresh now") + '" class="h-status"><span class="live-dot" style="background:var(--faint)"></span> ' + T("시세를 불러오는 중…", "Loading quotes…") + "</div>" +
      storiesTop() +
      // 지수판(차트 + 4대 지수): 얇은 사진 줄(storiesTop) 바로 아래. 둘 다 첫 화면에 보여야 함
      '<section class="card h-hero" aria-label="' + T("주요 지수", "Major indexes") + '"><div id="homeHero" class="hc"><div class="hc-head"><div class="skel" style="height:14px;width:120px"></div><div class="skel" style="height:40px;width:220px;margin-top:10px"></div></div><div class="hc-plot"><div class="skel" style="height:100%"></div></div><div class="hc-pers"><span class="skel" style="flex:1;height:34px"></span></div></div>' +
      '<div id="idxBoard" class="idxgrid h-idx" role="group" aria-label="' + T("지수 선택", "Choose index") + '">' + skelIdx + "</div>" + '<div class="h-src"><span>' + T("지수 추종 ETF", "Index ETFs") + ' · Yahoo Finance</span><span data-delay>' + o.dl + '</span><span class="h-asof" data-asof="dash_idx" hidden></span></div>' + "</section>";
  }
  /* </first> */
  // '그때 샀다면' 계산기 입구 (값은 넣지 않음: 홈에서 따로 불러오지 않으려고)
  function whatIf() {
    return '<a class="card h-wi" data-st="whatif" href="' + (EN ? "/en" : "") + '/what-if?s=NVDA"><span><b>' + T("5년 전 엔비디아에 100만원을 넣었다면?", "What if you had put $1,000 in Nvidia 5 years ago?") + "</b><small>" + T("종목과 날짜를 골라 지금 얼마인지 확인해 보세요", "Pick any stock and date to see what it would be worth now") + '</small></span><span class="h-wi-go">' + T("계산하기", "Calculate") + " →</span></a>";
  }
  function storiesMore() {
    return '<section class="st st-more" aria-label="' + T("더 읽어보기", "Keep reading") + '"><div class="st-h"><h2>' + T("더 읽어보기", "Keep reading") + '</h2><a href="' + BP + '">' + T("글 전체 보기", "All articles") + ' →</a></div><div class="st-r">' + stories().slice(4).map(stCard).join("") + "</div></section>";
  }
  // 큰 카드의 숫자·문장: 화면에 이미 받은 시세와 공식 일정으로만 만듦(AI 아님)
  function paintStory() {
    var q = document.getElementById("stQ"), d = document.getElementById("stD"); if (!q || !d) return;
    var L = [["SPY", "S&P 500"], ["QQQ", T("나스닥 100", "Nasdaq 100")], ["DIA", T("다우", "Dow")]].map(function (p) { var x = findIdx(p[0]); return x && x.changePercent != null ? [p[1], x.changePercent] : null; }).filter(Boolean);
    if (L.length) q.innerHTML = L.map(function (x) { return "<span>" + x[0] + ' <em class="' + psg(x[1]) + '">' + pct(x[1]) + "</em></span>"; }).join("");
    var out = [], mv = (window._movers || []).filter(function (x) { return x && x.changePercent != null; }).sort(function (a, b) { return Math.abs(b.changePercent) - Math.abs(a.changePercent); })[0];
    if (mv) out.push(T("주요 종목 중에서는 " + (mv.name || mv.symbol) + "(" + mv.symbol + ")의 움직임이 " + pct(mv.changePercent) + "로 가장 컸어요.", "Among tracked large caps, " + (mv.name || mv.symbol) + " (" + mv.symbol + ") moved the most at " + pct(mv.changePercent) + "."));
    var ev = null; try { ev = calRows().filter(function (x) { return x.kind === "econ" && x.at > Date.now(); }).sort(function (a, b) { return a.at - b.at; })[0]; } catch (x) {}
    if (ev) { var w = new Date(ev.at), nm = String(ev.t).replace(/^[^A-Za-z0-9가-힣]+/, "");
      out.push(T("다음 주요 발표는 ", "Next release: ") + nm + T(", 한국 시간 ", ", ") + dfmt(w, LOCALE, { timeZone: TZ, month: EN ? "short" : "long", day: "numeric" }) + " " + dfmt(w, LOCALE, { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }) + T("이에요.", " ET.")); }
    if (out.length) { var t = out.join(" "); if (d.textContent !== t) d.textContent = t; }
  }
  document.addEventListener("click", function (ev) { var a = ev.target.closest && ev.target.closest("[data-st]"); if (a) try { va("event", { name: "home_story", data: { id: a.dataset.st } }); } catch (x) {} });
  window.renderHome = function () {
    state.homeMore = true;
    var recent = getList("recent"), watch = getList("watchlist");
    var brief = typeof morningBriefCardHtml === "function" ? morningBriefCardHtml() : "";
    var Q = [SRC_Y, "@delay"];
    // 1180px 이상: 왼쪽 = 시장 데이터, 오른쪽 = 분위기·내 종목·일정·뉴스 (2단). 더 좁으면 data-o 순서대로 한 줄
    window._astT = Date.now(); setTimeout(function () { paintAssets(); }, 12500);
    var main =
      '<section class="card h-sec h-ast" data-o="1"><div class="sec-h"><h2>' + T("금리 · 환율 · 원자재", "Rates, currencies & commodities") + '</h2><span class="sec-note">' + T("전일 대비", "vs previous close") + '</span></div><div id="dashAssets" class="ast"><div class="skel" style="height:300px;grid-column:1/-1"></div></div></section>' +
      blk({ o: 10, title: T("섹터 히트맵", "Sector heatmap"), extra: '<span class="sec-note">' + T("SPDR 섹터 ETF", "SPDR sector ETFs") + "</span>", id: "dashSectors", src: Q, key: "dash_sectors" }) +
      blk({ o: 3, pair: 1, title: T("급등락 종목", "Top movers"), extra: '<div class="seg" role="tablist"><button type="button" role="tab" class="mv-tab' + ((window._mvTab || "up") === "up" ? " on" : "") + '" data-t="up" onclick="mvTab(\'up\')">' + T("상승", "Gainers") + '</button><button type="button" role="tab" class="mv-tab' + (window._mvTab === "down" ? " on" : "") + '" data-t="down" onclick="mvTab(\'down\')">' + T("하락", "Losers") + "</button></div>", id: "hMovers", cls: "mv-row", body: '<div class="skel" style="height:150px;flex:1"></div>', src: Q, key: "dash_movers" }) +
      blk({ o: 6, pair: 1, title: T("지금 인기 종목", "Trending now"), extra: '<span class="sec-note">' + T("거래량 순", "By volume") + "</span>", id: "dashRank", src: Q, key: "dash_rank" }) +
      (recent.length ? '<section class="h-recent" data-o="12"><h2>' + T("최근 본 종목", "Recently viewed") + '</h2><div class="wl-row">' + recent.map(function (r) { return '<button type="button" class="wl" onclick="loadStock(\'' + e(r.ticker) + '\')">' + logo(r.ticker, 26) + '<span class="wl-sym">' + e(r.ticker) + "</span></button>"; }).join("") + "</div></section>" : "");
    var side =
      '<section class="card h-sec h-mood h-pair" data-o="2"><div class="sec-h"><h2>' + T("시장 분위기", "Market mood") + '</h2><span class="sec-note">' + T("상승 종목 비율", "Share of stocks up") + "</span></div>" + gauge() +
      '<div class="mood-l"><span id="mktSentiment">' + T("집계 중", "Calculating") + '</span><span id="mktScore" class="mood-pill">–</span></div><div id="mktSummary" class="mood-s"></div><div id="hBreadth" class="br"></div><div class="h-src" id="hBrSrc"></div></section>' +
      (watch.length ? '<section class="card h-sec" data-o="5"><div class="sec-h"><h2>' + T("내 관심종목", "My watchlist") + '</h2><button class="sec-link" onclick="switchView(\'watchlist\')">' + T("전체 보기", "See all") + ' →</button></div><div class="wl-row">' +
        watch.slice(0, 8).map(function (w) { return '<button type="button" class="wl" onclick="loadStock(\'' + e(w.ticker) + '\')">' + logo(w.ticker, 30) + '<span class="wl-sym">' + e(w.ticker) + '</span><span id="hwq_' + e(w.ticker) + '" class="wl-q">·</span></button>'; }).join("") + "</div>" + stamp(Q, "watch") + "</section>" : "") +
      (brief ? '<div class="h-brief" data-o="4">' + brief + "</div>" : "") +
      blk({ o: 8, title: T("다가오는 일정", "Upcoming"), extra: '<button class="sec-link" onclick="switchView(\'cal\')">' + T("캘린더", "Calendar") + " →</button>", id: "hCal", src: [T("연준·BLS·BEA와 각국 중앙은행 공식 일정", "Fed, BLS, BEA & central-bank schedules"), T("한국 시간", "Times in ET")] }) +
      blk({ o: 7, pair: 1, title: T("오늘의 뉴스", "Top stories"), extra: '<button class="sec-link" onclick="switchView(\'news\')">' + T("더보기", "More") + " →</button>", id: "hNews", src: [T("Finnhub 시장 뉴스", "Finnhub market news")], key: "h_news" }) +
      guide();
    var app = document.getElementById("app"), first = document.getElementById("hFirst"), paused = false, tin;
    try { paused = localStorage.getItem("tapePaused") === "1"; } catch (x) {}
    var rest = whatIf() +
      '<div class="h-cols"><div class="h-main">' + main + '</div><div class="h-side">' + side + "</div></div>" + storiesMore();
    if (first && first.parentNode === app) { // 처음 열 때: HTML에 미리 들어 있던 맨 위 화면을 이어서 씀(사진과 입력하던 글이 사라지거나 깜박이지 않게)
      first.insertAdjacentHTML("beforebegin", rest); first.remove();
      if (paused) document.getElementById("hTape").outerHTML = tapeHtml(true);
      app.querySelector(".h-hero [data-delay]").textContent = delayTxt();
      tin = document.getElementById("tin"); if (tin.value) state.q = tin.value; else if (state.q) tin.value = state.q;
    } else app.innerHTML = firstHome({ p: paused, mk: typeof mktSessionBadge === "function" ? mktSessionBadge() : "", q: e(state.q || ""), dl: delayTxt() }) + rest;
    bindSearch(); if (tin && document.activeElement === tin) tin.dispatchEvent(new Event("focus")); // 앱이 뜨기 전부터 입력하던 중이면 추천 목록도 바로
    paintPulse(); loadDashboard(); startHomePoll();
    try { Promise.resolve(fillHomeWatch()).then(stampAll, stampAll); } catch (x) {}
    try { loadMorningBrief(); } catch (x) {}
    loadHomeNews(); paintHomeCal(); paintStory(); stampAll();
    var cached = typeof cGet === "function" && cGet("dash_idx");
    if (cached && cached.indices) { window._collected = window._collected || {}; window._collected.indices = window._collected.indices || cached.indices; window.paintIdxBoard(cached.indices); }
    if (!document.getElementById("homeHero").dataset.sym) mountHero();
  };

  /* ---------- AI analysis tab (replaces renderAiTab) ---------- */
  var _ai = window.renderAiTab;
  function li(a) {
    a = a || [];
    return a.length ? a.map(function (p) { return "<li>" + e(p) + "</li>"; }).join("") : '<li class="ai-none">' + T("원본 데이터로 확인된 내용이 없어 생략했어요", "Nothing verified against the source data") + "</li>";
  }
  function aiTime(t) {
    var p = {};
    try { new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "numeric", day: "numeric" }).formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; }); } catch (x) { return ""; }
    return p.month + "/" + p.day + " " + hhmm(t);
  }
  // 규칙 기반 지표(서버가 공개 규칙으로 계산) — AI가 매기던 매수·매도 신호와 점수를 대신함
  window.aiIndHtml = function (ind) {
    if (!ind || !ind.items || !ind.items.length) return "";
    function c(t) { return t > 0 ? "p" : t < 0 ? "m" : "z"; }
    function w(t) { return t > 0 ? T("우호", "Supportive") : t < 0 ? T("부담", "Headwind") : T("중립", "Neutral"); }
    return '<div class="ai-ind"><div class="ai-ind-hd"><div><div class="ai-lab">' + T("데이터 지표 · 공개 규칙으로 계산", "Data indicators · rule-based") + '</div><div class="ai-ind-sum">' + e(ind.overall) + '</div></div><div class="ai-ind-cnt"><span class="p">' + w(1) + " " + (ind.plus | 0) + '</span><span class="z">' + w(0) + " " + (ind.neutral | 0) + '</span><span class="m">' + w(-1) + " " + (ind.minus | 0) + "</span></div></div>" +
      '<ul class="ai-ind-list">' + ind.items.map(function (x) { return '<li class="' + c(x.tone) + '"><span class="ai-ind-l">' + e(x.label) + '</span><span class="ai-ind-v num">' + e(x.value) + '</span><span class="ai-ind-t">' + w(x.tone) + "</span></li>"; }).join("") + "</ul>" +
      '<details class="ai-ind-rule"><summary>' + T("판정 기준 보기", "How these are judged") + "</summary><p>" + e(ind.rules || "") + "</p><p>" + T("지표는 AI가 아니라 이 규칙으로 계산해요. 매수·매도 의견이 아니에요.", "These come from the rules above, not from AI. They are not buy or sell calls.") + "</p></details></div>";
  };
  // 근거 · 데이터 기준 시각 · 분석 생성 시각 · 모델 · 숫자 대조 결과 · 분석 이후 가격 변화
  window.aiMetaHtml = function (metas, cur) {
    metas = (metas || []).filter(function (m) { return m && typeof m === "object"; });
    if (!metas.length) return "";
    var m0 = metas[0], src = [], models = [], chk = 0, rem = 0, gen = 0, shared = false, bits = [];
    metas.forEach(function (m) {
      (m.sources || []).forEach(function (x) { if (src.indexOf(x) < 0) src.push(x); });
      var mn = m.modelName || m.model || (m.provider ? String(m.provider).toUpperCase() : "");
      if (mn && models.indexOf(mn) < 0) models.push(mn);
      if (m.check) { chk += m.check.checked | 0; rem += m.check.removed | 0; }
      if (m.generatedAt && (!gen || m.generatedAt < gen)) gen = m.generatedAt;
      if (m.shared) shared = true;
    });
    if (src.length) bits.push(T("근거 ", "Sources: ") + src.join(" · "));
    if (m0.asOf) bits.push(T("데이터 기준 ", "Data as of ") + aiTime(m0.asOf));
    if (gen) bits.push(T("분석 생성 ", "Generated ") + aiTime(gen));
    if (models.length) bits.push(T("모델 ", "Model: ") + models.join(", "));
    var h = '<div class="ai-meta">' + bits.map(function (b) { return "<span>" + e(b) + "</span>"; }).join("");
    if (chk) h += '<span class="ai-chk' + (rem ? " w" : "") + '">' + (rem ? T("답변 속 숫자 " + chk + "개 대조 · 원본에서 확인 안 된 " + rem + "개 문장은 뺐어요", chk + " numbers checked · " + rem + " unverified " + (rem > 1 ? "sentences" : "sentence") + " removed") : T("답변 속 숫자 " + chk + "개 모두 원본 데이터와 일치", "All " + chk + " numbers match the source data")) + "</span>";
    if (shared) h += "<span>" + T("같은 날 같은 종목은 같은 분석을 공유해요", "Shared: same stock, same day, same analysis") + "</span>";
    var p = +m0.price, c = +cur;
    if (p > 0 && c > 0 && Math.abs(c / p - 1) >= 0.005) { var dv = (c / p - 1) * 100; h += '<span class="ai-drift">' + T("분석 시점 가격 ", "Price at analysis ") + "$" + p.toFixed(2) + " → " + T("현재 ", "now ") + "$" + c.toFixed(2) + " (" + (dv > 0 ? "+" : "") + dv.toFixed(1) + "%)</span>"; }
    return h + "</div>";
  };
  // AI를 기다리는 동안·AI가 멈췄을 때: 규칙으로 계산한 데이터 지표를 먼저 보여 줌
  function indFirst(d) {
    var x = d.aiInd, h = x ? aiIndHtml(x.indicators) : "";
    return h && h + aiMetaHtml([x._meta], d.quote && d.quote.price);
  }
  window.renderAiTab = function (d) {
    var pro = false; // 2026-12-22 수익화 합법화: AI·투자 정보는 유료 여부와 관계없이 모두에게 같게(이용자에게서 투자 조언의 대가를 받지 않음)
    if (d.aiState === "idle") {
      var left = typeof FREE !== "undefined" && typeof getUsage === "function" ? Math.max(0, FREE - getUsage()) : null;
      return '<div class="ai-hero"><div class="ai-orb" aria-hidden="true">✦</div><h3>' + T("AI가 이 종목을 분석해 드려요", "Let AI break down this stock") + "</h3><p>" +
        T("실제 시세·재무 데이터로 계산한 지표와, 그 데이터만 근거로 쓴 AI 해석을 함께 보여드려요. 답변 속 숫자는 원본과 대조해요.", "See indicators computed from live price and financial data, plus an AI read grounded only in that data. Numbers in the answer are checked against the source.") +
        '</p><div class="ai-feats"><span>' + T("핵심 이유", "Key reasons") + "</span><span>" + T("리스크", "Risks") + "</span><span>" + T("데이터 지표", "Data indicators") + '</span></div><button class="btn ai-go" onclick="runAiAnalysis()">✦ ' + T("AI 분석 시작", "Run AI analysis") + '</button><div class="ai-quota">' +
        (pro ? "PRO · " + T("심층 분석", "In-depth analysis") : left != null ? (left > 0 ? T("무료 " + left + "회 남음 · 오늘 이미 분석된 종목은 차감 없음", left + " free analyses left · free for stocks already analyzed today") : T("오늘 무료 횟수를 다 썼어요 · 오늘 이미 분석된 종목은 계속 볼 수 있어요", "No free analyses left today · stocks already analyzed today are still free")) : "") + "</div></div>";
    }
    if (d.aiState === "loading") {
      return '<div class="ai-hero ai-loading"><div class="ai-orb spin" aria-hidden="true">✦</div><h3>' + T("AI가 분석하고 있어요…", "AI is analyzing…") + '</h3><div class="ai-steps"><span>' + T("시세·차트 확인", "Reading price & chart") + "</span><span>" + T("재무·뉴스 검토", "Checking financials & news") + "</span><span>" + T("리포트 작성", "Writing the report") + '</span></div><div class="skel" style="height:14px;width:70%;margin:16px auto 8px"></div><div class="skel" style="height:14px;width:50%;margin:0 auto"></div></div>' + indFirst(d);
    }
    if (d.aiState === "unavailable" && indFirst(d)) {
      return '<div class="aiwarn" role="status" style="margin-bottom:var(--s4)"><b>' + T("AI 해석은 지금 만들 수 없어요", "The AI read is unavailable right now") + "</b><br/>" + T("대신 실제 시세·재무 데이터로 계산한 지표를 보여드려요.", "Here are the indicators computed from live price and financial data instead.") +
        (d.aiError ? '<div style="font-size:12px;margin-top:6px">' + e(d.aiError) + "</div>" : "") + '<button class="btn-g" style="margin-top:10px" onclick="runAiAnalysis()">' + T("AI 해석 다시 시도", "Try the AI read again") + "</button></div>" + indFirst(d);
    }
    if (d.aiState === "unavailable" || !d.ai) return _ai ? _ai(d) : "";
    var ai = d.ai, s = ai.summary, r = ai.risk, sc = ai.scenario, t = "";
    if (s && !s.aiUnavailable) {
      t += aiIndHtml(s.indicators);
      t += '<div class="ai-head"><div class="ai-lab">✦ ' + T("AI 해석", "AI read") + (pro ? ' <span class="ai-pro">PRO</span>' : "") + "</div>" + (s.overview ? '<p class="ai-ov">' + e(s.overview) + "</p>" : "") + "</div>";
      t += '<div class="ai-cols"><div class="ai-col bull"><h4>▲ ' + T("긍정 요인", "Supportive factors") + "</h4><ul>" + li(s.bullPoints) + '</ul></div><div class="ai-col bear"><h4>▼ ' + T("부담 요인", "Headwinds") + "</h4><ul>" + li(s.bearPoints) + "</ul></div></div>";
      if (s.growth) t += '<div class="ai-note"><b>' + T("성장성", "Growth") + "</b>" + e(s.growth) + "</div>";
      if (s.summary) t += '<blockquote class="ai-quote" style="border-color:var(--steel)">' + e(s.summary) + "</blockquote>";
    }
    if (s && s.aiUnavailable) t += indFirst(d); // 요약만 실패해도 지표는 보이게
    if (r && !r.aiUnavailable) {
      t += '<h4 class="ai-h">' + T("리스크 분석", "Risk analysis") + '</h4><div class="ai-tiles">' +
        [[T("단기 변동성", "Short-term volatility"), r.shortTermVolatility], [T("성장 가능성", "Growth potential"), r.growthPotential], [T("장기 전망", "Long-term outlook"), r.longTermOutlook], [T("현재 위험", "Current risks"), (r.currentRisks || []).join(", ")]]
          .map(function (x) { return '<div class="ai-tile"><span>' + x[0] + "</span><p>" + e(x[1] || "—") + "</p></div>"; }).join("") + "</div>";
    }
    var scH = '<h4 class="ai-h">' + T("투자 시나리오", "Scenarios") + ' <span class="ai-pro">PRO</span></h4>';
    if (sc && !sc.aiUnavailable) {
      t += scH + '<div class="ai-scn"><div class="up"><span>' + T("강세", "Bull") + "</span><p>" + e(sc.bull) + '</p></div><div class="mid"><span>' + T("중립", "Base") + "</span><p>" + e(sc.neutral) + '</p></div><div class="dn"><span>' + T("약세", "Bear") + "</span><p>" + e(sc.bear) + "</p></div></div>";
    }
    t += aiMetaHtml([s && s._meta, r && r._meta, sc && sc._meta], d.quote && d.quote.price);
    if (typeof renderStockDeep === "function") t += renderStockDeep(d);
    if (typeof contextualAffiliate === "function") t += contextualAffiliate(d.symbol, JSON.stringify(d.ai || {}));
    t += '<p class="ai-disc">' + T("지표는 공개된 규칙으로 계산하고, AI 해석은 그 데이터만 근거로 해요. 투자 권유가 아닌 참고용입니다.", "Indicators follow published rules and the AI read uses only that data. For information only, not investment advice.") + "</p>";
    return '<div class="ai-v3" onmouseenter="aiDwellStart()" onmouseleave="aiDwellStop()">' + t + "</div>";
  };

  /* ---------- My stocks: watchlist, portfolio, alerts and tools in one place ---------- */
  var PICKS = [["NVDA", "NVIDIA"], ["AAPL", "Apple"], ["TSLA", "Tesla"], ["MSFT", "Microsoft"], ["GOOGL", "Alphabet"], ["AMZN", "Amazon"], ["META", "Meta"], ["PLTR", "Palantir"], ["COST", "Costco"], ["VOO", "S&P 500 ETF", "S&P 500 ETF"], ["QQQ", "Nasdaq 100 ETF", "나스닥 100 ETF"], ["SCHD", "Dividend ETF", "배당 ETF"]];
  function pickName(x) { return !EN && x[2] ? x[2] : nameOf(x[0], x[1]); }
  function nameOf(sym, fb) { return typeof showName === "function" ? showName(sym, fb) : fb || sym; }
  function myQuote(sym) {
    return quoteOf(sym).catch(function () { return null; });
  }
  // 시세 제공사 한도(분당 60회)를 아끼려고 한 번에 4개씩만 요청
  function myQuotes(syms, each) {
    var i = 0;
    function next() { if (i >= syms.length) return Promise.resolve(); var s = syms[i++]; return myQuote(s).then(function (q) { each(s, q); return next(); }); }
    return Promise.all([next(), next(), next(), next()]);
  }
  function myTile(view, icon, title, sub) {
    return '<button type="button" class="my-tile" onclick="switchView(\'' + view + '\')"><span class="my-ic" aria-hidden="true">' + icon + "</span><b>" + title + "</b><span>" + sub + "</span></button>";
  }
  window.myPick = function (sym) {
    var p = PICKS.filter(function (x) { return x[0] === sym; })[0]; if (!p) return;
    toggleWatch(sym, p[1]);
    if (typeof toast === "function") toast(pickName(p) + T(" · 관심종목에 추가했어요", " · added to your watchlist"));
  };
  window.myRemove = function (sym) {
    var w = getList("watchlist").filter(function (x) { return x.ticker === sym; })[0]; if (w) toggleWatch(sym, w.name);
  };
  window.mySize = function (v) { setTextSize(v); try { trackEvent("text_size", { size: v || "md" }); } catch (x) {} render(); };
  window.renderMy = function () {
    var w = getList("watchlist"), p = getList("portfolio"), al = getList("alerts").filter(function (a) { return !a.done; });
    var show = w.slice(0, 20), has = {}, size = document.documentElement.getAttribute("data-size") || "";
    w.forEach(function (x) { has[x.ticker] = 1; });
    var picks = PICKS.filter(function (x) { return !has[x[0]]; }).slice(0, w.length ? 6 : 12);
    var rows = show.map(function (x) {
      var s = e(x.ticker);
      return '<li class="my-row"><button type="button" class="my-go" onclick="loadStock(\'' + s + '\')">' + logo(x.ticker, 38) + '<span class="my-nm"><b>' + e(nameOf(x.ticker, x.name)) + "</b><small>" + s + '</small></span><span class="my-q" data-q="' + s + '">·</span></button>' +
        '<button type="button" class="my-x" onclick="myRemove(\'' + s + '\')" aria-label="' + e(nameOf(x.ticker, x.name)) + T(" 관심종목에서 빼기", ": remove from watchlist") + '">★</button></li>';
    }).join("");
    var sizes = [["", T("보통", "Default")], ["lg", T("크게", "Large")], ["xl", T("아주 크게", "Extra large")]];
    document.getElementById("app").innerHTML = '<div class="my"><h1>' + T("내 종목", "My stocks") + '</h1><p class="lede">' + T("로그인 없이 바로 쓸 수 있어요.", "Works right away, no sign-in needed.") + "</p>" + (typeof storeNote === "function" ? storeNote() : "") +
      (p.length ? '<button type="button" class="card my-pf" onclick="switchView(\'portfolio\')"><span>' + T("내 포트폴리오 평가금액", "My portfolio value") + '</span><b id="myPfV">' + T("계산 중…", "Calculating…") + '</b><small id="myPfC"></small></button>' : "") +
      '<section class="card h-sec"><div class="sec-h"><h2>' + T("관심종목", "Watchlist") + (w.length ? " " + w.length : "") + "</h2>" + (w.length ? '<button class="sec-link" onclick="switchView(\'watchlist\')">' + T("정렬·AI 브리핑", "Sort & AI brief") + " →</button>" : "") + "</div>" +
      (w.length ? '<ul class="my-list">' + rows + "</ul>" + (w.length > show.length ? '<p class="my-note">' + T("나머지는 관심종목 화면에서 볼 수 있어요.", "See the rest on the watchlist screen.") + "</p>" : "") : '<p class="my-note">' + T("아직 담은 종목이 없어요. 아래에서 눌러 바로 담아 보세요.", "Nothing here yet. Tap a stock below to add it.") + "</p>") + "</section>" +
      (picks.length ? '<section class="card h-sec"><div class="sec-h"><h2>' + T("눌러서 바로 담기", "Tap to add") + '</h2><span class="sec-note">' + T("많이 찾는 종목 · 추천 아님", "Widely followed · not a recommendation") + '</span></div><div class="my-picks">' +
        picks.map(function (x) { return '<button type="button" onclick="myPick(\'' + x[0] + '\')">' + logo(x[0], 26) + "<span>" + e(pickName(x)) + '</span><i aria-hidden="true">+</i></button>'; }).join("") + "</div></section>" : "") +
      '<section class="h-sec"><div class="sec-h"><h2>' + T("바로가기", "Tools") + '</h2></div><div class="my-tiles">' +
      myTile("portfolio", "📊", T("포트폴리오", "Portfolio"), p.length ? T(p.length + "종목 보유", p.length + " holdings") : T("내 수익률 계산", "Track your returns")) +
      myTile("alerts", "🔔", T("가격 알림", "Price alerts"), al.length ? T(al.length + "개 대기 중", al.length + " active") : T("목표가 도달 시 알림", "Get told at your price")) +
      myTile("paper", "🎮", T("모의투자", "Paper trading"), T("가상 돈으로 연습", "Practice with virtual cash")) +
      myTile("compare", "⚖️", T("종목 비교", "Compare"), T("최대 3개 나란히", "Up to 3 side by side")) +
      myTile("calc", "🧮", T("계산기", "Calculators"), T("수익률·복리·배당", "Returns, compounding, dividends")) +
      myTile("cal", "📅", T("일정", "Calendar"), T("실적·경제 발표", "Earnings & economic data")) + "</div></section>" +
      '<section class="card h-sec"><div class="sec-h"><h2>' + T("보기 편하게", "Make it easier to read") + '</h2></div><div class="my-set"><span id="mySzL">' + T("글자 크기", "Text size") + '</span><div class="seg" role="group" aria-labelledby="mySzL">' +
      sizes.map(function (x) { return '<button type="button" class="' + (size === x[0] ? "on" : "") + '" aria-pressed="' + (size === x[0]) + '" onclick="mySize(\'' + x[0] + "')\">" + x[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="my-set"><span>' + T("화면 밝기", "Theme") + '</span><button type="button" class="btn-g" onclick="toggleTheme()">' + T("밝게 / 어둡게", "Light / dark") + "</button></div>" +
      '<div class="my-set"><span>' + T("홈 화면에 앱 추가", "Add to home screen") + '</span><button type="button" class="btn-g" onclick="pwaInstall()">' + T("추가하기", "Add") + "</button></div></section>" +
      (typeof backupPanel === "function" ? backupPanel() : "") +
      '<p class="my-note">' + T("시세는 최대 15분 지연될 수 있어요 · 투자 권유가 아닙니다", "Quotes may be delayed up to 15 minutes · Not investment advice") + "</p></div>";
    var hold = {}; p.forEach(function (h) { hold[h.ticker] = 1; });
    var syms = show.map(function (x) { return x.ticker; }); Object.keys(hold).forEach(function (s) { if (syms.indexOf(s) < 0) syms.push(s); });
    var got = {};
    myQuotes(syms, function (s, q) {
      if (!q || q.price == null) return; got[s] = q;
      var el = document.querySelector('.my-q[data-q="' + s + '"]');
      if (el) el.innerHTML = "<b>" + money(q.price) + '</b><small class="' + (q.changePercent == null ? "" : psg(q.changePercent)) + '">' + pct(q.changePercent) + "</small>";
    }).then(function () {
      show.forEach(function (x) { if (!got[x.ticker]) { var el = document.querySelector('.my-q[data-q="' + x.ticker + '"]'); if (el) el.textContent = "—"; } });
      var v = document.getElementById("myPfV"), c = document.getElementById("myPfC"); if (!v) return;
      if (p.some(function (h) { return !got[h.ticker]; })) { v.textContent = T("눌러서 확인", "Tap to view"); c.textContent = T("일부 시세를 불러오지 못했어요", "Some quotes couldn't be loaded"); return; }
      var now = 0, cost = 0; p.forEach(function (h) { now += got[h.ticker].price * h.qty; cost += h.price * h.qty; });
      v.textContent = money(now); c.className = sgn(now - cost);
      c.textContent = T("총 손익 ", "Total ") + (now >= cost ? "+" : "−") + money(Math.abs(now - cost)) + (cost ? " (" + pct((now - cost) / cost * 100) + ")" : "");
    });
  };

  /* ---------- paper trading: equity chart + logos ---------- */
  var _rp = window.renderPaper;
  if (_rp) window.renderPaper = function () {
    var r = _rp.apply(this, arguments);
    try {
      var h1 = document.querySelector("#app h1");
      if (h1 && h1.parentElement && h1.parentElement.parentElement) h1.parentElement.parentElement.classList.add("pp-head");
      var hero = document.querySelector("#app .ppHero");
      var h = (typeof getList === "function" ? getList("paperEquityHist") : []) || [];
      if (hero && h.length >= 2 && !hero.querySelector(".pp-eq")) {
        var box = document.createElement("div"); box.className = "pp-eq"; hero.insertBefore(box, hero.querySelector(".ppHeroGrid"));
        var start = typeof paperStartAmt === "function" ? paperStartAmt() : null;
        draw(box, h.slice(-120).map(function (x) { return { l: new Date(x.t).toLocaleString(LOCALE, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " · " + money(x.eq), v: +x.eq }; }), start);
      }
      document.querySelectorAll('#app .ppRow [onclick^="loadStock("]').forEach(function (el) {
        if (el.parentNode.querySelector(".lg")) return;
        var m = el.getAttribute("onclick").match(/loadStock\('([^']+)'\)/); if (!m) return;
        el.insertAdjacentHTML("beforebegin", logo(m[1], 38));
      });
    } catch (x) {}
    return r;
  };

  /* ---------- stock overview: add the interactive chart on top ---------- */
  var _render = window.render;
  if (_render) window.render = function () {
    var r = _render.apply(this, arguments);
    try {
      if (state.view === "stock" && state.tab === "overview" && state.data && state.data.quote) {
        var el = document.getElementById("sdChart"), q = state.data.quote;
        if (el && el.dataset.sym !== state.data.symbol) mountChart("sdChart", state.data.symbol, { compact: true, live: q.price, prev: q.prevClose });
      }
    } catch (x) {}
    return r;
  };

  // ═══ v3 · Calendar ═══
  if (typeof window.renderMyCal === "function") (function () {
    var WD = T(["일", "월", "화", "수", "목", "금", "토"], ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
    var WDL = T(["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"], ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    function pad(n) { return String(n).padStart(2, "0"); }
    function localStr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
    function dt(ds) { return new Date(ds + "T00:00:00"); }
    function dLabel(ds, long) {
      var d = dt(ds);
      if (EN) return d.toLocaleDateString("en-US", long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" });
      return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + (long ? WDL[d.getDay()] : "(" + WD[d.getDay()] + ")");
    }
    function dday(ds) {
      var n = typeof econDday === "function" ? econDday(ds) : Math.round((dt(ds) - new Date(new Date().setHours(0, 0, 0, 0))) / 864e5);
      return n === 0 ? T("오늘", "Today") : n === 1 ? T("내일", "Tomorrow") : n > 1 ? "D-" + n : "";
    }
    function econ() { return typeof ECON_EVENTS !== "undefined" ? ECON_EVENTS : []; }
    // 보기(월·이번 주·목록)와 종류 필터. 고른 값은 이 기기에 저장
    var KINDS = [["econ", T("경제지표·금리", "Macro & rates")], ["mkt", T("휴장·조기 마감", "Market closures")], ["earn", T("관심종목 실적", "Watchlist earnings")], ["div", T("배당락일", "Ex-dividend")], ["mine", T("내 일정", "My events")]], pref;
    try { pref = JSON.parse(localStorage.getItem("calPref") || "{}") || {}; } catch (x) { pref = {}; }
    var view = pref.v === "week" || pref.v === "list" ? pref.v : "month", off = Array.isArray(pref.off) ? pref.off : [], calQ = "";
    function on(k) { return off.indexOf(k) < 0; }
    function savePref() { try { localStorage.setItem("calPref", JSON.stringify({ v: view, off: off })); } catch (x) {} render(); }
    window.calView = function (v) { view = v; calQ = ""; savePref(); };
    window.calKind = function (k) {
      var kb = document.activeElement && document.activeElement.closest(".cv-legend"), b;
      off = on(k) ? off.concat(k) : off.filter(function (x) { return x !== k; }); savePref();
      if (kb && (b = document.querySelector(".cv-legend i." + k))) b.parentNode.focus(); // 다시 그려도 누른 단추에 초점이 남게
    };
    window.calFind = function (v) { calQ = v; var el = document.getElementById("cvUp"); if (el) el.innerHTML = upHtml(); };
    function monday() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
    // 목록에 넣을 일정: 월 보기는 가까운 8개, 주 보기는 이번 주 월~일, 목록은 앞으로 전부(검색 가능)
    function upHtml() {
      var todayStr = localStr(new Date()), up = [], from = todayStr, to = "9999";
      if (view === "week") { var m = monday(); from = localStr(m); m.setDate(m.getDate() + 6); to = localStr(m); }
      function add(d, k, e) { if (d >= from && d <= to && on(k)) up.push({ d: d, k: k, e: e }); }
      econ().forEach(function (e) { add(e.d, "econ", e); });
      var y1 = dt(from); y1.setDate(y1.getDate() + 370); mktDays(from, to === "9999" ? localStr(y1) : to).forEach(function (e) { add(e.d, "mkt", e); });
      var em = window._earnCal || {}; Object.keys(em).forEach(function (d) { em[d].forEach(function (t) { add(d, "earn", t); }); });
      var dm = window._divCal || {}; Object.keys(dm).forEach(function (d) { dm[d].forEach(function (x) { add(d, "div", x); }); });
      getList("mycal").forEach(function (e) { add(e.d, "mine", e); });
      var s = calQ.trim().toLowerCase();
      if (view === "list" && s) up = up.filter(function (u) { var t = u.k === "econ" ? [u.e.t, u.e.c, u.e.note].join(" ") : u.k === "mkt" ? u.e.t + " " + u.e.note + (u.e.half ? " 조기마감 조기 폐장 단축 거래 half day" : " 휴장일 공휴일 휴일 쉬는 날 market holiday") : u.k === "earn" ? u.e + " " + nameOf(u.e, "") + T(" 실적", " earnings") : u.k === "div" ? u.e.s + " " + nameOf(u.e.s, "") + T(" 배당", " dividend") : u.e.title + " " + (u.e.note || ""); return t.toLowerCase().indexOf(s) >= 0; });
      up.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.e && a.e.at || 0) - (b.e && b.e.at || 0); }); if (view === "month") up = up.slice(0, 8);
      var groups = "", last = "";
      up.forEach(function (u) {
        if (u.d !== last) {
          if (last) groups += '</div></div>';
          var d = dt(u.d);
          groups += '<div class="cv-g"><div class="cv-db"><b>' + d.getDate() + '</b><small>' + (EN ? d.toLocaleDateString("en-US", { month: "short" }) : (d.getMonth() + 1) + "월") + ' · ' + WD[d.getDay()] + '</small><em>' + dday(u.d) + '</em></div><div class="cv-gl">';
          last = u.d;
        }
        groups += item(u.k, u.e);
      });
      if (last) groups += '</div></div>';
      var none = view === "list" && s ? T("검색에 맞는 일정이 없어요. 다른 낱말로 찾아보세요.", "No matching events. Try another word.") : view === "week" ? T("이번 주에는 고른 종류의 일정이 없어요.", "No events of the selected types this week.") : T("다가오는 일정이 없어요. 날짜를 눌러 내 일정을 추가해 보세요.", "Nothing coming up. Tap a date to add your own event.");
      return groups || '<div class="cv-empty" role="status">' + none + '</div>';
    }
    function evOf(ds) {
      return {
        econ: on("econ") ? econ().filter(function (e) { return e.d === ds; }) : [],
        mkt: on("mkt") ? mktDays(ds, ds) : [],
        earn: on("earn") && window._earnCal && window._earnCal[ds] || [],
        div: on("div") && window._divCal && window._divCal[ds] || [],
        mine: on("mine") ? getList("mycal").filter(function (e) { return e.d === ds; }) : []
      };
    }
    function stripFlag(t) { return String(t || "").replace(/^[^가-힣A-Za-z0-9]+/, "").trim(); }
    function flag(t) { var m = String(t || "").match(/^\s*([\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF])/); return m ? m[1] : ""; }
    function q(s) { return esc(s).replace(/'/g, "&#39;"); }

    // one event row (used by the day panel and the upcoming list)
    function item(kind, e) {
      if (kind === "econ") return '<button class="cv-it econ" data-ev="' + esc(e.t) + '" onclick="evInfo(this.dataset.ev)"><span class="cv-fl">' + (flag(e.t) || "🌐") + '</span><span class="cv-tx"><b>' + esc(stripFlag(e.t)) + '</b><small>' + esc([e.c, e.note].filter(Boolean).join(" · ")) + '</small></span><span class="cv-go">' + T("설명", "Explain") + ' ›</span></button>';
      if (kind === "mkt") return '<a class="cv-it mkt" href="' + (EN ? "/en" : "") + '/market-hours"><span class="cv-fl">🇺🇸</span><span class="cv-tx"><b>' + esc(e.t) + '</b><small>' + esc(e.note) + '</small></span><span class="cv-go">' + T("장 시간", "Hours") + ' ›</span></a>';
      if (kind === "div") return '<button class="cv-it div" onclick="loadStock(\'' + q(e.s) + '\')"><span class="cv-fl">' + logoImg(e.s) + '</span><span class="cv-tx"><b>' + esc(e.s) + ' ' + T("배당락일", "ex-dividend") + '</b><small>' + T("관심종목", "Watchlist") + ' · $' + (+e.amt || 0).toFixed(2) + (e.est ? T(" · 지난 일정으로 추정", " · estimated") : "") + '</small></span></button>';
      if (kind === "earn") return '<button class="cv-it earn" onclick="loadStock(\'' + q(e) + '\')"><span class="cv-fl">' + logoImg(e) + '</span><span class="cv-tx"><b>' + esc(e) + ' ' + T("실적 발표", "earnings") + '</b><small>' + T("관심종목", "Watchlist") + (window._earnEst && window._earnEst[e] ? T(" · 지난 발표 주기로 추정", " · estimated") : "") + '</small></span><span class="cv-go">' + T("종목", "Stock") + ' ›</span></button>';
      return '<div class="cv-it mine"><span class="cv-fl">📝</span><span class="cv-tx"><b>' + (e.t ? '<span class="cv-tm">' + esc(e.t) + '</span>' : "") + esc(e.title) + '</b>' + (e.note ? '<small>' + esc(e.note) + '</small>' : '<small>' + T("내 일정", "My event") + '</small>') + '</span><button class="cv-del" onclick="delMyCal(' + (+e.id) + ')" aria-label="' + T("삭제", "Delete") + '">✕</button></div>';
    }
    function logoImg(sym) {
      return logo(sym, 28);
    }

    window.calToday = function () { var n = new Date(); window._calYM = { y: n.getFullYear(), m: n.getMonth() }; window._calSel = localStr(n); render(); };

    window.renderMyCal = function () {
      var app = document.getElementById("app"); if (!app) return;
      var now = new Date(), todayStr = localStr(now);
      if (!window._calYM) window._calYM = { y: now.getFullYear(), m: now.getMonth() };
      if (window._calSel === undefined) window._calSel = todayStr;
      var y = window._calYM.y, m = window._calYM.m;
      function title() { return EN ? new Date(y, m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : y + "년 " + (m + 1) + "월"; }
      var startWd = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
      var total = Math.ceil((startWd + dim) / 7) * 7, cells = "";
      for (var i = 0; i < total; i++) {
        var dn = i - startWd + 1;
        if (dn < 1 || dn > dim) { cells += '<div class="cv-c out"></div>'; continue; }
        var ds = y + "-" + pad(m + 1) + "-" + pad(dn), o = evOf(ds), dow = i % 7;
        var labs = "", dots = "";
        o.mkt.forEach(function (e) { labs += '<span class="cv-l mkt">' + e.s + '</span>'; dots += '<i class="mkt"></i>'; });
        o.econ.slice(0, 2).forEach(function (e) { labs += '<span class="cv-l econ">' + esc(stripFlag(e.t).replace(/\s*\(.*\)/, "")) + '</span>'; });
        o.earn.slice(0, 2).forEach(function (t) { labs += '<span class="cv-l earn">' + esc(t) + '</span>'; });
        o.div.slice(0, 1).forEach(function (x) { labs += '<span class="cv-l div">' + esc(x.s) + '</span>'; });
        o.mine.slice(0, 2).forEach(function (e) { labs += '<span class="cv-l mine">' + esc(e.title) + '</span>'; });
        if (o.econ.length) dots += '<i class="econ"></i>';
        if (o.earn.length) dots += '<i class="earn"></i>';
        if (o.div.length) dots += '<i class="div"></i>';
        if (o.mine.length) dots += '<i class="mine"></i>';
        var cnt = o.mkt.length + o.econ.length + o.earn.length + o.div.length + o.mine.length, shown = o.mkt.length + Math.min(o.econ.length, 2) + Math.min(o.earn.length, 2) + Math.min(o.div.length, 1) + Math.min(o.mine.length, 2);
        var cls = "cv-c" + (ds === todayStr ? " today" : "") + (window._calSel === ds ? " sel" : "") + (ds < todayStr ? " past" : "") + (dow === 0 ? " sun" : dow === 6 ? " sat" : "");
        cells += '<button class="' + cls + '" onclick="calPick(\'' + ds + '\')" aria-label="' + esc(dLabel(ds) + o.mkt.map(function (e) { return " · " + e.t; }).join("")) + (cnt ? " · " + cnt : "") + '"><span class="cv-n">' + dn + '</span><span class="cv-ls">' + labs + (cnt > shown ? '<span class="cv-more">+' + (cnt - shown) + '</span>' : "") + '</span><span class="cv-dots">' + dots + '</span></button>';
      }

      // next key economic event
      var next = econ().filter(function (e) { return e.d >= todayStr; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; })[0];
      var hero = next ? '<button class="cv-next" data-ev="' + esc(next.t) + '" onclick="evInfo(this.dataset.ev)"><span class="cv-dd">' + dday(next.d) + '</span><span class="cv-nx"><small>' + T("다음 주요 일정", "Next key event") + ' · ' + esc(dLabel(next.d)) + '</small><b>' + esc(next.t) + '</b>' + (next.note ? '<em>' + esc(next.note) + '</em>' : "") + '</span><span class="cv-arr">›</span></button>' : "";

      // selected day panel
      var panel = "";
      if (window._calSel) {
        var sd = window._calSel, so = evOf(sd), n = so.mkt.length + so.econ.length + so.earn.length + so.div.length + so.mine.length;
        panel = '<section class="cv-day"><div class="cv-day-h"><div><h2>' + esc(dLabel(sd, true)) + '</h2><small>' + (n ? T("일정 " + n + "개", n + (n > 1 ? " events" : " event")) : T("예정된 일정이 없어요", "Nothing scheduled")) + (dday(sd) ? ' · ' + dday(sd) : "") + '</small></div><button class="cv-x" onclick="calPick(\'' + sd + '\')" aria-label="' + T("닫기", "Close") + '">✕</button></div>' +
          '<div class="cv-list">' + so.mkt.map(function (e) { return item("mkt", e); }).join("") + so.econ.map(function (e) { return item("econ", e); }).join("") + so.earn.map(function (t) { return item("earn", t); }).join("") + so.div.map(function (x) { return item("div", x); }).join("") + so.mine.map(function (e) { return item("mine", e); }).join("") + '</div>' +
          '<div class="cv-add"><div class="cv-add-h">' + T("내 일정 추가", "Add an event") + '</div><div class="cv-add-r"><input id="calT" type="time" aria-label="' + T("시간", "Time") + '"><input id="calTitle" aria-label="' + T("일정 제목", "Event title") + '" maxlength="60" placeholder="' + T("예: 엔비디아 실적 확인", "e.g. Check NVDA earnings") + '"></div><div class="cv-add-r"><input id="calNote" aria-label="' + T("메모(선택)", "Note (optional)") + '" maxlength="200" placeholder="' + T("메모 (선택)", "Note (optional)") + '"><button class="cv-btn" onclick="addMyCal()">' + T("추가", "Add") + '</button></div></div></section>';
      }

      var upcoming = '<section class="cv-up"><div class="sec-h"><h2>' + (view === "week" ? T("이번 주 일정", "This week") : view === "list" ? T("앞으로의 일정", "All upcoming") : T("다가오는 일정", "Coming up")) + '</h2></div><div id="cvUp">' + upHtml() + '</div>' + (view === "list" ? '<p class="cv-nt">' + T("관심종목의 실적·배당은 ", "Watchlist earnings and dividends cover ") + title() + T("분까지 나와요. 다른 달은 월 보기에서 달을 넘겨 보세요.", " only. Switch months in the month view.") + '</p>' : "") + '</section>';

      var isNow = y === now.getFullYear() && m === now.getMonth();
      app.innerHTML = '<div class="cv">' +
        '<div class="cv-top"><div><div class="cv-kick">' + T("경제 캘린더", "Economic calendar") + '</div><h1>' + title() + '</h1><p>' + T("금리 결정·물가·고용 같은 주요 지표, 미국 증시 휴장일, 관심종목 실적을 한눈에 확인하세요.", "Rate decisions, inflation, jobs data, market holidays and your watchlist earnings — all in one place.") + '</p></div>' +
        '<div class="cv-nav"><button onclick="calNav(-1)" aria-label="' + T("이전 달", "Previous month") + '">‹</button>' + (isNow ? "" : '<button class="cv-tod" onclick="calToday()">' + T("오늘", "Today") + '</button>') + '<button onclick="calNav(1)" aria-label="' + T("다음 달", "Next month") + '">›</button></div></div>' +
        (window._relFail ? '<p class="cv-fail" role="status">' + T("공식 발표 일정을 불러오지 못해 일부가 빠져 있을 수 있어요.", "The official release schedule didn't load, so some events may be missing.") + ' <button type="button" class="btn-g" onclick="relRetry()">' + T("다시 시도", "Try again") + "</button></p>" : "") +
        hero +
        '<div class="cv-bar"><div class="seg" role="group" aria-label="' + T("보기 방식", "View") + '">' + [["month", T("월", "Month")], ["week", T("이번 주", "This week")], ["list", T("목록", "List")]].map(function (v) { return '<button type="button" class="' + (view === v[0] ? "on" : "") + '" aria-pressed="' + (view === v[0]) + '" onclick="calView(\'' + v[0] + '\')">' + v[1] + '</button>'; }).join("") + '</div>' +
        '<div class="cv-legend" role="group" aria-label="' + T("보일 종류", "Event types") + '">' + KINDS.map(function (k) { return '<button type="button" aria-pressed="' + on(k[0]) + '" onclick="calKind(\'' + k[0] + '\')"><i class="' + k[0] + '"></i>' + k[1] + '</button>'; }).join("") + '</div></div>' +
        (view === "list" ? '<input class="cv-q" type="search" value="' + esc(calQ) + '" oninput="calFind(this.value)" placeholder="' + T("일정 찾기 · 예: CPI, 고용, 엔비디아", "Find an event, e.g. CPI, jobs, NVDA") + '" aria-label="' + T("일정 찾기", "Find an event") + '">' : "") +
        (view !== "month" ? "" : '<div class="cv-cal"><div class="cv-wd">' + WD.map(function (w, i) { return '<span class="' + (i === 0 ? "sun" : i === 6 ? "sat" : "") + '">' + w + '</span>'; }).join("") + '</div><div class="cv-grid">' + cells + '</div></div>' + panel) + upcoming + '<div style="margin-top:16px">' + guide() + '</div></div>';

      var ek = y + "|" + m + "|" + getList("watchlist").length;
      if (window._earnCalKey !== ek && typeof loadEarningsCal === "function") { window._earnCalKey = ek; setTimeout(loadEarningsCal, 20); }
    };
  })();

  // ═══ v3 · Official releases (Fed · BEA · BLS — public domain) + licensed translation ═══
  (function () {
    // translation: Azure Translator (/api/translate) when configured, otherwise the existing AI path
    var _tr = window.translateTitles, _az = null;
    function azureOn() {
      if (_az !== null) return Promise.resolve(_az);
      return reqJson("/api/translate?config=1", undefined, 5000).then(function (r) { return r.d; }).catch(function () { return null; })
        .then(function (j) { _az = !!(j && j.azure); return _az; });
    }
    async function viaAzure(list) {
      var changed = false;
      for (var i = 0; i < list.length; i += 20) {
        var part = list.slice(i, i + 20);
        try {
          var r = await reqJson("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ titles: part.map(function (x) { return x.title; }) }) }, 12000); // 서버의 제한은 7초
          (r.d && r.d.items || []).forEach(function (t, k) { if (t) { part[k]._ko = t; changed = true; } });
        } catch (x) {}
      }
      return changed;
    }
    if (typeof _tr === "function") window.translateTitles = async function (items) { return _tr(items, (await azureOn()) ? viaAzure : null); };

    var SRC = { fed: T("연준", "Fed"), fed_speech: T("연준 연설", "Fed speech"), bea: T("美 경제분석국", "BEA"), bls: T("美 노동통계국", "BLS") };
    var off = null, offBusy = false;
    function dLabel(ts) { if (!ts) return ""; var d = new Date(ts * 1000); return EN ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : (d.getMonth() + 1) + "월 " + d.getDate() + "일"; }
    async function loadOfficial() {
      if (offBusy) return; offBusy = true;
      var paint = function () { if (state.view === "news" && state.newsOfficial) window.renderNews(); };
      try { var d = await finApi("official_news"); off = (d && d.news) || []; } catch (x) { off = []; }
      paint(); openPending();
      if (state.newsKo && !EN && off && off.length) try { // 원문을 먼저 보이고 번역은 되는 대로 바꿈
        var list = off, ok = await window.translateTitles(list), sums = list.filter(function (x) { return x.summary && !x._koSum; }).map(function (x) { return { title: x.summary, ref: x }; });
        if (ok && sums.length && (await azureOn())) { await viaAzure(sums); sums.forEach(function (s) { if (s._ko) s.ref._koSum = s._ko; }); }
        if (ok && off === list) paint();
      } catch (x) {}
      offBusy = false;
      if (off === null) loadOfficial(); // 번역하는 동안 다시 불러오라고 한 경우
    }
    function openPending() {
      var p = window._ofPending; if (!p || !off || !off.length) return;
      window._ofPending = null;
      var it = p.url ? off.find(function (x) { return x.url === p.url; }) : null;
      if (!it && p.match) { var re = new RegExp(p.match, "i"); it = off.find(function (x) { return re.test(x.title) && (!p.after || x.datetime * 1000 >= p.after); }); }
      if (!it) return;
      if (!detOpen[it.url]) window.ofToggle(it.url);
      setTimeout(function () { var el = document.querySelector('.of-card[data-u="' + CSS.escape(it.url) + '"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    }
    // 다른 화면(알림·캘린더)에서 특정 발표의 핵심 보기를 바로 연다
    window.openOfficial = function (p) {
      window._ofPending = p || null;
      if (state.view !== "news" && typeof switchView === "function") switchView("news");
      if (!state.newsOfficial) window.setNewsOfficial(true); else window.renderNews();
      if (off === null) { if (!offBusy) loadOfficial(); } else { off = null; loadOfficial(); }
    };
    // ── 핵심 문단 펼치기: 원문 문장을 그대로 뽑아(요약·왜곡 없음) 번역, FOMC 성명은 직전 성명과 비교 ──
    var det = {}, detOpen = {};
    var isFomc = function (it) { return /FOMC statement/i.test(it.title || ""); };
    async function koList(arr) {
      if (!arr.length || EN || !state.newsKo || !(await azureOn())) return arr.map(function () { return ""; });
      var objs = arr.map(function (s) { return { title: s }; });
      await viaAzure(objs);
      return objs.map(function (o) { return o._ko || ""; });
    }
    function lines(arr, ko, cls) {
      return arr.map(function (s, i) { return '<li class="' + (cls || "") + '">' + (ko[i] ? e(ko[i]) + '<small class="of-orig">' + e(s) + '</small>' : e(s)) + '</li>'; }).join("");
    }
    function detailHtml(it) {
      var d = det[it.url];
      if (!d || d.loading) return '<div class="of-det"><div class="skel" style="height:64px;border-radius:12px"></div></div>';
      if (d.err || !d.paras.length) return '<div class="of-det"><p class="of-dnote">' + T("핵심 문단을 가져오지 못했어요. 원문에서 확인해 주세요.", "Couldn't extract the key paragraphs. Please check the source.") + '</p></div>';
      var h = '<div class="of-det"><div class="of-dh">' + T("핵심 문단 (원문 그대로)", "Key paragraphs (verbatim)") + '</div><ol class="of-paras">' + lines(d.paras, d.koParas || []) + '</ol>';
      if (d.diff && (d.diff.added.length || d.diff.removed.length)) {
        h += '<div class="of-dh">' + T("직전 성명 대비 바뀐 문장", "Changed vs. previous statement") + ' <a href="' + e(d.diff.prevUrl) + '" target="_blank" rel="noopener noreferrer">' + T("직전 성명", "Previous") + ' ↗</a></div><ul class="of-diff">' +
          lines(d.diff.added, d.koAdded || [], "add") + lines(d.diff.removed, d.koRemoved || [], "del") + '</ul>';
      }
      var t = it.title || "", pg = /FOMC statement/i.test(t) ? "fomc" : it.kind === "bls" && /\bCPI\b|Consumer Price/i.test(t) ? "cpi" : it.kind === "bls" && /payroll|Employment Situation|jobless|unemployment/i.test(t) ? "jobs" : "";
      if (pg) h += '<a class="of-page" href="' + (EN ? "/en/" : "/") + pg + '" onclick="axTrack&&axTrack(\'official_page\',{page:\'' + pg + '\'})">📤 ' + T("최신 발표 페이지에서 공유·이미지 카드", "Share / image card on the latest-release page") + ' →</a>';
      return h + '<p class="of-dnote">' + T("요약이 아닌 원문 발췌" + ((d.koParas || []).some(Boolean) ? "이며, 번역은 기계 번역입니다." : "입니다.") + " 표·수치 전체는 원문에서 확인하세요.", "Verbatim excerpts, not a summary. See the source for full tables.") + '</p></div>';
    }
    function paintDetail(url) {
      var el = document.querySelector('.of-card[data-u="' + CSS.escape(url) + '"] .of-slot');
      var it = (off || []).find(function (x) { return x.url === url; });
      if (el && it) el.innerHTML = detOpen[url] ? detailHtml(it) : "";
      var btn = document.querySelector('.of-card[data-u="' + CSS.escape(url) + '"] .of-more');
      if (btn) btn.textContent = detOpen[url] ? T("접기 ▴", "Hide ▴") : (isFomc(it || {}) ? T("핵심·변화 보기 ▾", "Key points & changes ▾") : T("핵심 보기 ▾", "Key points ▾"));
    }
    window.ofToggle = async function (url) {
      detOpen[url] = !detOpen[url];
      paintDetail(url);
      if (!detOpen[url] || det[url]) return;
      det[url] = { loading: true };
      try { axTrack && axTrack("official_detail", { fomc: /monetary/.test(url) ? 1 : 0 }); } catch (x) {}
      try {
        var d = await finApi("official_detail", { url: url });
        det[url] = { paras: d.paras || [], diff: d.diff || null };
        paintDetail(url);
        var k = await koList(det[url].paras);
        det[url].koParas = k;
        if (det[url].diff) { det[url].koAdded = await koList(det[url].diff.added); det[url].koRemoved = await koList(det[url].diff.removed); }
      } catch (x) { det[url] = { err: true, paras: [] }; }
      paintDetail(url);
    };
    function card(it) {
      var ko = state.newsKo && !EN && it._ko, fomc = isFomc(it);
      return '<div class="of-card' + (fomc ? " fomc" : "") + '" data-u="' + e(it.url) + '">' +
        '<div class="of-top"><span class="of-src ' + e(it.kind) + '">' + e(SRC[it.kind] || it.source) + '</span>' + (fomc ? '<span class="of-src fomc">' + (it.pinned ? T("📌 최근 FOMC 성명", "📌 Latest FOMC") : "FOMC") + '</span>' : "") + '<span class="of-date">' + e(dLabel(it.datetime)) + '</span>' +
        '<a class="of-go" href="' + e(it.url) + '" target="_blank" rel="noopener noreferrer" onclick="axTrack&&axTrack(\'official_open\',{kind:\'' + e(it.kind) + '\'})">' + T("원문", "Source") + ' ↗</a></div>' +
        '<b>' + e(ko || it.title) + '</b>' + (ko ? '<small class="of-orig">' + e(it.title) + '</small>' : "") +
        (it.summary ? '<p>' + e((state.newsKo && !EN && it._koSum) || it.summary) + '</p>' : "") +
        '<button type="button" class="of-more" onclick="ofToggle(this.closest(\'.of-card\').dataset.u)">' + (detOpen[it.url] ? T("접기 ▴", "Hide ▴") : (fomc ? T("핵심·변화 보기 ▾", "Key points & changes ▾") : T("핵심 보기 ▾", "Key points ▾"))) + '</button>' +
        '<div class="of-slot">' + (detOpen[it.url] ? detailHtml(it) : "") + '</div></div>';
    }
    function nextStrip() {
      var nx = window._relNext ? window._relNext() : [];
      var on = window._relOn && window._relOn();
      var dd = function (ms) { var a = new Date(ms); a.setHours(0, 0, 0, 0); var b = new Date(); b.setHours(0, 0, 0, 0); var n = Math.round((a - b) / 864e5); return n === 0 ? T("오늘", "Today") : n === 1 ? T("내일", "Tomorrow") : (a.getMonth() + 1) + "/" + a.getDate(); };
      return '<div class="rel-strip"><div class="rel-hd"><b>' + T("다가오는 주요 발표", "Upcoming releases") + '</b>' +
        '<button type="button" class="chip' + (on ? " on" : "") + '" onclick="toggleRelAlert()">' + (on ? T("🔔 발표 알림 켜짐", "🔔 Alerts on") : T("🔕 발표 알림 켜기", "🔕 Turn on alerts")) + '</button></div>' +
        (nx.length ? '<div class="rel-row">' + nx.map(function (x) { return '<div class="rel-it"><span class="rel-when">' + e(dd(x.at)) + ' · ' + e(window._relHm(x.at)) + '</span><b>' + e(window._relTitle(x).replace(/^🇺🇸\s*/, "")) + '</b></div>'; }).join("") + '</div>'
          : '<div class="rel-empty">' + T("일정을 불러오는 중이에요…", "Loading schedule…") + '</div>') +
        '<small>' + T("사이트를 열어두면 발표 15분 전 알림, 발표 직후 핵심 보기 알림을 보내요. 일정: BLS·BEA·연준 공식 발표 일정.", "Keep the site open: alert 15 min before and a key-points alert right after. Schedule: official BLS, BEA, Fed calendars.") + '</small></div>';
    }
    function renderOfficial() {
      var body;
      if (off === null) { body = Array(5).fill('<div class="skel" style="height:96px;border-radius:16px;margin-bottom:10px"></div>').join(""); setTimeout(loadOfficial, 0); }
      else if (!off.length) body = '<div class="empty">' + T("공식 발표를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", "Couldn't load official releases. Please try again shortly.") + '</div>';
      else body = off.map(card).join("");
      document.getElementById("app").innerHTML =
        '<div class="of-head"><div><div class="cv-kick">' + T("공식 발표", "Official releases") + '</div><h1>' + T("미국 정부·연준 발표", "U.S. government & Fed releases") + '</h1>' +
        '<p>' + T("연준·경제분석국(BEA)·노동통계국(BLS)이 직접 낸 발표를 한국어로 빠르게. 제목을 누르면 원문으로 이동해요.", "Straight from the Federal Reserve, BEA and BLS. Tap a headline for the original release.") + '</p></div>' +
        '<div class="of-act"><button class="chip" onclick="setNewsOfficial(false)">‹ ' + T("뉴스", "News") + '</button>' + (EN ? "" : '<button class="chip ' + (state.newsKo ? "on" : "") + '" onclick="toggleNewsKo()">' + (state.newsKo ? "🇰🇷 한국어 ✓" : "🇬🇧 원문") + '</button>') + '</div></div>' +
        nextStrip() + (EN || typeof trNote !== "function" ? "" : trNote()) +
        '<div class="of-list">' + body + '</div>' +
        '<p class="of-note">' + T(((off || []).some(function (x) { return x._ko; }) ? "번역은 기계 번역이며 원문이 우선합니다. " : "") + "자료: Federal Reserve Board, U.S. Bureau of Economic Analysis, U.S. Bureau of Labor Statistics (미국 공공 자료).", "Sources: Federal Reserve Board, U.S. Bureau of Economic Analysis, U.S. Bureau of Labor Statistics (public domain).") + '</p>';
    }
    window.setNewsOfficial = function (on) {
      state.newsOfficial = !!on;
      if (on) { state.newsWatch = false; state.newsCountry = ""; try { axTrack && axTrack("news_official_tab", {}); } catch (x) {} }
      window.renderNews();
      if (!on && typeof loadNews === "function" && !window._news) loadNews(true);
    };
    var _rn = window.renderNews;
    if (typeof _rn === "function") window.renderNews = function () {
      if (state.newsOfficial) return renderOfficial();
      var r = _rn.apply(this, arguments);
      try {
        var w = document.querySelector('#app button[onclick^="setNewsWatch"]');
        if (w && !document.getElementById("ofChip")) {
          var b = document.createElement("button");
          b.id = "ofChip"; b.className = "chip of-chip"; b.style.whiteSpace = "nowrap";
          b.textContent = T("🏛 공식 발표", "🏛 Official");
          b.onclick = function () { window.setNewsOfficial(true); };
          w.parentNode.insertBefore(b, w);
        }
      } catch (x) {}
      return r;
    };
    ["setNewsWatch", "setNewsCountry"].forEach(function (n) {
      var f = window[n]; if (typeof f === "function") window[n] = function () { state.newsOfficial = false; return f.apply(this, arguments); };
    });
    var _ko = window.setNewsKo;
    if (typeof _ko === "function") window.setNewsKo = function (on) {
      if (state.view === "news" && state.newsOfficial) { state.newsKo = !!on; if (on) trSet(false); try { localStorage.setItem("newsKo", on ? "1" : "0"); } catch (x) {} renderOfficial(); if (on) loadOfficial(); return; }
      return _ko.apply(this, arguments);
    };

    // ═══ 주요 발표 일정(공식 BLS·BEA·FOMC) → 캘린더 반영 + 발표 알림 ═══
    var REL = [], EN_T = { jobs: "🇺🇸 Jobs Report (NFP)", cpi: "🇺🇸 CPI", ppi: "🇺🇸 PPI", jolts: "🇺🇸 JOLTS Job Openings", pce: "🇺🇸 PCE / Personal Income", gdp: "🇺🇸 GDP", fomc: "🇺🇸 FOMC Rate Decision" };
    function pad(n) { return String(n).padStart(2, "0"); }
    // 발표 날짜·시각은 보는 곳과 상관없이 한국어판은 한국시간, 영어판은 뉴욕시간(ET)
    function ymd(ms) { return dfmt(ms, "sv", { timeZone: TZ }); }
    function hm(ms) {
      if (EN) return dfmt(ms, "en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ }) + " ET";
      var p = dfmt(ms, "en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).split(":"), h = +p[0]; return (h < 12 ? "오전 " : "오후 ") + ((h % 12) || 12) + ":" + p[1];
    }
    function relKind(e) { return (e.id.match(/^(?:bls|bea)-(\w+)-|^(fomc)-/) || []).slice(1).filter(Boolean)[0] || ""; }
    function relTitle(e) { if (!EN) return e.t; var k = relKind(e), base = EN_T[k] || e.t; return k === "gdp" ? base + (/Advance/i.test(e.note) ? " (Advance)" : /Second/i.test(e.note) ? " (Second)" : /Third/i.test(e.note) ? " (Third)" : "") : base; }
    function mergeRel(list) {
      if (typeof ECON_EVENTS === "undefined") return;
      var today = ymd(Date.now());
      // 공식 일정이 들어오면, 하드코딩된 미국 일정(오늘 이후)은 공식 일정으로 대체
      if (list.length) for (var i = ECON_EVENTS.length - 1; i >= 0; i--) { var x = ECON_EVENTS[i]; if (!x.rid && x.d >= today && /^🇺🇸/.test(x.t)) ECON_EVENTS.splice(i, 1); }
      list.forEach(function (e) {
        if (ECON_EVENTS.some(function (x) { return x.rid === e.id; })) return;
        ECON_EVENTS.push({ d: ymd(e.at), t: relTitle(e), c: EN ? ({ "고용": "Employment", "물가": "Inflation", "성장": "Growth", "통화정책": "Monetary policy" }[e.c] || e.c) : e.c,
          note: T("한국시간 ", "") + hm(e.at) + T(" 발표 (뉴욕 " + dfmt(e.at, "en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit" }) + ")", " release") + (relKind(e) === "fomc" ? " · " + T(e.note, /SEP/.test(e.note) ? "Statement + SEP/dot plot" : "Statement, then press conference") : ""),
          rid: e.id, at: e.at, match: e.match });
      });
      ECON_EVENTS.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0); });
      try { if (typeof renderEconCal === "function") renderEconCal(); } catch (x) {}
      try { if (state.view === "cal") keepTyping("app", render); } catch (x) {} // 쓰던 일정 제목이 지워지지 않게
      try { if (state.view === "news" && state.newsOfficial) renderOfficial(); } catch (x) {}
      try { if (window._homeCalPaint) window._homeCalPaint(); } catch (x) {}
      try { checkEconReminders(); } catch (x) {} // 🔔를 눌러 둔 날의 일정은 여기서 들어오므로 다시 확인
    }
    // 미국 밖 중앙은행의 금리 결정일(은행이 공개한 일정, 서버의 _cb_dates.js): 제목, 현지 시간대(정해진 발표 시각이 있을 때), 도시 또는 발표 안내, 함께 나오는 보고서
    var CBN = {
      ecb: [T("🇪🇺 ECB 기준금리 결정", "🇪🇺 ECB rate decision"), "Europe/Berlin", T("프랑크푸르트", "Frankfurt")],
      boe: [T("🇬🇧 BoE 기준금리 결정", "🇬🇧 BoE rate decision"), "Europe/London", T("런던", "London"), T("통화정책보고서", "Monetary Policy Report")],
      boj: [T("🇯🇵 BoJ 금융정책결정회의", "🇯🇵 BoJ monetary policy meeting"), "", T("회의가 끝나면 바로 발표", "Released right after the meeting, # in Tokyo"), T("전망 보고서", "Outlook Report")],
      bok: [T("🇰🇷 한국은행 기준금리 결정", "🇰🇷 Bank of Korea rate decision"), "", T("회의 당일 발표", "Announced after the meeting, # in Seoul")],
      lpr: [T("🇨🇳 PBoC 대출우대금리(LPR)", "🇨🇳 PBoC loan prime rate (LPR)"), "Asia/Shanghai", T("베이징", "Beijing")]
    };
    function mergeWorld(list) {
      if (typeof ECON_EVENTS === "undefined") return;
      (list || []).forEach(function (w) {
        // 발표 시각이 없는 도쿄·서울 일정: 미국 동부에서는 전날 저녁이므로 영어판은 전날에 두고 현지 날짜를 적음
        var n = CBN[w.b], d = w.at ? ymd(w.at) : EN ? new Date(Date.parse(w.d) - 864e5).toISOString().slice(0, 10) : w.d;
        if (!n || ECON_EVENTS.some(function (x) { return x.rid === w.id || (!x.rid && x.d === d && x.t === n[0]); })) return;
        var there = w.at ? dfmt(w.at, "en-GB", { timeZone: n[1], hour: "2-digit", minute: "2-digit" }) : "";
        ECON_EVENTS.push({ d: d, at: w.at, rid: w.id, t: n[0], c: T("통화정책", "Monetary policy"),
          note: (w.at ? T("한국시간 ", "") + hm(w.at) + T(" 발표 (" + n[2] + " " + there + ")", " (" + there + " in " + n[2] + ")") : n[2].replace("#", dfmt(w.d, "en-US", { month: "short", day: "numeric", timeZone: "UTC" }))) + (w.rep && n[3] ? " · " + n[3] : "") });
      });
    }
    async function loadRel() {
      var cached = null;
      try { cached = JSON.parse(localStorage.getItem("relCal") || "null"); } catch (x) {}
      if (cached && Date.now() - cached.ts < 6 * 3600e3 && cached.events && cached.world) { REL = cached.events; mergeWorld(cached.world); mergeRel(REL); return; }
      try {
        var d = await finApi("release_cal"), kind = function (e) { return e.id.replace(/-\d+$/, ""); }, has = {}, part = d && d.partial;
        REL = (d && d.events) || []; REL.forEach(function (e) { has[kind(e)] = 1; });
        if (part && cached && cached.events) REL = REL.concat(cached.events.filter(function (e) { return !has[kind(e)]; })); // 출처 한 곳이 잠깐 끊긴 목록: 전에 받은 일정으로 채우고 저장하지 않음
        if (REL.length && !part) { try { localStorage.setItem("relCal", JSON.stringify({ ts: Date.now(), events: REL, world: d.world || [] })); } catch (x) {} }
        window._relFail = !REL.length || !!(part && !(cached && cached.events)); mergeWorld(d && d.world); mergeRel(REL);
      } catch (x) { window._relFail = !(cached && cached.events); if (cached && cached.events) { REL = cached.events; mergeWorld(cached.world); } mergeRel(REL); }
    }
    window.relRetry = function () { return loadRel(); };

    // 알림: '주요 발표 알림'을 켰거나, 캘린더에서 그 날짜에 🔔를 눌렀으면 대상
    function relOn() { try { return localStorage.getItem("relAlert") === "1"; } catch (x) { return false; } }
    function notified() { try { return JSON.parse(localStorage.getItem("relNotified") || "[]"); } catch (x) { return []; } }
    function markNotified(k) { var l = notified(); l.push(k); try { localStorage.setItem("relNotified", JSON.stringify(l.slice(-200))); } catch (x) {} }
    function alertable(e) { var rem = (typeof getList === "function" ? getList("econRemind") : []) || []; return relOn() || rem.indexOf(ymd(e.at)) >= 0; }
    function notify(title, body, onClick) {
      var shown = false;
      try {
        if (window.Notification && Notification.permission === "granted") {
          var n = new Notification(title, { body: body, tag: title + body, icon: "/icon-192.png" });
          n.onclick = function () { try { window.focus(); } catch (x) {} n.close(); onClick && onClick(); };
          shown = true;
        }
      } catch (x) {}
      if (typeof toast === "function") toast((shown ? "" : "🔔 ") + body);
      if (!shown && onClick) showRelBanner(title, body, onClick);
    }
    function showRelBanner(title, body, onClick) {
      var old = document.getElementById("relBanner"); if (old) old.remove();
      var b = document.createElement("div"); b.id = "relBanner"; b.className = "rel-banner";
      b.innerHTML = '<div><b>' + e(title) + '</b><span>' + e(body) + '</span></div><button type="button" class="rel-go">' + T("핵심 보기", "Key points") + ' ›</button><button type="button" class="rel-x" aria-label="' + T("닫기", "Close") + '">✕</button>';
      b.querySelector(".rel-go").onclick = function () { b.remove(); onClick(); };
      b.querySelector(".rel-x").onclick = function () { b.remove(); };
      document.body.appendChild(b);
    }
    var lastPoll = 0;
    async function tick() {
      if (!REL.length) return;
      var now = Date.now(), done = notified();
      for (var i = 0; i < REL.length; i++) {
        var ev = REL[i]; if (!alertable(ev)) continue;
        var title = relTitle(ev);
        if (now >= ev.at - 15 * 60e3 && now < ev.at && done.indexOf("pre:" + ev.id) < 0) {
          markNotified("pre:" + ev.id);
          notify(T("곧 발표돼요", "Releasing soon"), title + T(" · " + hm(ev.at) + " 발표", " at " + hm(ev.at)));
        }
        if (now >= ev.at + 2 * 60e3 && now < ev.at + 6 * 3600e3 && done.indexOf("post:" + ev.id) < 0 && now - lastPoll > 3 * 60e3) {
          lastPoll = now;
          try {
            var d = await finApi("official_news", { b: String(Math.floor(now / 180e3)) });
            var re = new RegExp(ev.match, "i");
            var hit = ((d && d.news) || []).find(function (x) { return re.test(x.title) && x.datetime * 1000 >= ev.at - 3 * 3600e3; });
            if (hit) {
              markNotified("post:" + ev.id);
              try { axTrack && axTrack("release_alert", { kind: relKind(ev) }); } catch (x) {}
              (function (h, evx) {
                notify(T("발표됐어요 · ", "Just released · ") + relTitle(evx), h.title, function () { window.openOfficial({ url: h.url }); try { axTrack && axTrack("release_alert_open", { kind: relKind(evx) }); } catch (x) {} });
              })(hit, ev);
            }
          } catch (x) {}
        }
      }
    }
    window.toggleRelAlert = function () {
      var on = !relOn();
      try { localStorage.setItem("relAlert", on ? "1" : "0"); } catch (x) {}
      if (on) {
        try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch (x) {}
        if (typeof toast === "function") toast(T("주요 발표 알림을 켰어요 · 사이트를 열어두면 발표 15분 전과 발표 직후에 알려드려요", "Release alerts on · keep the site open to get alerts 15 min before and right after each release"));
      }
      try { axTrack && axTrack("release_alert_toggle", { on: on ? 1 : 0 }); } catch (x) {}
      if (state.view === "news" && state.newsOfficial) renderOfficial();
    };
    window._relOn = relOn;
    window._relNext = function () { var now = Date.now(); return REL.filter(function (x) { return x.at > now; }).slice(0, 3); };
    window._relTitle = relTitle; window._relHm = hm;    // 일정은 바로 불러와 첫 화면 문장에 함께 표시, 알림 확인만 잠시 뒤에
    var relReady = loadRel(); setTimeout(function () { relReady.then(tick); }, 1500);
    setInterval(tick, 60e3);
  })();

  /* ---------- 종목 화면: 머리글이 화면 밖으로 나가면 이름·가격을 위에 한 줄로 표시 ---------- */
  (function () {
    var bar = document.createElement("button"), nm = document.createElement("b"), px = document.createElement("span"), ch = document.createElement("span"), seen = null, mo = null, wait = false;
    bar.type = "button"; bar.className = "sd-mini"; bar.hidden = true; bar.title = T("맨 위로", "Back to top");
    bar.appendChild(nm); bar.appendChild(px); bar.appendChild(ch); document.body.appendChild(bar);
    bar.onclick = function () { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    function put(el, v) { if (el.textContent !== v) el.textContent = v; }
    function paint() {
      wait = false;
      var h = document.querySelector("#app .sd-head");
      if (h !== seen) { if (mo) mo.disconnect(); mo = null; seen = h; if (h) { mo = new MutationObserver(ask); mo.observe(h, { subtree: true, childList: true, characterData: true }); } }
      var show = !!h && h.getBoundingClientRect().bottom < 0;
      if (show) {
        var n = h.querySelector(".sd-name"), p = document.getElementById("hdrPx"), c = document.getElementById("hdrCh");
        put(nm, n ? n.textContent.trim() : ""); put(px, p ? p.textContent.trim() : ""); put(ch, c ? c.textContent.trim() : ""); ch.style.color = c ? c.style.color : "";
      }
      if (bar.hidden === show) bar.hidden = !show;
    }
    function ask() { if (!wait) { wait = true; requestAnimationFrame(paint); } }
    window.addEventListener("scroll", ask, { passive: true });
    var app = document.getElementById("app"); if (app) new MutationObserver(ask).observe(app, { childList: true });
  })();
})();
