/* 쿠키 동의 — 앱과 정적 페이지가 함께 쓴다. 동의하기 전에는 Google Analytics를 불러오지 않는다(개인정보처리방침 6항).
   선택은 이 기기의 localStorage "cookieConsent"(granted | denied)에만 저장. 다시 고르기: cookieSettings() */
(function () {
  var GA = "G-9GQYWQ2GEQ", KEY = "cookieConsent", EN = /^en/i.test(document.documentElement.lang || ""), loaded = false;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function loadGA() {
    if (typeof window.initGA === "function") { window.initGA(); return; } // 앱(js/app-*.js)
    if (loaded) return; loaded = true;
    var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA; document.head.appendChild(s);
  }
  function dropGA() { // 거부하면 이미 있던 분석 쿠키도 지운다
    try {
      window["ga-disable-" + GA] = true;
      var h = location.hostname.replace(/^www\./, "");
      document.cookie.split(";").forEach(function (c) {
        var n = c.split("=")[0].trim(); if (!/^_ga/.test(n)) return;
        ["", ";domain=" + h, ";domain=." + h].forEach(function (d) { document.cookie = n + "=;path=/;max-age=0" + d; });
      });
    } catch (e) {}
  }
  function lifted() { // 안내가 화면 아래에서 차지한 높이. 아래에 붙는 버튼(모의투자 주문하기)이 이만큼 올라가 가려지지 않게 한다
    var b = document.getElementById("cookieBar"), r = document.documentElement.style;
    if (b) r.setProperty("--ck", parseFloat(b.style.bottom) + b.offsetHeight + "px"); else r.removeProperty("--ck");
  }
  function close() { var b = document.getElementById("cookieBar"); if (b) b.remove(); lifted(); }
  function choose(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    close();
    if (v === "granted") { window["ga-disable-" + GA] = false; loadGA(); } else dropGA();
  }
  function show() {
    close();
    var b = document.createElement("div"), nav = document.getElementById("bnav");
    var lift = nav && getComputedStyle(nav).display !== "none" ? nav.offsetHeight : 0;
    b.id = "cookieBar"; b.setAttribute("role", "region"); b.setAttribute("aria-label", EN ? "Cookie choice" : "쿠키 선택");
    b.style.cssText = "position:fixed;left:12px;right:12px;bottom:" + (lift + 12) + "px;max-width:640px;margin:0 auto;z-index:200;box-sizing:border-box;background:var(--card,#fff);color:var(--sub,#4B5565);border:1px solid var(--line-d,#D3D8E0);border-radius:14px;padding:12px 14px;box-shadow:0 10px 34px rgba(0,0,0,.28);font-size:12.5px;line-height:1.5;display:flex;gap:10px 12px;align-items:center;flex-wrap:wrap";
    var btn = "min-height:38px;padding:0 18px;border-radius:9px;font:inherit;font-weight:700;cursor:pointer;border:1px solid var(--line-d,#D3D8E0);background:var(--soft,#F5F7FA);color:var(--ink,#0F172A)";
    b.innerHTML = '<div style="flex:1;min-width:210px">' + (EN ? 'May we use cookies to count visits (Google Analytics)? Everything works either way. <a href="/en/privacy.html" style="color:var(--accent,#2563EB);text-decoration:underline;padding:4px 2px">Privacy</a>'
      : '방문 통계(Google Analytics)에 쿠키를 써도 될까요? 거부해도 모든 기능을 그대로 쓸 수 있어요. <a href="/privacy.html" style="color:var(--accent,#2563EB);text-decoration:underline;padding:4px 2px">자세히</a>') +
      '</div><div style="display:flex;gap:8px"><button type="button" data-v="denied" style="' + btn + '">' + (EN ? "Decline" : "거부") + '</button><button type="button" data-v="granted" style="' + btn + '">' + (EN ? "Accept" : "동의") + "</button></div>";
    b.addEventListener("click", function (e) { var v = e.target.getAttribute && e.target.getAttribute("data-v"); if (v) choose(v); });
    document.body.appendChild(b); lifted();
  }
  window.cookieSettings = show;
  window.addEventListener("resize", lifted);
  function start() { var v = get(); if (v === "granted") loadGA(); else if (v !== "denied") (window.requestIdleCallback || setTimeout)(show, window.requestIdleCallback ? { timeout: 1500 } : 300); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
