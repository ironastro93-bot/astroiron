/* ASTRO IRON — track.js
   Product analytics for the MVP: which screens and features people actually use.
   Sends GA4 events through the app's existing gtag setup, plus a feedback button (stored in Firestore "feedback").

   Events (GA4):
     view_screen   {screen, prev}          every screen / stock-tab change
     screen_time   {screen, seconds}       time spent on the screen just left (≥3s)
     stock_open    {symbol, from}
     ai_analysis_run {symbol}
     chart_period  {period}
     news_translate {to}                   Korean translation on/off
     watchlist_toggle {symbol}
     calendar_event_info / calendar_add
     paper_order   {}
     board_post    {}
     feedback_open / feedback_submit {rating, uses}
   Every event carries site_lang (ko/en). */
(function () {
  "use strict";
  var EN = !!window.EN_SITE || document.documentElement.lang === "en";
  function T(ko, en) { return EN ? en : ko; }

  // ── send (queue until gtag is ready — GA loads lazily) ──
  var q = [];
  function send(name, params) {
    var p = Object.assign({ site_lang: EN ? "en" : "ko" }, params || {});
    if (window.gtag && window._gaInit) { try { window.gtag("event", name, p); } catch (e) {} }
    else q.push([name, p]);
  }
  window.axTrack = send;
  var flushT = setInterval(function () {
    if (!(window.gtag && window._gaInit)) return;
    while (q.length) { var x = q.shift(); try { window.gtag("event", x[0], x[1]); } catch (e) {} }
  }, 1000);
  setTimeout(function () { clearInterval(flushT); }, 120000);

  // ── wrap global functions (inline onclick handlers resolve through window) ──
  function wrap(name, fn) {
    var orig = window[name];
    if (typeof orig !== "function" || orig._ax) return;
    var w = function () { try { fn.apply(this, arguments); } catch (e) {} return orig.apply(this, arguments); };
    w._ax = true; window[name] = w;
  }
  function screenKey() {
    try {
      var v = state.view || "home";
      if (v === "stock") return "stock_" + (state.tab || "overview");
      return v;
    } catch (e) { return "unknown"; }
  }
  function sym() { try { return (state.data && state.data.symbol) || ""; } catch (e) { return ""; } }

  // ── screen views + time on screen ──
  var cur = null, since = Date.now();
  function leave() {
    if (!cur) return;
    var s = Math.round((Date.now() - since) / 1000);
    if (s >= 3) send("screen_time", { screen: cur, seconds: Math.min(s, 3600) });
  }
  function onRender() {
    var k = screenKey();
    if (k === cur) return;
    leave();
    send("view_screen", { screen: k, prev: cur || "(entry)" });
    cur = k; since = Date.now();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { leave(); since = Date.now(); }
    else since = Date.now();
  });

  function wire() {
    var _render = window.render;
    if (typeof _render === "function" && !_render._ax) {
      window.render = function () { var r = _render.apply(this, arguments); try { onRender(); } catch (e) {} return r; };
      window.render._ax = true;
    }
    wrap("loadStock", function (s) { send("stock_open", { symbol: String(s || "").toUpperCase(), from: cur || "(entry)" }); });
    wrap("runAiAnalysis", function () { send("ai_analysis_run", { symbol: sym() }); });
    wrap("setNewsKo", function (on) { send("news_translate", { to: on ? "ko" : "original" }); });
    wrap("toggleWatch", function (s) { send("watchlist_toggle", { symbol: String(s || sym()).toUpperCase() }); });
    wrap("evInfo", function (n) { send("calendar_event_info", { event: String(n || "").replace(/^[^가-힣A-Za-z]+/, "").slice(0, 60) }); });
    wrap("addMyCal", function () { send("calendar_add", {}); });
    wrap("ppSubmit", function () { send("paper_order", {}); });
    // 모의투자는 탭을 열 때 따로 불러오므로, 불러온 뒤에 다시 연결
    window.addEventListener("ax-paper-loaded", function () { wrap("ppSubmit", function () { send("paper_order", {}); }); });
    wrap("addBoard", function () { send("board_post", {}); });
    try { onRender(); } catch (e) {}
  }
  // chart period pills (home hero + stock chart)
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".hc-per");
    if (b) send("chart_period", { period: b.dataset.p || "", screen: cur || "" });
  }, true);

  // ── feedback ──
  var USES = [
    ["news", T("해외뉴스 번역", "Translated news")], ["ai", T("AI 종목 분석", "AI stock analysis")], ["chart", T("시세·차트", "Quotes & charts")],
    ["cal", T("경제 캘린더", "Economic calendar")], ["paper", T("모의투자", "Paper trading")], ["board", T("토론방", "Discussion")], ["map", T("세계지도", "World map")]
  ];
  var FACES = ["😞", "🙁", "😐", "🙂", "🤩"];
  var fb = { rating: 0, uses: [] };
  function fbHTML() {
    return '<h2 class="ax-h">' + T("ASTRO IRON 어떠세요?", "How's ASTRO IRON?") + '</h2>' +
      '<p class="ax-sub">' + T("30초면 끝나요. 남겨주신 의견으로 필요한 기능은 키우고, 안 쓰는 건 정리할게요.", "Takes 30 seconds. We'll grow what you use and cut what you don't.") + '</p>' +
      '<div class="fb-faces" role="radiogroup" aria-label="' + T("만족도", "Rating") + '">' + FACES.map(function (f, i) {
        return '<button type="button" role="radio" aria-checked="' + (fb.rating === i + 1) + '" class="' + (fb.rating === i + 1 ? "on" : "") + '" onclick="axFbRate(' + (i + 1) + ')">' + f + '</button>';
      }).join("") + '</div>' +
      '<div class="ax-sec">' + T("가장 쓸모 있는 기능 (여러 개 선택)", "Most useful features (pick any)") + '</div>' +
      '<div class="fb-chips">' + USES.map(function (u) {
        var on = fb.uses.indexOf(u[0]) >= 0;
        return '<button type="button" aria-pressed="' + on + '" class="' + (on ? "on" : "") + '" onclick="axFbUse(\'' + u[0] + '\')">' + u[1] + '</button>';
      }).join("") + '</div>' +
      '<div class="ax-sec">' + T("불편한 점 · 바라는 기능", "What's missing or annoying?") + '</div>' +
      '<form class="ax-form" onsubmit="return axFbSend(event)">' +
      '<textarea id="fbText" maxlength="2000" rows="4" placeholder="' + T("예: 뉴스 번역이 더 빨랐으면 좋겠어요", "e.g. I wish news translations loaded faster") + '"></textarea>' +
      '<input id="fbEmail" type="email" maxlength="120" autocomplete="email" placeholder="' + T("답변 받을 이메일 (선택)", "Email for a reply (optional)") + '">' +
      '<button class="ax-btn" type="submit">' + T("보내기", "Send") + '</button></form><div id="axMsg" class="ax-msg" role="alert"></div>';
  }
  function keep() { return { t: (document.getElementById("fbText") || {}).value || "", m: (document.getElementById("fbEmail") || {}).value || "" }; }
  function redraw() {
    var k = keep(), box = document.querySelector('#axSheet .ax[data-id="feedback"]'); if (!box) return;
    box.innerHTML = '<button class="ax-x" onclick="axClose()" aria-label="' + T("닫기", "Close") + '">✕</button>' + fbHTML();
    document.getElementById("fbText").value = k.t; document.getElementById("fbEmail").value = k.m;
  }
  window.axFeedback = function (src) {
    if (typeof window.axSheet !== "function") return;
    fb = { rating: 0, uses: [] };
    window.axSheet("feedback", fbHTML());
    send("feedback_open", { from: src || "button", screen: cur || "" });
    try { localStorage.setItem("fbSeen", "1"); } catch (e) {}
    var n = document.getElementById("fbNudge"); if (n) n.remove();
  };
  window.axFbRate = function (r) { fb.rating = r; redraw(); };
  window.axFbUse = function (u) { var i = fb.uses.indexOf(u); if (i >= 0) fb.uses.splice(i, 1); else fb.uses.push(u); redraw(); };
  window.axFbSend = async function (ev) {
    ev.preventDefault();
    var text = (document.getElementById("fbText").value || "").trim(), email = (document.getElementById("fbEmail").value || "").trim();
    var m = document.getElementById("axMsg");
    if (!fb.rating && !text && !fb.uses.length) { m.className = "ax-msg err"; m.textContent = T("별점이나 의견을 하나 이상 남겨주세요.", "Pick a rating or write a note."); return false; }
    var btn = document.querySelector("#axSheet .ax-btn"); if (btn) { btn.disabled = true; btn.classList.add("busy"); }
    send("feedback_submit", { rating: fb.rating, uses: fb.uses.join(","), has_text: text ? 1 : 0, screen: cur || "" });
    var doc = { rating: fb.rating, uses: fb.uses.slice(0, 10), text: text.slice(0, 2000), email: email.slice(0, 120), screen: String(cur || "").slice(0, 40), lang: EN ? "en" : "ko", ua: String(navigator.userAgent).slice(0, 160), uid: "" };
    try {
      var f = typeof _fb !== "undefined" ? _fb : null;
      if (f && !f.ready && typeof initFirebase === "function") await initFirebase();
      f = typeof _fb !== "undefined" ? _fb : null;
      if (!f || !f.db) throw new Error("db");
      if (f.user) doc.uid = f.user.uid;
      doc.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await f.db.collection("feedback").add(doc);
      window.axSheet("feedback", '<div class="ax-brand"><span class="ax-logo ok">✓</span></div><h2 class="ax-h">' + T("고마워요!", "Thank you!") + '</h2><p class="ax-sub">' + T("보내주신 의견은 바로 다음 업데이트에 반영할게요.", "Your feedback goes straight into the next update.") + '</p><button class="ax-btn" onclick="axClose()">' + T("닫기", "Close") + '</button>');
      try { localStorage.setItem("fbSent", String(Date.now())); } catch (e) {}
    } catch (e) {
      if (btn) { btn.disabled = false; btn.classList.remove("busy"); }
      var body = encodeURIComponent("rating: " + fb.rating + "\nuses: " + fb.uses.join(", ") + "\n\n" + text);
      m.className = "ax-msg err";
      m.innerHTML = T("전송에 실패했어요. ", "Couldn't send. ") + '<a href="mailto:ironastro93@gmail.com?subject=' + encodeURIComponent("ASTRO IRON feedback") + "&body=" + body + '">' + T("이메일로 보내기", "Send by email") + "</a>";
    }
    return false;
  };

  // floating button + one-time nudge for returning visitors
  function mountFab() {
    if (document.getElementById("fbFab")) return;
    var b = document.createElement("button");
    b.id = "fbFab"; b.type = "button"; b.className = "fb-fab";
    b.setAttribute("aria-label", T("의견 보내기", "Send feedback"));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 5h16v11H9l-5 4z"/></svg><span>' + T("의견", "Feedback") + "</span>";
    b.onclick = function () { window.axFeedback("button"); };
    document.body.appendChild(b);
    var visits = 0;
    try { visits = (+localStorage.getItem("visits") || 0) + 1; localStorage.setItem("visits", String(visits)); } catch (e) {}
    var seen = false; try { seen = !!localStorage.getItem("fbSeen"); } catch (e) {}
    if (visits >= 3 && !seen) setTimeout(function () {
      if (document.getElementById("axSheet")) return;
      var n = document.createElement("div"); n.id = "fbNudge"; n.className = "fb-nudge";
      n.innerHTML = '<span>' + T("자주 와주셔서 고마워요 🙌 30초만 의견 주실래요?", "Thanks for coming back 🙌 Got 30 seconds for feedback?") + '</span><button onclick="axFeedback(\'nudge\')">' + T("좋아요", "Sure") + '</button><button class="x" aria-label="' + T("닫기", "Close") + '" onclick="this.parentNode.remove();try{localStorage.setItem(\'fbSeen\',\'1\')}catch(e){}">✕</button>';
      document.body.appendChild(n);
      send("feedback_nudge_shown", {});
    }, 60000);
  }

  function boot() { wire(); mountFab(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 0); });
  else boot();
})();
