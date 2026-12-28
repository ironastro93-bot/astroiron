/* ASTRO IRON — account.js
   Login sheet (Google · email · Kakao · Naver), Premium checkout (Toss Payments on the Korean site,
   Lemon Squeezy on the English site) and display settings (theme / accent / text size).
   Loaded after the app scripts on / and /en/; overrides fbLogin, fillBuyBox, startPurchase and the theme button. */
(function () {
  "use strict";
  var EN = !!window.EN_SITE || document.documentElement.lang === "en";
  function T(ko, en) { return EN ? en : ko; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function say(m) { try { toast(m); } catch (e) {} }
  function fb() { return typeof _fb !== "undefined" ? _fb : null; }
  function user() { var f = fb(); return f && f.user; }

  // ───────────────────────── sheet (shared modal) ─────────────────────────
  function sheet(id, html) {
    closeSheet();
    var bg = document.createElement("div");
    bg.className = "ax-bg"; bg.id = "axSheet"; bg.setAttribute("role", "dialog"); bg.setAttribute("aria-modal", "true");
    bg.innerHTML = '<div class="ax" data-id="' + id + '"><button class="ax-x" onclick="axClose()" aria-label="' + T("닫기", "Close") + '">✕</button>' + html + '</div>';
    bg.addEventListener("click", function (e) { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    document.addEventListener("keydown", escKey);
    requestAnimationFrame(function () { bg.classList.add("on"); });
    return bg;
  }
  function escKey(e) { if (e.key === "Escape") closeSheet(); }
  function closeSheet() { var o = document.getElementById("axSheet"); if (o) o.remove(); document.removeEventListener("keydown", escKey); }
  window.axClose = closeSheet;
  window.axSheet = sheet;

  // ───────────────────────── Firebase helpers ─────────────────────────
  async function ensureFb() {
    var f = fb(); if (!f) return null;
    if (!f.ready && typeof initFirebase === "function") { try { await initFirebase(); } catch (e) {} }
    f = fb(); if (f && f.auth) { try { f.auth.languageCode = EN ? "en" : "ko"; } catch (e) {} }
    return f && f.auth ? f : null;
  }
  function waitUser(ms) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function tick() { if (user()) return res(user()); if (Date.now() - t0 > ms) return res(null); setTimeout(tick, 250); })();
    });
  }
  function afterLogin() {
    closeSheet();
    try { updateAuthUI(); } catch (e) {}
    var next = sessionStorage.getItem("axAfter"); sessionStorage.removeItem("axAfter");
    if (next === "pay") setTimeout(function () { window.axPay(); }, 300);
  }

  // ───────────────────────── login sheet ─────────────────────────
  var _social = null;
  function socialCfg() {
    if (_social) return Promise.resolve(_social);
    return fetch("/api/auth-social?config=1").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) { _social = j || {}; return _social; });
  }
  var _googleLogin = window.fbLogin;
  var mode = "in";

  function loginHTML(cfg) {
    var g = '<button class="ax-sso google" onclick="axGoogle()"><svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' + T("Google로 계속하기", "Continue with Google") + '</button>';
    var k = cfg.kakao ? '<button class="ax-sso kakao" onclick="axSocial(\'kakao\')"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#191919" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>' + T("카카오로 계속하기", "Continue with Kakao") + '</button>' : "";
    var n = cfg.naver ? '<button class="ax-sso naver" onclick="axSocial(\'naver\')"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="#fff" d="M16.3 12.8 7.4 0H0v24h7.7V11.2L16.6 24H24V0h-7.7z"/></svg>' + T("네이버로 계속하기", "Continue with Naver") + '</button>' : "";
    var up = mode === "up", reset = mode === "reset";
    var form = reset
      ? '<form class="ax-form" onsubmit="return axReset(event)"><p class="ax-p">' + T("가입한 이메일로 비밀번호 재설정 링크를 보내드려요.", "We'll email you a link to reset your password.") + '</p><input id="axEmail" type="email" autocomplete="email" required placeholder="' + T("이메일", "Email") + '"><button class="ax-btn" type="submit">' + T("재설정 링크 보내기", "Send reset link") + '</button><button type="button" class="ax-link" onclick="axMode(\'in\')">‹ ' + T("로그인으로 돌아가기", "Back to sign in") + '</button></form>'
      : '<div class="ax-tabs" role="tablist"><button role="tab" aria-selected="' + !up + '" class="' + (!up ? "on" : "") + '" onclick="axMode(\'in\')">' + T("로그인", "Sign in") + '</button><button role="tab" aria-selected="' + up + '" class="' + (up ? "on" : "") + '" onclick="axMode(\'up\')">' + T("회원가입", "Create account") + '</button></div>' +
        '<form class="ax-form" onsubmit="return axEmailSubmit(event)">' +
        '<input id="axEmail" type="email" autocomplete="email" required placeholder="' + T("이메일", "Email") + '">' +
        '<div class="ax-pw"><input id="axPw" type="password" autocomplete="' + (up ? "new-password" : "current-password") + '" required minlength="' + (up ? 8 : 6) + '" placeholder="' + (up ? T("비밀번호 (8자 이상)", "Password (8+ characters)") : T("비밀번호", "Password")) + '"><button type="button" onclick="axPwToggle()" aria-label="' + T("비밀번호 보기", "Show password") + '">👁</button></div>' +
        '<button class="ax-btn" type="submit">' + (up ? T("가입하고 시작하기", "Create account") : T("로그인", "Sign in")) + '</button>' +
        (up ? "" : '<button type="button" class="ax-link" onclick="axMode(\'reset\')">' + T("비밀번호를 잊으셨나요?", "Forgot password?") + '</button>') + '</form>';
    return '<div class="ax-brand"><span class="ax-logo">AI</span></div>' +
      '<h2 class="ax-h">' + (reset ? T("비밀번호 재설정", "Reset password") : up ? T("ASTRO IRON 시작하기", "Join ASTRO IRON") : T("다시 만나 반가워요", "Welcome back")) + '</h2>' +
      '<p class="ax-sub">' + T("관심종목·포트폴리오·알림·일정이 모든 기기에서 이어져요. 모의투자와 메모는 이 기기에만 남아요.", "Your watchlist, portfolio, alerts and events sync across devices. Paper trading and memos stay on this device.") + '</p>' +
      (reset ? "" : '<div class="ax-ssos">' + k + n + g + '</div><div class="ax-or"><span>' + T("또는 이메일로", "or with email") + '</span></div>') +
      form + '<div id="axMsg" class="ax-msg" role="alert"></div>' +
      '<p class="ax-terms">' + T('계속하면 <a href="/terms.html" target="_blank">이용약관</a>과 <a href="/privacy.html" target="_blank">개인정보처리방침</a>에 동의하는 것으로 간주돼요.', 'By continuing you agree to the <a href="/terms.html" target="_blank">Terms</a> and <a href="/privacy.html" target="_blank">Privacy Policy</a>.') + '</p>';
  }
  function openLogin(m) {
    if (m) mode = m;
    socialCfg().then(function (cfg) {
      sheet("login", loginHTML(cfg));
      var e = document.getElementById("axEmail"); if (e && window.matchMedia("(pointer:fine)").matches) e.focus();
    });
    try { trackEvent("login_open", { mode: mode }); } catch (e) {}
  }
  window.axLogin = openLogin;
  window.fbLogin = function () { openLogin("in"); };
  window.axMode = function (m) { var keep = (document.getElementById("axEmail") || {}).value || ""; mode = m; openLogin(); setTimeout(function () { var e = document.getElementById("axEmail"); if (e) e.value = keep; }, 60); };
  window.axPwToggle = function () { var p = document.getElementById("axPw"); if (p) p.type = p.type === "password" ? "text" : "password"; };
  function msg(t, ok) { var m = document.getElementById("axMsg"); if (m) { m.textContent = t; m.className = "ax-msg" + (ok ? " ok" : " err"); } }
  function busy(on) { document.querySelectorAll("#axSheet button, #axSheet input").forEach(function (b) { b.disabled = on; }); var s = document.querySelector("#axSheet .ax-btn"); if (s) s.classList.toggle("busy", on); }

  var ERR = {
    "auth/invalid-email": T("이메일 형식이 올바르지 않아요.", "That email address isn't valid."),
    "auth/user-not-found": T("이메일 또는 비밀번호가 맞지 않아요.", "Email or password is incorrect."),
    "auth/wrong-password": T("이메일 또는 비밀번호가 맞지 않아요.", "Email or password is incorrect."),
    "auth/invalid-credential": T("이메일 또는 비밀번호가 맞지 않아요.", "Email or password is incorrect."),
    "auth/invalid-login-credentials": T("이메일 또는 비밀번호가 맞지 않아요.", "Email or password is incorrect."),
    "auth/email-already-in-use": T("이미 가입된 이메일이에요. 로그인해 주세요.", "This email already has an account. Please sign in."),
    "auth/weak-password": T("비밀번호는 8자 이상으로 정해 주세요.", "Please use at least 8 characters."),
    "auth/too-many-requests": T("시도가 너무 많아요. 잠시 후 다시 시도해 주세요.", "Too many attempts. Please try again later."),
    "auth/network-request-failed": T("네트워크 연결을 확인해 주세요.", "Please check your connection."),
    "auth/operation-not-allowed": T("이메일 로그인이 아직 켜져 있지 않아요. (운영자: Firebase 콘솔 > Authentication > 이메일/비밀번호 사용 설정)", "Email sign-in isn't enabled yet."),
    "auth/user-disabled": T("이용이 정지된 계정이에요.", "This account has been disabled.")
  };
  function errText(e) { var c = (e && e.code) || ""; return ERR[c] || T("문제가 생겼어요. 잠시 후 다시 시도해 주세요.", "Something went wrong. Please try again.") ; }

  window.axGoogle = async function () {
    if (typeof _googleLogin !== "function") return;
    await _googleLogin();
    if (user()) afterLogin();
  };
  window.axSocial = function (p) {
    busy(true); msg(T("이동 중…", "Redirecting…"), true);
    location.href = "/api/auth-social?p=" + p + "&start=1" + (EN ? "&lang=en" : "");
  };
  window.axEmailSubmit = async function (ev) {
    ev.preventDefault();
    var email = (document.getElementById("axEmail").value || "").trim(), pw = document.getElementById("axPw").value || "";
    if (mode === "up" && pw.length < 8) { msg(ERR["auth/weak-password"]); return false; }
    busy(true); msg("");
    try {
      var f = await ensureFb(); if (!f) throw { code: "auth/network-request-failed" };
      if (mode === "up") {
        var cred = await f.auth.createUserWithEmailAndPassword(email, pw);
        try { await cred.user.sendEmailVerification(); } catch (e) {}
        say(T("가입 완료! 인증 메일을 보냈어요 📩", "Welcome! We sent you a verification email 📩"));
      } else {
        await f.auth.signInWithEmailAndPassword(email, pw);
        say(T("로그인됐어요 · 기기 간 동기화가 켜졌어요", "Signed in · sync is on"));
      }
      try { trackEvent(mode === "up" ? "sign_up" : "login", { method: "email" }); } catch (e) {}
      afterLogin();
    } catch (e) { busy(false); msg(errText(e)); }
    return false;
  };
  window.axReset = async function (ev) {
    ev.preventDefault();
    var email = (document.getElementById("axEmail").value || "").trim();
    busy(true);
    try {
      var f = await ensureFb(); if (!f) throw { code: "auth/network-request-failed" };
      await f.auth.sendPasswordResetEmail(email);
      busy(false); msg(T("재설정 링크를 보냈어요. 메일함(스팸함 포함)을 확인해 주세요.", "Reset link sent. Check your inbox (and spam)."), true);
    } catch (e) {
      busy(false);
      // don't reveal whether an account exists
      if (e && e.code === "auth/user-not-found") msg(T("재설정 링크를 보냈어요. 메일함(스팸함 포함)을 확인해 주세요.", "Reset link sent. Check your inbox (and spam)."), true);
      else msg(errText(e));
    }
    return false;
  };

  // Kakao / Naver redirect back: #ct=<custom token>&n=<name>  or  #loginerr=<code>
  (function handleReturn() {
    var h = location.hash || "";
    if (h.indexOf("#ct=") === 0) {
      var p = new URLSearchParams(h.slice(1));
      sessionStorage.setItem("axCt", p.get("ct") || ""); sessionStorage.setItem("axCtName", p.get("n") || "");
      history.replaceState(history.state, "", location.pathname + location.search);
    } else if (h.indexOf("#loginerr=") === 0) {
      var c = h.slice(10);
      history.replaceState(history.state, "", location.pathname + location.search);
      if (c !== "cancelled") setTimeout(function () { say(c === "unconfigured" ? T("이 로그인 방식은 아직 준비 중이에요.", "This sign-in option isn't ready yet.") : T("로그인에 실패했어요. 다시 시도해 주세요.", "Sign-in failed. Please try again.")); }, 600);
    }
    var ct = sessionStorage.getItem("axCt");
    if (!ct) return;
    sessionStorage.removeItem("axCt");
    var name = sessionStorage.getItem("axCtName") || ""; sessionStorage.removeItem("axCtName");
    setTimeout(async function () {
      var f = await ensureFb(); if (!f) return say(T("로그인을 초기화하지 못했어요", "Couldn't start sign-in"));
      try {
        var cred = await f.auth.signInWithCustomToken(ct);
        if (name && cred.user && !cred.user.displayName) { try { await cred.user.updateProfile({ displayName: name }); } catch (e) {} }
        say(T("로그인됐어요 · 기기 간 동기화가 켜졌어요", "Signed in · sync is on"));
        afterLogin();
      } catch (e) { say(T("로그인에 실패했어요. 다시 시도해 주세요.", "Sign-in failed. Please try again.")); }
    }, 50);
  })();

  // ───────────────────────── payments ─────────────────────────
  var _pay = null;
  function payCfg() {
    if (_pay) return Promise.resolve(_pay);
    return fetch("/api/pay?a=config").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) { _pay = j || {}; return _pay; });
  }
  function usable(c) { return EN ? !!c.ls : !!c.toss; }
  async function idToken() { var u = user(); return u ? u.getIdToken() : ""; }
  function loadToss() {
    if (window.TossPayments) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "https://js.tosspayments.com/v2/standard"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }

  var _fill = window.fillBuyBox;
  window.fillBuyBox = function () {
    try { _fill && _fill(); } catch (e) {}
    payCfg().then(function (c) {
      var el = document.getElementById("buyBox"); if (!el || !usable(c)) return;
      var legacy = el.innerHTML;
      var price = EN ? (c.lsPrice || "") : "4,900원";
      el.innerHTML = '<button class="ax-pay" onclick="axPay()"><span>' + T("카드·간편결제로 결제", "Pay with card") + '</span><b>' + esc(price) + '</b></button>' +
        '<div class="ax-paym">' + T("신용·체크카드 · 카카오페이 · 네이버페이 · 토스페이 · 결제 즉시 Premium이 켜져요", "Cards · Apple Pay · Google Pay · PayPal · Premium turns on right after payment") + '</div>' +
        (legacy ? '<details class="ax-alt"><summary>' + T("무통장입금으로 결제하기", "Other ways to pay") + '</summary>' + legacy + '</details>' : "");
      var note = document.querySelector('#proModal p[style*="font-size:11px"]');
      if (note) note.textContent = T("1회 결제 · 자동결제 없음 · 결제 즉시 30일 이용 · 미사용 시 7일 내 환불. AI 분석은 참고용이며 투자자문·투자권유가 아닙니다.", "One-time payment · no automatic renewals · 30 days start right away · refund within 7 days if unused. AI analysis is for reference only and is not investment advice.");
      if (EN && c.lsPrice) document.querySelectorAll('#proModal span[style*="font-size:23px"]').forEach(function (s) { s.textContent = c.lsPrice; });
    });
  };
  var _start = window.startPurchase;
  window.startPurchase = function () { payCfg().then(function (c) { if (usable(c)) window.axPay(); else if (_start) _start(); }); };

  window.axPay = async function () {
    var c = await payCfg();
    if (!usable(c)) { if (_start) _start(); return; }
    if (!user()) {
      sessionStorage.setItem("axAfter", "pay");
      try { hidePro(); } catch (e) {}
      say(T("결제 전에 로그인해 주세요 · 결제 내역이 계정에 연결돼요", "Please sign in first — your purchase is linked to your account"));
      return openLogin("in");
    }
    try { trackEvent("begin_checkout", { provider: EN ? "lemonsqueezy" : "toss", value: EN ? 0 : 4900 }); } catch (e) {}
    if (EN) {
      var u = user(), base = c.lsCheckout, sep = base.indexOf("?") >= 0 ? "&" : "?";
      var url = base + sep + "checkout[custom][user_id]=" + encodeURIComponent(u.uid) + (u.email ? "&checkout[email]=" + encodeURIComponent(u.email) : "");
      sessionStorage.setItem("axLsAt", String(Date.now()));
      try { hidePro(); } catch (e) {}
      window.open(url, "_blank", "noopener");
      say("Complete the checkout in the new tab — Premium turns on automatically.");
      return;
    }
    try {
      var r = await fetch("/api/pay?a=toss-order", { method: "POST", headers: { Authorization: "Bearer " + (await idToken()) } });
      var o = await r.json();
      if (o.paid) try { syncPremiumFromServer(); } catch (e) {}
      if (!r.ok) return say(o.error || "결제를 시작하지 못했어요.");
      await loadToss();
      var payment = window.TossPayments(c.tossClientKey).payment({ customerKey: o.customerKey });
      var site = location.origin + (EN ? "/en/" : "/");
      await payment.requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: o.amount },
        orderId: o.orderId, orderName: o.orderName,
        successUrl: site + "?pay=toss", failUrl: site + "?pay=fail",
        customerEmail: o.email || undefined,
        customerName: (user().displayName || "").slice(0, 20) || undefined,
        card: { useEscrow: false, flowMode: "DEFAULT", useCardPoint: false, useAppCardOnly: false }
      });
    } catch (e) {
      if (e && (e.code === "USER_CANCEL" || e.code === "PAY_PROCESS_CANCELED")) return;
      say((e && e.message) || "결제창을 열지 못했어요.");
    }
  };

  // return from Toss (?pay=toss&paymentKey&orderId&amount / ?pay=fail&code&message) or Lemon Squeezy (?pay=ls)
  // 확실한 답을 듣기 전까지는 결제 정보를 이 브라우저에 적어 두고, 다시 들어오면 이어서 확인(연결이 끊겨 서버에 닿지 못한 경우를 위해)
  function payMemo(v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem("axPay")); if (v) localStorage.setItem("axPay", JSON.stringify(v)); else localStorage.removeItem("axPay"); } catch (e) {}
    return null;
  }
  (function handlePayReturn() {
    var q = new URLSearchParams(location.search), k = q.get("pay"), memo = k ? null : payMemo();
    if (!k && !memo) return;
    if (k) history.replaceState(history.state, "", location.pathname + location.hash);
    if (k === "fail") {
      var code = q.get("code") || "";
      if (code !== "PAY_PROCESS_CANCELED" && code !== "USER_CANCEL") setTimeout(function () { say(T("결제가 완료되지 않았어요", "Payment wasn't completed") + (q.get("message") ? " · " + q.get("message") : "")); }, 600);
      return;
    }
    if (k === "ls") { setTimeout(async function () { await ensureFb(); await waitUser(8000); try { await syncPremiumFromServer(); } catch (e) {} say("Thanks! Premium will turn on within a minute."); }, 300); return; }
    if (k && k !== "toss") return;
    var body = memo ? memo.body || {} : { paymentKey: q.get("paymentKey"), orderId: q.get("orderId"), amount: Number(q.get("amount")) };
    if (!body.paymentKey || !body.orderId || sessionStorage.getItem("axPaid") === body.orderId) return;
    setTimeout(async function () {
      if (!memo) say("결제를 확인하고 있어요…");
      await ensureFb();
      var u = await waitUser(10000), j = null, st = 0;
      if (memo) { if (!u || u.uid !== memo.uid) return; } // 결제한 사람이 다시 로그인했을 때만
      else if (!u) return say("로그인 상태를 확인하지 못해 결제를 마치지 못했어요. 로그인한 뒤 다시 결제해 주세요.");
      else payMemo({ uid: u.uid, body: body });
      // 결과를 모르면(확인이 늦음, 연결이 끊김, 읽을 수 없는 답) 같은 결제로 다시 물어봄(두 번 결제되지 않음). 화면을 열어 두면 약 9분 동안
      for (var n = 0; n < 30; n++) {
        if (n) { if (n === 1) waitSheet(); await new Promise(function (ok) { setTimeout(ok, n < 4 ? 4000 : 20000); }); }
        try {
          var r = await fetch("/api/pay?a=toss-confirm", { method: "POST", headers: { Authorization: "Bearer " + (await idToken()), "Content-Type": "application/json" }, body: JSON.stringify(body) });
          st = r.status; j = await r.json();
        } catch (e) { j = null; }
        if (j && !j.pending && (j.ok ? j.premiumUntil : st < 500)) break;
        j = null;
      }
      if (!j || (memo && st === 401)) return; // 적어 둔 것을 남김 → 다시 들어오면 이어서 확인
      if (st !== 401) payMemo(null);
      if (!j.ok) { if (document.querySelector('#axSheet [data-id="paywait"]')) closeSheet(); return say((memo ? T("앞서 한 결제: ", "Your last payment: ") : "") + (j.error || "결제가 승인되지 않았어요.")); }
      sessionStorage.setItem("axPaid", body.orderId);
      try { trackEvent("purchase", { provider: "toss", value: 4900, currency: "KRW", transaction_id: body.orderId }); } catch (e) {}
      try { await syncPremiumFromServer(); } catch (e) {}
      paidSheet(j.premiumUntil);
    }, 200);
  })();
  function waitSheet() {
    var mail = typeof CONTACT_EMAIL === "string" ? esc(CONTACT_EMAIL) : "";
    sheet("paywait", '<h2 class="ax-h">' + T("결제를 확인하고 있어요", "Checking your payment") + '</h2><p class="ax-sub">' +
      T("확인이 늦어지고 있어요. 두 번 결제되지 않게 다시 결제하지 말아 주세요. 이 화면을 열어 두면 계속 확인하고, 확인되면 Premium이 자동으로 켜져요. 화면을 닫았다면 이 기기에서 바로 다시 들어와 주세요.", "This is taking longer than usual. Please don't pay again. Keep this page open and we'll keep checking. Premium turns on by itself once the payment is confirmed. If you closed the page, come back on this device right away.") +
      (mail ? "<br><br>" + T("30분이 지나도 켜지지 않으면 알려 주세요", "Still off after 30 minutes? Let us know") + '<br><a href="mailto:' + mail + '">' + mail + "</a>" : "") +
      '</p><button class="ax-btn" onclick="axClose()">' + T("닫기", "Close") + '</button>');
  }
  function paidSheet(until) {
    sheet("paid", '<div class="ax-brand"><span class="ax-logo ok">✓</span></div><h2 class="ax-h">' + T("Premium이 켜졌어요", "Premium is on") + '</h2><p class="ax-sub">' +
      (until ? T(new Date(until).toLocaleDateString("ko-KR") + "까지 Premium(PRO 배지·제휴 배너 숨김)이 적용돼요.", "Premium (PRO badge, partner banners hidden) until " + new Date(until).toLocaleDateString("en-US") + ".") : "") +
      '</p><button class="ax-btn" onclick="axClose()">' + T("시작하기", "Get started") + '</button>');
  }
  // Lemon Squeezy: check again when the user comes back from the checkout tab
  window.addEventListener("focus", function () {
    var at = +sessionStorage.getItem("axLsAt") || 0;
    if (at && Date.now() - at < 30 * 60000) { try { syncPremiumFromServer(); } catch (e) {} }
  });

  // ───────────────────────── display settings ─────────────────────────
  var THEMES = [
    ["system", T("시스템", "System"), T("기기 설정 따라가기", "Match device")],
    ["light", T("라이트", "Light"), T("밝은 화면", "Bright")],
    ["dark", T("다크", "Dark"), T("눈이 편한 어두운 화면", "Easy on the eyes")],
    ["oled", T("블랙", "Black"), T("OLED 완전 검정", "True black for OLED")],
    ["mono-light", T("흑백 라이트", "Mono light"), T("색 없이 밝게", "Grayscale, bright")],
    ["mono-dark", T("흑백 다크", "Mono dark"), T("색 없이 어둡게", "Grayscale, dark")]
  ];
  var ACCENTS = [["blue", "#3B82F6", T("블루", "Blue")], ["violet", "#8B5CF6", T("바이올렛", "Violet")], ["teal", "#14B8A6", T("틸", "Teal")], ["orange", "#F97316", T("오렌지", "Orange")], ["pink", "#EC4899", T("핑크", "Pink")]];
  var SIZES = [["sm", T("작게", "Small")], ["md", T("보통", "Default")], ["lg", T("크게", "Large")], ["xl", T("아주 크게", "Extra large")]];
  function get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function applyDisplay() {
    var d = document.documentElement, p = get("themePref", get("theme", "dark"));
    var sig0 = ["data-theme", "data-skin", "data-accent", "data-size"].map(function (k) { return d.getAttribute(k); }).join("|");
    var base = p === "system" ? (mq && mq.matches ? "dark" : "light") : (p === "light" || p === "mono-light") ? "light" : "dark";
    d.setAttribute("data-theme", base);
    var skin = p === "oled" ? "oled" : p.indexOf("mono") === 0 ? "mono" : "";
    if (skin) d.setAttribute("data-skin", skin); else d.removeAttribute("data-skin");
    var a = get("accent", "blue"); if (a !== "blue") d.setAttribute("data-accent", a); else d.removeAttribute("data-accent");
    var z = get("textSize", "md"); if (z !== "md") d.setAttribute("data-size", z); else d.removeAttribute("data-size");
    set("theme", base);
    try { var bg = getComputedStyle(d).getPropertyValue("--bg").trim(); document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", bg || (base === "dark" ? "#08090D" : "#ffffff")); }); } catch (e) {}
    try { paintStars(); } catch (e) {} try { paintParticles(); } catch (e) {}
    var sig1 = ["data-theme", "data-skin", "data-accent", "data-size"].map(function (k) { return d.getAttribute(k); }).join("|");
    // 화면 설정이 실제로 바뀐 경우에만 홈을 다시 그림 (첫 로드 때 대시보드를 두 번 불러오던 문제)
    if (sig1 !== sig0) { try { if (typeof render === "function" && typeof state !== "undefined" && state.view === "home") render(); } catch (e) {} }
    var b = document.getElementById("themeBtn"); if (b) b.textContent = base === "dark" ? "☾" : "☀";
  }
  if (mq) { try { mq.addEventListener("change", function () { if (get("themePref", "") === "system") applyDisplay(); }); } catch (e) {} }

  function displayHTML() {
    var p = get("themePref", get("theme", "dark")), a = get("accent", "blue"), z = get("textSize", "md");
    return '<h2 class="ax-h left">' + T("화면 설정", "Display") + '</h2>' +
      '<div class="ax-sec">' + T("테마", "Theme") + '</div><div class="ax-themes">' + THEMES.map(function (t) {
        return '<button class="ax-th ' + (p === t[0] ? "on" : "") + '" onclick="axSet(\'themePref\',\'' + t[0] + '\')" aria-pressed="' + (p === t[0]) + '"><span class="ax-sw sw-' + t[0] + '"><i></i><i></i><i></i></span><b>' + t[1] + '</b><small>' + t[2] + '</small></button>';
      }).join("") + '</div>' +
      '<div class="ax-sec">' + T("강조 색", "Accent color") + (p.indexOf("mono") === 0 ? ' <small>· ' + T("흑백 테마에서는 회색으로 표시돼요", "Shown as gray in mono themes") + '</small>' : "") + '</div><div class="ax-acc">' + ACCENTS.map(function (c) {
        return '<button class="' + (a === c[0] ? "on" : "") + '" style="--c:' + c[1] + '" onclick="axSet(\'accent\',\'' + c[0] + '\')" aria-label="' + c[2] + '" aria-pressed="' + (a === c[0]) + '"><i></i><span>' + c[2] + '</span></button>';
      }).join("") + '</div>' +
      '<div class="ax-sec">' + T("글자 크기", "Text size") + '</div><div class="ax-seg">' + SIZES.map(function (s) {
        return '<button class="' + (z === s[0] ? "on" : "") + '" onclick="axSet(\'textSize\',\'' + s[0] + '\')" aria-pressed="' + (z === s[0]) + '">' + s[1] + '</button>';
      }).join("") + '</div>' +
      '<p class="ax-terms">' + T("설정은 이 기기에 저장돼요.", "Saved on this device.") + '</p>';
  }
  window.axDisplay = function () { sheet("display", displayHTML()); try { trackEvent("display_open", {}); } catch (e) {} };
  window.axSet = function (k, v) {
    set(k, v); applyDisplay();
    var box = document.querySelector('#axSheet .ax[data-id="display"]');
    if (box) box.innerHTML = '<button class="ax-x" onclick="axClose()" aria-label="' + T("닫기", "Close") + '">✕</button>' + displayHTML();
    try { trackEvent("display_change", { key: k, value: v }); } catch (e) {}
  };
  window.setTheme = function (t) { set("themePref", t === "light" ? "light" : "dark"); applyDisplay(); };
  window.toggleTheme = window.axDisplay;

  // theme button → display sheet (replace node to drop the old toggle listeners)
  function wireThemeBtn() {
    var b = document.getElementById("themeBtn"); if (!b || b.dataset.ax) return;
    var nb = b.cloneNode(true); nb.removeAttribute("onclick"); nb.dataset.ax = "1";
    nb.title = T("화면 설정", "Display settings"); nb.setAttribute("aria-label", T("화면 설정 (테마·글자 크기)", "Display settings (theme, text size)"));
    nb.addEventListener("click", window.axDisplay);
    b.parentNode.replaceChild(nb, b);
    applyDisplay();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(wireThemeBtn, 0); }); else wireThemeBtn();
  window.addEventListener("load", wireThemeBtn);
})();
