// 미국주식 양도소득세 계산기(/tax-calculator, /en/tax-calculator)를 만듦:  node _tools/build-tax-calc.mjs
// 규정 근거: 국세청 안내서 「해외주식과 세금(개인투자자용)」 — 국내(과세대상)·국외주식 통산 후 연 250만원 공제, 20%, 이월 불가,
//   외화는 결제대금이 입금·출금된 날의 기준환율, 원가는 선입선출(이동평균 가능). 지방소득세는 산출세액의 10%.
// 세법이 바뀌면 아래 RULE과 문구를 함께 고칠 것
import { writeFileSync } from "node:fs";
import { applyShell } from "../api/_fin_html.js";
const RULE = { ded: 2500000, rate: 0.2, local: 0.1 };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function page(en) {
  const T = (k, e) => (en ? e : k), L = en ? "/en" : "", url = "https://astroiron.com" + L + "/tax-calculator";
  const title = T("미국주식 양도소득세 계산기 — 250만원 공제·22% 자동 계산", "Korea Capital Gains Tax Calculator for US Stocks (22%, ₩2.5M deduction)");
  const desc = T("올해 확정한 미국주식 손익을 넣으면 250만원 공제 뒤 낼 세금(22%)을 바로 계산합니다. 매수·매도 환율로 원화 손익을 구하고, 손실을 함께 확정하면 얼마나 줄어드는지도 보여 줍니다.",
    "For residents of Korea: enter this year's realized US-stock gains to see the tax due after the ₩2.5M deduction (22%), convert trades at each day's exchange rate, and see how realizing losses changes the bill.");
  const faq = en ? [
    ["How is the tax calculated?", "Add up all gains and losses realized in the calendar year, subtract the ₩2.5M annual deduction, then apply 20% income tax plus local income tax equal to 10% of that, 22% in total."],
    ["Do losses reduce the tax?", "Yes, within the same year. Losses on one overseas stock offset gains on another. Unused losses do not carry over to the next year."],
    ["Which exchange rate applies?", "The standard rate on the day the settlement money was paid out (purchase) and received (sale), not the rate on the order date."],
    ["When do I file?", "Between May 1 and May 31 of the following year. If the last day falls on a weekend or holiday, the deadline moves to the next business day."],
    ["Do I need to file if my gain is under ₩2.5M?", "No tax is due. Rules on whether to file can depend on your situation, so check with Hometax or your broker."],
  ] : [
    ["세금은 어떻게 계산하나요?", "1월 1일부터 12월 31일까지 확정한 이익과 손실을 모두 더한 뒤 250만원을 빼고, 남은 금액에 양도소득세 20%와 지방소득세(그 세금의 10%)를 매깁니다. 합치면 22%입니다."],
    ["손실이 난 종목이 있으면 세금이 줄어드나요?", "네. 같은 해에 판 해외주식끼리는 이익과 손실을 합쳐 계산합니다. 다만 남은 손실을 다음 해로 넘길 수는 없습니다."],
    ["환율은 언제 것을 쓰나요?", "주문한 날이 아니라 결제대금이 계좌에서 빠져나간 날(매수)과 들어온 날(매도)의 기준환율을 씁니다."],
    ["신고는 언제 하나요?", "다음 해 5월 1일부터 5월 31일까지입니다. 마지막 날이 주말이나 공휴일이면 다음 영업일까지입니다."],
    ["이익이 250만원 이하면요?", "낼 세금은 없습니다. 신고가 필요한지는 상황에 따라 다를 수 있으니 홈택스나 이용 중인 증권사에서 확인하세요."],
  ];
  const ld = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: T("미국주식 양도소득세 계산기", "Korea capital gains tax calculator for US stocks"), url, applicationCategory: "FinanceApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" }, inLanguage: en ? "en" : "ko", publisher: { "@type": "Organization", name: "ASTRO IRON", url: "https://astroiron.com" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const money = (id, label, hint, ph, val = "") => `<div class="fl"><label for="${id}" style="display:block;font-weight:700;font-size:14px;margin-bottom:6px">${label}</label><span class="in">${id === "net" ? `<button class="sg" id="sign" type="button" aria-label="${T("이익과 손실 바꾸기", "Switch between gain and loss")}">${T("이익", "Gain")}</button>` : ""}<input id="${id}" inputmode="numeric" autocomplete="off" placeholder="${ph}" value="${val}"${hint ? ` aria-describedby="${id}-h"` : ""}><i>${T("원", "KRW")}</i></span>${hint ? `<small id="${id}-h">${hint}</small>` : ""}</div>`;
  const og = "https://astroiron.com/" + (en ? "og-v2-en.png" : "og-v2.png");
  return `<!doctype html>
<html lang="${en ? "en" : "ko"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | ASTRO IRON</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="ko" href="https://astroiron.com/tax-calculator">
<link rel="alternate" hreflang="en" href="https://astroiron.com/en/tax-calculator">
<link rel="alternate" hreflang="x-default" href="https://astroiron.com/en/tax-calculator">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ASTRO IRON">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:locale" content="${en ? "en_US" : "ko_KR"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon-192.png">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n")}
<link rel="stylesheet" href="/ds.css">
<style>
.tc h2{margin:26px 0 8px}.tc .fl{display:block;margin:0 0 14px}.tc .fl>span:first-child{display:block;font-weight:700;font-size:14px;margin-bottom:6px}
.tc .in{display:flex;align-items:center;border:1px solid var(--line-d);border-radius:12px;background:var(--bg);padding:0 14px}.tc .in:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.tc .in input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:18px;font-weight:700;height:48px;font-variant-numeric:tabular-nums}.tc .in i{font-style:normal;color:var(--faint);font-size:13px;white-space:nowrap}
.tc small{display:block;color:var(--sub);font-size:12.5px;line-height:1.55;margin-top:5px}
.tc .res{border:1px solid var(--line);border-radius:16px;background:var(--soft);padding:18px;margin:6px 0 0}.tc .res .big{font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.25;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.tc .res .k{color:var(--sub);font-size:13.5px}.tc dl{margin:12px 0 0}.tc dl div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}.tc dt{color:var(--sub)}.tc dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
.tc .tr{border:1px solid var(--line);border-radius:14px;padding:14px;margin:0 0 12px}.tc .tr-h{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px;margin-bottom:8px}
.tc .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tc .g .fl{margin:0}.tc .g .fl>span:first-child{font-size:12.5px;color:var(--sub);font-weight:600}.tc .g .in input{font-size:16px;height:44px}.tc .g .in{padding:0 10px}
.tc .sg{flex:none;min-width:58px;min-height:36px;margin:0 10px 0 -6px;border:0;border-radius:8px;background:var(--soft);color:var(--ink);font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.tc .b{min-height:44px;border:1px solid var(--line-d);background:var(--bg);color:var(--ink);border-radius:12px;padding:0 16px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}.tc .b:hover{border-color:var(--accent)}.tc .x{min-height:44px;min-width:44px;border:0;background:none;color:var(--sub);cursor:pointer;font:inherit;font-size:13px}
.tc .tip{margin:12px 0 0;font-size:14.5px;line-height:1.65}
</style>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9617531470345660" crossorigin="anonymous"></script>
</head>
<body class="ds-page">
<div class="wrap tc" role="main">
<div class="top"><a href="${L}/">ASTRO IRON</a> › ${T("양도소득세 계산기", "Tax calculator")} · <a href="${en ? "/tax-calculator" : "/en/tax-calculator"}" hreflang="${en ? "ko" : "en"}">${en ? "한국어" : "English"}</a></div>
<h1>${T("미국주식 양도소득세 계산기", "US Stock Tax Calculator for Korea Residents")}</h1>
<p class="lede">${T("올해 판 미국주식의 손익을 넣으면 내년 5월에 낼 세금을 바로 계산합니다. 입력한 값은 저장하거나 전송하지 않습니다.", "Enter this year's realized gains to see the tax you would pay next May. Nothing you type is saved or sent.")}</p>
<noscript><p>${T("계산하려면 자바스크립트를 켜 주세요.", "Please turn on JavaScript to use the calculator.")}</p></noscript>

<h2>${T("올해 확정한 손익", "Realized this year")}</h2>
${money("net", T("해외주식 확정 손익 합계", "Total realized gain or loss"), T("증권사 앱의 ‘해외주식 양도소득’이나 ‘실현손익(원화)’ 금액입니다. 손실이면 ‘이익’ 버튼을 눌러 바꾸세요. 처음에는 예시로 1,000만원이 들어 있습니다.", "The KRW realized gain shown in your broker app. For a loss, tap the Gain button to switch it. It starts with ₩10,000,000 as an example."), "0", "10,000,000")}
<div id="trs"></div>
<button class="b" id="add" type="button">+ ${T("거래를 넣어 원화 손익 계산하기", "Add a trade to work out the KRW gain")}</button>

<h2>${T("예상 세금", "Estimated tax")}</h2>
<div class="res" role="status" aria-live="polite"><div class="k">${T("내년 5월에 낼 금액(지방소득세 포함)", "Due next May, including local income tax")}</div><div class="big" id="tax">–</div>
<dl><div><dt>${T("손익 합계", "Net gain")}</dt><dd id="r-net">–</dd></div><div><dt>${T("기본공제", "Annual deduction")}</dt><dd id="r-ded">–</dd></div><div><dt>${T("세금을 매기는 금액", "Taxable amount")}</dt><dd id="r-base">–</dd></div><div><dt>${T("양도소득세 20%", "Income tax 20%")}</dt><dd id="r-nat">–</dd></div><div><dt>${T("지방소득세 2%", "Local income tax 2%")}</dt><dd id="r-loc">–</dd></div><div><dt>${T("세금 낸 뒤 남는 이익", "Gain after tax")}</dt><dd id="r-left">–</dd></div></dl></div>

<h2>${T("아직 안 판 종목이 있다면", "If you still hold stocks")}</h2>
${money("uloss", T("평가손실 중인 종목의 손실", "Unrealized losses you could realize"), T("올해 안에 함께 팔아 확정할 손실입니다. - 없이 금액만 넣으세요.", "Losses you could realize before year-end. Enter the amount without a minus sign."), "0")}
<p class="tip" id="tip" role="status" aria-live="polite"></p>
<p class="tip"><small>${T("올해 손익에 들어가려면 결제까지 올해 안에 끝나야 할 수 있습니다. 마지막 매도 가능일은 증권사마다 다르니 꼭 확인하세요. 세금만 보고 팔면 이후 주가 상승을 놓칠 수 있고, 다시 살 때 수수료와 환전 비용이 듭니다.", "To count for this year, the sale may need to settle before year-end. The last day to sell differs by broker, so check first. Selling only for tax reasons can mean missing a later rise, and buying back costs fees and currency conversion.")}</small></p>

<h2>${T("자주 묻는 질문", "FAQ")}</h2>
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}

<h2>${T("이 계산에 들어가지 않은 것", "What this does not cover")}</h2>
<ul><li>${T("배당소득세(미국에서 보통 15% 원천징수)", "Dividend tax (usually 15% withheld in the US)")}</li><li>${T("과세 대상인 국내주식(대주주·비상장 등)과의 합산. 250만원 공제는 국내·해외를 합쳐 한 번만 적용됩니다.", "Netting with taxable Korean stocks (major shareholders, unlisted). The ₩2.5M deduction applies once across both.")}</li><li>${T("국내시장 복귀계좌(RIA) 같은 한시 감면", "Temporary relief such as the Reshoring Investment Account (RIA)")}</li><li>${T("신고하지 않거나 늦게 냈을 때의 가산세", "Penalties for not filing or paying late")}</li></ul>
<p class="muted" style="font-size:13px">${T("일반 정보이며 세무 자문이 아닙니다. 원 단위 처리와 개인 상황에 따라 실제 세금과 다를 수 있으니 신고할 때는 홈택스나 세무 전문가를 통해 확인하세요. 근거:", "General information, not tax advice. The actual amount can differ with rounding and your situation, so confirm with Hometax or a tax professional when filing. Source:")} <a href="https://taxlaw.nts.go.kr/downloadPDFFile.do?fleId=300000000001047678&amp;fleSn=923559" target="_blank" rel="noopener">${T("국세청 「해외주식과 세금」 안내서(PDF)", "National Tax Service guide on overseas stocks (PDF, Korean)")}</a></p>

<div class="rel"><div class="rt">${T("함께 보기", "Related")}</div><a href="${L}/blog/us-stock-tax-korea.html">${T("미국주식 세금 완벽 정리", "US stock taxes explained")}</a><a href="${L}/exchange">${T("달러 환율 계산기", "USD/KRW converter")}</a><a href="${L}/dividends">${T("미국 배당 일정", "US dividend calendar")}</a><a href="${L}/what-if">${T("그때 샀다면? 수익 계산기", "What if I had bought? Return calculator")}</a></div>
</div>
<script>
(function(){
  var EN=${en}, DED=${RULE.ded}, RATE=${RULE.rate}, LOCAL=${RULE.local}, $=function(i){return document.getElementById(i)}, fx=null, seq=0;
  function T(k,e){return EN?e:k}
  function num(v){v=String(v).replace(/[−–]/g,"-").replace(/[^0-9.\\-]/g,"");var n=parseFloat(v);return isFinite(n)?n:0}
  function won(n){n=Math.round(n);if(n===0)n=0;var s=Math.abs(n).toLocaleString("en-US");return (n<0?"-":"")+(EN?"₩"+s:s+"원")}
  function pretty(el,dec){var raw=el.value;if(/^[-−–]?$/.test(raw.trim()))return;var end=raw.length-(el.selectionStart||0),neg=/^\\s*[-−–]/.test(raw),p=raw.replace(/[^0-9.]/g,"").split("."),i=p[0].replace(/^0+(?=\\d)/,"").slice(0,15);
    var s=(neg?"-":"")+i.replace(/\\B(?=(\\d{3})+$)/g,",")+(dec&&p.length>1?"."+p[1].slice(0,4):"");if(s!==raw){el.value=s;var c=Math.max(0,s.length-end);try{el.setSelectionRange(c,c)}catch(e){}}}
  function rowGain(r){var v=function(k){return num(r.querySelector("[data-k="+k+"]").value)};var q=v("q"),b=v("b"),s=v("s");if(!(q>0&&b>0&&s>0&&v("bf")>0&&v("sf")>0))return null;return s*q*v("sf")-b*q*v("bf")-Math.abs(v("fee"))}
  function taxOf(n){var base=Math.max(0,n-DED),nat=Math.floor(base*RATE),loc=Math.floor(nat*LOCAL);return{base:base,nat:nat,loc:loc,all:nat+loc}}
  function calc(){
    $("sign").textContent=num($("net").value)<0||/^\\s*[-−–]/.test($("net").value)?T("손실","Loss"):T("이익","Gain");
    var n=num($("net").value);[].forEach.call(document.querySelectorAll(".tr"),function(r){var g=rowGain(r);r.querySelector("[data-g]").textContent=g===null?T("칸을 모두 채우면 계산됩니다","Fill in every box"):T("원화 손익 ","KRW gain ")+won(g);if(g!==null)n+=g});
    var t=taxOf(n);$("tax").textContent=won(t.all);$("r-net").textContent=won(n);$("r-ded").textContent=won(-Math.min(DED,Math.max(0,n)));$("r-base").textContent=won(t.base);$("r-nat").textContent=won(t.nat);$("r-loc").textContent=won(t.loc);$("r-left").textContent=won(n-t.all);
    var u=Math.abs(num($("uloss").value)),m;
    if(n===DED)m=T("250만원 공제를 딱 맞게 다 썼습니다. 낼 세금은 없고, 이익을 더 확정하면 그만큼에 22%가 붙습니다.","You have used exactly the ₩2.5M deduction. No tax is due, and any further gain is taxed at 22%.");
    else if(n<DED){m=T("지금은 낼 세금이 없습니다. 올해 이익을 "+won(DED-n)+" 더 확정해도 세금이 없습니다.","No tax is due now. You could realize another "+won(DED-n)+" of gains this year with no tax.");if(u&&n>0)m+=T(" 손실을 확정해도 줄어들 세금이 없습니다."," Realizing losses would not lower your tax.")}
    else if(u>0){var a=taxOf(n-u),use=Math.min(u,n-DED);m=T("이 손실을 올해 함께 확정하면 세금이 "+won(t.all)+"에서 "+won(a.all)+"으로 "+won(t.all-a.all)+" 줄어듭니다.","Realizing this loss this year lowers the tax from "+won(t.all)+" to "+won(a.all)+", saving "+won(t.all-a.all)+".");if(u>use)m+=T(" 세금을 0원으로 만드는 데는 "+won(use)+"이면 충분하고, 남는 손실은 내년으로 넘길 수 없습니다."," "+won(use)+" is enough to bring the tax to zero, and leftover losses do not carry over to next year.")}
    else m=T("손실 "+won(n-DED)+"을 올해 함께 확정하면 낼 세금이 0원이 됩니다.","Realizing "+won(n-DED)+" of losses this year would bring the tax to zero.");
    $("tip").textContent=m}
  function add(){
    seq++;var d=document.createElement("div");d.className="tr";var f=function(k,l,ph,v,u){return '<label class="fl"><span>'+l+'</span><span class="in"><input data-k="'+k+'" data-d="1" inputmode="decimal" autocomplete="off" placeholder="'+ph+'" value="'+(v||"")+'"><i>'+u+'</i></span></label>'},r=fx?fx.toFixed(1).replace(/\\B(?=(\\d{3})+\\.)/g,","):"";
    d.innerHTML='<div class="tr-h"><span>'+T("거래 ","Trade ")+seq+'</span><button class="x" type="button" aria-label="'+T("거래 "+seq+" 지우기","Remove trade "+seq)+'">'+T("지우기","Remove")+'</button></div><div class="g">'
      +f("q",T("수량","Shares"),"10","",T("주","sh"))+f("fee",T("수수료 합계","Total fees"),"0","",T("원","KRW"))+f("b",T("매수가","Buy price"),"100","","$")+f("s",T("매도가","Sell price"),"150","","$")+f("bf",T("매수 환율","Buy FX rate"),"1,300","",T("원","KRW"))+f("sf",T("매도 환율","Sell FX rate"),"1,400",r,T("원","KRW"))
      +'</div><small data-g></small>'+(r?'<small>'+T("매도 환율에는 지금 환율을 넣어 두었습니다. 결제일 환율로 바꾸면 더 정확합니다.","The sell rate is today's rate. Use the settlement-day rate for a more accurate result.")+'</small>':"");
    d.querySelector(".x").onclick=function(){d.remove();calc();$("add").focus()};$("trs").appendChild(d);if(/^10,000,000$/.test($("net").value)&&!touched){$("net").value="0"}calc();d.querySelector("input").focus()}
  var touched=false;
  document.querySelector(".tc").addEventListener("input",function(e){if(e.target.tagName!=="INPUT")return;if(e.target.id==="net")touched=true;pretty(e.target,!!e.target.dataset.d);calc()});
  $("sign").onclick=function(){var e=$("net"),v=e.value.replace(/^\\s*[-−–]\\s*/,"");e.value=(v===e.value?"-":"")+v;touched=true;calc()};
  $("add").onclick=add;calc();
  fetch("/api/finance?type=fx").then(function(r){return r.json()}).then(function(j){if(j&&j.usdkrw>500&&j.usdkrw<5000)fx=+j.usdkrw}).catch(function(){});
})();
</script>
</body>
</html>
`;
}
for (const en of [false, true]) writeFileSync((en ? "en/" : "") + "tax-calculator.html", applyShell(page(en)).replace(/\r?\n/g, "\r\n"));
console.log("tax-calculator: ko, en");
