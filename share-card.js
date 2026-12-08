// ASTRO IRON — 발표 페이지 공유 (링크 공유 + 이미지 카드). 데이터는 <script id="share-data" type="application/json">
(function () {
  var D; try { D = JSON.parse(document.getElementById("share-data").textContent); } catch (e) { return; }
  var EN = D.lang === "en";
  var FONT = EN ? "Inter, 'Segoe UI', system-ui, sans-serif" : "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  function toast(msg) {
    var t = document.createElement("div"); t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#111827;color:#fff;padding:11px 18px;border-radius:12px;font-size:14px;font-weight:700;z-index:99;box-shadow:0 8px 24px rgba(0,0,0,.3)";
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200);
  }
  function shareText() {
    return D.title + (D.date ? " (" + D.date + ")" : "") + "\n" + D.lines.slice(0, 2).map(function (l) { return (l.t === "add" ? "+ " : l.t === "del" ? "− " : "· ") + l.s; }).join("\n");
  }
  async function copy(s) { try { await navigator.clipboard.writeText(s); return true; } catch (e) { return false; } }
  window.shareRelease = async function () {
    if (navigator.share) { try { await navigator.share({ title: D.title, text: shareText(), url: D.url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    toast((await copy(shareText() + "\n" + D.url)) ? (EN ? "Link copied" : "링크를 복사했어요") : D.url);
  };
  // ── 이미지 카드 (1080×1350) ──
  function wrap(g, text, maxW, maxLines) {
    // 단어(띄어쓰기) 단위로 줄바꿈, 한 단어가 너무 길 때만 글자 단위로 쪼갠다
    var out = [], line = "", cut = false, parts = [];
    text.split(/(\s+)/).forEach(function (p) { if (g.measureText(p).width > maxW) parts.push.apply(parts, Array.from(p)); else parts.push(p); });
    for (var i = 0; i < parts.length; i++) {
      var test = line + parts[i];
      if (g.measureText(test).width > maxW && line.trim()) {
        out.push(line.trim());
        if (out.length === maxLines) { cut = true; break; }
        line = parts[i].replace(/^\s+/, "");
      } else line = test;
    }
    if (!cut && line.trim()) out.push(line.trim());
    if (cut) { var last = out[maxLines - 1]; while (last && g.measureText(last + "…").width > maxW) last = last.slice(0, -1); out[maxLines - 1] = last + "…"; }
    return out;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function loadImg(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  async function draw() {
    var W = 1080, H = 1350, P = 72, C = document.createElement("canvas"); C.width = W; C.height = H;
    var g = C.getContext("2d");
    try { await document.fonts.ready; } catch (e) {}
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0A1030"); bg.addColorStop(1, "#060914"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var gl = g.createRadialGradient(140, -60, 0, 140, -60, 760); gl.addColorStop(0, "rgba(59,130,246,.42)"); gl.addColorStop(1, "rgba(59,130,246,0)"); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    var gl2 = g.createRadialGradient(W, H, 0, W, H, 700); gl2.addColorStop(0, "rgba(34,225,196,.18)"); gl2.addColorStop(1, "rgba(34,225,196,0)"); g.fillStyle = gl2; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.04)"; g.lineWidth = 1;
    for (var x = 0; x < W; x += 54) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (var y0 = 0; y0 < H; y0 += 54) { g.beginPath(); g.moveTo(0, y0); g.lineTo(W, y0); g.stroke(); }
    var logo = await loadImg("/icon-192.png");
    if (logo) { g.save(); rr(g, P, P, 76, 76, 18); g.clip(); g.drawImage(logo, P, P, 76, 76); g.restore(); }
    g.fillStyle = "#fff"; g.font = "900 34px " + FONT; g.textBaseline = "middle"; g.fillText("ASTRO IRON", P + 96, P + 39);
    // tag
    g.font = "800 28px " + FONT; var tw = g.measureText(D.tag).width + 44;
    rr(g, P, P + 128, tw, 54, 27); g.fillStyle = "rgba(245,158,11,.18)"; g.fill(); g.fillStyle = "#FCD34D"; g.fillText(D.tag, P + 22, P + 155);
    // title
    var y = P + 230; g.textBaseline = "top"; g.fillStyle = "#fff"; g.font = "900 62px " + FONT;
    wrap(g, D.title, W - P * 2, 3).forEach(function (l) { g.fillText(l, P, y); y += 80; });
    if (D.date) { g.font = "600 30px " + FONT; g.fillStyle = "#9FB0D6"; g.fillText(D.date, P, y + 4); y += 62; }
    y += 18;
    // rows
    var maxY = H - 180;
    for (var i = 0; i < D.lines.length; i++) {
      var L = D.lines[i], add = L.t === "add", del = L.t === "del";
      g.font = "600 33px " + FONT;
      var lines = wrap(g, L.s, W - P * 2 - (add || del ? 92 : 56), 4), h = lines.length * 48 + 40;
      if (y + h > maxY) continue;
      rr(g, P, y, W - P * 2, h, 22);
      g.fillStyle = add ? "rgba(34,197,94,.14)" : del ? "rgba(239,68,68,.13)" : "rgba(255,255,255,.07)"; g.fill();
      g.fillStyle = add ? "#4ADE80" : del ? "#F87171" : "#7FB2FF"; rr(g, P, y, 8, h, 4); g.fill();
      if (add || del) { g.font = "900 40px Inter, sans-serif"; g.fillText(add ? "+" : "−", P + 30, y + 22); }
      g.font = "600 33px " + FONT; g.fillStyle = del ? "#C9CFDE" : "#F2F6FF";
      lines.forEach(function (l, k) { g.fillText(l, P + (add || del ? 76 : 36), y + 22 + k * 48); });
      y += h + 18;
    }
    // footer
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(P, H - 150, W - P * 2, 2);
    g.textBaseline = "middle"; g.font = "800 36px Inter, sans-serif"; g.fillStyle = "#fff"; g.fillText(D.url.replace(/^https:\/\//, ""), P, H - 104);
    g.font = "600 24px " + FONT; g.fillStyle = "#8FA0C8";
    g.fillText(EN ? "Verbatim from official sources · not investment advice" : "공식 원문 번역 · 투자 권유 아님", P, H - 58);
    return C;
  }
  window.saveReleaseCard = async function () {
    var btn = document.getElementById("cardBtn"); if (btn) btn.disabled = true;
    try {
      var C = await draw();
      C.toBlob(async function (blob) {
        if (btn) btn.disabled = false;
        if (!blob) return;
        var name = "astroiron-" + D.k + ".png", file = null;
        try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
        try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: shareText() + "\n" + D.url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        toast(EN ? "Image saved" : "이미지를 저장했어요");
      }, "image/png");
    } catch (e) { if (btn) btn.disabled = false; }
  };
})();
