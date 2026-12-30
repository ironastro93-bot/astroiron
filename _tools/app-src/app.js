/* 인앱 브라우저(인스타·카톡 등)에서 localStorage 차단 시 메모리로 폴백 → 초기 실행 예외 방지 */
(function(){try{var _t="__probe__";window.localStorage.setItem(_t,"1");window.localStorage.removeItem(_t)}catch(e){try{var mem={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:function(k){return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null},setItem:function(k,v){mem[k]=String(v)},removeItem:function(k){delete mem[k]},clear:function(){mem={}},key:function(i){return Object.keys(mem)[i]||null},get length(){return Object.keys(mem).length}}})}catch(_){}}})();
/* 진단: 렌더 전 오류를 화면에 표시(스크린샷용) */
window._rendered=false;
function _showBootErr(msg){try{if(window._rendered)return;document.documentElement.classList.remove("rt");var a=document.getElementById("app");if(a)a.innerHTML='<div style="padding:26px 18px;font-size:12px;color:#c1121f;font-family:monospace;white-space:pre-wrap;word-break:break-word;line-height:1.5">⟦\u26A0 \uB85C\uB529 \uC624\uB958(\uC774 \uD654\uBA74 \uC2A4\uD06C\uB9B0\uC0F7\uC744 \uBCF4\uB0B4\uC8FC\uC138\uC694):\n\n¦⚠ Loading error (please send us a screenshot of this screen):\n\n⟧'+String(msg).slice(0,500)+'</div>'}catch(e){}}
/* 화면 오류를 종류별 횟수로만 보냄(api/_errlog.js). 한 번 열 때 3건까지, 우리 파일에서 난 것만. 주소·검색어·로그인 정보는 넣지 않음 */
var _errN=0,_errS={};
function _errFile(s){var m=/\/(js\/[\w.-]+\.js|[\w-]+\.js)(?:\?[^:\s)]*)?:(\d+)/.exec(String(s||"").split(location.origin)[1]||"");return m?m[1].replace("js/","")+":"+m[2]:""}
function _logErr(msg,at){try{var f=_errFile(at),k=f+msg,u=navigator.userAgent;if(!f||_errS[k]||_errN>=3||!navigator.sendBeacon||!/(^|\.)astroiron\.com$/.test(location.hostname)&&!window._errTest)return;_errS[k]=1;_errN++;
  navigator.sendBeacon("/api/finance?type=err",JSON.stringify({m:String(msg||"").slice(0,300),f:f,v:window.APPV||"",l:"⟦ko¦en⟧",w:(typeof state!=="undefined"&&state&&state.view)||"boot",b:/KAKAOTALK|Instagram|FBAN|NAVER|Line\//i.test(u)?"inapp":/SamsungBrowser/.test(u)?"samsung":/Edg\//.test(u)?"edge":/Firefox|FxiOS/.test(u)?"firefox":/Chrome|CriOS/.test(u)?"chrome":/Safari/.test(u)?"safari":"other"}))}catch(e){}}
window.addEventListener("error",function(ev){if(ev&&ev.message)_logErr(ev.message,(ev.error&&ev.error.stack)||(ev.filename+":"+ev.lineno));_showBootErr((ev&&ev.message||"")+"\n"+((ev&&ev.error&&ev.error.stack)||""))});
window.addEventListener("unhandledrejection",function(ev){var r=ev&&ev.reason;if(r&&r.stack&&!/^(Abort|Timeout)Error$/.test(r.name))_logErr("promise: "+(r.message||r.name),r.stack);_showBootErr("promise: "+((ev&&ev.reason&&ev.reason.message)||(ev&&ev.reason)||ev))});
const PRO_HASH="c7257f5ae3597dbf5dbfa1fb5c9876ed4cdf6d59f78306eba955dccb1fd0a255";
// ══ 수익화·분석 설정 (본인 ID/링크 입력 시에만 활성, 비워두면 무시) ══
const ADSENSE_CLIENT="ca-pub-9617531470345660";
const ADSENSE_SLOT="4618119003"⟦;   // 예)¦;   // e.g.⟧ "1234567890"
const GA4_ID="G-9GQYWQ2GEQ";
const AFFILIATE={
  broker:{badge:"⟦증권사 혜택¦Broker offers⟧",title:(t)=>`⟦¦Want to trade ⟧${t} ⟦지금 거래하려면?¦now?⟧`,desc:"⟦해외주식 수수료·환전 우대 계좌 개설¦Open an account with benefits on US stock fees and currency exchange⟧",link:""},
  book:{badge:"⟦도서 추천¦Book recommendation⟧",title:()=>"⟦재무제표 분석이 어렵다면?¦Finding financial statements hard to understand?⟧",desc:"⟦초보자용 재무제표 마스터북 (쿠팡)¦Financial Statements Masterbook for Beginners (Coupang)⟧",link:"https://link.coupang.com/a/ffh8O80Mx2"}
};
// 쿠팡 파트너스 배너 (동적 iframe 120x240)
// 쿠팡 배너 로테이션: 배치될 때마다 아래 크리에이티브 중 하나를 랜덤 노출(동적 iframe, 상품 자동 회전)
const COUPANG_ADS=[
  {src:"https://coupa.ng/cnXaen",w:120,h:240},
  {src:"https://coupa.ng/cnW7xN",w:120,h:240},
  {src:"https://coupa.ng/cnXc5l",w:120,h:240},
  {src:"https://coupa.ng/cnXc6d",w:120,h:240},
  {src:"https://coupa.ng/cnXc8M",w:120,h:240},
  {src:"https://coupa.ng/cnXc9b",w:120,h:240},
];
function coupangBanner(){
  if(!COUPANG_ADS.length)return "";
  const a=COUPANG_ADS[Math.floor(Math.random()*COUPANG_ADS.length)];
  return `<div style="margin:28px 0 4px;padding-top:18px;border-top:1px solid var(--line);text-align:center"><div style="font-size:10px;color:var(--faint);margin-bottom:8px;letter-spacing:.04em">⟦광고¦Ad⟧</div><iframe src="${a.src}" title="⟦쿠팡 파트너스 광고¦Coupang Partners ad⟧" width="${a.w}" height="${a.h}" frameborder="0" scrolling="no" referrerpolicy="unsafe-url" style="border:0;max-width:100%" loading="lazy"></iframe><div style="font-size:9.5px;color:var(--faint);margin-top:6px;line-height:1.45">⟦이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.¦This post is part of the Coupang Partners program. We may receive a fixed commission from purchases made through it.⟧</div></div>`;
}
// GA4
function initGA(){if(!GA4_ID||window._gaInit)return;window._gaInit=true;var sc=document.createElement("script");sc.async=true;sc.src="https://www.googletagmanager.com/gtag/js?id="+GA4_ID;document.head.appendChild(sc);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",GA4_ID,{send_page_view:false});try{gaPage()}catch(e){}}
function gaPage(){try{if(!window.gtag)return;var pth=(location.pathname||"⟦/¦/en/⟧")+(location.hash||"");if(!pth)pth="⟦/¦/en/⟧";if(window._gaLast===pth)return;window._gaLast=pth;gtag("event","page_view",{page_title:document.title,page_location:location.href,page_path:pth})}catch(e){}}
function trackEvent(action,params){try{if(GA4_ID&&window.gtag)gtag("event",action,params||{})}catch(e){}}
window.trackEvent=trackEvent;
function applyThemeIcon(){try{var t=document.documentElement.getAttribute("data-theme")==="dark"?"dark":"light";var b=document.getElementById("themeBtn");if(b){b.textContent=(t==="dark"?"☀":"🌙");b.title=(t==="dark"?"⟦라이트 모드로¦Switch to light mode⟧":"⟦다크 모드로¦Switch to dark mode⟧")}}catch(e){}}
window.setTextSize=function(v){try{var h=document.documentElement;if(v==="lg"||v==="xl"){h.setAttribute("data-size",v);localStorage.setItem("textSize",v)}else{h.removeAttribute("data-size");localStorage.removeItem("textSize")}}catch(e){}};
try{setTextSize(localStorage.getItem("textSize"))}catch(e){}
window.setTheme=function(t){try{document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");localStorage.setItem("theme",t==="dark"?"dark":"light")}catch(e){}applyThemeIcon()};
window.toggleTheme=function(){var cur=document.documentElement.getAttribute("data-theme")==="dark"?"dark":"light";setTheme(cur==="dark"?"light":"dark");try{trackEvent("theme_toggle",{to:(cur==="dark"?"light":"dark")})}catch(e){}};
// 쿠키 동의 배너와 GA 시작은 /consent.js
window.initGA=initGA;
window.aiDwellStart=()=>{clearTimeout(window._aiDwell);window._aiDwell=setTimeout(()=>trackEvent("read_ai_summary_fully",{section:"stock_ai",duration_sec:10}),10000)};
window.aiDwellStop=()=>{clearTimeout(window._aiDwell)};
// AdSense
function initAds(){ // 앱 화면에는 광고 칸이 없으므로(adUnit) 스크립트는 화면이 다 뜬 뒤에. 사이트 소유 확인은 meta google-adsense-account
  if(window._adsOn)return;window._adsOn=true;
  var add=function(){setTimeout(function(){var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9617531470345660";document.head.appendChild(s)},4000)};
  if(document.readyState==="complete")add();else window.addEventListener("load",add);
}
function proTeaser(){ return ""; } // 2026-12-22 수익화 합법화: AI·투자 정보는 유료 여부와 관계없이 모두에게 같게(이용자에게서 투자 조언의 대가를 받지 않음)
function adUnit(){ return ""; }  ⟦/* 광고 비활성(계정·스크립트는 유지, 화면엔 표시 안 함) */¦/* Ads disabled (account and scripts retained, not displayed on screen) */⟧
// 화면에 실제로 붙었고(폭>⟦0) 아직 광고가 채워지지 않은 ins만 안전하게 push¦0) Safely push only ins elements that are not yet filled with ads⟧
function flushAds(){
  try{
    document.querySelectorAll('ins.adsbygoogle').forEach(function(el){
      if(el.getAttribute('data-adsbygoogle-status'⟦))return;      // 이미 처리됨¦))return;      // Already processed⟧
      ⟦if(!el.offsetWidth)return;                                  // 폭 0이면 건너뜀(빈 광고 방지)¦if(!el.offsetWidth)return;                                  // Skip if width is 0 (prevent empty ads)⟧
      (window.adsbygoogle=window.adsbygoogle||[]).push({});
    });
  }catch(e){}
}
// 문맥 기반 제휴 배너 (AI 텍스트 키워드 스캔)
function contextualAffiliate(ticker,aiText){
  const fin=/재무|리스크|부채|밸류|valuation|현금흐름/i.test(aiText||"");
  let a=fin?AFFILIATE.book:AFFILIATE.broker;
  ⟦if(!a.link)a=(a===AFFILIATE.book?AFFILIATE.broker:AFFILIATE.book); // 링크 있는 쪽으로 폴백¦if(!a.link)a=(a===AFFILIATE.book?AFFILIATE.broker:AFFILIATE.book); // Fall back to the one with a link⟧
  if(!a.link)return ""⟦; // 둘 다 없으면 숨김¦; // Hide if neither has one⟧
  const title=typeof a.title==="function"?a.title(ticker):a.title;
  const coupang=/coupa/i.test(a.link);
  const notice=coupang?"⟦이 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따라 일정액의 수수료를 제공받을 수 있습니다.¦This link is part of the Coupang Partners program, and we may receive a fixed commission from it.⟧":"⟦제휴 링크로, 구매 시 서비스가 일정 수수료를 받을 수 있습니다.¦This is an affiliate link. We may receive a commission if you make a purchase.⟧";
  return `<div style="margin:14px 0 4px;border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;background:color-mix(in srgb,var(--steel) 6%,var(--card))"><div style="min-width:0"><span class="pill" style="font-size:10px;background:color-mix(in srgb,var(--steel) 14%,transparent);color:color-mix(in srgb,var(--steel) 80%,var(--ink))">${esc(a.badge)} ⟦· 광고¦· Ad⟧</span><div style="font-size:13.5px;font-weight:700;margin-top:6px">${esc(title)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:2px">${esc(a.desc)}</div></div><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer sponsored" class="btn-sm" style="text-decoration:none;white-space:nowrap">⟦바로가기 →¦Go to →⟧</a></div><div style="font-size:9.5px;color:var(--faint);margin:0 2px 8px;line-height:1.4">${notice}</div>`;
}
const FREE=5, CACHE_MIN=15;
function aiLimitToast(){toast("⟦오늘 무료 AI 분석¦You\u2019ve used today\u2019s⟧ "+FREE+"⟦회를 모두 썼어요. 내일 다시 이용해 주세요.¦ free AI analyses. Please come back tomorrow.⟧")} // 2026-12-22 수익화 합법화: AI·투자 정보는 유료 여부와 관계없이 모두에게 같게(이용자에게서 투자 조언의 대가를 받지 않음)
const IMP={positive:["⟦긍정¦Bullish⟧","var(--up)"],neutral:["⟦중립¦Neutral⟧","var(--hold)"],negative:["⟦부정¦Bearish⟧","var(--down)"]};
const SIG={strong_buy:["⟦상승 신호 강함¦Strong bullish signal⟧","var(--up)"],buy:["⟦상승 우위¦Bullish bias⟧","var(--up)"],hold:["⟦중립 · 관망¦Neutral · wait and see⟧","var(--hold)"],sell:["⟦하락 우위¦Bearish bias⟧","var(--down)"],strong_sell:["⟦하락 신호 강함¦Strong bearish signal⟧","var(--down)"]};
const REC={strong_buy:["⟦적극 매수¦Strong Buy⟧","#22C55E"],buy:["⟦매수¦Buy⟧","#3B82F6"],hold:["⟦중립¦Neutral⟧","#EAB308"],sell:["⟦매도¦Sell⟧","#F97316"],strong_sell:["⟦적극 매도¦Strong Sell⟧","#EF4444"]};
const DIR=[["⟦우주 · 방산¦Space · Defense⟧",[["RKLB","Rocket Lab"],["LMT","Lockheed"],["BA","Boeing"],["RTX","RTX"],["ASTS","AST"]]],["⟦빅테크¦Big tech⟧",[["AAPL","Apple"],["MSFT","Microsoft"],["GOOGL","Alphabet"],["AMZN","Amazon"],["META","Meta"],["NFLX","Netflix"]]],["⟦반도체 · AI¦Semiconductors · AI⟧",[["NVDA","NVIDIA"],["AMD","AMD"],["TSM","TSMC"],["AVGO","Broadcom"],["MU","Micron"],["PLTR","Palantir"]]],["ETF",[["SPY","S&P500"],["QQQ","⟦나스닥100¦Nasdaq100⟧"],["SCHD","⟦배당¦Dividend⟧"],["VOO","⟦뱅가드¦Vanguard⟧"],["ARKK","ARK"],["JEPI","JEPI"]]],["⟦전기차 · 크립토¦EVs · Crypto⟧",[["TSLA","Tesla"],["RIVN","Rivian"],["COIN","Coinbase"],["MSTR","Strategy"]]]];
const TABS=[["overview","⟦개요¦Overview⟧"],["chart","⟦차트¦Chart⟧"],["financials","⟦재무¦Financials⟧"],["dividend","⟦배당¦Dividend⟧"],["recommend","⟦투자의견¦Investment outlook⟧"],["earnings","⟦실적¦Earnings⟧"],["news","⟦뉴스¦News⟧"],["filings","⟦공시¦Filings⟧"],["ai","⟦AI 분석¦AI analysis⟧"],["discuss","⟦메모¦Notes⟧"]];
const PERIODS=[["1m","⟦1분¦1 min⟧"],["5m","⟦5분¦5 min⟧"],["15m","⟦15분¦15 min⟧"],["1h","⟦1시간¦1 hour⟧"],["1d","⟦일¦Day⟧"],["1w","⟦주¦Week⟧"],["1mo","⟦월¦Month⟧"]];
const PRIVATE={SPACEX:{name:"SpaceX",industry:"⟦우주·발사체 (비상장)¦Space · Launch vehicles (Private)⟧",note:"⟦비상장 기업이라 실시간 주가·차트는 제공되지 않아요. 최신 뉴스로 소식을 전해드립니다.¦As a private company, it does not have real-time stock prices or charts. We share updates through the latest news.⟧"}};

const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const jsq=s=>esc(String(s??"").replace(/\\/g,"\\\\").replace(/'/g,"\\'")); // onclick="f('…')" 안에 넣는 글자: JS 따옴표 → HTML 순으로 이스케이프
window.APPV="__APPV__"; // paper·portfolio가 같은 배포의 앱인지 확인할 때 봄
const fmt=(n,d=2)=>n==null||isNaN(n)?"—":Number(n).toLocaleString(undefined,{maximumFractionDigits:d});
const fmtP=n=>n==null||isNaN(n)?"—":Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:Math.abs(n)<1?4:2}); // 주가·금액: 185.70, 1달러 미만은 0.0484
const fmt2=(n,d=2)=>n==null||isNaN(n)?"—":Number(n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}); // 등락률: 0.10, 2.00
// 등락률 글과 색. 모르는 값(null)은 '▲ 0%'가 아니라 —, 0.00%로 보이는 값(0, −0.004)은 화살표·색 없이. chgS는 +1.20%처럼 부호로 적음
const chg0=v=>v==null||isNaN(v)?null:+(+v).toFixed(2)||0;
const chgTxt=v=>{const r=chg0(v);return r==null?"—":(r>0?"▲ ":r<0?"▼ ":"")+fmt2(Math.abs(r))+"%"},chgS=v=>{const r=chg0(v);return r==null?"—":(r>0?"+":"")+fmt2(r)+"%"},chgCol=v=>{const r=chg0(v);return r==null?"var(--faint)":r>0?"var(--up)":r<0?"var(--down)":"var(--sub)"};
const getList=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch{return[]}};
const setListLocal=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){try{toast("⟦저장 공간이 가득 찼거나 막혀 있어 저장하지 못했어요¦Couldn't save: storage is full or blocked⟧")}catch(_){}return false}};
const setList=(k,v)=>{setListLocal(k,v);try{cloudPushDebounced()}catch(e){}};
async function sha256(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const tUsageKey=()=>"usage_"+new Date().toISOString().slice(0,10);
const getUsage=()=>parseInt(localStorage.getItem(tUsageKey())||"0",10)||0;
const addUsage=()=>{const n=getUsage()+1;localStorage.setItem(tUsageKey(),n);return n};
const isPro=()=>{try{var e=+localStorage.getItem("proExp")||0;if(e&&Date.now()<e)return true}catch(_){}return localStorage.getItem("pro")===PRO_HASH};
// 캐시에서 꺼낸 데이터를 그대로 다시 저장할 때는 저장 시각을 갱신하지 않음 (갱신하면 옛 데이터가 계속 '방금 받은 것'으로 남음)
const _cRd=new WeakMap();
function cGet(k){try{const s=localStorage.getItem("⟦c_¦en_c_⟧"+k);const o=JSON.parse(s||"null");if(!o)return null;if(Date.now()-o.t>CACHE_MIN*6e4)return null;if(o.d&&typeof o.d==="object")_cRd.set(o.d,{k,s,t:o.t});return o.d}catch{return null}}
function cSet(k,d){try{const r=d&&typeof d==="object"?_cRd.get(d):null;if(r&&r.k===k&&JSON.stringify({t:r.t,d})===r.s)return;localStorage.setItem("⟦c_¦en_c_⟧"+k,JSON.stringify({t:Date.now(),d}))}catch{}}
// 목록이 비었거나 값이 모두 빈 답(출처가 잠깐 멈춤)은 저장하지 않고, 이미 받은 정상 값을 덮지 않음
const okL=a=>!!a&&a.some(x=>x&&(x.price!=null||x.latest!=null||x.changePercent!=null)),_good={};
const cSetL=(k,d,f)=>{const a=d&&d[f];if(okL(a)){cSet(k,d);_good[k]=a}};
function aiCache(k,ttlMin){try{const o=JSON.parse(localStorage.getItem("⟦aic_¦en_aic_⟧"+k)||"null");if(!o)return null;if(Date.now()-o.t>ttlMin*6e4)return null;return o.d}catch{return null}}
function aiCacheSet(k,d){try{localStorage.setItem("⟦aic_¦en_aic_⟧"+k,JSON.stringify({t:Date.now(),d}))}catch{}}
// 최근 조회/검색
function pushRecent(sym,name){const r=getList("recent").filter(x=>x.ticker!==sym);r.unshift({ticker:sym,name});setList("recent",r.slice(0,8))}

// ═══ 장 상태 ═══ 다음 개장·마감·휴장일 계산은 js/market-clock.js 한 곳에만 있음(장 시간 페이지와 서버도 같은 파일을 씀)
// @include js/market-clock.js
// k = pre(프리마켓) | reg(정규장) | post(애프터마켓) | night(야간 거래) | closed, t = 이름, u = 다음 개장·마감까지
function ppSession(now){now=now?+now:Date.now();const s=nyClock.at(now),x=nyClock.text(s,⟦0¦1⟧,now);return{k:s.k,t:x.t,u:x.u,n:x.n,half:s.day==="half"}}
const asOf=t=>{const old=nyClock.at(t).date!==nyClock.at().date;return ⟦(old?new Date(t+324e5).toISOString().slice(5,10).replace(/^0/,"").replace(/-0?/,"/")+" ":"")+new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(t)+" 기준"¦"as of "+new Intl.DateTimeFormat("en-US",Object.assign({timeZone:"America/New_York",hour:"numeric",minute:"2-digit"},old?{month:"short",day:"numeric"}:{})).format(t)+" ET"⟧}; // 뉴욕 날짜가 지났으면 날짜도 적음
// 프리마켓·애프터마켓 가격 줄(종목 머리말). 그 시간대일 때만 받고, 시간대나 날짜가 바뀌면 사라짐. 비교 기준이 화면의 종가(q)와 3% 넘게 다르면(분할 당일) 보이지 않음
const extOn=(x,q)=>{const s=nyClock.at();return!!x&&x.price>0&&s.k===x.k&&nyClock.at(x.t).date===s.date&&!(q&&q.price&&Math.abs((x.price-x.change)/q.price-1)>.03)};
function extHtml(x,q){if(!extOn(x,q))return"";
  return'<span>'+(x.k==="pre"?"⟦프리마켓¦Pre-market⟧":"⟦애프터마켓¦After-hours⟧")+'</span> <b>$'+fmtP(x.price)+'</b> <b style="color:'+chgCol(x.changePercent)+'">'+chgTxt(x.changePercent)+'</b> <span class="sd-at">'+asOf(x.t)+"</span>"}
// 관심종목의 작은 시간외 줄. 프리마켓·애프터마켓에만 30종목씩 받고 1분 동안 다시 씀. 받는 중이면 그 답을 같이 기다리고, 10분 넘게 새로 못 받은 값은 지움
let _wx={g:0,at:0,k:"",d:{},p:null};
const extMini=(t,q)=>{const x=Date.now()-_wx.at<6e5&&_wx.d[t];return extOn(x,q)?'<span class="wl-x">'+(x.k==="pre"?"⟦프리마켓¦Pre⟧":"⟦애프터마켓¦After⟧")+' $'+fmtP(x.price)+' <b style="color:'+chgCol(x.changePercent)+'">'+chgTxt(x.changePercent)+"</b></span>":""};
async function watchExt(){const s=nyClock.at().k,L=getList("watchlist").map(x=>x.ticker),k=s+L.join();if((s!=="pre"&&s!=="post")||!L.length)return false;
  if(_wx.k===k&&Date.now()-_wx.g<6e4)return _wx.p||false;
  const me=_wx={g:Date.now(),at:_wx.at,k,d:_wx.d,p:null},B=[];for(let i=0;i<L.length;i+=30)B.push(L.slice(i,i+30).join(","));
  return me.p=(async()=>{try{const r=await Promise.all(B.map(b=>finApi("ext",{symbols:b})));me.d=Object.assign({},...r.map(x=>x.ext));me.at=Date.now();return true}catch(e){return false}finally{me.p=null}})()}
async function loadExt(sym){const k=nyClock.at().k;let x=null;
  if(k==="pre"||k==="post")try{x=await finApi("ext",{symbol:sym})}catch(e){return}
  if(state.symbol!==sym||!state.data)return;state.data.ext=x;paintExt()}
function paintExt(){const el=document.getElementById("hdrExt"),d=state.data;if(el&&d)el.innerHTML=extHtml(d.ext,d.quote)}
// 시세의 기준 시각. t = 마지막 거래 시각(서버가 줌), g = 이 화면이 받은 시각(없으면 지금)
// 정규장 중에 받은 값이면 장이 끝난 뒤에 봐도 "23:41 기준", 정규장이 아닐 때 받은 값이면 그 직전 정규장의 "12/24 정규장 종가"(뉴욕 날짜)
function pxAt(t,g){g=g||Date.now();const s=nyClock.at(g),l=nyClock.at(nyClock.lastOpen(g)).date;let d=nyClock.at(t||g).date;
  if(s.k==="reg"&&d===s.date)return{live:1,txt:t?asOf(t):""};
  if(!t||d>l)d=l;
  return{live:0,txt:⟦(+d.slice(5,7))+"/"+(+d.slice(8))+" 정규장 종가"¦new Intl.DateTimeFormat("en-US",{timeZone:"UTC",month:"short",day:"numeric"}).format(Date.parse(d))+" close"⟧}}
// 목록에서 마지막 정규장보다 오래된 값(뮤추얼펀드의 전날 기준가, 며칠 거래가 없던 종목)은 그 값의 날짜를 따로 적음
const pxOlder=q=>q.t&&nyClock.at(q.t).date<nyClock.at(nyClock.lastOpen(q.g||Date.now())).date?pxAt(q.t,q.g).txt.replace(" 정규장",""):"";
// 여러 종목을 함께 보일 때는 가장 먼저 받은 종목에 맞춤
function pxAtAll(qs){const a=qs.filter(q=>q&&q.price!=null&&q.g);if(!a.length)return{live:0,txt:""};const g=Math.min(...a.map(q=>q.g));return pxAt(Math.min(g,Math.max(...a.map(q=>q.t||g))),g)}
// 다시 받을지: 마감 20분 뒤부터 받은 종가는 다음 개장까지 그대로 쓰고(pxDone), 그 밖에는 15분이 지났거나 그 사이 정규장이 열렸으면 새로 받음(pxOld)
const pxDone=g=>nyClock.at(g-12e5).k!=="reg"&&nyClock.lastOpen(g)===nyClock.lastOpen();
const pxOld=g=>!pxDone(g)&&(Date.now()-g>CACHE_MIN*6e4||nyClock.lastOpen(g)!==nyClock.lastOpen());
// 관심종목 시세: 화면끼리 15분 동안 함께 씀
async function quoteOf(sym){let q=cGet("hq_"+sym);if(!q||pxOld(q.g||0)){q=await finApi("quote",{symbol:sym});cSet("hq_"+sym,q)}return q}
// 개요 칸 제목: "현재가 · 23:41 기준" 또는 "정규장 종가 · 12/24". 시각을 모르면 "시세"
function pxLb(t,g){const a=pxAt(t,g);return a.live?(a.txt?"⟦현재가¦Current price⟧ · "+a.txt:"⟦시세¦Price⟧"):⟦"정규장 종가 · "+a.txt.split(" ")[0]¦"Last close · "+a.txt.replace(" close","")⟧}
// 휴장·조기 마감 일정(뉴욕 날짜, 양 끝 포함). 캘린더와 홈 일정이 씀
function mktDays(from,to){return nyClock.closures(from,to).map(x=>{const half=x.k==="half",nm=nyClock.nameOf(x,⟦0¦1⟧);return{d:x.d,half,at:nyClock.openAt(x.d),s:half?"⟦조기 마감¦Early close⟧":"⟦휴장¦Closed⟧",
  t:⟦nm+(half?" 조기 마감":" 휴장")¦(half?"Early close: ":"Market closed: ")+nm⟧,
  note:half?"⟦정규장이 ¦Regular session ends ⟧"+nyClock.when(x.close,⟦0¦1⟧,true)+"⟦에 끝나요¦⟧":"⟦다음 정규장 ¦Next session ⟧"+nyClock.when(x.next,⟦0¦1⟧,true)}})}
const mktIdle=()=>/closed|night/.test(ppSession().k); // 정규장 시세가 움직이지 않는 때

// ═══ API ═══
⟦¦// 영어판: API가 돌려주는 한국어 라벨을 영어로 바꿈
const _KO_DATA={"나스닥100":"Nasdaq 100","다우존스":"Dow Jones","러셀2000":"Russell 2000","미국전체":"Total US Market","배당ETF":"Dividend ETF","기술":"Technology","금융":"Financials","에너지":"Energy","헬스케어":"Health Care","임의소비재":"Consumer Discretionary","산업재":"Industrials","필수소비재":"Consumer Staples","유틸리티":"Utilities","소재":"Materials","리츠":"Real Estate","통신":"Communication Services","연간 보고서":"Annual report","분기 보고서":"Quarterly report","수시 공시":"Current report","상장 신고서":"Registration statement","증권 신고서":"Securities registration","경제":"Economy","정치":"Politics","국내":"National","글로벌":"Global","미국 2년물":"US 2-Year","미국 10년물":"US 10-Year","미국 30년물":"US 30-Year","달러인덱스(광의)":"Dollar index (broad)","금 ($/oz)":"Gold ($/oz)","은 ($/oz)":"Silver ($/oz)","WTI 유가 ($/bbl)":"WTI crude ($/bbl)","천연가스 ($/MMBtu)":"Natural gas ($/MMBtu)","금융 데이터 요청이 많아요. 잠시 후 다시 시도해 주세요.":"Too many data requests. Please try again in a moment.","잘못된 티커":"Invalid ticker","티커를 확인해 주세요.":"Please check the ticker.","티커는 영문·숫자 1~6자로 입력해 주세요.":"Tickers are 1 to 6 letters or digits.","금융 데이터를 불러오지 못했어요.":"Could not load market data.","거시 데이터를 불러오지 못했어요.":"Could not load macro data."};
function _enData(x){if(typeof x==="string")return Object.prototype.hasOwnProperty.call(_KO_DATA,x)?_KO_DATA[x]:x;if(Array.isArray(x))return x.map(_enData);if(x&&typeof x==="object"){for(const k in x)x[k]=_enData(x[k]);}return x}
⟧// 공시: 불러오지 못한 것(filingsFail)과 공시가 없는 것을 구분
function loadFilings(sym){const d=state.data;if(!d)return;d.filings=null;d.filingsFail=false;
  const done=()=>{if(state.data===d&&state.tab==="filings")render()};
  return finApi("filings",{symbol:sym}).then(r=>{d.filings=r.filings||[];done()}).catch(()=>{d.filings=[];d.filingsFail=true;done()})}
// 요청 공통: ms 안에 답이 다 오지 않으면 멈추고, 연결이 잠깐 끊긴 경우만 한 번 다시 보냄. d는 JSON 답(아니면 null)
async function reqJson(url,opt,ms,again){
  const c=typeof AbortController==="function"?new AbortController():null,t=setTimeout(()=>{if(c)c.abort()},ms);
  try{const res=await fetch(url,c?{...opt,signal:c.signal}:opt),x=await res.text();let d=null;try{d=JSON.parse(x)}catch{}return{res,d}}
  catch(e){if(again&&!(c&&c.signal.aborted)){await new Promise(r=>setTimeout(r,700));return reqJson(url,opt,ms,false)}throw e}
  finally{clearTimeout(t)}
}
const netErr=e=>new Error(e&&e.name==="AbortError"?"⟦서버 응답이 늦어지고 있어요. 잠시 뒤 다시 시도해 주세요.¦The server is taking too long. Please try again shortly.⟧":"⟦서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.¦Could not connect to the server. Check your internet connection.⟧");
// 서버의 오류 문구는 한국어라, 영어 화면에서는 뜻이 같은 영어로 바꿔 보임
const srvErr=(res,d)=>new Error(res.status===429?"⟦요청이 너무 많아요. 1분쯤 뒤에 다시 시도해 주세요.¦Too many requests. Please try again in about a minute.⟧":⟦(d&&d.error)¦(d&&d.error&&!/[가-힣]/.test(d.error)?d.error:res.status===400?"Please check your input and try again.":"")⟧||"⟦자료를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.¦Could not load the data. Please try again shortly.⟧ ("+res.status+")");
async function finApi(type,params={}){⟦¦return _enData(await _finApiRaw(type,params))}⟧
⟦¦async function _finApiRaw(type,params={}){
⟧  const qs=new URLSearchParams({type,...params}).toString();
  let r;try{r=await reqJson("/api/finance?"+qs,undefined,25000,true)}catch(e){throw netErr(e)}
  const {res,d}=r;
  if(res.status===404&&!d)throw new Error("⟦금융 서버(api/finance)가 배포되지 않았어요. api 폴더를 함께 올려 주세요.¦The financial server (api/finance) was not deployed. Please deploy the api folder as well.⟧");
  if(!d)throw res.ok?new Error("⟦서버 응답이 올바르지 않아요.¦The server returned an invalid response.⟧"):srvErr(res,d);
  if(!res.ok||d.error)throw srvErr(res,d);
  if(type==="quote")d.g=Date.now(); // 받은 시각(pxAt이 씀)
  return d;
}
async function aiApi(task,context,question,history,extra,ms){
  try{
    const {res,d:j}=await reqJson("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({⟦task,context,question,history,premium:isPro(),proToken:(function()¦task,context,question,history,lang:"en",premium:isPro(),proToken:(function()⟧{try{return localStorage.getItem("proToken")||""}catch(e){return ""}})(),...(extra||{})})},ms||75000); // 서버는 늦어도 60초 안에 답함
    const d=j||{aiUnavailable:true};
    if(res.status===404)return{aiUnavailable:true};
    if(d&&d.limited&&d.error){try{toast(d.error)}catch(e){} }
    if(!res.ok||d.aiUnavailable)return{aiUnavailable:true,...d};
    return d;
  }catch{return{aiUnavailable:true}}
}

let state={view:"home",symbol:"",tab:"overview",data:null,loading:false,error:null,period:"1d",ind:{vol:true,ma:false,ema:false,boll:false,vwap:false,rsi:false,macd:false}};
window.state=state;
try{⟦state.newsKo=(localStorage.getItem("newsKo")===null)?true:localStorage.getItem(¦state.newsKo=localStorage.getItem(⟧"⟦newsKo¦en_newsKo⟧")==="1"}catch(e){⟦state.newsKo=true¦state.newsKo=false⟧}

// ═══ 종목 로드 ═══
// 종목 화면의 부분 자료. 받는 동안 다른 종목·봉으로 바꾸면 늦게 온 답은 버림(앞 종목 자료가 새 종목에 섞이지 않게).
// 실패는 '자료 없음'과 구분해 다시 시도할 수 있게 함
const PARTS={chart:["candle","candles"],financials:["financials","financials","metrics"],news:["news","news"],recommend:["recommend","recommend"],earnings:["earnings","earnings"],peers:["peers","peers"]};
function loadPart(k){
  const D=state.data,P=PARTS[k];if(!D||D.private||!P)return;const per=state.period,F=D.fail=D.fail||{};
  const late=()=>k==="chart"&&state.period!==per,show=()=>{if(state.data===D&&(state.tab===k||(k==="financials"&&state.tab==="dividend")||(k==="peers"&&state.tab==="overview")))keepTyping("app",render)};
  F[k]=false;D[P[1]]=null;
  return finApi(P[0],k==="chart"?{symbol:D.symbol,resolution:per}:{symbol:D.symbol}).then(r=>{if(late())return;const v=r[P[2]||P[1]];D[P[1]]=k==="peers"?(v||[]).filter(p=>p&&p!==D.symbol).slice(0,6):v;show();if(k==="news"&&state.data===D&&state.tab==="news")autoTransStock()}).catch(()=>{if(late())return;F[k]=true;if(k!=="financials")D[P[1]]=[];show()});
}
function loadEvents(D){finApi("chart_events",{symbol:D.symbol}).then(r=>{D.events=r;if(state.data===D&&state.tab==="chart")keepTyping("app",render)}).catch(()=>{})}
window.retryPart=(k)=>{loadPart(k);render()};
function partFail(k){return '<div role="alert" style="padding:18px 0"><p style="font-size:14px;color:var(--sub);margin:0 0 10px">⟦자료를 불러오지 못했어요. 자료가 없는 것이 아니라 연결이 잠시 실패했어요.¦This could not be loaded. The data may exist; the connection failed for a moment.⟧</p><button class="btn-sm" onclick="retryPart(\''+k+'\')">⟦다시 시도¦Try again⟧</button></div>'}
let _lsN=0;const _seen=new Map(); // 몇 번째로 연 종목인지 · 방금 본 종목 8개(떠난 지 5분 안에 뒤로 오면 다시 받지 않음)
const searchText=()=>state.q!=null?state.q:state.view==="stock"?state.symbol||"":""; // 검색창에 친 글(치는 동안 보고 있는 종목은 그대로)
async function loadStock(sym,back){
  const raw=String(sym!=null?sym:searchText());
  sym=raw.trim().toUpperCase().replace(/\s+/g,"");
  if(!sym||(state.loading&&state.view==="stock"&&state.symbol===sym))return;
  if(PRIVATE[sym])return loadPrivate(sym);
  if(!/^[A-Z0-9.]{1,6}$/.test(sym)){
    const hit=resolveQuery(raw);
    if(!hit){_lsN++;closeAc();Object.assign(state,{view:"stock",symbol:"",q:raw.trim(),loading:false,data:null,error:"⟦검색 결과가 없어요. 티커(예: TSLA)나 회사명(예: 테슬라, 엔비디아)으로 검색해 보세요.¦No search results. Try searching by ticker (e.g. TSLA) or company name (e.g. Tesla, NVIDIA).⟧"});render();return}
    sym=hit;
  }else if(!TICKERSET.has(sym)){
    const ex=resolveExact(raw);if(ex)sym=ex;
  }
  if(PRIVATE[sym])return loadPrivate(sym);
  const n=++_lsN,c=back&&_seen.get(sym);
  closeAc();Object.assign(state,{view:"stock",symbol:sym,q:null,tab:back&&TABS.some(t=>t[0]===back.tab)?back.tab:"overview",period:"1d",co:0,error:null,loading:true,data:null});
  if(c&&Date.now()-c.t<3e5){
    const D=c.d;state.loading=false;state.data=D;state.period=D.per||"1d";render();
    Object.keys(PARTS).forEach(k=>{if(D[PARTS[k][1]]==null||(D.fail&&D.fail[k]))loadPart(k)});if(!D.filings||D.filingsFail)loadFilings(sym);if(!D.events)loadEvents(D);
    liveStock();return;
  }
  if(!(back&&back.k))trackEvent("search_ticker",{ticker:sym});
  render();
  try{
    const [quote,profile]=await Promise.all([finApi("quote",{symbol:sym}),finApi("profile",{symbol:sym}).catch(()=>({}))]);
    if(n!==_lsN)return; // 그 사이 다른 종목이나 화면으로 옮김
    if(quote.price==null){throw new Error("⟦시세를 찾지 못했어요. 티커를 확인해 주세요.¦Could not find a quote. Check the ticker.⟧")}
    pushRecent(sym,profile?.name||sym);
    state.data={symbol:sym,quote,profile,candles:null,news:null,financials:null,filings:null,recommend:null,earnings:null,peers:null,ai:null,aiState:"idle"};
    _seen.delete(sym);_seen.set(sym,{d:state.data,t:Date.now()});if(_seen.size>8)_seen.delete(_seen.keys().next().value);
    state.loading=false;render();
    ["chart","financials","news","recommend","earnings","peers"].forEach(loadPart);loadEvents(state.data);
    loadFilings(sym);loadExt(sym);
    ⟦if(window._usdkrw==null)¦if(!window.EN_SITE&&window._usdkrw==null)⟧{const fxc=aiCache("fx",60);if(fxc){window._usdkrw=fxc}else{finApi("fx").then(r=>{if(r&&r.usdkrw){window._usdkrw=r.usdkrw;aiCacheSet("fx",r.usdkrw);if(state.view==="stock")keepTyping("app",render)}}).catch(()=>{})}}
  }catch(e){if(n!==_lsN)return;state.loading=false;state.error=e.message;render()}
}
window.loadStock=loadStock;
// 종목 상세: 장중(프리/정규/애프터, 화면 보일 때만) 시세 자동 갱신. 장이 쉬는 동안에는 종가를 아직 못 받았을 때만
async function liveStock(){
  try{
    if(state.view!=="stock"||!state.data||!state.data.symbol||document.hidden)return;
    paintExt();if(mktIdle()&&state.data.quote&&pxDone(state.data.quote.g||0))return;
    const sym=state.data.symbol;
    const q=await finApi("quote",{symbol:sym});
    if(!q||q.price==null||state.symbol!==sym||!state.data)return;
    const prev=state.data.quote&&state.data.quote.price;
    state.data.quote=Object.assign({},state.data.quote,q);
    const pxEl=document.getElementById("ovPx"),chEl=document.getElementById("ovCh"),lv=document.getElementById("ovLive");
    if(pxEl)pxEl.textContent="$"+fmtP(q.price);
    if(chEl&&q.changePercent!=null){const up=q.changePercent>=0;chEl.textContent=(up?"+":"")+fmt2(q.changePercent)+"%";chEl.style.color=up?"var(--up)":"var(--down)";}
    if(pxEl&&prev!=null&&q.price!==prev){const g=q.price>prev?"glow-up":"glow-down";pxEl.classList.remove("glow-up","glow-down");void pxEl.offsetWidth;pxEl.classList.add(g);}
    const hp=document.getElementById("hdrPx"),hk=document.getElementById("hdrKrw"),hc=document.getElementById("hdrCh");
    if(hp){hp.textContent="$"+fmtP(q.price);if(prev!=null&&q.price!==prev){const g=q.price>prev?"glow-up":"glow-down";hp.classList.remove("glow-up","glow-down");void hp.offsetWidth;hp.classList.add(g)}}
    if(hk&&window._usdkrw){hk.textContent="≈ ₩"+fmt(q.price*window._usdkrw,0);hk.style.display=""}
    if(hc&&q.changePercent!=null){hc.textContent=chgTxt(q.changePercent);hc.style.color=chgCol(q.changePercent)}
    const ha=document.getElementById("hdrAt"),at=pxAt(q.t,q.g).txt;if(ha)ha.textContent=at;if(lv)lv.textContent=pxLb(q.t,q.g);
    loadExt(sym);
  }catch(e){}
}
if(!window._stockPoll)window._stockPoll=setInterval(liveStock,25000);

// ═══ 비상장 기업 (SpaceX 등) ═══
async function loadPrivate(sym){
  const info=PRIVATE[sym];if(!info)return;
  _lsN++;const D={symbol:sym,private:true,info,news:null,stats:null};
  Object.assign(state,{view:"stock",symbol:sym,q:null,loading:false,error:null,data:D});closeAc();
  try{pushRecent(sym,info.name)}catch{}
  render();
  try{const r=await finApi("keyword_news",{query:info.name});D.news=r.news||[]}
  catch{D.news=[]}
  if(sym==="SPACEX"){try{D.stats=await finApi("spacex_stats")}catch{D.stats=null}}
  if(state.data===D)render();
}
window.loadPrivate=loadPrivate;
function spacexNewsHtml(news){
  if(!news||!news.length)return '<div style="padding:14px 20px;font-size:13px;color:var(--faint)">⟦최근 뉴스를 찾지 못했어요.¦Could not load the latest news.⟧ <button class="btn-g" style="color:var(--steel)" onclick="loadDashboard()">⟦다시 시도¦Try again⟧</button></div>';
  return '<div style="padding:4px 20px 12px">'+news.map((n,i)=>`<a class="newslink" href="${esc(n.url)}" target="_blank" rel="noreferrer" style="display:block;padding:11px 0;border-bottom:${i<news.length-1?"1px solid var(--line)":"none"}"><div style="font-size:13.5px;line-height:1.5;font-weight:500">${esc(n.title)}</div><div style="font-size:11px;color:var(--faint);margin-top:4px"><span style="color:var(--steel);font-weight:600">${esc(n.source||"")}</span>${n.datetime?" · "+relTime(n.datetime):""} ⟦· 원문 →¦· Original →⟧</div></a>`).join("")+'</div>';
}
function renderPrivate(d){
  const info=d.info;
  const body=d.news===null?('<div style="padding:6px 20px 14px">'+Array(3).fill('<div class="skel" style="height:34px;margin-bottom:8px"></div>').join("")+'</div>'):spacexNewsHtml(d.news);
  return `<div class="card" style="margin-bottom:36px">
    <div style="padding:22px 26px 18px;border-bottom:1px solid var(--line)">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="font-size:24px">🛰</div><div><div style="font-size:20px;font-weight:700;font-family:Inter">${esc(info.name)}</div><div style="font-size:12.5px;color:var(--sub)">${esc(info.industry)}</div></div><span class="pill" style="margin-left:auto;background:color-mix(in srgb,var(--steel) 14%,transparent);color:color-mix(in srgb,var(--steel) 80%,var(--ink))">⟦비상장 · Private¦Private · Private⟧</span></div>
      <p style="font-size:12.5px;color:var(--faint);margin-top:12px;line-height:1.6">${esc(info.note)}</p>
      ${d.stats&&d.stats.total!=null?`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));margin-top:14px"><div class="met"><div class="k">⟦누적 발사¦Launches to date⟧</div><div class="v">${fmt(d.stats.total,0)}⟦회¦ launches⟧</div></div><div class="met"><div class="k">⟦예정 발사¦Upcoming launches⟧</div><div class="v">${fmt(d.stats.upcoming,0)}⟦회¦ launches⟧</div></div></div><div style="font-size:10.5px;color:var(--faint);margin-top:6px">⟦발사 데이터: The Space Devs (Launch Library 2)¦Launch data: The Space Devs (Launch Library 2)⟧</div>`:""}
    </div>
    <div style="font-size:13px;font-weight:700;padding:14px 20px 2px">⟦최신 뉴스¦Latest news⟧</div>${body}
    <div style="padding:0 26px 20px"><p style="font-size:11px;color:var(--faint);line-height:1.6">⟦제목·출처·원문 링크만 제공(저작권 준수). 비상장 기업은 시세·차트·재무·공시가 제공되지 않습니다.¦We provide only headlines, sources, and links to original articles to respect copyright. Quotes, charts, financials, and filings are not available for private companies.⟧</p></div>
  </div>`;
}

async function changePeriod(p){
  state.period=p;state.co=0;if(!state.data)return;state.data.per=p;const w=loadPart("chart");render();await w;
}
window.changePeriod=changePeriod;
window.toggleInd=(k)=>{state.ind[k]=!state.ind[k];render()};

async function runAiAnalysis(){
  const d=state.data;if(!d)return;
  // 무료 횟수를 다 썼어도 오늘 이미 만들어진 분석(서버 공용 캐시)은 횟수 차감 없이 볼 수 있음: 이때는 새로 만들지 말라고(cacheOnly) 요청
  const over=getUsage()>=FREE,opt=over?{cacheOnly:true}:null;
  const ck="stk3_"+d.symbol;
  ⟦const cachedAi=aiCache(ck,360); // 6시간 캐시¦const cachedAi=aiCache(ck,360); // 6-hour cache⟧
  if(cachedAi){d.ai=cachedAi;d.aiState="done";render();return}
  d.aiState="loading";render();
  const ctx={ticker:d.symbol,name:d.profile?.name,price:d.quote.price,changePercent:d.quote.changePercent,high52:d.financials?.high52,low52:d.financials?.low52,per:d.financials?.per,roe:d.financials?.roe,beta:d.financials?.beta,industry:d.profile?.finnhubIndustry};
  const tasks=[aiApi("summary",ctx,null,null,opt),aiApi("risk",ctx,null,null,opt)],draw=()=>{if(state.view==="stock"&&state.data===d)keepTyping("app",render)}; // 그 사이 다른 화면으로 옮겼으면 그리지 않음
  // 데이터 지표(AI가 아닌 규칙 계산)는 먼저 받아 보여 줌: AI가 늦거나 멈춰도 내용이 비지 않게
  if(!over)aiApi("summary",ctx,null,null,{dataOnly:true}).then(r=>{if(!r||!r.indicators)return;d.aiInd=r;if(d.aiState==="loading"||d.aiState==="unavailable")draw()});
  const [summary,risk]=await Promise.all(tasks);
  if(over&&summary.cacheMiss&&risk.cacheMiss){d.aiState="idle";draw();toast("⟦오늘 무료 횟수를 다 썼어요. 이 종목은 오늘 아직 분석된 적이 없어요¦No free analyses left today, and this stock hasn't been analyzed yet today.⟧");return}
  if(summary.aiUnavailable&&risk.aiUnavailable){d.aiState="unavailable";d.aiError=summary.error||risk.error||"";d.aiLimited=!!(summary.limited||risk.limited);draw();return}
  // 공용 캐시에서 바로 받은 분석은 무료 횟수에서 빼지 않음
  if([summary,risk].some(x=>!x.aiUnavailable&&!(x._meta&&x._meta.cached)))addUsage();
  d.ai={summary,risk,scenario:{aiUnavailable:true}};aiCacheSet(ck,d.ai);d.aiState="done";draw();
}
window.runAiAnalysis=runAiAnalysis;

// ═══ 렌더 헬퍼 ═══
function gauge(score,color){const p=(Math.max(-100,Math.min(100,score||0))+100)/2;
  return `<div style="margin:16px 0 4px"><div style="position:relative;height:8px;border-radius:4px;border:1px solid var(--line);background:linear-gradient(90deg,rgba(59,111,224,.2),var(--soft) 45%,var(--soft) 55%,rgba(229,72,77,.2))"><div style="position:absolute;top:0;bottom:0;width:1px;left:50%;background:var(--line-d)"></div><div style="position:absolute;left:calc(${p}% - 7px);top:-4px;width:14px;height:14px;border-radius:50%;background:var(--bg);border:4px solid ${color};box-shadow:0 1px 4px rgba(0,0,0,.18)"></div></div><div style="display:flex;justify-content:space-between;margin-top:10px;font-size:11.5px;color:var(--faint)"><span>⟦하락 신호¦Bearish signal⟧</span><span>⟦중립¦Neutral⟧</span><span>⟦상승 신호¦Bullish signal⟧</span></div></div>`}
// ── 기술적 지표 계산 ──
function _sma(a,p){const o=Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=p)s-=a[i-p];if(i>=p-1)o[i]=s/p}return o}
function _ema(a,p){const o=Array(a.length).fill(null);const k=2/(p+1);let prev=null;for(let i=0;i<a.length;i++){if(a[i]==null){o[i]=null;continue}prev=prev==null?a[i]:a[i]*k+prev*(1-k);o[i]=prev}return o}
function _rsi(a,p){const o=Array(a.length).fill(null);let g=0,l=0;for(let i=1;i<a.length;i++){const d=a[i]-a[i-1],up=Math.max(0,d),dn=Math.max(0,-d);if(i<=p){g+=up;l+=dn;if(i===p){g/=p;l/=p;o[i]=100-100/(1+(l===0?100:g/l))}}else{g=(g*(p-1)+up)/p;l=(l*(p-1)+dn)/p;o[i]=100-100/(1+(l===0?100:g/l))}}return o}
function _macd(a){const e12=_ema(a,12),e26=_ema(a,26);const m=a.map((_,i)=>e12[i]!=null&&e26[i]!=null?e12[i]-e26[i]:null);const sig=_ema(m.map(v=>v==null?0:v),9).map((v,i)=>m[i]==null?null:v);const hist=m.map((v,i)=>v!=null&&sig[i]!=null?v-sig[i]:null);return{m,sig,hist}}
function _boll(a,p,k){const mid=_sma(a,p),up=Array(a.length).fill(null),lo=Array(a.length).fill(null);for(let i=0;i<a.length;i++){if(mid[i]==null)continue;let s=0;for(let j=i-p+1;j<=i;j++)s+=(a[j]-mid[i])**2;const sd=Math.sqrt(s/p);up[i]=mid[i]+k*sd;lo[i]=mid[i]-k*sd}return{mid,up,lo}}
function _vwap(data){const o=Array(data.length).fill(null);let pv=0,vv=0;for(let i=0;i<data.length;i++){const tp=data[i].h!=null?(data[i].h+data[i].l+data[i].c)/3:data[i].c;const v=data[i].v||0;pv+=tp*v;vv+=v;o[i]=vv?pv/vv:data[i].c}return o}
function _atr(d,p){const o=Array(d.length).fill(null);let a=0;for(let i=1;i<d.length;i++){const h=d[i].h!=null?d[i].h:d[i].c,l=d[i].l!=null?d[i].l:d[i].c,c=d[i-1].c,t=Math.max(h-l,Math.abs(h-c),Math.abs(l-c));if(i<=p){a+=t;if(i===p){a/=p;o[i]=a}}else{a=(a*(p-1)+t)/p;o[i]=a}}return o}
// 바깥 틀은 그대로 두고 안쪽만 다시 그림 → 손가락으로 확대·이동하는 동안 끊기지 않음
function richChart(data,pos){window._chA=[data,pos];if(!data||data.length<2)return chartBody(data,pos);
  return '<div id="chWrap" onpointerdown="chDown(event)" onpointermove="chMove(event)" onpointerup="chUp(event)" onpointercancel="chUp(event)" onpointerleave="chUp(event)" onclick="chPick(event)">'+chartBody(data,pos)+'</div>'}
function chPaint(){const w=document.getElementById("chWrap");if(w&&window._chA)w.innerHTML=chartBody(window._chA[0],window._chA[1])}
// 보이는 봉 수(cw)와 오른쪽에 숨긴 봉 수(co)
function chView(cw,co){const N=window._chA?window._chA[0].length:0;if(!N)return;cw=Math.round(Math.max(Math.min(20,N),Math.min(N,cw)));state.cw=cw===N?"all":cw;state.co=Math.round(Math.max(0,Math.min(N-cw,co)));chPaint()}
function chNow(){const N=window._chA[0].length;return state.cw==="all"?N:Math.min(N,state.cw||90)}
window.chStep=k=>{const c=chNow();if(k==="in"||k==="out")chView(c*(k==="in"?0.7:1/0.7),state.co||0);else chView(c,(state.co||0)+(k==="old"?1:-1)*Math.max(1,Math.round(c/3)));const b=document.querySelector('[data-ch="'+k+'"]');if(b)b.focus()};
const _chP=new Map();let _chG=null,_chDrag=false; // _chDrag: 끌거나 확대한 뒤의 '누르기'는 무시
function chPx(){const s=document.getElementById("chSvg"),C=window._ch;return s&&C?C.step*s.getBoundingClientRect().width/C.W:1}
window.chDown=e=>{if(!e.target.closest("#chSvg"))return;if(!_chP.size)_chDrag=false;_chP.set(e.pointerId,e.clientX);try{document.getElementById("chWrap").setPointerCapture(e.pointerId)}catch(x){}
  const xs=[..._chP.values()];_chG=xs.length===2?{k:"pinch",d:Math.max(20,Math.abs(xs[0]-xs[1])),m:(xs[0]+xs[1])/2,cw:chNow(),co:state.co||0,px:chPx()}:e.pointerType==="mouse"&&e.button===0?{k:"pan",x:e.clientX,cw:chNow(),co:state.co||0,px:chPx()}:null;if(!_chG)chHover(e)};
window.chMove=e=>{if(_chP.has(e.pointerId))_chP.set(e.pointerId,e.clientX);
  if(_chG&&_chG.k==="pan"){if(!_chDrag&&Math.abs(e.clientX-_chG.x)<5)return;_chDrag=true;chView(_chG.cw,_chG.co+(e.clientX-_chG.x)/_chG.px);return}
  if(_chG&&_chG.k==="pinch"){_chDrag=true;const xs=[..._chP.values()];if(xs.length<2)return;const cw=_chG.cw*_chG.d/Math.max(20,Math.abs(xs[0]-xs[1]));chView(cw,_chG.co+(_chG.cw-Math.min(cw,window._chA[0].length))/2+((xs[0]+xs[1])/2-_chG.m)/_chG.px*(cw/_chG.cw));return}
  if(_chP.size||e.target.closest("#chSvg"))chHover(e);else chHover(null)};
window.chUp=e=>{_chP.delete(e.pointerId);if(_chP.size<2)_chG=null;if(!_chP.size)chHover(null)};
// 화면 폭에 맞춘 그림 폭(휴대폰에서 글자가 줄어들지 않게)
const chW=()=>{const w=document.getElementById("chWrap");return Math.max(320,Math.min(560,Math.round(w&&w.clientWidth||innerWidth-84)))};
// 봉의 날짜·시각: 분·시간 봉은 ⟦한국¦뉴욕⟧ 시각, 주·월봉은 연도까지. a = 눈금에 쓸 짧은 글, b = 바로 앞 눈금의 봉(같은 날이면 시각만, 날이 바뀌면 날짜만)
function chLab(d,a,b){
  if(!d.t)return d.d;const p=state.period,T=d.t*1000,ny=nyClock.at(T).date,md=x=>x.slice(5).replace(/^0/,"").replace(/-0?/,"/"),f=(o,z)=>new Intl.DateTimeFormat("en-US",{timeZone:z||"America/New_York",...o}).format(T);
  if(/m$|h$/.test(p)){⟦const iso=x=>new Date(x.t*1000+324e5).toISOString(),k=iso(d),h=k.slice(11,16),D=md(k.slice(0,10));return !a?D+" "+h:b&&iso(b).slice(0,10)===k.slice(0,10)?h:D¦if(!a)return f({month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+" ET";return b&&nyClock.at(b.t*1000).date===ny?f({hour:"numeric",minute:"2-digit"}):md(ny)⟧}
  if(p==="1mo"||p==="1w"){⟦const[y,m,g]=ny.split("-").map(Number);return a?y+"."+m:p==="1w"?y+"/"+m+"/"+g+" 주":y+"년 "+m+"월"¦if(a||p==="1mo")return f({month:"short",year:"numeric"});return "Week of "+f({month:"short",day:"numeric",year:"numeric"})⟧}
  return !a&&ny.slice(0,4)!==nyClock.at().date.slice(0,4)?ny.slice(0,4)+"/"+md(ny):md(ny);
}
function chartBody(data,pos){
  if(!data||data.length<2)return '<p style="font-size:13px;color:var(--faint)">⟦차트 데이터가 없어요.¦No chart data available.⟧</p>';
  // 캔들(양봉·음봉) 차트: 지표는 전체 데이터로 계산하고, 화면에는 최근 cw개만 그림(확대·축소 버튼)
  const N=data.length,ind=state.ind,allC=data.map(d=>d.c);
  const cw=state.cw==="all"?N:Math.min(N,state.cw||90),co=Math.max(0,Math.min(N-cw,state.co||0)),s=N-cw-co,v=data.slice(s,s+cw),n=v.length;
  const sl=a=>a?a.slice(s,s+cw):null;
  const ma20=ind.ma?sl(_sma(allC,20)):null,ma60=ind.ma?sl(_sma(allC,60)):null;
  const e12=ind.ema?sl(_ema(allC,12)):null,e26=ind.ema?sl(_ema(allC,26)):null;
  const bb0=ind.boll?_boll(allC,20,2):null,bb=bb0?{up:sl(bb0.up),mid:sl(bb0.mid),lo:sl(bb0.lo)}:null;
  const vw=ind.vwap?sl(_vwap(data)):null,rs=ind.rsi?sl(_rsi(allC,14)):null,at=ind.atr?sl(_atr(data,14)):null;
  const mc0=ind.macd?_macd(allC):null,mc=mc0?{m:sl(mc0.m),sig:sl(mc0.sig),hist:sl(mc0.hist)}:null;
  const O=d=>d.o!=null?d.o:d.c,Hh=d=>d.h!=null?d.h:Math.max(O(d),d.c),Ll=d=>d.l!=null?d.l:Math.min(O(d),d.c);
  const W=chW(),fs=W<480?10.5:9,pl=6,pr=52,step=(W-pl-pr)/n,x=i=>pl+step*(i+0.5),bw=Math.max(1,Math.min(14,step*0.68));
  let pmin=Infinity,pmax=-Infinity;v.forEach(d=>{if(Ll(d)<pmin)pmin=Ll(d);if(Hh(d)>pmax)pmax=Hh(d)});
  [ma20,ma60,e12,e26,vw,bb&&bb.up,bb&&bb.lo].forEach(a=>{if(a)a.forEach(z=>{if(z!=null){if(z<pmin)pmin=z;if(z>pmax)pmax=z}})});
  const ppad=(pmax-pmin||1)*0.06;pmin-=ppad;pmax+=ppad;const prg=pmax-pmin||1;
  const top=14,priceH=190,gap=12,labelH=16;let yy=top;const pTop=yy;yy+=priceH;const pBot=yy;
  const yP=z=>pTop+(1-(z-pmin)/prg)*(pBot-pTop);
  let volTop,volBot,rsiTop,rsiBot,mTop,mBot,aTop,aBot;
  if(ind.vol){yy+=gap;volTop=yy;yy+=46;volBot=yy}
  if(ind.rsi){yy+=gap;rsiTop=yy;yy+=56;rsiBot=yy}
  if(ind.macd){yy+=gap;mTop=yy;yy+=56;mBot=yy}
  if(at){yy+=gap;aTop=yy;yy+=46;aBot=yy}
  const H=yy+labelH,UP="var(--up)",DN="var(--down)";
  const poly=(arr,yf,c,dash)=>{if(!arr)return"";const pts=[];for(let i=0;i<arr.length;i++){if(arr[i]==null)continue;pts.push(x(i).toFixed(1)+","+yf(arr[i]).toFixed(1))}return pts.length>1?`<polyline points="${pts.join(" ")}" fill="none" stroke="${c}" stroke-width="1.2"${dash?` stroke-dasharray="${dash}"`:""}/>`:""};
  const dg=pmax-pmin<2?3:pmax-pmin<20?2:pmax-pmin<500?1:0;
  let svg="";
  // 가격 눈금(가로선 4개)
  for(let k=0;k<=4;k++){const pv=pmin+ppad+(prg-2*ppad)*k/4,yv=yP(pv);svg+=`<line x1="${pl}" y1="${yv.toFixed(1)}" x2="${W-pr}" y2="${yv.toFixed(1)}" stroke="var(--line)" stroke-width="0.6"/>`;if(co||Math.abs(yv-yP(v[n-1].c))>11)svg+=`<text x="${W-pr+4}" y="${(yv+3).toFixed(1)}" font-size="${fs}" fill="var(--faint)" font-family="Inter">${pv.toFixed(dg)}</text>`}
  if(bb){svg+=poly(bb.up,yP,"var(--faint)","2 2")+poly(bb.mid,yP,"var(--faint)")+poly(bb.lo,yP,"var(--faint)","2 2")}
  // 캔들
  v.forEach((d,i)=>{const o=O(d),c=d.c,up=c>=o,col=up?UP:DN,cx=x(i).toFixed(1),y1=yP(Math.max(o,c)),y2=yP(Math.min(o,c));
    svg+=`<line x1="${cx}" y1="${yP(Hh(d)).toFixed(1)}" x2="${cx}" y2="${yP(Ll(d)).toFixed(1)}" stroke="${col}" stroke-width="1"/><rect x="${(x(i)-bw/2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,y2-y1).toFixed(1)}" fill="${col}"/>`});
  if(ma20)svg+=poly(ma20,yP,"#2B7FFF");if(ma60)svg+=poly(ma60,yP,"#F97316");
  if(e12)svg+=poly(e12,yP,"#22C55E");if(e26)svg+=poly(e26,yP,"#A855F7");
  if(vw)svg+=poly(vw,yP,"#EAB308","4 3");
  // 현재가 표시선·라벨
  // 실적 발표(E)·배당락(D): 일·주·월봉에서만. 일봉은 그날(휴일이면 다음 거래일), 주·월봉은 그 날짜가 속한 봉
  const evs=state.data&&state.data.events,mk={};
  if(evs&&["1d","1w","1mo"].includes(state.period)&&v[0].t){
    const _df=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York"}),dayOf=t=>_df.format(new Date(t*1000)),days=v.map(d=>dayOf(d.t));
    const at=day=>{if(day<days[0])return -1;if(state.period==="1d"){const i=days.findIndex(x=>x>=day);return i}let i=-1;for(let k=0;k<n;k++)if(days[k]<=day)i=k;return i};
    (evs.earn||[]).forEach(day=>{const i=at(day);if(i>=0)(mk[i]=mk[i]||[]).push(["E","#7c3aed","⟦실적 발표¦Earnings release⟧"])});
    (evs.div||[]).forEach(x=>{const i=at(x.d);if(i>=0)(mk[i]=mk[i]||[]).push(["D","#0d9488","⟦배당락¦Ex-dividend⟧ $"+x.a.toFixed(x.a<0.1?4:2)])});
    if(state.period==="1d")bmDays(state.data).forEach(m=>{const i=days.indexOf(m.d);if(i>=0)(mk[i]=mk[i]||[]).push([m.pct>0?"▲":"▼",m.pct>0?UP:DN,"⟦크게 움직인 날¦Big move⟧",m.d])});
    Object.keys(mk).forEach(i=>{i=+i;mk[i].forEach(([L,col],k)=>{const cy=Math.min(pBot-7,yP(Ll(v[i]))+10+k*15);svg+=`<circle cx="${x(i).toFixed(1)}" cy="${cy.toFixed(1)}" r="6.2" fill="${col}"/><text x="${x(i).toFixed(1)}" y="${(cy+3).toFixed(1)}" font-size="8.5" font-weight="800" fill="#fff" text-anchor="middle" font-family="Inter">${L}</text>`})});
  }
  const last=v[n-1].c,ly=yP(last),lc=pos?UP:DN;
  if(!co)svg+=`<line x1="${pl}" y1="${ly.toFixed(1)}" x2="${W-pr}" y2="${ly.toFixed(1)}" stroke="${lc}" stroke-width="0.8" stroke-dasharray="3 3"/><rect x="${W-pr+1}" y="${(ly-7).toFixed(1)}" width="${pr-2}" height="14" rx="3" fill="${lc}"/><text x="${W-pr+4}" y="${(ly+3.2).toFixed(1)}" font-size="${fs+.5}" font-weight="700" fill="#fff" font-family="Inter">${last.toFixed(last<1?4:last<1e4?2:0)}</text>`;
  if(ind.vol){const vols=v.map(d=>d.v||0),mv=Math.max(...vols,1);v.forEach((d,i)=>{const h=(d.v||0)/mv*(volBot-volTop);if(h>0.4)svg+=`<rect x="${(x(i)-bw/2).toFixed(1)}" y="${(volBot-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${d.c>=O(d)?UP:DN}" opacity="0.4"/>`});svg+=`<text x="2" y="${volTop+9}" font-size="${fs-.5}" fill="var(--faint)" font-family="Inter">Vol</text>`}
  if(rs){const yR=z=>rsiTop+(1-z/100)*(rsiBot-rsiTop);svg+=`<line x1="${pl}" y1="${yR(70)}" x2="${W-pr}" y2="${yR(70)}" stroke="var(--line)" stroke-dasharray="2 2"/><line x1="${pl}" y1="${yR(30)}" x2="${W-pr}" y2="${yR(30)}" stroke="var(--line)" stroke-dasharray="2 2"/>`+poly(rs,yR,"#A855F7")+`<text x="2" y="${rsiTop+9}" font-size="${fs-.5}" fill="var(--faint)" font-family="Inter">RSI</text>`}
  if(mc){let lo=0,hi=0;mc.m.forEach((z,i)=>{[z,mc.sig[i],mc.hist[i]].forEach(w=>{if(w!=null){if(w<lo)lo=w;if(w>hi)hi=w}})});const rg=(hi-lo)||1,yM=z=>mTop+(1-(z-lo)/rg)*(mBot-mTop);mc.hist.forEach((z,i)=>{if(z==null)return;const y0=yM(0),y1=yM(z);svg+=`<rect x="${(x(i)-bw/2).toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(y1-y0).toFixed(1)}" fill="${z>=0?UP:DN}" opacity="0.5"/>`});svg+=`<line x1="${pl}" y1="${yM(0)}" x2="${W-pr}" y2="${yM(0)}" stroke="var(--line)"/>`+poly(mc.m,yM,"#2B7FFF")+poly(mc.sig,yM,"#F97316")+`<text x="2" y="${mTop+9}" font-size="${fs-.5}" fill="var(--faint)" font-family="Inter">MACD</text>`}
  if(at){const g=at.filter(z=>z!=null);if(g.length){const lo=Math.min(...g),hi=Math.max(...g),yA=z=>aTop+4+(1-(z-lo)/((hi-lo)||1))*(aBot-aTop-6);svg+=poly(at,yA,"#0EA5E9")+`<text x="2" y="${aTop+9}" font-size="${fs-.5}" fill="var(--faint)" font-family="Inter">ATR $${g[g.length-1].toFixed(2)}</text>`}}
  const ev=Math.ceil(n/5);
  const lbls=v.map((d,i)=>((n-1-i)%ev===0)?`<text x="${x(i).toFixed(1)}" y="${H-4}" font-size="${fs}" fill="var(--faint)" text-anchor="middle" font-family="Inter">${esc(chLab(d,1,v[i-ev]))}</text>`:"").join("");
  const leg=[];if(ma20)leg.push('<tspan fill="#2B7FFF">MA20</tspan>');if(ma60)leg.push('<tspan fill="#F97316">MA60</tspan>');if(e12)leg.push('<tspan fill="#22C55E">EMA12</tspan>');if(e26)leg.push('<tspan fill="#A855F7">EMA26</tspan>');if(vw)leg.push('<tspan fill="#EAB308">VWAP</tspan>');if(bb)leg.push('<tspan fill="var(--faint)">BB</tspan>');
  const legend=leg.length?`<text x="${pl}" y="9" font-size="${fs}" font-family="Inter">${leg.join('<tspan fill="var(--faint)"> · </tspan>')}</text>`:"";
  window._ch={v,prev:s>0?data[s-1].c:null,W,pl,step,dg,mk};
  const zb=[[60,"60"],[90,"90"],[180,"180"],["all","⟦전체¦All⟧"]].filter(z=>z[0]==="all"||z[0]<N);
  const cur=state.cw||90;
  const head=`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 2px 6px"><div id="chInfo" style="flex:1;min-width:200px;font-size:12px;font-variant-numeric:tabular-nums;color:var(--sub)">${chInfoHtml(n-1)}</div>${zb.length>1?`<div style="display:flex;gap:4px">${zb.map(z=>`<button class="chip ${cur===z[0]||(z[0]==="all"&&cur==="all")?"on":""}" style="padding:3px 8px;font-size:11px" onclick="chZoom(${z[0]==="all"?"'all'":z[0]})">${z[1]}</button>`).join("")}</div>`:""}<div class="ch-nv" role="group" aria-label="⟦차트 확대·이동¦Zoom and move chart⟧">${[["old","‹","⟦이전 구간¦Earlier⟧",co>=N-cw],["new","›","⟦다음 구간¦Later⟧",!co],["out","−","⟦축소¦Zoom out⟧",cw>=N],["in","+","⟦확대¦Zoom in⟧",cw<=20]].map(b=>`<button type="button" data-ch="${b[0]}" onclick="chStep('${b[0]}')" aria-label="${b[2]}" ${b[3]?"disabled":""}>${b[1]}</button>`).join("")}</div></div>`;
  return head+`<svg id="chSvg" viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:100%;overflow:hidden;touch-action:pan-y" preserveAspectRatio="xMidYMid meet" role="img" aria-label="⟦캔들 차트¦Candlestick chart⟧">${svg}${legend}${lbls}<line id="chX" x1="0" y1="${pTop}" x2="0" y2="${H-labelH}" stroke="var(--sub)" stroke-width="0.7" stroke-dasharray="2 2" visibility="hidden"/></svg>`;
}
function chInfoHtml(i){
  const C=window._ch;if(!C||!C.v[i])return"";const d=C.v[i],pc=i>0?C.v[i-1].c:C.prev,o=d.o!=null?d.o:d.c,f=z=>z==null?"—":Number(z).toFixed(Math.abs(z)<1?4:2);
  const ch=pc?((d.c-pc)/pc*100):null,col=d.c>=o?"var(--up)":"var(--down)";
  return `<b style="color:var(--ink)">${esc(chLab(d))}</b> ⟦시¦O⟧ <b>${f(o)}</b> ⟦고¦H⟧ <b>${f(d.h)}</b> ⟦저¦L⟧ <b>${f(d.l)}</b> ⟦종¦C⟧ <b style="color:${col}">${f(d.c)}</b>${ch!=null?` <span style="color:${ch>=0?"var(--up)":"var(--down)"}">(${ch>=0?"+":""}${ch.toFixed(2)}%)</span>`:""}${d.v?` ⟦· 거래량¦· Vol⟧ ${fmt(d.v,0)}`:""}${(C.mk&&C.mk[i]||[]).map(e=>` · <b style="color:${e[1]}">${e[2]}</b>`).join("")}`;
}
function chHover(e){
  const C=window._ch,info=document.getElementById("chInfo"),ln=document.getElementById("chX");if(!C||!info||!ln)return;
  if(!e){info.innerHTML=chInfoHtml(C.v.length-1);ln.setAttribute("visibility","hidden");return}
  const r=document.getElementById("chSvg").getBoundingClientRect(),vx=(e.clientX-r.left)/r.width*C.W;
  const i=Math.max(0,Math.min(C.v.length-1,Math.floor((vx-C.pl)/C.step)));const cx=C.pl+C.step*(i+0.5);
  ln.setAttribute("x1",cx);ln.setAttribute("x2",cx);ln.setAttribute("visibility","visible");info.innerHTML=chInfoHtml(i);
}
// 차트에서 ▲▼ 표시가 있는 봉을 누르면 아래 목록에서 그날을 엶
function chPick(e){const C=window._ch;if(!C||!C.mk)return;const svg=document.getElementById("chSvg");if(_chDrag||!svg)return;const r=svg.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom)return;const i=Math.floor(((e.clientX-r.left)/r.width*C.W-C.pl)/C.step),m=(C.mk[i]||[]).find(x=>x[3]);if(!m)return;if(state.data.bmOpen!==m[3])openMove(m[3]);const el=document.getElementById("bm_"+m[3]);if(el)el.scrollIntoView({block:"nearest"})}
function chZoom(z){state.cw=z;state.co=0;chPaint()}
function lineChart(data,pos){
  if(!data||data.length<2)return '<p style="font-size:13px;color:var(--faint)">⟦차트 데이터가 없어요.¦No chart data available.⟧</p>';
  const W=560,H=212,pl=8,pr=48,pt=16,pBot=122,vTop=136,vBot=182;const vs=data.map(d=>d.c);
  ⟦const hi=Math.max(...vs),lo=Math.min(...vs);const pad=(hi-lo||1)*0.10;const mn=lo-pad,mx=hi+pad,rg=mx-mn||1; // 위아래 여백¦const hi=Math.max(...vs),lo=Math.min(...vs);const pad=(hi-lo||1)*0.10;const mn=lo-pad,mx=hi+pad,rg=mx-mn||1; // Top and bottom padding⟧
  const vols=data.map(d=>d.v||0);const mxv=Math.max(...vols,1);const hasVol=vols.some(v=>v>0);
  const col=pos?"var(--up)":"var(--down)";const x=i=>pl+(i/(data.length-1))*(W-pl-pr);const y=v=>pt+(1-(v-mn)/rg)*(pBot-pt);
  const pts=data.map((d,i)=>x(i).toFixed(1)+","+y(d.c).toFixed(1)).join(" ");const area=pl+","+pBot+" "+pts+" "+x(data.length-1)+","+pBot;
  const bw=Math.max(1,(W-pl-pr)/data.length*0.6);
  const bars=hasVol?data.map((d,i)=>{const h=(d.v||0)/mxv*(vBot-vTop);return h>0.4?`<rect x="${(x(i)-bw/2).toFixed(1)}" y="${(vBot-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="var(--faint)" opacity="0.32"/>`:"";}).join(""):"";
  const lbls=data.map((d,i)=>(i%Math.ceil(data.length/5)===0||i===data.length-1)?`<text x="${x(i)}" y="${H-6}" font-size="9.5" fill="var(--faint)" text-anchor="middle" font-family="Inter">${esc(d.d)}</text>`:"").join("");
  const dots=data.map((d,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(d.c).toFixed(1)}" r="7" fill="transparent" style="cursor:crosshair"><title>${esc(d.d)} · $${fmtP(d.c)}${d.v?" ⟦· 거래량¦· Volume⟧ "+fmt(d.v,0):""}</title></circle>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:100%;overflow:hidden" preserveAspectRatio="xMidYMid meet" role="img" aria-label="⟦가격·거래량 추이¦Price · volume trend⟧"><polyline points="${area}" fill="${col}" opacity="0.08"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(data.length-1)}" cy="${y(vs[vs.length-1])}" r="4" fill="${col}"/><text x="${x(data.length-1)+6}" y="${y(hi)+4}" font-size="10" fill="var(--faint)" font-family="Inter">${hi.toFixed(1)}</text><text x="${x(data.length-1)+6}" y="${y(lo)+4}" font-size="10" fill="var(--faint)" font-family="Inter">${lo.toFixed(1)}</text>${hasVol?`<text x="2" y="${vTop-3}" font-size="8.5" fill="var(--faint)" font-family="Inter">⟦거래량¦Volume⟧</text>`:""}${bars}${lbls}${dots}</svg>`;
}
// 해외 기업 EPS는 본국 통화(예: TWD 98.25). 달러면 숫자만
function epsTxt(v,cur){return v==null?"—":(cur&&cur!=="USD"?esc(cur)+" ":"")+fmt(v,2)}
function fiftyTwoWeekBar(price,hi,lo){
  if(price==null||hi==null||lo==null||hi<=lo)return "";
  const pct=Math.max(0,Math.min(100,(price-lo)/(hi-lo)*100));
  return `<div style="margin-top:16px"><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--faint);margin-bottom:6px"><span>⟦52주 최저¦52-week low⟧ $${fmtP(lo)}</span><span style="color:var(--sub);font-weight:700">⟦현재¦Current⟧ ${fmt(pct,0)}%</span><span>⟦52주 최고¦52-week high⟧ $${fmtP(hi)}</span></div><div style="position:relative;height:8px;border-radius:999px;background:linear-gradient(90deg,var(--down),var(--hold),var(--up))"><div style="position:absolute;top:-3px;left:calc(${pct}% - 7px);width:14px;height:14px;border-radius:50%;background:var(--bg);border:3px solid var(--steel);box-shadow:0 1px 4px rgba(0,0,0,.22)"></div></div></div>`;
}
function myTabs(active){
  const w=getList("watchlist").length,a=getList("alerts").filter(x=>!x.done).length;
  const t=[["my","⟦내 종목¦My stocks⟧",0],["watchlist","⟦관심종목¦Watchlist⟧",w],["portfolio","⟦포트폴리오¦Portfolio⟧",0],["alerts","⟦알림¦Alerts⟧",a],["paper","⟦모의투자¦Paper trading⟧",0]];
  return `<div style="display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap">${t.map(x=>`<button class="chip ${active===x[0]?"on":""}" onclick="switchView('${x[0]}')">${x[1]}${x[2]?` (${x[2]})`:""}</button>`).join("")}</div>`;
}
function inWatch(s){return getList("watchlist").some(w=>w.ticker===s)}
window.toggleWatch=(sym,name)=>{const w=getList("watchlist");const ex=w.find(x=>x.ticker===sym);setList("watchlist",ex?w.filter(x=>x.ticker!==sym):[...w,{ticker:sym,name}]);render()};

// ═══ 검색 인덱스 (한국어 별칭 + 랭킹) ═══
⟦// 한국어 회사명 (검색 별칭의 첫 한글 이름)
function koName(sym){const e=STOCKS.find(x=>(x.s||x[0])===sym);const a=!e?"":String(e.k?e.k[0]||"":String(e[3]||"").split(",")[0]).trim();return /[가-힣]/.test(a)?a:""}
// 저장된 종목 이름은 한·영판이 함께 쓰므로 저장값은 두고, 보여 줄 때 한국어로 맞춤
function showName(sym,name){return koName(sym)||name||sym}
¦// Saved names are shared by the Korean and English apps: show a Korean one in English here
function showName(sym,name){if(name&&!/[가-힣]/.test(name))return name;const e=STOCKS.find(x=>(x.s||x[0])===sym);const n=e?String(e.n||e[1]||""):"";return n&&!/[가-힣]/.test(n)?n:sym}
⟧const STOCKS=[
 ["NVDA","NVIDIA",99,"엔비디아,엔비"],["TSLA","Tesla",98,"테슬라,테슬"],["AAPL","Apple",95,"애플"],
 ["MSFT","Microsoft",88,"마이크로소프트,마소"],["AMZN","Amazon",86,"아마존"],["GOOGL","Alphabet (Google)",84,"구글,알파벳,구굴"],
 ["META","Meta (Facebook)",83,"메타,페이스북,페북"],["AMD","AMD",78,"에이엠디"],["PLTR","Palantir",80,"팔란티어,팔란티르,팔란티"],
 ["AVGO","Broadcom",72,"브로드컴"],["TSM","TSMC",70,"티에스엠씨,대만반도체,tsmc"],["NFLX","Netflix",74,"넷플릭스,넷플"],
 ["COIN","Coinbase",70,"코인베이스"],["MSTR","Strategy (MicroStrategy)",68,"마이크로스트래티지,마스트,스트래티지"],["INTC","Intel",66,"인텔"],
 ["MU","Micron",60,"마이크론"],["QCOM","Qualcomm",58,"퀄컴"],["ARM","Arm Holdings",66,"암,에이알엠,arm"],
 ["SMCI","Super Micro",60,"슈퍼마이크로,슈마"],["ORCL","Oracle",58,"오라클"],["CRM","Salesforce",50,"세일즈포스"],
 ["ADBE","Adobe",54,"어도비"],["UBER","Uber",60,"우버"],["ABNB","Airbnb",52,"에어비앤비"],["SHOP","Shopify",52,"쇼피파이"],
 ["SOFI","SoFi",55,"소파이"],["HOOD","Robinhood",58,"로빈후드"],["PYPL","PayPal",52,"페이팔"],["DIS","Disney",55,"디즈니"],
 ["SBUX","Starbucks",50,"스타벅스,스벅"],["KO","Coca-Cola",48,"코카콜라,코카"],["PEP","PepsiCo",44,"펩시"],["MCD","McDonald's",46,"맥도날드"],
 ["NKE","Nike",48,"나이키"],["BA","Boeing",52,"보잉"],["F","Ford",44,"포드"],["GM","General Motors",42,"지엠,제너럴모터스"],
 ["RIVN","Rivian",58,"리비안"],["LCID","Lucid",48,"루시드"],["NIO","NIO",50,"니오"],["LI","Li Auto",40,"리오토"],["XPEV","XPeng",40,"샤오펑"],
 ["BABA","Alibaba",58,"알리바바"],["PDD","PDD (Pinduoduo)",50,"핀둬둬,테무"],["JD","JD.com",40,"징둥"],["BIDU","Baidu",42,"바이두"],
 ["RKLB","Rocket Lab",60,"로켓랩"],["ASTS","AST SpaceMobile",45,"에이에스티에스"],["IONQ","IonQ",55,"아이온큐"],["RGTI","Rigetti",48,"리게티"],
 ["QBTS","D-Wave Quantum",42,"디웨이브"],["SNOW","Snowflake",48,"스노우플레이크,스노우"],["CRWD","CrowdStrike",52,"크라우드스트라이크,크라우드"],
 ["PANW","Palo Alto Networks",48,"팔로알토"],["NOW","ServiceNow",40,"서비스나우"],["MRVL","Marvell",46,"마벨"],["DELL","Dell",40,"델"],
 ["LLY","Eli Lilly",58,"일라이릴리,릴리"],["NVO","Novo Nordisk",50,"노보노디스크,노보"],["MRNA","Moderna",44,"모더나"],["PFE","Pfizer",44,"화이자"],
 ["UNH","UnitedHealth",40,"유나이티드헬스"],["JPM","JPMorgan",46,"제이피모건,jp모건"],["BAC","Bank of America",40,"뱅크오브아메리카,뱅오아"],
 ["V","Visa",44,"비자"],["MA","Mastercard",42,"마스터카드"],["BRK.B","Berkshire Hathaway",50,"버크셔,버크셔해서웨이"],["WMT","Walmart",44,"월마트"],
 ["COST","Costco",50,"코스트코,코스트"],["GE","GE Aerospace",40,"제너럴일렉트릭"],["XOM","Exxon Mobil",40,"엑슨모빌,엑슨"],["PLUG","Plug Power",40,"플러그파워"],
 ["SPY","S&P 500 ETF",70,"에스앤피,스파이,sp500,s&p500"],["VOO","Vanguard S&P 500 ETF",60,"뱅가드,부"],["QQQ","Nasdaq 100 ETF",75,"나스닥,큐큐큐,나스닥100"],
 ["SOXX","Semiconductor ETF",50,"반도체,필반"],["SMH","Semiconductor ETF",52,"반도체,에스엠에이치"],["SCHD","Dividend ETF",66,"슈드,배당,배당etf"],
 ["JEPI","JEPI Income ETF",48,"제피"],["JEPQ","JEPQ Income ETF",46,"제피큐"],["DIA","Dow Jones ETF",40,"다우,다우존스"],["IWM","Russell 2000 ETF",40,"러셀,러셀2000"],
 ["TQQQ","3x Nasdaq ETF",60,"티큐큐큐,삼배,3배나스닥"],["SQQQ","Inverse Nasdaq ETF",40,"인버스나스닥"],["ARKK","ARK Innovation ETF",46,"아크,아크이노베이션,캐시우드"],
 ["GLD","Gold ETF",44,"금,골드"],["TLT","20+ Treasury ETF",42,"장기채,미국채"],["VTI","Total US Market ETF",40,"미국전체"],["IBIT","Bitcoin ETF",50,"비트코인,아이빗,비트코인etf"],
 ["CPNG","Coupang",72,"쿠팡"],["ASML","ASML",60,"에이에스엠엘,반도체장비"],["SPOT","Spotify",48,"스포티파이"],["RDDT","Reddit",52,"레딧"],
 ["APP","AppLovin",55,"앱러빈,애플러빈"],["ZM","Zoom",42,"줌,줌비디오"],["SNAP","Snap",42,"스냅,스냅챗"],["PINS","Pinterest",38,"핀터레스트"],
 ["ROKU","Roku",40,"로쿠"],["XYZ","Block (Square)",44,"블록,스퀘어"],["AFRM","Affirm",42,"어펌"],["CVNA","Carvana",46,"카바나"],
 ["DKNG","DraftKings",40,"드래프트킹스"],["DDOG","Datadog",44,"데이터독"],["NET","Cloudflare",48,"클라우드플레어,클플"],["ZS","Zscaler",38,"지스케일러"],
 ["TTD","The Trade Desk",44,"트레이드데스크"],["ANET","Arista Networks",44,"아리스타"],["DUOL","Duolingo",42,"듀오링고"],["U","Unity",40,"유니티"],
 ["HIMS","Hims & Hers",46,"힘스"],["GME","GameStop",46,"게임스탑"],["MARA","MARA Holdings",40,"마라"],["RIOT","Riot Platforms",38,"라이엇"],
 ["CELH","Celsius",38,"셀시우스"],["OKLO","Oklo",48,"오클로"],["SMR","NuScale Power",44,"뉴스케일"],["VST","Vistra",44,"비스트라"],
 ["CEG","Constellation Energy",46,"컨스텔레이션"],["ENPH","Enphase",36,"엔페이즈"],["FSLR","First Solar",40,"퍼스트솔라"],["LRCX","Lam Research",44,"램리서치"],
 ["KLAC","KLA",40,"케이엘에이"],["AMAT","Applied Materials",46,"어플라이드머티어리얼즈,어플라이드"],["MELI","MercadoLibre",40,"메르카도리브레"],
 ["SPACEX","⟦SpaceX (비상장)¦SpaceX (Private)⟧",70,"스페이스엑스,스페이스x,스페이스,스페이스X"]
].map(a=>({s:a[0],n:a[1],g:a[2],k:(a[3]||"").split(",").filter(Boolean)}));
const TICKERSET=new Set(STOCKS.map(x=>x.s));
⟦function acLabel(e){return e.k&&e.k.length?(e.k[0]+" · "+e.n):e.n}¦function acLabel(e){return showName(e.s,e.n)}⟧
// 종목 페이지가 있는 250여 종목의 한글·영문 이름을 검색에 더함(위 목록에 없던 종목도 한글로 찾게). 한 번만 받아 둠
let _idxP=null;
function loadSearchIndex(){
  if(_idxP)return _idxP;
  return _idxP=reqJson("/api/finance?type=search_index",undefined,20000,true).then(({res,d})=>{if(!res.ok||!d)throw 0;return d}).then(j=>{
    const by=new Map(STOCKS.map(e=>[e.s,e]));
    (j.items||[]).forEach(([s,ko,en])=>{if(!/^[A-Z0-9.\-]{1,7}$/.test(s))return;const e=by.get(s);if(e){[ko,en].forEach(n=>{if(n&&n!==e.n&&!e.k.includes(n))e.k.push(n)})}else STOCKS.push({s:s,n:en||s,g:20,k:ko&&ko!==en?[ko]:[]})});
  }).catch(()=>{_idxP=null});
}
// 초성 검색: 'ㅌㅅㄹ' → 테슬라
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
function choOf(t){let o="";for(const c of t){const n=c.charCodeAt(0)-0xAC00;o+=n>=0&&n<11172?CHO[Math.floor(n/588)]:c}return o}
const sqz=t=>String(t).toLowerCase().replace(/[\s.\-·&']/g,""); // 띄어쓰기·점 차이는 무시: 'jp모건', 'j.p. morgan'
function localSearch(q){
  q=(q||"").trim();if(!q)return [];const ql=q.toLowerCase(),qs=sqz(q),cho=/^[ㄱ-ㅎ]{2,}$/.test(qs);const out=[];
  for(const e of STOCKS){
    const cands=[e.n.toLowerCase()].concat(e.k.map(k=>k.toLowerCase()));
    let best=0;const sl=e.s.toLowerCase();
    if(sl===ql)best=1000;else if(sl.startsWith(ql))best=Math.max(best,620);else if(sl.includes(ql))best=Math.max(best,160);
    for(const c of cands){if(c===ql)best=Math.max(best,900);else if(c.startsWith(ql))best=Math.max(best,460);else if(c.includes(ql))best=Math.max(best,230);}
    if(best<460&&qs)for(const c of cands){const z=sqz(c);if(z===qs)best=Math.max(best,880);else if(z.startsWith(qs))best=Math.max(best,qs.length>1?461:0);else if(qs.length>1&&z.includes(qs))best=Math.max(best,220);if(cho){const h=sqz(choOf(c));if(h===qs)best=Math.max(best,470);else if(h.startsWith(qs))best=Math.max(best,300)}}
    if(best>0)out.push({e,score:best+e.g/10,strong:best>=460});
  }
  out.sort((a,b)=>b.score-a.score);return out;
}
function resolveQuery(q){const r=localSearch(q);return (r.length&&r[0].strong)?r[0].e.s:null}
function resolveExact(q){const ql=(q||"").trim().toLowerCase();if(!ql)return null;for(const e of STOCKS){if(e.s.toLowerCase()===ql||e.n.toLowerCase()===ql||e.k.some(k=>k.toLowerCase()===ql))return e.s}return null}

// ═══ 검색 자동완성 (구글식 즉시 표시) ═══
let acItems=[],acSel=-1,acTimer=null,_acN=0;
function hlEsc(text,q){text=String(text||"");q=String(q||"");if(!q)return esc(text);const i=text.toLowerCase().indexOf(q.toLowerCase());if(i<0)return esc(text);return esc(text.slice(0,i))+'<b style="color:var(--steel)">'+esc(text.slice(i,i+q.length))+'</b>'+esc(text.slice(i+q.length))}
function acLocalItems(q){return localSearch(q).slice(0,8).map(r=>({symbol:r.e.s,name:acLabel(r.e)}))}
function showLocalAc(q){window._acQ=q;window._acWait=true;acItems=acLocalItems(q);acSel=-1;paintAc()}
function suggestAc(){window._acQ="";const rec=getList("recent").slice(0,4).map(x=>({symbol:x.ticker,name:showName(x.ticker,x.name),tag:"⟦최근¦Recent⟧"}));const seen=new Set(rec.map(x=>x.symbol));const pop=STOCKS.slice().sort((a,b)=>b.g-a.g).filter(e=>!seen.has(e.s)&&e.s!=="SPACEX").slice(0,6).map(e=>({symbol:e.s,name:acLabel(e),tag:"⟦인기¦Popular⟧"}));acItems=[...rec,...pop];acSel=-1;paintAc()}
function bindAc(id,mode,go){
  const inp=document.getElementById(id);if(!inp)return;const wrap=document.getElementById("searchWrap");
  const show=()=>{window._acMode=mode;const q=inp.value.trim();if(q)showLocalAc(q);else if(mode==="stock")suggestAc();else closeAc();return q};
  acAria(inp);
  inp.addEventListener("input",()=>{if(mode==="stock")state.q=inp.value;clearTimeout(acTimer);const q=show();if(q)acTimer=setTimeout(()=>doAutocomplete(q),180)});
  inp.addEventListener("focus",()=>{loadSearchIndex();show()});
  inp.addEventListener("keydown",e=>{
    if(e.isComposing)return; // 한글을 조합하는 중의 Enter는 글자 확정용
    const n=acItems.length;
    if(e.key==="Escape")closeAc();
    else if(e.key==="Enter"){e.preventDefault();if(acSel>=0&&acItems[acSel])acPick(acSel);else go()}
    else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!n){show();return}acSel=e.key==="ArrowDown"?(acSel+1)%n:(acSel<=0?n:acSel)-1;paintAc()}
  });
  // Tab으로 검색 상자를 벗어나면 닫음(휴대폰에서 자판만 내린 경우는 옮겨 간 곳이 없으므로 목록을 그대로 둠)
  if(wrap)wrap.addEventListener("focusout",e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))closeAc()});
}
function bindSearch(){bindAc("tin","stock",()=>loadStock())}
async function doAutocomplete(q){
  const n=_acN;window._acQ=q;window._acWait=true;
  await loadSearchIndex();if(n!==_acN)return; // 그 사이 목록을 닫음
  {const el=document.getElementById(window._acMode==="compare"?"cmpIn":"tin");if(!el||el.value.trim()!==q||document.activeElement!==el)return}
  const loc=acLocalItems(q);
  if(loc.length){acItems=loc;paintAc()}
  const seen=new Set(loc.map(x=>x.symbol));
  try{const r=await finApi("search",{query:q});if(n!==_acN)return;
    const el=document.getElementById(window._acMode==="compare"?"cmpIn":"tin");
    ⟦if(el&&el.value.trim()!==q)return; // 입력이 바뀌었으면 무시¦if(el&&el.value.trim()!==q)return; // Ignore if input has changed⟧
    const srv=(r.results||[]).filter(x=>x&&x.symbol&&!seen.has(x.symbol));
    acItems=[...loc,...srv].slice(0,12);if(acSel>=acItems.length)acSel=-1;window._acWait=false;paintAc();
  }catch(e){⟦/* 로컬 결과 유지 */¦/* Keep local results */⟧window._acWait=false;if(window._acQ===q)paintAc()}
}
// 추천 목록: 현재가·등락률은 한 번에 받아 1분간 다시 씀. 화살표·Enter·Esc와 화면 읽기 프로그램 지원
const _acPx=new Map();let _acPxT=null;
function acAria(inp){inp.setAttribute("role","combobox");inp.setAttribute("aria-autocomplete","list");inp.setAttribute("aria-expanded","false")}
function acInput(){return document.getElementById(window._acMode==="compare"?"cmpIn":"tin")}
function acPxHtml(s){const h=_acPx.get(s);if(!h||h.p==null)return "";const c=h.c;return '<b>$'+fmtP(h.p)+'</b>'+(c==null?"":'<i style="color:'+chgCol(c)+'">'+chgTxt(c)+'</i>')}
function acPrices(){
  clearTimeout(_acPxT);_acPxT=setTimeout(async()=>{
    const need=acItems.map(x=>x.symbol).filter(s=>/^[A-Z0-9.\-]{1,7}$/.test(s)&&!PRIVATE[s]&&!(Date.now()-(_acPx.get(s)||{t:0}).t<60000)).slice(0,12);if(!need.length)return;
    try{const r=await finApi("quotes",{symbols:need.join(",")});need.forEach(s=>{const q=(r.quotes||{})[s];_acPx.set(s,{p:q?q.price:null,c:q?q.changePercent:null,t:Date.now()})});document.querySelectorAll("#acBox [data-px]").forEach(el=>{el.innerHTML=acPxHtml(el.dataset.px)})}catch(e){}
  },260);
}
window.acPick=(i)=>{const x=acItems[i];if(!x)return;if(window._acMode==="compare")addCompareTicker(x.symbol);else loadStock(x.symbol)};
function paintAc(){
  const wrap=document.getElementById("searchWrap"),inp=acInput();if(!wrap||!inp)return;
  const q=window._acQ||"";let box=document.getElementById("acBox");
  if(!acItems.length&&(!q||window._acWait)){if(box)box.remove();inp.setAttribute("aria-expanded","false");inp.removeAttribute("aria-controls");return}
  if(!box){box=document.createElement("div");box.id="acBox";box.className="ac";box.setAttribute("role","listbox");box.setAttribute("aria-label","⟦검색 추천¦Search suggestions⟧");wrap.appendChild(box)}
  inp.setAttribute("aria-expanded","true");inp.setAttribute("aria-controls","acBox");
  if(acSel>=0)inp.setAttribute("aria-activedescendant","ac-"+acSel);else inp.removeAttribute("aria-activedescendant");
  if(!acItems.length){box.innerHTML='<div class="ac-none" role="status"><b>⟦\u2018¦No match for \u201c⟧'+esc(q)+'⟦\u2019 검색 결과가 없어요.¦\u201d.⟧</b><span>⟦미국에 상장된 주식과 ETF만 찾을 수 있어요. 회사 이름의 앞부분이나 티커로 찾아보세요.¦Only US-listed stocks and ETFs are covered. Try the start of the company name or a ticker.⟧</span><div>'+["NVDA","TSLA","AAPL","SPY"].map(s=>'<button type="button" class="chip" onclick="'+(window._acMode==="compare"?"addCompareTicker":"loadStock")+'(\''+s+'\')">'+esc(showName(s,s))+'</button>').join("")+'</div></div>';return}
  box.innerHTML=acItems.map((x,i)=>`<div id="ac-${i}" role="option" aria-selected="${i===acSel}" class="ac-item ${i===acSel?"sel":""}" onclick="acPick(${i})">${window.aiLogo?'<span class="ac-lg" aria-hidden="true">'+aiLogo(x.symbol,28)+'</span>':""}<span class="ac-t"><b>${hlEsc(x.name,q)}</b><small>${hlEsc(x.symbol,q)}${x.tag?" · "+esc(x.tag):""}</small></span><span class="ac-px" data-px="${esc(x.symbol)}">${acPxHtml(x.symbol)}</span></div>`).join("");
  if(acSel>=0){const el=document.getElementById("ac-"+acSel);if(el)el.scrollIntoView({block:"nearest"})}
  acPrices();
}
function closeAc(){_acN++;clearTimeout(acTimer);const b=document.getElementById("acBox");if(b)b.remove();const i=acInput();if(i&&i.hasAttribute("role")){i.setAttribute("aria-expanded","false");i.removeAttribute("aria-activedescendant");i.removeAttribute("aria-controls")}acItems=[];acSel=-1}
window.closeAc=closeAc;

// ═══ 종목 결과 ═══
function earningsChart(list){
  const rows=(list||[]).filter(e=>e&&(e.actual!=null||e.estimate!=null)).slice(0,6).reverse();
  if(rows.length<2)return "";
  const vals=[];rows.forEach(e=>{if(e.estimate!=null)vals.push(e.estimate);if(e.actual!=null)vals.push(e.actual)});
  if(!vals.length)return "";
  const maxAbs=Math.max.apply(null,vals.map(v=>Math.abs(v)))||1;
  const hasNeg=vals.some(v=>v<0);
  const n=rows.length,slot=64,W=n*slot,top=16,ph=92,H=top+ph+30;
  const zeroY=hasNeg?top+ph/2:top+ph;
  const scale=(hasNeg?ph/2:ph)-8;
  const barW=17,gap=5;
  const drawBar=(v,x,fill)=>{if(v==null)return "";const h=Math.max(1,Math.abs(v)/maxAbs*scale);const y=v>=0?zeroY-h:zeroY;return '<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+barW+'" height="'+h.toFixed(1)+'" rx="2" style="fill:'+fill+'"/>';};
  let bars="";
  rows.forEach((e,i)=>{const cx=i*slot+slot/2;
    const beat=(e.actual!=null&&e.estimate!=null)?e.actual>=e.estimate:((e.surprisePercent||0)>=0);
    const actCol=beat?"var(--up)":"var(--down)";
    bars+=drawBar(e.estimate,cx-barW-gap/2,"var(--line-d)");
    bars+=drawBar(e.actual,cx+gap/2,actCol);
    bars+='<text x="'+cx+'" y="'+(top+ph+15)+'" text-anchor="middle" font-size="10" font-family="Inter" style="fill:var(--faint)">'+esc(String(e.year||"").slice(2))+" Q"+esc(e.quarter)+'</text>';
    if(e.actual!=null){const h=Math.abs(e.actual)/maxAbs*scale;const ly=e.actual>=0?zeroY-h-3:zeroY+h+11;bars+='<text x="'+(cx+gap/2+barW/2).toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" font-size="9" font-family="Inter" style="fill:var(--sub)">'+fmt(e.actual,2)+'</text>';}
  });
  const zeroLine='<line x1="0" y1="'+zeroY+'" x2="'+W+'" y2="'+zeroY+'" style="stroke:var(--line);stroke-width:1"/>';
  const legend='<g font-family="Inter" font-size="10">'+
    '<rect x="0" y="'+(H-11)+'" width="10" height="10" rx="2" style="fill:var(--line-d)"/><text x="14" y="'+(H-2)+'" style="fill:var(--faint)">⟦예상¦Estimate⟧</text>'+
    '<rect x="46" y="'+(H-11)+'" width="10" height="10" rx="2" style="fill:var(--up)"/><text x="60" y="'+(H-2)+'" style="fill:var(--faint)">⟦상회¦Above consensus⟧</text>'+
    '<rect x="92" y="'+(H-11)+'" width="10" height="10" rx="2" style="fill:var(--down)"/><text x="106" y="'+(H-2)+'" style="fill:var(--faint)">⟦하회¦Below consensus⟧</text></g>';
  return '<div style="overflow-x:auto;margin-bottom:14px"><svg viewBox="0 0 '+W+' '+(H+2)+'" width="100%" style="max-width:'+Math.max(340,W)+'px" role="img" aria-label="⟦분기별 EPS 실제 대 예상 차트¦Quarterly EPS actual vs. estimate chart⟧">'+zeroLine+bars+legend+'</svg></div>';
}
// ═══ 크게 움직인 날과 그날의 뉴스·공시 ═══
const FI={"1.01":"⟦주요 계약¦Major agreement⟧","1.02":"⟦계약 종료¦Agreement ended⟧","1.03":"⟦파산·회생¦Bankruptcy⟧","1.05":"⟦사이버 보안 사고¦Cybersecurity incident⟧","2.01":"⟦인수·매각 완료¦Acquisition or sale closed⟧","2.02":"⟦실적 발표¦Earnings release⟧","2.05":"⟦구조조정¦Restructuring⟧","2.06":"⟦자산 손상¦Impairment⟧","3.01":"⟦상장 규정 관련¦Listing notice⟧","4.02":"⟦재무제표 정정¦Restatement⟧","5.02":"⟦임원 변동¦Executive change⟧","7.01":"⟦투자자 설명 자료¦Investor disclosure⟧","8.01":"⟦기타 주요 사항¦Other events⟧"};
const fiName=f=>(f.items||[]).map(x=>FI[x]).filter(Boolean).join(" · ")||"⟦수시 공시¦Company filing⟧";
const mvPct=v=>(v>0?"+":"")+fmt(v)+"%";
const mvDay=s=>new Date(s+"T12:00:00Z").toLocaleDateString("⟦ko-KR¦en-US⟧",{timeZone:"UTC",year:"numeric",month:"⟦numeric¦short⟧",day:"numeric",weekday:"short"});
const mvTime=t=>new Date(t).toLocaleString("⟦ko-KR¦en-US⟧",{timeZone:"⟦Asia/Seoul¦America/New_York⟧",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false})+"⟦¦ ET⟧";
// 목록 = 크게 움직인 날 + (2% 이상이면) 가장 최근 거래일
// 목록 자료는 몇 분 저장되므로, 오늘(동부) 거래분은 화면 위 시세와 같은 실시간 등락률을 씀
function bmDays(d){
  const b=d&&d.bm;if(!b||!b.days)return [];const l=b.last,q=d.quote,now=l&&q&&q.changePercent!=null&&l.d===new Date().toLocaleDateString("sv",{timeZone:"America/New_York"})?q.changePercent:null;
  const fix=x=>now!=null&&x.d===l.d?{...x,pct:now}:x,L=b.days.map(fix),z=l&&l.pct!=null?fix(l):null;
  return z&&Math.abs(z.pct)>=2&&!L.some(x=>x.d===z.d)?[z,...L]:L;
}
function loadBigMoves(d){
  if(d.bm||d.bmBusy)return;d.bmBusy=1;
  finApi("big_moves",{symbol:d.symbol}).then(r=>{d.bm=r},()=>{d.bm={fail:1}}).then(()=>{d.bmBusy=0;if(state.view==="stock"&&state.data===d&&state.tab==="chart")keepTyping("app",render)});
}
function evidenceHtml(d,m,x){
  const f=(m.filings||[]).map(z=>`<a class="bm-l" href="${esc(z.url)}" target="_blank" rel="noreferrer"><b>${fiName(z)}</b><span>${esc(z.form)} · SEC · ${mvTime(z.at)}</span></a>`).join("");
  let n="";
  if(!x)n='<div class="skel" style="height:70px;margin-top:8px"></div>';
  else if(x.fail)n=`<p class="bm-p">⟦그날 뉴스를 불러오지 못했어요.¦Couldn't load that day's news.⟧ <button type="button" class="btn-g" onclick="retryMove('${m.d}')">⟦다시 시도¦Try again⟧</button></p>`;
  else if(!x.news.length)n='<p class="bm-p">⟦이때 이 회사를 직접 다룬 뉴스를 찾지 못했어요.¦No news directly about this company was found for this period.⟧</p>';
  else n=x.news.map(z=>`<a class="bm-l" href="${esc(z.url)}" target="_blank" rel="noreferrer"><b>${esc(state.newsKo&&z._ko||z.title)}</b><span>${esc(z.source)} · ${mvTime(z.datetime*1000)}</span></a>`).join("");
  return f+n;
}
function bigMovesHtml(d){
  const b=d.bm,h='<h2>⟦크게 움직인 날과 그날의 소식¦Big moves and that day\'s news⟧</h2>';
  if(!b)return h+'<div class="skel" style="height:120px"></div>';
  if(b.fail)return h+'<p class="bm-p">⟦지금은 불러오지 못했어요.¦Couldn\'t load right now.⟧ <button type="button" class="btn-g" onclick="state.data.bm=null;render()">⟦다시 시도¦Try again⟧</button></p>';
  if(b.few)return h+'<p class="bm-p">⟦비교할 주가 기록이 부족해요(상장한 지 얼마 안 됐거나 최근 액면분할·병합).¦Not enough price history to compare (recently listed or recently split).⟧</p>';
  const L=bmDays(d);
  return h+`<p class="bm-p">⟦최근 1년 동안 이 종목의 보통 하루 변동폭보다 3배 이상 움직인 날이에요 (¦Days in the past year when this stock moved at least three times its usual daily range (⟧±${fmt(b.min,1)}%⟦ 이상). 날짜를 누르면 그때 나온 뉴스와 공시를 볼 수 있어요.¦ or more). Select a date to see the news and filings from that time.⟧</p>`+
    (L.length?L.map(m=>{const on=d.bmOpen===m.d,x=d.dn&&d.dn[m.d],tg=[...new Set((m.filings||[]).map(fiName))].slice(0,2);
      return `<div class="bm-i${on?" on":""}" id="bm_${m.d}"><button type="button" class="bm-b" aria-expanded="${on}" onclick="openMove('${m.d}')"><span class="bm-d">${mvDay(m.d)}${m.d===b.last.d?' <em>⟦최근 거래일¦Latest session⟧</em>':""}</span><span class="bm-t">${tg.map(t=>`<i>${t}</i>`).join("")}${m.mkt!=null?`<span>S&P 500 ${mvPct(m.mkt)}</span>`:""}</span><b class="num" style="color:var(--${m.pct>0?"up":"down"})">${mvPct(m.pct)}</b></button>${on?`<div class="bm-c">${evidenceHtml(d,m,x)}</div>`:""}</div>`}).join("")
    :'<p class="bm-p">⟦최근 1년 동안 그만큼 크게 움직인 날이 없어요.¦No moves that large in the past year.⟧</p>')+
    '<p class="bm-s">⟦직전 거래일 마감부터 그날 마감까지 나온 소식이에요. 주가가 움직인 이유라고 단정할 수는 없어요. · 시세 Yahoo Finance · 뉴스 Finnhub · 공시 SEC¦Items published between the previous close and that day\'s close. They may not be why the price moved. · Prices: Yahoo Finance · News: Finnhub · Filings: SEC⟧</p>';
}
function paintBig(d){const el=document.getElementById("bmCard");if(el&&state.data===d&&state.tab==="chart")el.innerHTML=bigMovesHtml(d)}
async function dayNewsFor(d,day){
  d.dn=d.dn||{};const x=d.dn[day];if(x&&!x.fail)return x;
  try{d.dn[day]=await finApi("day_news",{symbol:d.symbol,d:day})}catch(e){d.dn[day]={fail:1,news:[]}}
  return d.dn[day];
}
window.openMove=async(day)=>{
  const d=state.data;if(!d)return;if(d.bmOpen===day){d.bmOpen=null;paintBig(d);return}
  d.bmOpen=day;paintBig(d);const x=await dayNewsFor(d,day);paintBig(d);
  if(state.newsKo&&x.news.length&&await translateTitles(x.news))paintBig(d);
};
window.retryMove=day=>{const d=state.data;if(!d)return;if(d.dn)delete d.dn[day];d.bmOpen=null;openMove(day)};
// ═══ 왜 움직였나 — 그날 뉴스·공시를 근거로 한 한글 설명(기존 chat AI 활용) ═══
function moveReasonCard(d,q){
  if(!q||q.changePercent==null||Math.abs(q.changePercent)<2.5)return "";
  const up=q.changePercent>=0, col=up?"var(--up)":"var(--down)";
  return '<div class="card" style="margin-bottom:16px;border-left:3px solid '+col+'"><div style="padding:15px 18px">'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div style="font-size:14px;font-weight:800">⟦왜¦Why did it⟧ '+(up?"⟦올랐나¦rise⟧":"⟦내렸나¦fall⟧")+'⟦?¦?⟧ <span style="font-weight:500;font-size:12px;color:var(--faint)">⟦최근 거래일¦Latest session⟧</span></div><div style="font-size:14px;font-weight:700;color:'+col+';font-family:Inter">'+(up?"+":"")+fmt2(q.changePercent)+'%</div></div>'+
    '<div id="moveWhy"><button class="btn-sm" style="font-size:12px;margin-top:10px" onclick="explainMove()">⟦그날 소식으로 이유 보기¦See that day\'s news⟧</button><div style="font-size:11px;color:var(--faint);margin-top:7px">⟦그날 나온 뉴스와 공시를 근거로 AI가 설명해요 · 참고용¦AI explains using news and filings from that session · for reference only⟧</div></div>'+
  '</div></div>';
}
function moveWhyHtml(ans,ev){
  return '<div style="font-size:13.5px;line-height:1.75;margin-top:4px">'+esc(ans)+'</div><div style="font-size:10px;color:var(--faint);margin-top:9px">⟦그날 소식을 근거로 한 AI 해석 · 투자권유 아님¦AI interpretation of that session\'s news · not investment advice⟧</div>'+(ev?'<div class="bm-c" style="margin-top:10px"><div style="font-size:12px;font-weight:700">⟦근거로 쓴 소식¦Sources used⟧</div>'+ev+'</div>':"");
}
window.explainMove=async function(){
  const d=state.data;const q=d&&d.quote;const box=document.getElementById("moveWhy");if(!d||!q||!box)return;
  if(getUsage()>=FREE){aiLimitToast();return}
  box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:8px 0">⟦그날 소식을 살펴보는 중…¦Reviewing that session\'s news…⟧</div>';
  if(!d.bm||d.bm.fail){try{d.bm=await finApi("big_moves",{symbol:d.symbol})}catch(e){}}
  const m=d.bm&&d.bm.last||{d:"last",filings:[]},x=await dayNewsFor(d,m.d),show=()=>evidenceHtml(d,m,x);
  const ck="movewhy2_"+d.symbol+"_"+m.d;
  const cached=aiCache(ck,180);if(cached){box.innerHTML=moveWhyHtml(cached,show());return}
  const heads=[...(m.filings||[]).map(f=>"SEC "+f.form+": "+fiName(f)),...x.news.map(n=>n.title)].slice(0,7);
  if(m.mkt!=null)heads.push("⟦같은 날 S&P 500¦S&P 500 the same day⟧ "+mvPct(m.mkt));
  const name=(d.profile&&d.profile.name)||d.symbol;
  const chg=(q.changePercent>=0?"+":"")+fmt2(q.changePercent)+"%";
  const ques=name+"("+d.symbol+"⟦) 주가가 최근 거래일에¦) stock moved⟧ "+chg+" ⟦움직였어요. 위에 적은 그날의 뉴스 제목과 공시만 근거로¦in the latest session. Based only on that session\'s headlines and filings above,⟧ '⟦왜 이렇게 움직였는지¦why it moved this way⟧' ⟦초보 투자자도 이해하게 한국어 2~3문장으로 설명해 주세요. 뉴스에 뚜렷한 개별 이유가 없으면¦Explain in 2–3 sentences of plain English for beginner investors. If the news does not point to a clear individual cause,⟧ '⟦개별 호재·악재보다 시장 전반 흐름의 영향으로 보인다¦say it appears to reflect broader market trends rather than a specific catalyst⟧'⟦고 해 주세요. 매매 지시·목표가 단정 금지.¦ . Do not make trading recommendations or state target prices.⟧";
  let r;try{r=await aiApi("chat",{ticker:d.symbol,name:name,price:q.price,changePercent:q.changePercent,headlines:heads},ques)}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.answer){box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:8px 0">'+(r&&r.limited&&r.error?esc(r.error):"⟦지금은 AI 설명을 불러올 수 없어요. 그날 나온 소식은 아래에서 볼 수 있어요.¦The AI explanation is unavailable right now. That session\'s items are listed below.⟧")+'</div><div class="bm-c">'+show()+'</div>';return}
  addUsage();
  aiCacheSet(ck,r.answer);if(state.data===d)box.innerHTML=moveWhyHtml(r.answer,show());
};
// ═══ 무기②: 영문 SEC 공시 한글 AI 요약 ═══
function filingSumHtml(r){
  let h='<div style="margin-top:10px;padding:12px 14px;background:var(--soft);border-radius:10px;border-left:3px solid var(--steel)">';
  if(r.title)h+='<div style="font-size:13px;font-weight:700;margin-bottom:6px">⟦🇰🇷 ¦⟧'+esc(r.title)+'</div>';
  if(r.what)h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.65;margin-bottom:8px">'+esc(r.what)+'</div>';
  if(r.keys&&r.keys.length)h+='<ul style="margin:0 0 8px;padding-left:18px">'+r.keys.map(k=>'<li style="font-size:12.5px;line-height:1.65;margin-bottom:3px">'+esc(k)+'</li>').join("")+'</ul>';
  if(r.impact)h+='<div style="font-size:12px;color:var(--steel)"><b>⟦투자 관점¦Investment outlook⟧</b> · '+esc(r.impact)+'</div>';
  h+='<div style="font-size:10px;color:var(--faint);margin-top:9px">⟦AI가 SEC 원문을 요약 · 오역 가능 · 투자권유 아님 · 중요한 내용은 원문 확인¦AI summary of original SEC filings · May contain errors · Not investment advice · Check the original for important details⟧</div></div>';
  return h;
}
window.summarizeFiling=async function(i){
  const d=state.data;const f=d&&d.filings&&d.filings[i];const box=document.getElementById("fsum_"+i);
  if(!f||!box)return;
  if(box.getAttribute("data-open")==="1"){box.innerHTML="";box.removeAttribute("data-open");return;}
  const ck="fsum_"+f.url;const cached=aiCache(ck,1440);
  if(cached){box.innerHTML=filingSumHtml(cached);box.setAttribute("data-open","1");return;}
  box.setAttribute("data-open","1");
  box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:10px 0">⟦🇰🇷 AI가 영문 공시를 한글로 요약하는 중… (원문이 길면 10초 이상 걸릴 수 있어요)¦AI is summarizing this filing… (Long filings may take 10 seconds or more)⟧</div>';
  let r;try{r=await aiApi("filing_summary",{url:f.url,filingType:f.type,company:(d.profile&&d.profile.name)||d.symbol})}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.what){box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:10px 0">⟦요약을 불러오지 못했어요¦Could not load summary⟧'+(r&&r.error?' ('+esc(r.error)+')':'')+'⟦. 원문 링크를 확인해 주세요.¦. Check the original link.⟧</div>';return;}
  aiCacheSet(ck,r);box.innerHTML=filingSumHtml(r);
};
// ═══ 실적 한글 AI 요약 ═══
function earningsBriefHtml(r){
  let h='<div style="margin-top:12px;padding:12px 14px;background:var(--soft);border-radius:10px;border-left:3px solid var(--steel)">';
  if(r.headline)h+='<div style="font-size:13px;font-weight:700;margin-bottom:6px">⟦🇰🇷 ¦⟧'+esc(r.headline)+'</div>';
  if(r.detail)h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.7;margin-bottom:7px">'+esc(r.detail)+'</div>';
  if(r.impact)h+='<div style="font-size:12px;color:var(--steel)"><b>⟦참고¦Reference⟧</b> · '+esc(r.impact)+'</div>';
  h+='<div style="font-size:10px;color:var(--faint);margin-top:9px">⟦AI 요약 · 참고용, 투자권유 아님¦AI summary · for reference only, not investment advice⟧</div></div>';
  return h;
}
window.summarizeEarnings=async function(){
  const d=state.data;const box=document.getElementById("earnSum");const e=d&&d.earnings;
  if(!box)return;
  if(!e||!e.length){box.innerHTML='<div style="font-size:12px;color:var(--faint);margin-top:10px">⟦요약할 실적 데이터가 없어요.¦No earnings data available to summarize.⟧</div>';return;}
  const ck="earnsum_"+d.symbol+"_"+e.length;const cached=aiCache(ck,720);
  if(cached){box.innerHTML=earningsBriefHtml(cached);return;}
  box.innerHTML='<div style="font-size:12px;color:var(--faint);margin-top:10px">⟦🇰🇷 AI가 실적 흐름을 요약하는 중…¦AI is summarizing earnings trends…⟧</div>';
  const rows=e.slice(0,8).map(x=>({year:x.year,q:x.quarter,actual:x.actual,est:x.estimate,surprisePct:x.surprisePercent}));
  let r;try{r=await aiApi("earnings_brief",{company:(d.profile&&d.profile.name)||d.symbol,epsCurrency:(d.profile&&d.profile.currency)||"USD",earnings:rows})}catch(ex){r=null}
  if(!r||r.aiUnavailable||!r.headline){box.innerHTML='<div style="font-size:12px;color:var(--faint);margin-top:10px">⟦요약을 불러오지 못했어요.¦Could not load summary.⟧</div>';return;}
  aiCacheSet(ck,r);box.innerHTML=earningsBriefHtml(r);
};

function renderStockResult(){
  const d=state.data;const q=d.quote;const cc=chgCol(q.changePercent)⟦;const wl=inWatch(d.symbol);const name=d.profile?.name||d.symbol;const kn=koName(d.symbol);¦;const wl=inWatch(d.symbol);const name=d.profile?.name||d.symbol;⟧
  let t="";
  if(state.tab==="overview"){
    t=`<div id="sdChart" class="hc hc-compact"></div>`+moveReasonCard(d,q)+`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">
      <div class="met"><div class="k" id="ovLive">${pxLb(q.t,q.g)}</div><div class="v" id="ovPx">$${fmtP(q.price)}</div></div>
      <div class="met"><div class="k">⟦전일 대비¦Change vs. prior close⟧</div><div class="v" id="ovCh" style="color:${cc}">${chgS(q.changePercent)}</div></div>
      <div class="met"><div class="k">⟦고가 / 저가¦High / Low⟧</div><div class="v" style="font-size:15px">$${fmtP(q.high)} / $${fmtP(q.low)}</div></div>
      <div class="met"><div class="k">⟦시가 / 전일종가¦Open / Previous close⟧</div><div class="v" style="font-size:15px">$${fmtP(q.open)} / $${fmtP(q.prevClose)}</div></div></div>
      ${d.profile?.finnhubIndustry?`<div style="margin-top:14px;font-size:13.5px;color:var(--sub)">⟦업종:¦Industry:⟧ ${esc(d.profile.finnhubIndustry)}${d.profile.marketCapitalization?` ⟦· 시총¦· Market cap⟧ $${fmt(d.profile.marketCapitalization/1000,1)}B`:""}${d.profile.country?` · ${esc(d.profile.country)}`:""}</div>`:""}
      <p style="margin-top:16px;font-size:12px;color:var(--faint);line-height:1.6">⟦수치는 Finnhub 공개 데이터 기준이며, 무료 서비스 특성상 최대 15분 지연될 수 있어요. 깊은 해석은 [AI 분석] 탭(AI 생성·참고용)에서.¦Figures are based on public Finnhub data and may be delayed by up to 15 minutes due to the free service. For in-depth analysis, go to the [AI Analysis] tab (AI-generated · for reference only).⟧</p>
      `;
    if(d.peers&&d.peers.length)t+=`<div class="card" style="margin-top:16px"><div style="padding:14px 18px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">⟦비슷한 종목¦Similar stocks⟧</div><div style="display:flex;flex-wrap:wrap;gap:8px">${d.peers.map(p=>`<button class="tk" onclick="loadStock('${esc(p)}')"><b style="font-family:Inter">${esc(p)}</b></button>`).join("")}</div><div style="font-size:11px;color:var(--faint);margin-top:8px">⟦같은 업종·연관 기업 (Finnhub)¦Same industry · related companies (Finnhub)⟧</div></div></div>`;
    t+=alertSetter(d.symbol,name);
  }
  else if(state.tab==="chart"){
    const INDS=[["vol","⟦거래량¦Volume⟧"],["ma","MA"],["ema","EMA"],["boll","⟦볼린저¦Bollinger⟧"],["vwap","VWAP"],["rsi","RSI"],["macd","MACD"],["atr","ATR"]];
    t=`<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${PERIODS.map(p=>`<button class="chip ${state.period===p[0]?"on":""}" onclick="changePeriod('${p[0]}')">${p[1]}</button>`).join("")}</div>`;
    t+=`<div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">${INDS.map(x=>`<button class="chip ${state.ind[x[0]]?"on":""}" onclick="toggleInd('${x[0]}')">${x[1]}</button>`).join("")}</div>`;
    t+=d.candles===null?'<div class="skel" style="height:260px"></div>':`<div style="background:var(--soft);border-radius:12px;padding:12px 10px 6px;overflow:hidden;touch-action:pan-y">${richChart(d.candles,q.changePercent>=0)}</div>${d.candles[0]?.cut?'<p style="font-size:12.5px;color:var(--sub);margin-top:12px">⟦최근 액면분할·병합 전 가격은 자료 제공처가 아직 고치지 않아 뺐어요.¦Prices before the recent stock split are left out because the data provider has not adjusted them yet.⟧</p>':""}<p style="font-size:11.5px;color:var(--faint);margin-top:12px">⟦Yahoo Finance 무료 데이터 · 빨간 봉=양봉(상승), 파란 봉=음봉(하락) · 차트를 누르거나 마우스를 올리면 시가·고가·저가·종가 표시 · 지표는 참고용.¦Free Yahoo Finance data · Green candles close higher, red candles close lower · Tap or hover the chart for open, high, low and close · Indicators are for reference only.⟧</p>`;
    t+=`<section id="bmCard" class="bm">${bigMovesHtml(d)}</section>`;loadBigMoves(d);
  }
  else if(state.tab==="financials"){
    if(d.financials===null)t='<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">'+Array(8).fill('<div class="skel" style="height:64px"></div>').join("")+'</div>';
    else{const m=d.financials;const F=[["PER",fmt(m.per,1)],["PBR",fmt(m.pbr,2)],["ROE",m.roe!=null?fmt(m.roe,1)+"%":"—"],["EPS",epsTxt(m.eps,m.epsCurrency)],["⟦베타¦Beta⟧",fmt(m.beta,2)],[m.etf?"⟦분배율(12개월)¦Distribution yield (12M)⟧":"⟦배당수익률¦Dividend yield⟧",m.dividendYield!=null?fmt(m.dividendYield,2)+"%":"—"],["⟦52주 최고¦52-week high⟧",m.high52?"$"+fmtP(m.high52):"—"],["⟦52주 최저¦52-week low⟧",m.low52?"$"+fmtP(m.low52):"—"]];
      t=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${F.map(f=>`<div class="met"><div class="k">${f[0]}</div><div class="v">${f[1]}</div></div>`).join("")}</div>${fiftyTwoWeekBar(q.price,m.high52,m.low52)}<p style="font-size:11.5px;color:var(--faint);margin-top:12px">⟦Finnhub 기본 지표. 종목에 따라 일부 값은 제공되지 않을 수 있어요.¦Basic Finnhub metrics. Some values may be unavailable for certain stocks.⟧${m.epsCurrency&&m.epsCurrency!=="USD"?` ⟦EPS는 본국 통화(${esc(m.epsCurrency)})·본국 주식 1주 기준이라 미국 상장 1주와 다를 수 있어요.¦EPS is in ${esc(m.epsCurrency)} per local share and may differ from one US-listed share.⟧`:""}${m.epsUsShare?" ⟦EPS는 달러·미국 상장 1주 기준이에요.¦EPS is in US dollars per US-listed share.⟧":""}</p>`;}
  }
  else if(state.tab==="news"){
    if(d.news===null)t=Array(4).fill('<div class="skel" style="height:56px;margin-bottom:10px"></div>').join("");
    else if(!d.news.length)t='<p style="font-size:14px;color:var(--sub)">⟦최근 7일 뉴스를 찾지 못했어요.¦Could not load news from the past 7 days.⟧</p>';
    else t='<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="chip '+(state.newsKo?"on":"")+'" onclick="setNewsKo('+(state.newsKo?"false":"true")+')">'+(state.newsKo?"⟦🇰🇷 한국어 ✓¦🇰🇷 Korean ✓⟧":"⟦🇬🇧 원문(영어)¦🇬🇧 Original (English)⟧")+'</button></div>'+trNote()+d.news.map((n,i)=>`<a class="newslink" href="${esc(n.url)}" target="_blank" rel="noreferrer" style="display:block;padding:13px 0;border-bottom:${i<d.news.length-1?"1px solid var(--line)":"none"}">${(state.newsKo&&n._ko)?`<div style="font-size:14px;line-height:1.5;font-weight:600">${esc(n._ko)}</div><div style="font-size:11px;color:var(--faint);margin-top:2px;line-height:1.4">${esc(n.title)}</div>`:`<div style="font-size:14px;line-height:1.5;font-weight:500">${esc(n.title)}</div>`}<div style="font-size:11.5px;color:var(--faint);margin-top:5px;display:flex;gap:8px;align-items:center"><span style="font-weight:600;color:var(--steel)">${esc(n.source)}</span><span>·</span><span>${relTime(n.datetime)}</span><span style="margin-left:auto">⟦원문 →¦Original →⟧</span></div></a>`).join("")+'<p style="font-size:11.5px;color:var(--faint);margin-top:14px">⟦제목·출처·원문 링크만 제공 (저작권 준수). 요약은 [AI 분석] 탭에서.¦We provide only headlines, sources, and links to original articles to respect copyright. Summaries are in the [AI Analysis] tab.⟧</p>';
  }
  else if(state.tab==="filings"){
    if(d.filings===null)t=Array(3).fill('<div class="skel" style="height:48px;margin-bottom:10px"></div>').join("");
    else if(d.filingsFail)t='<p style="font-size:14px;color:var(--sub);margin-bottom:10px">⟦SEC 공시 서버가 잠시 응답하지 않아요.¦The SEC filings server is not responding right now.⟧</p><button class="btn-sm" onclick="loadFilings(state.data.symbol);render()">⟦다시 시도¦Try again⟧</button>';
    else if(!d.filings.length)t='<p style="font-size:14px;color:var(--sub)">⟦최근 SEC 공시를 찾지 못했어요. (ETF·해외기업은 없을 수 있어요)¦No recent SEC filings found. (They may be unavailable for ETFs or foreign companies.)⟧</p>';
    else t='<div style="font-size:12px;color:var(--sub);margin-bottom:10px;line-height:1.5">⟦🇰🇷 <b>영문 공시를 한글로</b>¦<b>SEC filings in plain English</b>⟧ ⟦— 10-K·10-Q·8-K 원문을 AI가 핵심만 요약해 드려요. (서학개미 전용)¦— AI pulls the key points from the original 10-K · 10-Q · 8-K filings.⟧</div>'+d.filings.map((f,i)=>`<div style="border-bottom:${i<d.filings.length-1?"1px solid var(--line)":"none"};padding:13px 0"><div style="display:flex;align-items:center;gap:12px"><span style="flex-shrink:0;font-size:11px;font-weight:700;color:var(--steel);font-family:Inter;background:color-mix(in srgb,var(--steel) 12%,transparent);padding:4px 9px;border-radius:7px">${esc(f.type)}</span><div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:500">${esc(f.label||f.desc)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:2px">${esc(f.desc)}</div></div><span style="flex-shrink:0;font-size:11.5px;color:var(--faint);font-family:Inter">${esc(f.date)}</span></div><div style="display:flex;gap:10px;align-items:center;margin-top:9px"><button class="btn-sm" style="font-size:11.5px;padding:6px 12px" onclick="summarizeFiling(${i})">⟦🇰🇷 한글 요약¦AI summary⟧</button><a href="${esc(f.url)}" target="_blank" rel="noreferrer" style="font-size:11.5px;color:var(--faint);align-self:center">⟦원문(영어) →¦Original filing →⟧</a></div><div id="fsum_${i}"></div></div>`).join("")+'<p style="font-size:11.5px;color:var(--faint);margin-top:14px">⟦SEC EDGAR 공식 공시 원문. 한글 요약은 AI가 원문을 요약한 참고용이며 오역이 있을 수 있어요.¦Official SEC EDGAR filing. The summary is AI-generated from the original for reference only and may contain errors.⟧</p>';
  }
  else if(state.tab==="dividend"){
    if(d.financials===null)t='<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">'+Array(4).fill('<div class="skel" style="height:64px"></div>').join("")+'</div>';
    else{const m=d.financials;const hasDiv=m.dividendYield!=null&&m.dividendYield>0;
      const D=[["⟦배당수익률¦Dividend yield⟧",m.dividendYield!=null?fmt(m.dividendYield,2)+"%":"—"],["⟦주당 배당금¦Dividend per share⟧",m.dividendPerShare!=null?"$"+fmtP(m.dividendPerShare):"—"],["⟦배당성향¦Payout ratio⟧",m.payoutRatio!=null?fmt(m.payoutRatio,1)+"%":"—"],["⟦5년 배당성장률¦5-year dividend growth rate⟧",m.dividendGrowth!=null?fmt(m.dividendGrowth,1)+"%":"—"]];
      t=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${D.map(f=>`<div class="met"><div class="k">${f[0]}</div><div class="v">${f[1]}</div></div>`).join("")}</div>`;
      t+= hasDiv?'<p style="font-size:12.5px;color:var(--sub);margin-top:14px;line-height:1.6">⟦배당을 지급하는 종목이에요. 수치는 Finnhub 연환산 기준이며, 실제 배당락일·지급일은 [공시] 탭의 회사 공시를 확인하세요.¦This stock pays dividends. Figures are annualized estimates from Finnhub. Check company filings in the [Filings] tab for actual ex-dividend and payment dates.⟧</p>':'<p style="font-size:13.5px;color:var(--faint);margin-top:14px">⟦현재 배당 데이터가 없어요. (무배당 종목이거나 ETF일 수 있어요)¦No current dividend data available. (The stock may not pay dividends or may be an ETF.)⟧</p>';
    }
  }
  else if(state.tab==="recommend"){
    if(d.recommend===null)t=Array(3).fill('<div class="skel" style="height:46px;margin-bottom:10px"></div>').join("");
    else if(!d.recommend.length)t='<p style="font-size:14px;color:var(--sub)">⟦애널리스트 투자의견 데이터가 없어요. (소형주·ETF는 없을 수 있어요)¦No analyst ratings data available. (May be unavailable for small-cap stocks or ETFs.)⟧</p>';
    else t=d.recommend.map(r=>{const tot=(r.strongBuy||0)+(r.buy||0)+(r.hold||0)+(r.sell||0)+(r.strongSell||0)||1;const seg=[["⟦적극매수¦Strong Buy⟧",r.strongBuy,"var(--up)"],["⟦매수¦Buy⟧",r.buy,"color-mix(in srgb,var(--up) 55%,var(--soft))"],["⟦중립¦Neutral⟧",r.hold,"var(--hold)"],["⟦매도¦Sell⟧",r.sell,"color-mix(in srgb,var(--down) 55%,var(--soft))"],["⟦적극매도¦Strong Sell⟧",r.strongSell,"var(--down)"]];
        return `<div style="margin-bottom:16px"><div style="font-size:12px;color:var(--faint);margin-bottom:6px;font-family:Inter">${esc(r.period)}</div><div style="display:flex;height:22px;border-radius:6px;overflow:hidden;border:1px solid var(--line)">${seg.map(x=>x[1]?`<div style="width:${x[1]/tot*100}%;background:${x[2]}"></div>`:"").join("")}</div><div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;font-size:11.5px;color:var(--sub)">${seg.map(x=>`<span><b style="font-family:Inter">${x[1]||0}</b> ${x[0]}</span>`).join("")}</div></div>`;
      }).join("")+'<p style="font-size:11.5px;color:var(--faint);margin-top:6px">⟦Finnhub 애널리스트 투자의견 집계. 참고용이며 투자 권유가 아닙니다.¦Aggregate Finnhub analyst ratings. For reference only and not investment advice.⟧</p>';
  }
  else if(state.tab==="earnings"){
    if(d.earnings===null)t=Array(3).fill('<div class="skel" style="height:44px;margin-bottom:10px"></div>').join("");
    else if(!d.earnings.length)t='<p style="font-size:14px;color:var(--sub)">⟦실적 서프라이즈 데이터가 없어요.¦No earnings surprise data available.⟧</p>';
    else t='<div style="margin-bottom:16px"><button class="btn-sm" style="font-size:12px" onclick="summarizeEarnings()">⟦🇰🇷 AI 실적 요약¦AI earnings summary⟧</button><div style="font-size:11px;color:var(--faint);margin-top:6px">⟦EPS 서프라이즈 흐름을 한국어로 쉽게 풀어드려요¦A plain-English look at recent EPS surprises⟧</div><div id="earnSum"></div></div>'+earningsChart(d.earnings)+'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="color:var(--faint);font-size:11.5px"><th style="text-align:left;padding:8px 6px">⟦분기¦Quarter⟧</th><th style="text-align:right;padding:8px 6px">⟦예상 EPS¦Estimated EPS⟧</th><th style="text-align:right;padding:8px 6px">⟦실제 EPS¦Actual EPS⟧</th><th style="text-align:right;padding:8px 6px">⟦서프라이즈¦Surprise⟧</th></tr></thead><tbody>'+d.earnings.map(e=>{const up=(e.surprisePercent??0)>=0;const col=up?"var(--up)":"var(--down)";return `<tr style="border-top:1px solid var(--line);font-family:Inter"><td style="text-align:left;padding:10px 6px">${esc(e.year)} Q${esc(e.quarter)}</td><td style="text-align:right;padding:10px 6px">${epsTxt(e.estimate,d.profile&&d.profile.currency)}</td><td style="text-align:right;padding:10px 6px;font-weight:700">${epsTxt(e.actual,d.profile&&d.profile.currency)}</td><td style="text-align:right;padding:10px 6px;color:${col};font-weight:700">${e.surprisePercent!=null?(up?"+":"")+fmt(e.surprisePercent,1)+"%":"—"}</td></tr>`;}).join("")+'</tbody></table></div><p style="font-size:11.5px;color:var(--faint);margin-top:12px">⟦Finnhub 최근 분기 EPS 실제 vs 예상. 양수 서프라이즈는 예상 상회를 뜻해요.¦Finnhub actual vs. estimated EPS for recent quarters. A positive surprise means earnings exceeded estimates.⟧</p>';
  }
  else if(state.tab==="ai")t=renderAiTab(d);
  else if(state.tab==="discuss")t=renderDiscuss(d.symbol);
  {const fk=state.tab==="dividend"?"financials":state.tab;if(d.fail&&d.fail[fk]&&PARTS[fk]&&fk!=="peers"){const bar=state.tab==="chart"?`<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${PERIODS.map(p=>`<button class="chip ${state.period===p[0]?"on":""}" onclick="changePeriod('${p[0]}')">${p[1]}</button>`).join("")}</div>`:"";t=bar+partFail(fk)}}

  return `<div class="card sd">
    <div class="sd-head">
      <div class="sd-id">${window.aiLogo?aiLogo(d.symbol,44):""}<div class="sd-nm"><div class="sd-sym">${esc(d.symbol)}</div><h1 class="sd-name">${⟦esc(kn||name)}</h1>${kn?`<div style="font-size:12.5px;color:var(--faint);margin-top:2px">${¦⟧esc(name)}⟦</div¦</h1⟧>⟦`:""}¦⟧</div></div>
      <div class="sd-quote"><div id="hdrPx" class="sd-px">$${fmtP(q.price)}</div>${window._usdkrw&&q.price!=null?`<div id="hdrKrw" style="font-size:11.5px;color:var(--faint);font-family:Inter;margin-top:1px">≈ ₩${fmt(q.price*window._usdkrw,0)}</div>`:`<div id="hdrKrw" style="display:none"></div>`}<div id="hdrCh" class="sd-ch" style="color:${cc}">${chgTxt(q.changePercent)}</div> <span id="hdrAt" class="sd-at">${pxAt(q.t,q.g).txt}</span><div id="hdrExt" class="sd-ext">${extHtml(d.ext,q)}</div>
      <div class="sd-actions"><button class="sbtn${wl?" on":""}" onclick="toggleWatch('${d.symbol}','${jsq(name)}')">${wl?"⟦★ 관심종목¦★ Watchlist⟧":"⟦☆ 관심 추가¦☆ Add to watchlist⟧"}</button> <button class="sbtn" onclick="shareStock('${d.symbol}')">⟦공유¦Share⟧</button> <button class="sbtn pri" onclick="paperTradeFrom('${d.symbol}')">⟦모의 매수¦Paper trade⟧</button></div></div>
    </div>
    <div class="sd-tabs" role="tablist">${TABS.map(x=>`<button role="tab" aria-selected="${state.tab===x[0]}" class="tab ${state.tab===x[0]?"on":""}" onclick="stab('${x[0]}')">${x[1]}</button>`).join("")}</div>
    <div class="sd-body">${t}</div>
    ${!isPro()?`<div class="sd-ad">${adUnit()}</div>`:""}
  </div>`;
}

function paywallBox(title,teaser){
  return `<div class="pw"><div class="pw-blur">${teaser}</div><div class="pw-over"><div style="max-width:320px"><div style="font-size:22px;margin-bottom:2px">🔒</div><div style="font-size:14px;font-weight:700;margin-bottom:4px">${esc(title)}</div><div style="font-size:12px;color:var(--sub);margin-bottom:12px;line-height:1.5">⟦Premium에서 잠금 해제됩니다 · 참고용 정보¦Unlock with Premium · For reference only⟧</div><button class="btn-sm" onclick="showPro()">⟦잠금 해제 →¦Unlock →⟧</button></div></div></div>`;
}
function renderAiTab(d){
  if(d.aiState==="idle")return `<div class="aibox"><p style="font-size:14px;line-height:1.6;margin-bottom:8px">⟦위 자료를 바탕으로 AI가 요약·리스크를 정리해 드려요.¦AI sums up the data above and points out the risks.⟧</p><p style="font-size:12px;color:var(--faint);margin-bottom:12px">⟦무료 ¦⟧${Math.max(0,FREE-getUsage())}⟦회 남음 · 간결 분석¦ free uses remaining · concise analysis⟧</p><div><button class="btn-sm" onclick="runAiAnalysis()">⟦AI 분석 실행¦Run AI analysis⟧</button></div></div>`;
  if(d.aiState==="loading")return '<div class="aibox"><div class="skel" style="height:20px;width:55%;margin-bottom:12px"></div><div class="skel" style="height:70px"></div></div>';
  if(d.aiState==="unavailable")return `<div class="aiwarn">⟦⚠ 현재 AI 분석을 사용할 수 없습니다. 시세·차트·뉴스·공시·재무는 위 탭에서 계속 이용하실 수 있어요.¦⚠ AI analysis is currently unavailable. Quotes, charts, news, filings and financials are still available in the tabs above.⟧${d.aiError?`<div style="font-size:12px;color:var(--faint);margin-top:8px">${esc(d.aiError)}</div>`:""}<br/><button class="btn-g" style="margin-top:10px" onclick="runAiAnalysis()">⟦다시 시도¦Try again⟧</button></div>`;
  const ai=d.ai,s=ai.summary,r=ai.risk,sc=ai.scenario;let t="";
  if(s&&!s.aiUnavailable){const rc=["","var(--steel)"];t+=(typeof aiIndHtml==="function"?aiIndHtml(s.indicators):"");
    t+=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px"><div style="font-size:15px;font-weight:700">⟦AI 데이터 해석¦AI data read⟧</div></div>`;
    if(s.overview)t+=`<p style="margin:0 0 12px;font-size:13px;color:var(--sub)"><b>⟦개요¦Overview⟧</b> · ${esc(s.overview)}</p>`;
    t+=`<div style="margin-bottom:14px"><div style="font-size:12.5px;font-weight:700;color:var(--up);margin-bottom:6px">⟦핵심 이유¦Key reasons⟧</div><ul style="margin:0;padding-left:18px">${(s.bullPoints||[]).map(p=>`<li style="font-size:13.5px;line-height:1.6;margin-bottom:4px">${esc(p)}</li>`).join("")}</ul></div>`;
    t+=`<div style="margin-bottom:16px"><div style="font-size:12.5px;font-weight:700;color:var(--down);margin-bottom:6px">⟦리스크¦Risk⟧</div><ul style="margin:0;padding-left:18px">${(s.bearPoints||[]).map(p=>`<li style="font-size:13.5px;line-height:1.6;margin-bottom:4px">${esc(p)}</li>`).join("")}</ul></div>`;
    if(s.growth)t+=`<p style="margin:0 0 14px;font-size:13.5px;color:var(--sub)"><b>⟦성장성¦Growth⟧</b> · ${esc(s.growth)}</p>`;
    t+=`<blockquote style="margin:0;border-left:4px solid ${rc[1]};padding:6px 0 6px 14px;font-style:italic;font-size:14px;line-height:1.7;color:var(--ink)">"${esc(s.summary)}"</blockquote>`;
  }
  if(r&&!r.aiUnavailable)t+=`<div class="aibox" style="margin-bottom:14px"><div style="font-size:13px;font-weight:700;margin-bottom:10px">⟦리스크 분석¦Risk analysis⟧</div><div style="font-size:13.5px;line-height:1.7"><b>⟦단기 변동성:¦Short-term volatility:⟧</b> ${esc(r.shortTermVolatility)}<br/><b>⟦성장 가능성:¦Growth potential:⟧</b> ${esc(r.growthPotential)}<br/><b>⟦장기 전망:¦Long-term outlook:⟧</b> ${esc(r.longTermOutlook)}<br/><b>⟦현재 위험:¦Current risk:⟧</b> ${(r.currentRisks||[]).map(esc).join(", ")}</div></div>`;
  if(sc&&!sc.aiUnavailable)t+=`<div class="aibox"><div style="font-size:13px;font-weight:700;margin-bottom:10px">⟦투자 시나리오¦Investment scenarios⟧ <span class="pill" style="background:color-mix(in srgb,var(--steel) 12%,transparent);color:color-mix(in srgb,var(--steel) 80%,var(--ink));font-size:10.5px">PRO</span></div><div style="font-size:13.5px;line-height:1.7"><b style="color:var(--up)">⟦강세:¦Bull case:⟧</b> ${esc(sc.bull)}<br/><b style="color:var(--hold)">⟦중립:¦Neutral case:⟧</b> ${esc(sc.neutral)}<br/><b style="color:var(--down)">⟦약세:¦Bear case:⟧</b> ${esc(sc.bear)}</div></div>`;
  t+=renderStockDeep(d);
  t+=contextualAffiliate(d.symbol, JSON.stringify(d.ai||{}));
  t+='<p style="font-size:11.5px;color:var(--faint);margin-top:14px;line-height:1.6">⟦AI 해석은 위 자료를 근거로 하며, 투자 권유가 아닌 참고용입니다.¦AI analysis is based on the data above and is for reference only, not investment advice.⟧</p>';
  return '<div onmouseenter="aiDwellStart()" onmouseleave="aiDwellStop()">'+t+'</div>';
}
function renderStockDeep(d){
  if(d.aiDeepState==="loading")return '<div class="aibox" style="margin-top:14px"><div class="skel" style="height:16px;width:50%;margin-bottom:10px"></div><div class="skel" style="height:80px"></div></div>';
  if(d.aiDeepState==="error")return '<div class="aiwarn" style="margin-top:14px">⟦심층 분석을 불러오지 못했어요.¦Could not load in-depth analysis.⟧<br/><button class="btn-g" style="margin-top:8px" onclick="runDeepAnalysis()">⟦다시 시도¦Try again⟧</button></div>';
  const x=d.aiDeep;
  if(!x)return '<div style="margin-top:14px"><button class="btn-sm" onclick="runDeepAnalysis()">⟦심층 분석 (성장성·경쟁사)¦In-depth analysis (growth · competitors)⟧</button><div style="font-size:11px;color:var(--faint);margin-top:6px">⟦재무·최근 뉴스까지 통합해 AI가 분석합니다¦AI analyzes financials and recent news together⟧</div></div>';
  let h='<div class="aibox" style="margin-top:14px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div style="font-size:13px;font-weight:800">⟦심층 분석¦In-depth analysis⟧</div></div><div style="font-size:13.5px;line-height:1.7">';
  if(x.growth)h+=`<b>⟦성장성:¦Growth:⟧</b> ${esc(x.growth)}<br/>`;
  if(x.financialHealth)h+=`<b>⟦재무 건전성:¦Financial health:⟧</b> ${esc(x.financialHealth)}<br/>`;
  if(x.competitive)h+=`<b>⟦경쟁 환경:¦Competitive landscape:⟧</b> ${esc(x.competitive)}<br/>`;
  if(x.moat)h+=`<b>⟦해자:¦Moat:⟧</b> ${esc(x.moat)}`;
  h+='</div>';
  if((x.opportunities||[]).length)h+=`<div style="margin-top:10px"><div style="font-size:12px;font-weight:700;color:var(--up);margin-bottom:4px">⟦기회¦Opportunities⟧</div><ul style="margin:0;padding-left:18px">${x.opportunities.map(o=>`<li style="font-size:13px;line-height:1.6">${esc(o)}</li>`).join("")}</ul></div>`;
  if((x.threats||[]).length)h+=`<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--down);margin-bottom:4px">⟦위협¦Threats⟧</div><ul style="margin:0;padding-left:18px">${x.threats.map(o=>`<li style="font-size:13px;line-height:1.6">${esc(o)}</li>`).join("")}</ul></div>`;
  if(x.verdict)h+=`<blockquote style="margin:12px 0 0;border-left:4px solid var(--steel);padding:4px 0 4px 12px;font-size:13.5px;line-height:1.7;color:var(--ink)">${esc(x.verdict)}</blockquote>`;
  h+=(typeof aiMetaHtml==="function"&&x._meta?aiMetaHtml([x._meta],d.quote&&d.quote.price):x._provider?`<div style="font-size:10px;color:var(--faint);margin-top:8px">· ${String(x._provider).toUpperCase()} ⟦분석 · 참고용, 투자권유 아님¦analysis · for reference only, not investment advice⟧</div>`:"")+'</div>';
  return h;
}
window.runDeepAnalysis=async()=>{
  const d=state.data;if(!d)return;
  const ck="deep3_"+d.symbol;const c=aiCache(ck,360);if(c){d.aiDeep=c;d.aiDeepState="done";render();return}
  d.aiDeepState="loading";render();
  const news=(d.news||[]).slice(0,6).map(n=>n.title);
  const ctx={ticker:d.symbol,name:d.profile&&d.profile.name,price:d.quote.price,changePercent:d.quote.changePercent,industry:d.profile&&d.profile.finnhubIndustry,per:d.financials&&d.financials.per,roe:d.financials&&d.financials.roe,beta:d.financials&&d.financials.beta,high52:d.financials&&d.financials.high52,low52:d.financials&&d.financials.low52,news};
  const r=await aiApi("stock_deep",ctx);
  if(r.aiUnavailable){d.aiDeepState="error";render();return}
  d.aiDeep=r;aiCacheSet(ck,r);d.aiDeepState="done";render();
};

// ═══ 부적절 표현 필터 (댓글·닉네임) · 3단 분류, 목록 수정 가능 ═══
// 원칙: 주식 대화에 쓰이는 정상어(매수/손절/폭락/서울/장애인/미친 단독 등)는 막지 않고, 명백한 표현만 차단.
// 목록은 소스에 그대로 보이지 않도록 인코딩해 둠 (수정은 디코드→편집→재인코딩)
const FILTER=JSON.parse(decodeURIComponent(escape(atob("eyJoYXJkIjpbIuyYiOyEnCIsIu2DgOy9lCIsIuqzteyjvOuMgCIsIuq5gOuztOq3oCIsIuydtOyihe2ZmCIsIuqyjOydtCIsIuuztO2EuCIsIuyeoO2EuCIsIuyekOyngO2EuCIsIuyihu2EuCIsIuu2iOyVjCIsIuq8rOy2lCIsIu2VnOuwnOu5vCIsIuuwnOu5vOyjvCIsIuu5vOyjvOyLpCIsIuu5vOuTnOumvCIsIuu5vOuTnOumtCIsIuybkOuCmOyehyIsIuyhsOqxtOunjOuCqCIsIuyhsOqxtOuFgCIsIuyhsOqxtOuCqCIsIuyEue2MjCIsIuyEuey5nCIsIuyEueyKpO2MhSIsIuymieyEneunjOuCqCIsIuuyiOqwnOunjOuCqCIsIuyVoOyduOuMgO2WiSIsIuyerOybjOykhCIsIuyerOybjOyjvOyLpCIsIuuUsOuouSIsIuuwleyVhOykmCIsIuuwleyVhOyjvCIsIuyEseunpOunpCIsIuy2nOyepeyDtSIsIuy2nOyepeunjOuCqCIsIuyhsOqxtOyeiCIsIuunjOuCqOybkO2VtCIsIuunjOuCqOq1rO2VqCIsIuyEue2KuCIsIuyVvOyKpCIsIuuUuOqwkCIsIuuwnOyglSIsIuq8tOugpCIsIuq8tOumrCIsIuydjOuegCIsIuyYpOuehCIsIuyCveyehe2VtCIsIuyVoOustCIsIuycoOuRkCIsIuyEseq4sOuFuOy2nCIsIuyekOychOuFgCIsIuyVjOuquCIsIuuCmOyytCIsIuuFuOyYiOuFgCIsIuuFuOyYiOuCqCIsIuqxuOugiOuFhCIsIuywveuCqCIsIu2bhOyepSIsIuyVoOuEkCIsIuuzgO2DnOyDiOuBvCIsIu2VnOuyiOu5vCIsIuyUqOuwnCIsIuyLnOuwnCIsIuyUqOu5qCIsIuyLnOu0mCIsIuyUqOuwnOuGiCIsIuyUqOuwnOuFhCIsIuyihiIsIuyihuqwmSIsIuuzkeyLoCIsIuOFguOFhSIsIuOFhCIsIuOFheOFgiIsIuOEsuOFiCIsIuOFiOOEuSIsIuyngOuehCIsIuyXvOuzkSIsIuqwnOyDiOuBvCIsIuqwnOyDieq4sCIsIuqwnOyEuOuBvCIsIuqwnOqwmSIsIuyNhSIsIuuvuOy5nOuGiCIsIuuvuOy5nOuFhCIsIuuLpeyzkCIsIuyXv+uoueyWtCIsIuuYkOudvOydtCIsIuuTseyLoCIsIuuouOyggOumrCIsIu2YuOuhnCIsIuuLiOyVoOuvuCIsIuuKkOq4iOuniCIsIuuKkOq4iCIsIuqwnOyGjOumrCIsIuyekOyngCIsIuuztOyngCIsIuyUueyDiCIsIuyUueywvSIsIuyUueuFhCIsIuu5qOyVhOudvCIsIuuwleyVhOykmCIsIuygleyVoSIsIuyYpOultOqwgOymmCIsIuyEueyKpCIsIuyOheyKpCIsIuyVvOuPmSIsIu2PrOultOuFuCIsIuyekOychCIsIuuUuOuUuOydtCIsIuuUsOuouSIsIuqxuOugiOqwmSIsIuywveuFgCIsIuywveuGiCIsIuuztOyngOuFhCIsIuyekOyngOy2qSIsIuyEseuFuOyYiCIsIuyEse2Pre2WiSIsIuyEsey2lO2WiSIsIuyEse2drOuhsSIsIuqwleqwhCIsIuuzgO2DnCIsIuygluqwgOyKtCIsIuyTsOugiOq4sOqwmSIsIuq5gOy5mOuFgCIsIu2VnOuCqOy2qSIsIu2VnOuFgCIsIuynseq5qCIsIuyqveuwlOumrCIsIuyghOudvOuUlOyWuCIsIu2ZjeyWtCIsIuq4ieyLney2qSIsIuunmOy2qSIsIuyjveyWtOudvCIsIuyjveyWtOuyhOugpCIsIuuSpOyguOudvCIsIuyekOyCtO2VtCIsImZ1Y2siLCJmdWsiLCJzaGl0IiwiYml0Y2giLCJhc3Nob2xlIiwiYmFzdGFyZCIsInNsdXQiLCJ3aG9yZSIsIm1vdGhlcmZ1Y2tlciIsImRpY2toZWFkIiwiY3VudCIsImZhZ2dvdCIsIm5pZ2dlciIsIm5pZ2dhIiwicmV0YXJkIl0sInNwYW0iOlsi7Lm07YahIiwi7Jik7ZSI7LGE7YyFIiwi7Jik7ZSI7Lm07YahIiwi7Lm07Lm07Jik7YahIiwi7YWU66CI6re4656oIiwi7YWU66CI6re4656MIiwi65SU7Iqk7L2U65OcIiwi7LSI64yA7L2U65OcIiwi7J6F7J6l7L2U65OcIiwi7IiY7J217J247KadIiwi7IiY7J2166Wg7J247KadIiwi66as65Sp67CpIiwi7KKF66qp7LaU7LKc67CpIiwi66y066OM66as65SpIiwidmlw67CpIiwi64uo7Yah67CpIl0sImludmVzdCI6WyLrrLTsobDqsbTsmKTrpbjri6QiLCLrrLTsobDqsbTqsITri6QiLCLrrLTsobDqsbTsg4HtlZzqsIAiLCLrrLTsobDqsbTrp6TsiJgiLCLsp4DquIjsgqzrnbwiLCLsp4DquIjsgqzshLjsmpQiLCLtkoDrp6TsiJgiLCLrqrDrubUiLCLsmIHrgYzrp6TsiJgiLCIxMOuwsOqwhOuLpCIsIuyXtOuwsOqwhOuLpCIsIuyDge2VnOqwgOqwhOuLpCIsIuuWoeyDgeqwhOuLpCIsIuqwleugpeunpOyImCIsIuunpOyImO2VmOyEuOyalCIsIuunpOuPhO2VmOyEuOyalCIsIu2MlOyVhOudvCIsIuyCrOudvOqzoCIsIuyhtOuyhOqwgOymiOyVhCJdfQ=="))));
const _STRIP=/[\s._\-*~^·|/\\()\[\]{}!@#$%&+=,<>?'"`]/g;
function normText(t){return String(t||"").toLowerCase().replace(_STRIP,"")}
function normHard(t){return normText(t).replace(/[0-9]/g,"")}
function _hitList(list,norm){for(const w of list){const nw=normText(w);if(nw&&norm.indexOf(nw)!==-1)return w}return null}
function moderate(text){
  const nh=normHard(text),nt=normText(text);
  if(_hitList(FILTER.hard,nh))return{block:true,cat:"hard",msg:"⟦부적절한 표현(욕설·성적·비하)이 포함돼 등록할 수 없어요¦Cannot post content containing inappropriate language (profanity, sexual content, or insults)⟧"};
  if(_hitList(FILTER.spam,nt))return{block:true,cat:"spam",msg:"⟦광고·외부 채널 유도는 등록할 수 없어요¦Cannot post ads or direct users to external channels⟧"};
  if(_hitList(FILTER.invest,nt))return{block:true,cat:"invest",msg:"⟦매수·매도 권유 등 단정적 표현은 정책상 삼가 주세요¦Avoid definitive statements such as buy or sell recommendations, as required by our policy⟧"};
  if(/(.)\1{7,}/.test(nt))return{block:true,cat:"spam",msg:"⟦의미 없는 반복 문자는 등록할 수 없어요¦Cannot post meaningless repeated characters⟧"};
  return{block:false};
}
window.moderateText=moderate;
try{JSON.parse(decodeURIComponent(escape(atob("WyLshKDqsITqsJwiLCLshKDqsJXqsJwiLCLshLHqtIDqs4QiLCLshLnjhLEiLCLshLntlZgiLCLjhYXjhYXtlZgiLCLslrTrr7jrkqTsp4QiLCLslaDrr7jrkqTsp4QiLCLsl5Drr7jrkqTsp4QiLCLri4jslaDrr7giLCLri4jslrTrr7giLCLrs7Tsp7EiLCLjhLHjhYHjhLgiLCLquLDrqqjrnaAiLCLjhYLjhYgiLCLjhYjjhYjruagiXQ==")))).forEach(w=>{if(FILTER.hard.indexOf(w)<0)FILTER.hard.push(w)})}catch(e){}
function renderDiscuss(ticker){
  const posts=getList("discuss_"+ticker);
  return `<p style="font-size:12px;color:var(--faint);margin-bottom:12px;line-height:1.6">${ticker} ⟦투자 메모 (이 기기에만 저장)¦investment memo (saved on this device only)⟧</p>
  <div style="display:flex;gap:8px;margin-bottom:16px"><input id="discInput" placeholder="⟦메모 남기기…¦Write a memo…⟧" style="flex:1;padding:10px 14px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addDisc('${ticker}')">⟦등록¦Post⟧</button></div>
  ${posts.filter(p=>!moderate(p.text).block).length===0?'<p style="font-size:13.5px;color:var(--faint);text-align:center;padding:20px 0">⟦아직 메모가 없어요.¦No memos yet.⟧</p>':posts.filter(p=>!moderate(p.text).block).map(p=>`<div style="padding:12px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:14px;line-height:1.55">${esc(p.text)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:4px">${esc(p.at)}</div></div><button onclick="delDisc('${ticker}',${p.id})" style="font-size:12px;color:var(--faint);background:none;border:none">⟦삭제¦Delete⟧</button></div>`).join("")}<div style="font-size:12px;color:var(--faint);line-height:1.6;padding-top:20px;margin-top:18px;border-top:1px solid var(--line)">⟦본 토론·메모는 ASTRO IRON의 공식 의견이 아니며, 모든 게시물의 책임은 작성자에게 있습니다.¦This discussion and these memos do not represent the official views of ASTRO IRON. Authors are responsible for all posts.⟧<br>⟦타인에 대한 모욕·명예훼손·허위정보 유포·투자 권유는 자제해 주세요. 위반 시 관련 법령에 따라 법적 책임이 발생할 수 있습니다.¦Please refrain from insulting or defaming others, spreading false information, or giving investment advice. Violations may result in legal liability under applicable laws.⟧<br>⟦ASTRO IRON은 이용자 게시물을 상시 감시하지 않으며, 신고가 접수되면 검토 후 조치할 수 있습니다.¦ASTRO IRON does not monitor user posts continuously and may take action after reviewing a report.⟧<br><br><a href="⟦/community-policy.html¦/en/community-policy.html⟧" target="_blank" rel="noreferrer" style="color:var(--sub);text-decoration:underline">⟦운영 정책 전체보기¦View full community guidelines⟧</a></div>`;
}
window.addDisc=(t)=>{const el=document.getElementById("discInput");const v=el.value.trim();if(!v)return;const _m=moderate(v);if(_m.block){toast(_m.msg);return}const k="discuss_"+t;const p=[{id:Date.now(),text:v,at:new Date().toLocaleString("⟦ko-KR¦en-US⟧",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})},...getList(k)];setList(k,p);render()};
window.delDisc=(t,id)=>{const k="discuss_"+t;setList(k,getList(k).filter(p=>p.id!==id));render()};

// ═══ 뷰: 글로벌 시장 대시보드 ═══
function miniCell(it){
  const sym=it.symbol||it.name;
  const clickable=it.symbol&&it.symbol!=="SPACEX";
  return `<div class="qcell" data-sym="${esc(sym)}" ${clickable?`onclick="loadStock('${esc(it.symbol)}')" style="cursor:pointer"`:""}><div class="qn">${esc(it.name)}${it.symbol?` <span style="opacity:.55">${esc(it.symbol)}</span>`:""}</div><div class="qp">${it.price!=null?"$"+fmtP(it.price):"—"}</div><div class="qc" style="color:${chgCol(it.changePercent)}">${chgTxt(it.changePercent)}</div></div>`;
}
function spacexChip(){return `<div class="qcell" data-sym="SPACEX" onclick="loadPrivate('SPACEX')" style="cursor:pointer"><div class="qn">SpaceX <span style="opacity:.55">⟦비상장¦Unlisted⟧</span></div><div class="qp" style="font-size:13px;color:var(--steel)">⟦뉴스 보기 →¦View news →⟧</div><div class="qc" style="color:var(--faint)">Private</div></div>`}
function indicesMarquee(items){const cells=items.map(miniCell).join("")+spacexChip();return `<div class="marquee"><div class="marquee-track">${cells}${cells}</div></div>`}
function cryptoRow(items){return `<div style="display:flex;flex-wrap:wrap;gap:10px;padding:14px 16px">${items.map(miniCell).join("")}</div>`}
function updateQuoteCells(items){
  window._lastQ=window._lastQ||{};
  items.forEach(it=>{
    const sym=it.symbol||it.name;if(!sym)return;
    const cells=document.querySelectorAll('.qcell[data-sym="'+sym.replace(/"/g,'')+'"]');
    if(!cells.length)return;
    const prev=window._lastQ[sym];
    cells.forEach(el=>{
      const pEl=el.querySelector(".qp"),cEl=el.querySelector(".qc");
      if(pEl)pEl.textContent=it.price!=null?"$"+fmtP(it.price):"—";
      if(cEl){cEl.textContent=chgTxt(it.changePercent);cEl.style.color=chgCol(it.changePercent)}
      if(prev!=null&&it.price!=null&&it.price!==prev){const g=it.price>prev?"glow-up":"glow-down";el.classList.remove("glow-up","glow-down");void el.offsetWidth;el.classList.add(g);setTimeout(()=>el.classList.remove(g),1100)}
    });
    if(it.price!=null)window._lastQ[sym]=it.price;
  });
}
// 30초 실시간 폴링 (홈에서만)
async function pollHome(now){ // now: 이용자가 직접 누름
  if(state.view!=="home"||document.hidden)return;
  window._pollTick=(window._pollTick||0)+1;
  if(mktIdle()&&window._pollTick%4!==0&&!now&&!window._pulseFail&&!document.querySelector("#app .h-empty[data-fail],#app .hc-empty[data-fail]"))return; // 장이 쉬는 때는 1분마다. 받지 못한 칸이 있으면 건너뛰지 않음
  updatePulse("refreshing");
  try{
    const [idx,cry]=await Promise.all([finApi("indices"),finApi("crypto")]);
    if(!idx||!okL(idx.indices))throw 0;cSetL("dash_idx",idx,"indices");updateQuoteCells(idx.indices);
    if(cry&&okL(cry.crypto)){cSetL("dash_crypto",cry,"crypto");updateQuoteCells(cry.crypto)}
    let rk=null;window._pollN=(window._pollN||0)+1;
    if(window._pollN%4===0){try{rk=await finApi("ranking");if(rk&&okL(rk.ranking)){cSetL("dash_rank",rk,"ranking");renderRank(rk.ranking)}}catch{}}
    if(idx&&idx.indices){loadBreadth();renderMarketScore(Object.assign({},window._collected,{indices:idx.indices}))}
    if(window._collected){if(idx&&idx.indices)window._collected.indices=idx.indices;if(cry&&okL(cry.crypto))window._collected.crypto=cry.crypto;}paintPulse();updatePulse("live");window._pulseFail=0;pollCards();if(window.homeHeal)homeHeal();
  }catch(e){
    updatePulse("error");
    // 재연결 백오프: 다음 정규 주기 전에 8초 뒤 한 번 더 시도
    window._pulseFail=(window._pulseFail||0)+1;
    if(window._pulseFail<=3)setTimeout(()=>{if(state.view==="home"&&!document.hidden)pollHome()},8000);
  }
}
// 급등락·섹터·관심종목 카드도 오래되면(pxOld) 다시 받음
async function pollCards(){
  const at=k=>{try{return(JSON.parse(localStorage.getItem("⟦c_¦en_c_⟧"+k))||{}).t||0}catch{return 0}};
  for(const [k,ty,id] of [["dash_movers","movers","dashMovers"],["dash_sectors","sectors","dashSectors"]]){
    const g=at(k);if(!g||!pxOld(g))continue;
    try{const d=await finApi(ty);if(state.view!=="home")return;if(!okL(d[ty]))continue;cSetL(k,d,ty);if(ty==="movers"&&window._collected)window._collected.movers=d.movers;renderHeat(id,d[ty])}catch(e){}
  }
  if(getList("watchlist").slice(0,8).some(x=>{const g=at("hq_"+x.ticker);return g&&pxOld(g)})||await watchExt()){await fillHomeWatch();if(window.stampAll)stampAll()}
}
function startHomePoll(){stopHomePoll();window._homePoll=setInterval(pollHome,15000)}
function stopHomePoll(){if(window._homePoll){clearInterval(window._homePoll);window._homePoll=null}}
function relTime(sec){if(!sec)return "";const diff=Date.now()/1000-sec;if(diff<3600)return Math.max(1,Math.floor(diff/60))+"⟦분 전¦ min ago⟧";if(diff<86400)return Math.floor(diff/3600)+"⟦시간 전¦ hr ago⟧";return Math.floor(diff/86400)+"⟦일 전¦ days ago⟧"}
function heatColor(p){if(p==null)return "var(--soft)";const a=Math.min(1,Math.abs(p)/4);const pct=Math.round(a*68+8);return p>=0?`color-mix(in srgb,var(--up) ${pct}%,var(--card))`:`color-mix(in srgb,var(--down) ${pct}%,var(--card))`}
function heatCell(it){const p=it.changePercent,has=p!=null;return `<button onclick="loadStock('${it.symbol}')" style="flex:1 1 98px;min-width:94px;border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:${heatColor(p)};text-align:left;cursor:pointer;color:var(--ink)"><div style="font-size:12.5px;font-weight:700;font-family:Inter">${esc(it.symbol)}</div><div style="font-size:10.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.name)}</div><div style="font-size:12.5px;font-weight:700;font-family:Inter;margin-top:3px">${chgS(p)}</div></button>`}
function renderHeat(id,items){const el=document.getElementById(id);if(el)el.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px;padding:14px 16px">${(items||[]).map(heatCell).join("")}</div>`}
function sparkline(vals,pos){
  if(!vals||vals.length<2)return "";
  const W=88,H=28,mn=Math.min(...vals),mx=Math.max(...vals),rg=mx-mn||1;
  const col=pos?"var(--up)":"var(--down)";
  const pts=vals.map((v,i)=>(i/(vals.length-1)*W).toFixed(1)+","+((1-(v-mn)/rg)*H).toFixed(1)).join(" ");
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
function quoteCard(name,sym,price,changePercent,spark,unit){
  const cc=chgCol(changePercent);
  const pfx=unit==="%"?"":unit==="$"?"$":"";const sfx=unit==="%"?"%":"";
  return `<div style="flex:1 1 158px;min-width:150px;padding:14px 16px;border-right:1px solid var(--line);border-bottom:1px solid var(--line)">
    <div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="font-size:11.5px;color:var(--faint)">${esc(name)}${sym?` <span style="font-size:9.5px">${esc(sym)}</span>`:""}</div></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:5px;gap:6px">
      <div><div style="font-size:16px;font-weight:700;font-family:Inter">${price!=null?pfx+fmt(price,unit==="%"?2:2)+sfx:"—"}</div>
      <div style="font-size:11.5px;font-weight:700;color:${cc};font-family:Inter">${chgTxt(changePercent)}</div></div>
      <div style="flex-shrink:0">${spark&&spark.length?sparkline(spark,!(changePercent<0)):""}</div>
    </div></div>`;
}
function magNews(news){
  if(!news||!news.length)return '<div style="padding:14px 20px;font-size:13px;color:var(--faint)">⟦뉴스를 불러오지 못했어요.¦Could not load news.⟧</div>';
  const img=(u)=>u?`background-image:url('${esc(u)}')`:'background:var(--soft)';
  const sc=(x)=>x==="positive"?"var(--up)":x==="negative"?"var(--down)":"var(--faint)";
  const rt=(t)=>t?(" · "+relTime(t)):"";
  const top=news[0];const rest=news.slice(1,4);
  let h='<div style="padding:14px 16px 10px">';
  h+=`<a class="magbig" href="${esc(top.url)}" target="_blank" rel="noreferrer"><div class="magthumb" style="${img(top.image)}"></div><div class="magbody"><div class="magsrc" style="color:${sc(top.sentiment)}">${esc(top.source||"")}${rt(top.datetime)}</div><div class="magttl">${esc(top.title)}</div></div></a>`;
  h+=rest.map(it=>`<a class="magrow" href="${esc(it.url)}" target="_blank" rel="noreferrer"><div class="magrt" style="${img(it.image)}"></div><div><div class="magttl2">${esc(it.title)}</div><div class="magsrc" style="color:${sc(it.sentiment)}">${esc(it.source||"")}${rt(it.datetime)}</div></div></a>`).join("");
  h+='</div>';
  return h;
}
function dashSection(title,id,note){return `<div class="card" style="margin-bottom:16px"><div style="padding:14px 20px;border-bottom:1px solid var(--line)"><h2 style="font-size:14.5px">${title}</h2>${note?`<div style="font-size:11px;color:var(--faint);margin-top:2px">${note}</div>`:""}</div><div id="${id}"><div style="padding:16px 20px;display:flex;flex-wrap:wrap;gap:10px">${Array(4).fill('<div class="skel" style="height:56px;flex:1 1 150px"></div>').join("")}</div></div></div>`}

const ECON_EVENTS=[
 {d:"2026-09-10",t:"⟦🇪🇺 ECB 기준금리 결정¦🇪🇺 ECB rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦유럽중앙은행 · 유로존 통화정책¦European Central Bank · Eurozone monetary policy⟧"},
 {d:"2026-09-11",t:"⟦🇺🇸 CPI 소비자물가 (8월)¦🇺🇸 CPI inflation (Aug)⟧",c:"⟦물가¦Inflation⟧",note:"⟦FOMC 직전 물가 확인¦Inflation check before FOMC⟧"},
 {d:"2026-09-16",t:"⟦🇺🇸 FOMC 기준금리 결정¦🇺🇸 FOMC rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦연준 금리·경제전망(SEP)¦Fed rates · economic projections (SEP)⟧"},
 {d:"2026-09-17",t:"⟦🇬🇧 BoE 기준금리 결정¦🇬🇧 BoE rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦영란은행 통화정책¦Bank of England monetary policy⟧"},
 {d:"2026-09-18",t:"⟦🇯🇵 BoJ 금융정책결정회의¦🇯🇵 BoJ monetary policy meeting⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦일본은행 · 엔화·닛케이 영향¦Bank of Japan · yen · Nikkei impact⟧"},
 {d:"2026-10-02",t:"⟦🇺🇸 고용보고서 (비농업)¦🇺🇸 Jobs report (nonfarm)⟧",c:"⟦고용¦Employment⟧",note:"⟦NFP·실업률¦NFP · unemployment rate⟧"},
 {d:"2026-10-20",t:"⟦🇨🇳 PBoC 대출우대금리(LPR)¦🇨🇳 PBoC loan prime rate (LPR)⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦중국 인민은행 금리 고시¦People’s Bank of China rate announcement⟧"},
 {d:"2026-10-22",t:"⟦🇰🇷 한국은행 기준금리 결정¦🇰🇷 Bank of Korea rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦금통위 · 원화·코스피 영향¦BOK · won · KOSPI impact⟧"},
 {d:"2026-10-28",t:"⟦🇺🇸 FOMC 기준금리 결정¦🇺🇸 FOMC rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦연준 통화정책 회의¦Fed monetary policy meeting⟧"},
 {d:"2026-10-29",t:"⟦🇪🇺 ECB 기준금리 결정¦🇪🇺 ECB rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦유럽중앙은행 통화정책¦European Central Bank monetary policy⟧"},
 {d:"2026-10-30",t:"⟦🇯🇵 BoJ 금융정책결정회의¦🇯🇵 BoJ monetary policy meeting⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦일본은행 · 전망 리포트¦Bank of Japan · outlook report⟧"},
 {d:"2026-11-05",t:"⟦🇬🇧 BoE 기준금리 결정¦🇬🇧 BoE rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦영란은행 · 통화정책보고서¦Bank of England · monetary policy report⟧"},
 {d:"2026-11-06",t:"⟦🇺🇸 고용보고서 (비농업)¦🇺🇸 Jobs report (nonfarm)⟧",c:"⟦고용¦Employment⟧",note:"⟦노동시장 모멘텀¦Labor market momentum⟧"},
 {d:"2026-11-20",t:"⟦🇨🇳 PBoC 대출우대금리(LPR)¦🇨🇳 PBoC loan prime rate (LPR)⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦중국 인민은행 금리 고시¦People’s Bank of China rate announcement⟧"},
 {d:"2026-11-26",t:"⟦🇰🇷 한국은행 기준금리 결정¦🇰🇷 Bank of Korea rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦금통위 · 올해 마지막 회의¦BOK · final meeting of the year⟧"},
 {d:"2026-12-04",t:"⟦🇺🇸 고용보고서 (비농업)¦🇺🇸 Jobs report (nonfarm)⟧",c:"⟦고용¦Employment⟧",note:"⟦연말 고용 점검¦Year-end employment check⟧"},
 {d:"2026-12-09",t:"⟦🇺🇸 FOMC 기준금리 결정¦🇺🇸 FOMC rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦연내 마지막 금리 결정¦Final rate decision of the year⟧"},
 {d:"2026-12-17",t:"⟦🇪🇺 ECB 기준금리 결정¦🇪🇺 ECB rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦유럽중앙은행 · 연말 결정¦European Central Bank · year-end decision⟧"},
 {d:"2026-12-17",t:"⟦🇬🇧 BoE 기준금리 결정¦🇬🇧 BoE rate decision⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦영란은행 · 연말 결정¦Bank of England · year-end decision⟧"},
 {d:"2026-12-18",t:"⟦🇯🇵 BoJ 금융정책결정회의¦🇯🇵 BoJ monetary policy meeting⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦일본은행 · 연말 회의¦Bank of Japan · year-end meeting⟧"},
 {d:"2026-12-21",t:"⟦🇨🇳 PBoC 대출우대금리(LPR)¦🇨🇳 PBoC loan prime rate (LPR)⟧",c:"⟦통화정책¦Monetary policy⟧",note:"⟦중국 인민은행 금리 고시¦People’s Bank of China rate announcement⟧"}
];
function econDday(ds){const now=new Date();now.setHours(0,0,0,0);const d=new Date(ds+"T00:00:00");return Math.round((d-now)/86400000)}
function renderEconCal(){
  const el=document.getElementById("econCal");if(!el)return;
  const up=ECON_EVENTS.filter(e=>econDday(e.d)>=0).slice(0,6);
  if(!up.length){el.innerHTML='<div style="padding:14px 20px;font-size:12.5px;color:var(--faint)">⟦예정된 일정이 없어요.¦No upcoming events.⟧</div>';return}
  const cc={"⟦통화정책¦Monetary policy⟧":"var(--steel)","⟦물가¦Inflation⟧":"var(--up)","⟦고용¦Employment⟧":"#16a34a","⟦성장¦Growth⟧":"#7C3AED"};
  const rem=getList("econRemind");
  el.innerHTML='<div>'+up.map(e=>{
    const dd=econDday(e.d),dt=new Date(e.d+"T00:00:00"),md=(dt.getMonth()+1)+"/"⟦+dt.getDate(),wk=¦+dt.getDate(),wk=[⟧"⟦일월화수목금토¦Sun⟧"⟦[dt.getDay()];¦,"Mon","Tue","Wed","Thu","Fri","Sat"][dt.getDay()];⟧
    const badge=dd===0?"D-DAY":("D-"+dd),on=rem.includes(e.d);
    return `<div style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid var(--line)"><div style="text-align:center;min-width:50px"><div style="font-size:13px;font-weight:800;font-family:Inter">${md}</div><div style="font-size:10px;color:var(--faint)">${wk} · ${badge}</div></div><div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700">${e.t}</div><div style="font-size:11px;color:var(--faint);margin-top:1px">${e.note}</div></div><span style="font-size:10px;font-weight:700;color:${cc[e.c]||"var(--faint)"};border:1px solid ${cc[e.c]||"var(--line)"};padding:2px 7px;border-radius:20px;white-space:nowrap">${e.c}</span><button onclick="toggleEconRemind('${e.d}')" title="⟦알림¦Alerts⟧" style="background:none;border:none;cursor:pointer;font-size:15px;line-height:1">${on?"🔔":"🔕"}</button></div>`;
  }).join("")+'</div><div style="padding:8px 16px 14px;font-size:9.5px;color:var(--faint)">⟦잠정 일정 · 공식 발표(Fed·BLS·BEA) 기준 변동 가능¦Tentative schedule · may change based on official announcements (Fed · BLS · BEA)⟧</div>';
}
window.toggleEconRemind=(d)=>{const l=getList("econRemind"),ex=l.includes(d);setList("econRemind",ex?l.filter(x=>x!==d):[...l,d]);if(!ex){try{if(window.Notification&&Notification.permission==="default")Notification.requestPermission()}catch{}toast("⟦알림 설정됨 · 해당일 접속 시 알려드려요¦Alerts are on · We will notify you when you visit on the event date⟧")}renderEconCal()};
function checkEconReminders(){try{const rem=getList("econRemind"),nt=getList("econNotified");rem.forEach(d=>{const dd=econDday(d);if(dd>=0&&dd<=1&&!nt.includes(d)){const ev=ECON_EVENTS.find(e=>e.d===d);if(ev){const msg=(dd===0?"⟦오늘¦Today⟧":"⟦내일¦Tomorrow⟧")+" · "+ev.t;if(window.Notification&&Notification.permission==="granted"){try{new Notification("⟦ASTRO IRON 경제 캘린더¦ASTRO IRON Economic Calendar⟧",{body:msg})}catch{}}toast(msg);setList("econNotified",[...nt,d])}}})}catch(e){}}
// 장 상태 표시: 화면 위쪽(#mktPill)과 홈 제목 옆. data-mk가 붙은 곳을 20초마다 다시 그림
const MK_C={reg:"#16A34A",pre:"#B45309",post:"#B45309",night:"#4F6BED",closed:"#6B7280"};
function mkIn(s){return '<i></i><b>'+(s.n?s.t.replace(s.n,'<span class="mk-n">'+s.n+'</span>'):s.t)+'</b><span class="mk-u">'+s.u+'</span>'}
function mktSessionBadge(){const s=ppSession();return '<span class="mk" data-mk style="--mk:'+MK_C[s.k]+'">'+mkIn(s)+'</span>'}
// 시장 시간대가 바뀌면(프리마켓 → 정규장 → 애프터마켓 → 마감) 열려 있는 화면의 시세와 시간외 줄을 새 시간대에 맞춤
function onSession(){try{if(state.view==="watchlist"&&!window._wlEdit)hydrateWatch();else if(state.view==="home")fillHomeWatch();else if(state.view==="stock")paintExt()}catch(e){}}
function paintMk(){const s=ppSession(),h=mkIn(s),was=paintMk.k;paintMk.k=s.k;if(was&&was!==s.k)onSession();document.querySelectorAll("[data-mk]").forEach(e=>{if(e._mk===h)return;e._mk=h;e.style.setProperty("--mk",MK_C[s.k]);e.innerHTML=h;if(e.id==="mktPill"){e.title=s.t+" · "+s.u;e.setAttribute("aria-label","⟦미국 시장¦US market⟧: "+s.t+", "+s.u)}})}
paintMk();setInterval(()=>{if(!document.hidden)paintMk()},20000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)paintMk()});
function navIcon(k){
  const p={
    news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
    cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 3v4M16 3v4"/>',
    watchlist:'<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.9 6.9 19.2l1-5.6-4.1-4 5.7-.8z"/>',
    portfolio:'<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M8.5 7.5V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 12.5h18"/>',
    paper:'<path d="M4 20V4M4 20h16M7.5 15l3.5-3.5 3 3 5-5.5"/>',
    map:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>'
  }[k]||'';
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
}
function renderHome(){
  const recent=getList("recent");const watch=getList("watchlist");
  document.getElementById("app").innerHTML=`<div style="margin-bottom:22px"><h1 style="display:inline">⟦Market Pulse <span style="font-size:15px;font-weight:600;color:var(--sub);letter-spacing:0">시장의 흐름</span>¦Market Pulse⟧</h1>${mktSessionBadge()}<p class="lede">⟦미국 증시를 한눈에 · 뉴스·캘린더·관심종목까지 빠르게.¦US stocks at a glance · News, calendar, and watchlist in one place.⟧</p>
    <div class="srow" id="searchWrap"><input id="tin" placeholder="⟦티커·회사명 검색 · 예) TSLA, Apple, RKLB¦Search ticker · company name · e.g., TSLA, Apple, RKLB⟧" value="${esc(searchText())}" autocomplete="off" aria-label="⟦종목 티커 또는 회사명 검색¦Search ticker or company name⟧"/><button class="btn" onclick="loadStock()">⟦분석¦Analysis⟧</button></div></div>
  ${morningBriefCardHtml()}
  <div id="idxBoard" class="idxgrid"><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div></div>
  <div id="pulseStrip" class="pstrip"><div class="pcell"><div class="skel" style="height:14px;width:60%;margin-bottom:6px"></div><div class="skel" style="height:16px;width:80%"></div></div><div class="pcell"><div class="skel" style="height:14px;width:60%;margin-bottom:6px"></div><div class="skel" style="height:16px;width:80%"></div></div><div class="pcell"><div class="skel" style="height:14px;width:60%;margin-bottom:6px"></div><div class="skel" style="height:16px;width:80%"></div></div></div>
  <div id="pulseStatus" role="button" tabindex="0" onclick="pollHome(1)" title="⟦지금 새로고침¦Refresh now⟧" style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--faint);margin:-6px 0 14px;cursor:pointer"><span class="live-dot" style="background:var(--faint)"></span> ⟦시세를 불러오는 중…¦Loading quotes…⟧</div>
  <div style="font-size:12px;font-weight:800;color:var(--sub);letter-spacing:.02em;margin:2px 2px 9px">⟦주요 기능 바로가기¦Quick links⟧</div>
  <div class="qagrid">
    ${[["news","⟦뉴스¦News⟧"],["cal","⟦캘린더¦Calendar⟧"],["watchlist","⟦관심종목¦Watchlist⟧"],["portfolio","⟦포트폴리오¦Portfolio⟧"],["paper","⟦모의투자¦Paper trading⟧"],["map","⟦세계지도¦Global map⟧"]].map(f=>`<button class="qa" onclick="switchView('${f[0]}')"><div style="height:24px;display:flex;align-items:center;justify-content:center;color:var(--steel)">${navIcon(f[0])}</div><div style="font-weight:700;font-size:12.5px;margin-top:9px;color:var(--ink)">${f[1]}</div></button>`).join("")}
  </div>
  <div class="card mktcard" style="margin-bottom:16px"><div style="padding:18px 20px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><div style="font-size:11px;letter-spacing:.1em;opacity:.82;text-transform:uppercase">⟦오늘의 시장¦Today’s market⟧</div><div id="mktSentiment" style="font-size:19px;font-weight:800;margin-top:4px">⟦집계 중¦Loading⟧</div></div><div id="mktScore" style="min-width:56px;height:56px;padding:0 6px;border-radius:50%;background:var(--hold);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;font-family:'Inter',sans-serif">–</div></div>
    <div id="mktSummary" style="font-size:13px;line-height:1.65;margin-top:12px;opacity:.96;min-height:40px"></div>
    <div style="font-size:10.5px;opacity:.68;margin-top:10px">⟦추종 종목 상승 비율 기반 · 참고용¦Based on tracked stocks’ advance ratio · For reference only⟧</div>
  </div></div>
  ${watch.length?`<div class="card" style="margin-bottom:16px"><div style="padding:14px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line)"><h2 style="font-size:14.5px">⟦관심종목 (¦Watchlist (⟧${watch.length})</h2><button class="btn-g" onclick="switchView('watchlist')">⟦전체 →¦All →⟧</button></div><div style="padding:4px 12px 8px">${watch.slice(0,5).map(w=>`<div class="tk" style="border:none;width:100%;justify-content:space-between;background:none;padding:11px 8px" onclick="loadStock('${w.ticker}')"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${w.ticker}</b> <span>${esc(showName(w.ticker,w.name))}</span></span><span id="hwq_${w.ticker}" style="color:var(--faint);font-size:12.5px;white-space:nowrap">·</span></div>`).join("")}</div></div>`:""}
  <div class="card" style="margin-bottom:16px"><div style="padding:18px 20px 8px;display:flex;align-items:center;gap:8px"><h2 style="font-size:15px">⟦지금 인기 종목¦Popular stocks now⟧</h2></div>
  <div id="dashRank"><div style="padding:6px 20px 14px">${Array(5).fill('<div class="skel" style="height:34px;margin-bottom:12px"></div>').join("")}</div></div>
  <div style="padding:4px 20px 15px;font-size:9.5px;color:var(--faint)">⟦거래량 순 · Yahoo Finance · 최대 15분 지연¦By trading volume · Yahoo Finance · Up to 15 min delay⟧</div></div>
  <button onclick="toggleHomeMore()" style="width:100%;padding:12px;background:var(--soft);border:1px solid var(--line);border-radius:12px;color:var(--sub);font-weight:700;font-size:13px;cursor:pointer;margin-bottom:16px">${state.homeMore?"⟦시장 상세 접기 ▲¦Collapse market details ▲⟧":"⟦＋ 시장 상세 · 히트맵·섹터·크립토·금리·원자재 ▾¦＋ Market details · heatmap · sectors · crypto · rates · commodities ▾⟧"}</button>
  ${state.homeMore?`<div class="homeGrid">
  ${dashSection("⟦미국 주식 히트맵 · 급등락¦US stock heatmap · top movers⟧","dashMovers","⟦인기 종목 등락률 순 · 클릭하면 분석 (Finnhub)¦Popular stocks by gain · Click to analyze (Finnhub)⟧")}
  ${dashSection("⟦섹터 ETF 히트맵¦Sector ETF heatmap⟧","dashSectors","⟦11개 섹터 SPDR ETF 등락률 순 (Finnhub)¦11 SPDR sector ETFs by gain (Finnhub)⟧")}
  ${dashSection("⟦암호화폐¦Cryptocurrency⟧","dashCrypto","BTC·ETH·SOL (Finnhub)")}
  ${dashSection("⟦미국 국채 금리¦US Treasury yields⟧","dashTreasury","2Y·10Y·30Y (FRED)")}
  ${dashSection("⟦달러 · 원자재¦Dollar · commodities⟧","dashMacro","⟦달러인덱스·금·은·유가·가스 (FRED)¦Dollar index · gold · silver · oil · gas (FRED)⟧")}
  </div>`:""}
  ${recent.length?`<div style="margin-bottom:20px"><h2 style="margin-bottom:12px;font-size:14.5px">⟦최근 조회¦Recent searches⟧</h2><div style="display:flex;flex-wrap:wrap;gap:8px">${recent.map(r=>`<button class="tk" onclick="loadStock('${r.ticker}')"><b>${r.ticker}</b><span>${esc(r.name)}</span></button>`).join("")}</div></div>`:""}`;
  bindSearch();
  paintPulse();
  loadDashboard();
  startHomePoll();
  try{fillHomeWatch()}catch(e){}
  try{loadMorningBrief()}catch(e){}
}
async function fillHomeWatch(){
  var w=getList("watchlist").slice(0,8); // 홈 카드가 보여 주는 만큼
  await Promise.all(w.map(async(x)=>{var q=null;try{q=await quoteOf(x.ticker)}catch(e){}var el=document.getElementById("hwq_"+x.ticker);if(!el)return;if(!q||q.price==null){if(el.textContent==="·")el.textContent="—"}else{el.innerHTML='<b style="font-family:Inter;color:var(--ink)">$'+fmtP(q.price)+'</b> <span style="color:'+chgCol(q.changePercent)+';font-weight:700;font-size:11.5px">'+chgTxt(q.changePercent)+'</span>'+(pxOlder(q)?' <span style="font-size:11px;color:var(--faint)">'+pxOlder(q)+'</span>':"")+extMini(x.ticker,q)}}));
  if(await watchExt())return fillHomeWatch();
}

// 대시보드 전체 로드 (병렬, 각각 독립적으로 실패 처리)
async function loadDashboard(retry){
  const collected=retry&&window._collected||{};window._collected=collected;updatePulse("refreshing");
  const fill=(id,html)=>{const el=document.getElementById(id);if(el)el.innerHTML=html};
  const errHtml=(msg)=>`<div style="padding:14px 20px;font-size:12.5px;color:var(--faint)">${esc(msg)}</div>`;
  // 지수
  (async()=>{try{const d=cGet("dash_idx")||await finApi("indices");cSetL("dash_idx",d,"indices");if(!okL(d.indices)&&okL(collected.indices))return;collected.indices=d.indices; // 다시 받은 답이 비었으면 보이던 값을 둠(아래도 같음)
    // 스파크라인 병렬
    (d.indices||[]).forEach(it=>{if(it.price!=null)(window._lastQ=window._lastQ||{})[it.symbol||it.name]=it.price});
    maybeSummary(collected);renderMarketScore(collected);updatePulse("live");
  }catch(e){fill("dashIdx",errHtml(e.message))}})();
  // 크립토
  (async()=>{try{const d=cGet("dash_crypto")||await finApi("crypto");cSetL("dash_crypto",d,"crypto");if(!okL(d.crypto)&&okL(collected.crypto))return;collected.crypto=d.crypto;
    fill("dashCrypto",cryptoRow(d.crypto));(d.crypto||[]).forEach(it=>{if(it.price!=null)(window._lastQ=window._lastQ||{})[it.symbol||it.name]=it.price});maybeSummary(collected);
  }catch(e){fill("dashCrypto",errHtml(e.message))}})();
  // 원/달러 환율(무키·Yahoo)
  (async()=>{try{const d=cGet("dash_fx")||await finApi("fx");cSet("dash_fx"⟦,d);collected.usdkrw=d.usdkrw;paintPulse()¦,d);collected.usdkrw=window.EN_SITE?null:d.usdkrw;paintPulse()⟧}catch(e){}})();
  // 미국 주식 히트맵 (시장 상세)
  if(state.homeMore)(async()=>{try{const d=cGet("dash_movers")||await finApi("movers");cSetL("dash_movers",d,"movers");if(!okL(d.movers))throw 0;collected.movers=d.movers;renderHeat("dashMovers",d.movers);renderMarketScore(collected)}catch(e){renderHeat("dashMovers",window._movers||[])}})();
  // 시장 전체 상승·하락 종목 수
  loadBreadth();
  // 인기 종목 랭킹(넓은 유니버스, 더보기)
  (async()=>{try{window._rankShow=6;const d=cGet("dash_rank")||await finApi("ranking");cSetL("dash_rank",d,"ranking");renderRank(okL(d.ranking)?d.ranking:_good.dash_rank||[])}catch(e){renderRank(_good.dash_rank||[])}})();
  // 섹터 ETF (시장 상세)
  if(state.homeMore)(async()=>{try{const d=cGet("dash_sectors")||await finApi("sectors");cSetL("dash_sectors",d,"sectors");renderHeat("dashSectors",okL(d.sectors)?d.sectors:_good.dash_sectors||[])}catch(e){renderHeat("dashSectors",_good.dash_sectors||[])}})();
  // 국채 (시장 상세)
  if(state.homeMore)(async()=>{try{const d=cGet("dash_tr")||await macroApi("treasury");cSetL("dash_tr",d,"items");if(!okL(d.items)&&okL(collected.treasury))return;collected.treasury=d.items;
    fill("dashTreasury",`<div style="display:flex;flex-wrap:wrap">${d.items.map(it=>quoteCard(it.name,"",it.latest,it.changePercent,it.spark,"%")).join("")}</div>`);maybeSummary(collected);
  }catch(e){fill("dashTreasury",errHtml(e.noKey?"⟦국채 금리는 FRED_API_KEY 등록 후 표시됩니다.¦Treasury yields appear after you set up FRED_API_KEY.⟧":e.message))}})();
  // 변동성 지수
  if(state.homeMore)(async()=>{try{const d=cGet("dash_vol")||await macroApi("vol");cSetL("dash_vol",d,"items");if(okL(d.items)||!okL(collected.vol))collected.vol=d.items;paintPulse()}catch(e){if(window.paintAssets)paintAssets()}})();
  // 달러+원자재 (시장 상세)
  if(state.homeMore)(async()=>{try{let er;const one=(k,g)=>Promise.resolve(cGet(k)||macroApi(g)).catch(e=>{er=e;return {items:[]}}),[dol,com]=await Promise.all([one("dash_fxg","fx"),one("dash_com","commodity")]);if(er&&!dol.items.length&&!com.items.length)throw er;cSetL("dash_fxg",dol,"items");cSetL("dash_com",com,"items"); // 받은 그대로일 때만 저장
    if(!okL(dol.items)&&okL(collected.dollar))dol.items=collected.dollar;if(!okL(com.items)&&okL(collected.commodity))com.items=collected.commodity;
    collected.dollar=dol.items;collected.commodity=com.items;
    const all=[...dol.items,...com.items];
    fill("dashMacro",`<div style="display:flex;flex-wrap:wrap">${all.map(it=>quoteCard(it.name,"",it.latest,it.changePercent,it.spark,it.unit)).join("")}</div>`);maybeSummary(collected);
  }catch(e){fill("dashMacro",errHtml(e.noKey?"⟦달러·원자재는 FRED_API_KEY 등록 후 표시됩니다.¦Dollar · commodities appear after you set up FRED_API_KEY.⟧":e.message))}})();
}

// 실시간 상태 표시
function pulseNum(label,val,chg){
  const c=(chg==null)?"var(--faint)":(chg>=0?"var(--up)":"var(--down)");
  const a=(chg==null)?"":(chg>=0?"\u25B2":"\u25BC");
  return `<div class="pcell"><div class="pl">${label}</div><div class="pv">${val}</div><div class="pc" style="color:${c}">${chg==null?"\u00B7":a+" "+fmt2(Math.abs(chg))+"%"}</div></div>`;
}
function idxSpark(v,up){if(!v||v.length<2)return "";const W=240,H=52,mn=Math.min(...v),mx=Math.max(...v),rg=mx-mn||1;const line=v.map((x,i)=>(i/(v.length-1)*W).toFixed(1)+","+(4+(1-(x-mn)/rg)*(H-8)).toFixed(1)).join(" ");const c=up?"var(--up)":"var(--down)";return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,'+H+' '+line+' '+W+','+H+'" fill="'+c+'" opacity=".1"/><polyline points="'+line+'" fill="none" stroke="'+c+'" stroke-width="1.75" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'}
function paintIdxBoard(idx){const el=document.getElementById("idxBoard");if(!el||!idx||!idx.length)return;
  const list=["SPY","QQQ","DIA","IWM"].map(s=>idx.find(x=>x.symbol===s)).filter(Boolean);if(!list.length)return;
  if(!el.dataset.ready){el.innerHTML=list.map(x=>'<button type="button" class="qcell idxc" data-sym="'+esc(x.symbol)+'" onclick="loadStock(\''+esc(x.symbol)+'\')"><span class="idx-h"><span class="idx-n">'+esc(x.name)+'</span><span class="idx-s">'+esc(x.symbol)+'</span></span><span class="qp"></span><span class="qc"></span><span class="idx-sp"></span></button>').join("");el.dataset.ready="1"}
  list.forEach(x=>{const c=el.querySelector('.idxc[data-sym="'+x.symbol+'"]');if(!c)return;const has=x.changePercent!=null,up=has&&x.changePercent>=0;
    c.querySelector(".qp").textContent=x.price!=null?"$"+Number(x.price).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}):"\u2014";
    const q=c.querySelector(".qc");q.textContent=has?(up?"\u25B2":"\u25BC")+" "+fmt2(Math.abs(x.changePercent))+"%":"\u2014";q.style.color=has?(up?"var(--up)":"var(--down)"):"var(--faint)";
    c.setAttribute("aria-label",x.name+" "+c.querySelector(".qp").textContent+" "+q.textContent);
    c.querySelector(".idx-sp").innerHTML=idxSpark(x.spark,!has||up)})}
function paintPulse(){
  const el=document.getElementById("pulseStrip");const c=window._collected;if(!el||!c)return;
  const find=(arr,re)=>(arr||[]).find(x=>re.test((x.symbol||"")+" "+(x.name||"")));
  const idx=c.indices||[];const cells=[];paintIdxBoard(idx);
  const spy=idx.find(x=>x.symbol==="SPY")||find(idx,/S&P/i);
  const qqq=idx.find(x=>x.symbol==="QQQ")||find(idx,/\ub098\uc2a4\ub2e5|Nasdaq/i);
  const dia=idx.find(x=>x.symbol==="DIA")||find(idx,/\ub2e4\uc6b0|Dow/i);
  const t10=find(c.treasury,/10/);
  if(t10)cells.push(pulseNum("⟦\ubbf8 10\ub144\ubb3c¦US 10Y⟧",t10.latest!=null?fmt(t10.latest)+"%":"\u2014",t10.changePercent));
  const dxy=find(c.dollar,/\ub2ec\ub7ec|DXY|Dollar/i);
  if(dxy)cells.push(pulseNum("⟦\ub2ec\ub7ec\uc9c0\uc218¦Dollar index⟧",dxy.latest!=null?fmt(dxy.latest):"\u2014",dxy.changePercent));
  const krw=c.usdkrw;if(krw!=null)cells.push(pulseNum("⟦\uc6d0/\ub2ec\ub7ec¦USD/KRW⟧","\u20a9"+fmt(krw,0),null));
  const btc=find(c.crypto,/BTC|\ube44\ud2b8/i);
  if(btc)cells.push(pulseNum("⟦\ube44\ud2b8\ucf54\uc778¦Bitcoin⟧",btc.price!=null?"$"+fmtP(btc.price):"\u2014",btc.changePercent));
  if(cells.length)el.innerHTML=cells.join("");
}
function updatePulse(st){
  const el=document.getElementById("pulseStatus");if(!el)return;
  const now=new Date(),z=n=>String(n).padStart(2,"0");const t=z(now.getHours())+":"+z(now.getMinutes())+":"+z(now.getSeconds());
  // 정규장·프리마켓·애프터마켓은 15초, 시세가 움직이지 않는 야간·휴장은 1분마다(pollHome)
  if(st==="live"){const idle=mktIdle();window._pulseAt=t;el.innerHTML=`<span class="live-dot" style="background:${idle?"var(--faint);animation:none":"#22C55E"}"></span> ⟦¦Updated ⟧${t}⟦ 업데이트 · ¦ · refreshes every ⟧${idle?"⟦1분¦minute⟧":"⟦15초¦15 sec⟧"}⟦마다 자동 갱신¦⟧<div class="pbar"><i${idle?' style="animation-duration:60s"':""}></i></div>`;el.style.color="var(--sub)"}
  else if(st==="refreshing"){el.innerHTML=`<span class="live-dot" style="background:#EAB308"></span> ⟦업데이트 중…¦Updating…⟧${window._pulseAt?" ⟦· 최근¦· Last updated⟧ "+window._pulseAt:""}`;el.style.color="var(--faint)"}
  else{el.innerHTML=`<span class="live-dot" style="background:#EF4444;animation:none"></span> ⟦재연결 중… 곧 다시 시도합니다¦Reconnecting… Retrying soon⟧${window._pulseAt?" ⟦· 최근¦· Last updated⟧ "+window._pulseAt:""}`;el.style.color="var(--sub)"}
}
// AI 시장 점수(추종 종목 등락 breadth) + 인기 종목 + 네이티브 광고
// 시장 전체(시총 20억 달러 이상) 집계가 있으면 그것을, 없으면 추종 대형주를 기준으로 씀. 지수 ETF는 종목이 아니므로 세지 않음
function mktBase(c){
  const b=window._brd;if(b&&b.mid&&b.mid.n&&Date.now()-(window._brdAt||0)<30*6e4)return Object.assign({all:1},b.mid,{day:b.day,at:b.at,large:b.large});
  const m=(c&&c.movers||[]).filter(x=>x&&x.changePercent!=null);if(!m.length)return null;
  const up=m.filter(x=>x.changePercent>0).length,down=m.filter(x=>x.changePercent<0).length;return {all:0,n:m.length,up,down,flat:m.length-up-down};
}
async function loadBreadth(){
  if(window._brd&&Date.now()-window._brdAt<12e4||window._brdBusy)return;window._brdBusy=1;
  try{const d=await finApi("breadth");if(d&&d.mid){window._brd=d;window._brdAt=Date.now();if(state.view==="home")renderMarketScore(window._collected||{})}}catch(e){}finally{window._brdBusy=0}
}
function renderMarketScore(c){
  const b=mktBase(c);if(!b)return;
  const score=Math.round(b.up/b.n*100);
  const sen=score>=70?["⟦대부분 상승¦Most stocks up⟧","var(--up)"]:score>=56?["⟦상승 종목 우세¦More stocks up⟧","#E86A3A"]:score>=45?["⟦비슷하게 갈림¦Mixed⟧","#94A3B8"]:score>=30?["⟦하락 종목 우세¦More stocks down⟧","#5B7FD0"]:["⟦대부분 하락¦Most stocks down⟧","var(--down)"];
  const se=document.getElementById("mktSentiment");if(se)se.textContent=sen[0];
  const sc=document.getElementById("mktScore");if(sc){sc.textContent=score+"%";sc.style.background="color-mix(in srgb,"+sen[1]+" 66%,#000)"}
  try{paintAutoSummary(c)}catch(e){}
}
function volFmt(v){if(v==null)return "—";if(v>⟦=1e8)return (v/1e8).toFixed(2)+¦=1e9)return (v/1e9).toFixed(2)+⟧"⟦억 주¦B shares⟧";if(v>⟦=1e4)return Math.round(v/1e4).toLocaleString()+¦=1e6)return (v/1e6).toFixed(2)+⟧"⟦만 주¦M shares⟧"⟦¦;if(v>=1e4)return (v/1e3).toFixed(1)+"K shares"⟧;return Math.round(v).toLocaleString()+" ⟦주¦shares⟧"}
function rankRow(x,i){const rank=i+1;const rc=rank===1?"#F5C451":rank<=3?"var(--steel)":"var(--faint)";
  return `<div class="rankrow" role="button" tabindex="0" onclick="loadStock('${x.symbol}')"><span class="rk" style="color:${rc}">${rank}</span><div style="flex:1;min-width:0"><div class="tk">${esc(x.symbol)}</div><div class="nm">${esc(x.name)}</div></div><div style="text-align:right"><div class="vol"><span class="vlab">⟦거래량¦Volume⟧</span> ${volFmt(x.volume)}</div><div class="chg"><span style="color:${chgCol(x.changePercent)}">${chgTxt(x.changePercent)}</span></div></div></div>`;
}
function rankAd(){ return ""; }  ⟦/* 추천/네이티브 블록 비활성 */¦/* Disable recommended/native block */⟧
function renderRank(list){
  const el=document.getElementById("dashRank");if(!el)return;
  if(list)window._rankAll=list;const all=window._rankAll||[];
  if(!window._rankShow)window._rankShow=6;
  if(!all.length){el.innerHTML='<div class="h-empty" data-fail>⟦데이터를 불러오지 못했어요.¦Could not load data.⟧ <button type="button" class="btn-g" onclick="homeRetry()">⟦다시 시도¦Try again⟧</button></div>';return}
  const show=Math.min(window._rankShow,all.length);
  const parts=all.slice(0,show).map((x,i)=>rankRow(x,i));
  if(show>⟦=6)parts.splice(5,0,rankAd()); // 5위와 6위 사이 네이티브 광고¦=6)parts.splice(5,0,rankAd()); // Native ad between ranks 5 and 6⟧
  const more=all.length>show?`<button class="morebtn flat" onclick="rankMore()">⟦더보기 (+¦Show more (+⟧${Math.min(10,all.length-show)})</button>`:"";
  el.innerHTML=parts.join("")+more;
}
window.rankMore=()=>{window._rankShow=(window._rankShow||10)+10;renderRank()};
// 데이터가 충분히 모이면 AI 시장 요약 1회 실행
let summaryDone=false;
function mktFailHtml(){return '<span style="color:var(--sub)">⟦지금 AI 요약을 불러오지 못했어요. 시세와 뉴스는 그대로 보실 수 있어요.¦Could not load the AI summary. Quotes and news are not affected.⟧</span> <button class="btn-g" style="margin-left:6px" onclick="retryMktSummary()">⟦다시 시도¦Try again⟧</button>'}
window.retryMktSummary=async()=>{const el=document.getElementById("mktSummary");if(!el||!window._mktCtx)return;el.innerHTML='<span style="color:var(--sub)">⟦다시 불러오는 중…¦Reloading…⟧</span>';const r=await aiApi("market_summary",window._mktCtx);if(r.aiUnavailable||!r.summary){el.innerHTML=mktFailHtml();return}el.innerHTML=esc(r.summary)+'<div style="font-size:11px;color:var(--faint);margin-top:8px">⟦AI 요약 · 투자 권유가 아닌 참고용¦AI summary · For reference only, not investment advice⟧</div>'};
// 데이터만으로 즉시 만드는 시장 한 줄 요약(AI 없이도 항상 채워짐)
function mktAutoSummary(c){
  const idx=(c.indices||[]).filter(x=>x&&x.changePercent!=null);
  if(!idx.length)return "";
  // 점수(renderMarketScore)와 '⟦동일한 유니버스·동일한 구간¦Same universe · same range⟧'⟦으로 문구 결정 → 라벨과 요약이 절대 안 어긋남¦to set the wording → Labels and summaries always stay in sync⟧
  const bs=mktBase(c);if(!bs)return "";const upPct=Math.round(bs.up/bs.n*100);
  const head=upPct>=70?"⟦상승 종목이 우세한 강세 흐름이에요.¦A bullish trend, with more advancing stocks.⟧":upPct>=56?"⟦상승 종목이 조금 더 많아요.¦Slightly more stocks are advancing.⟧":upPct>=45?"⟦상승·하락이 팽팽한 혼조세예요.¦A mixed market, with plenty of moves in both directions.⟧":upPct>=30?"⟦하락 종목이 조금 더 많아요.¦Slightly more stocks are declining.⟧":"⟦하락 종목이 우세한 약세 흐름이에요.¦A bearish trend, with more declining stocks.⟧";
  const brief=idx.slice(0,3).map(x=>x.name+" "+chgS(x.changePercent)).join("  ·  ");
  let extra="";
  const btc=(c.crypto||[]).find(x=>/BTC|비트|Bitcoin/i.test(x.name||""));
  if(btc&&btc.changePercent!=null)extra="  ⟦비트코인¦Bitcoin⟧ "+chgS(btc.changePercent)+".";
  return head+" ⟦주요 지수는¦ Major indexes:⟧ "+brief+"."+extra;
}
// 점수가 갱신될 때마다 요약도 같은 데이터로 다시 그림(라벨-요약 일치 + 폴링 시 계속 갱신)
function paintAutoSummary(c){
  const el=document.getElementById("mktSummary");if(!el)return;
  const s=mktAutoSummary(c);if(s)el.textContent=s;
}
function maybeSummary(c){paintPulse();
  ⟦if(!c.indices||!c.indices.length)return; // 지수만 있으면 진행¦if(!c.indices||!c.indices.length)return; // Continue if only indexes are available⟧
  // 데이터 기반 요약만 사용(AI 비사용) — 항상 즉시·정확·갱신마다 반영, 잘림/멈춤 없음
  paintAutoSummary(c);
}
window.loadMktSummary=async()=>{const el=document.getElementById("mktSummary");if(!el||!window._mktCtx)return;el.innerHTML='<span style="color:var(--sub)">⟦요약 중…¦Summarizing…⟧</span>';const r=await aiApi("market_summary",window._mktCtx);if(r.aiUnavailable||!r.summary){el.innerHTML=mktFailHtml();return}aiCacheSet("mkt",r.summary);el.innerHTML=esc(r.summary)+'<div style="font-size:11px;color:var(--faint);margin-top:8px">⟦AI 요약 · 투자 권유가 아닌 참고용¦AI summary · For reference only, not investment advice⟧</div>'};

async function macroApi(group){
  let r;try{r=await reqJson("/api/macro?group="+group,undefined,20000,true)}catch(e){throw netErr(e)}
  const res=r.res;
  if(res.status===404&&!r.d)throw new Error("⟦macro 서버가 배포되지 않았어요.¦The macro server has not been deployed.⟧");
  const d=⟦r.d||{}¦_enData(r.d||{})⟧;
  if(res.status===503&&d.noKey)throw {noKey:true,message:d.error};
  if(!r.d||!res.ok||d.error)throw srvErr(res,d);
  return d;
}

// ═══ 뷰: 종목 분석 ═══
let _stSym=""; // 지금 그려져 있는 종목
function renderStock(){
  let h=`<div style="margin-bottom:24px" id="stTop"><div class="srow" id="searchWrap"><input id="tin" placeholder="⟦티커·회사명 검색 · 예) TSLA, Apple¦Search ticker · company name · e.g. TSLA, Apple⟧" value="${esc(searchText())}" autocomplete="off" aria-label="⟦종목 티커 또는 회사명 검색¦Search ticker or company name⟧"/><button class="btn" onclick="loadStock()">⟦분석¦Analysis⟧</button></div></div>`;
  if(state.loading)h+=`<div class="card" style="margin-bottom:32px"><div style="padding:22px 26px"><div class="skel" style="height:24px;width:40%;margin-bottom:10px"></div><div class="skel" style="height:40px;width:60%"></div></div></div>`;
  if(state.error&&!state.loading)h+=`<div class="err" style="margin-bottom:32px" role="alert"><div style="font-weight:700;margin-bottom:4px">⟦⚠ 종목을 불러오지 못했어요¦⚠ Could not load stocks⟧</div><div style="color:var(--sub);line-height:1.6">${esc(state.error)}</div><div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn-sm" onclick="loadStock('${jsq(state.q||state.symbol)}')">⟦다시 시도¦Try again⟧</button><button class="btn-g" onclick="goHome()">⟦홈으로¦Home⟧</button></div></div>`;
  if(state.data&&state.data.private)h+=renderPrivate(state.data);
  else if(state.data&&!state.loading)h+=renderStockResult();
  const app=document.getElementById("app"),top=app.firstElementChild,a=document.activeElement;
  if(!state.loading&&state.symbol&&_stSym===state.symbol&&top&&top.id==="stTop"&&a&&a.id==="tin"&&top.contains(a)){
    // 검색칸에 쓰는 중에 자료가 도착하면 그 칸은 그대로 두고 아래만 바꿈(초점·조합 중인 한글·추천 목록이 끊기지 않게)
    const t=document.createElement("template");t.innerHTML=h;t.content.firstElementChild.remove();while(top.nextSibling)top.nextSibling.remove();app.append(t.content);
  }else{app.innerHTML=h;bindSearch()}
  _stSym=state.symbol;
}
// 뒤늦게 온 자료로 다시 그릴 때, 이용자가 손댄 입력칸의 글과 초점·커서를 이어 줌.
// 손대지 않은 칸은 새 값으로 바뀜(다른 기기에서 바뀐 수량이 옛 값으로 되돌아가지 않게).
// 한글을 조합하는 중에는 칸을 바꾸면 글자가 두 번 들어가므로, 조합이 끝나거나 잠시 멈춘 뒤에 그림
const isTick=e=>e.type==="checkbox"||e.type==="radio";
const valNow=e=>isTick(e)?e.checked:e.value; // 지금 값
const valDrawn=e=>isTick(e)?e.defaultChecked:e.tagName==="SELECT"?(([...e.options].find(o=>o.defaultSelected)||e.options[0]||{}).value||""):e.defaultValue; // 처음 그릴 때의 값
let _ime=null,_imeT=0;const _imeQ=new Map();
["compositionstart","compositionupdate","compositionend"].forEach(n=>addEventListener(n,e=>{_ime=n==="compositionend"?null:e.target;if(_imeQ.size)imeWait()},true));
function imeWait(){clearTimeout(_imeT);_imeT=setTimeout(()=>{const q=[..._imeQ];_imeQ.clear();q.forEach(([id,draw])=>keepTyping(id,draw,true))},_ime?900:0)}
const twins=(f,box)=>{const k=e=>e.getAttribute("onclick")+JSON.stringify(e.dataset),w=k(f);return [...box.querySelectorAll("[onclick]")].filter(e=>k(e)===w)}; // f와 같은 일을 하는 단추들(다시 그려 없어진 단추를 찾을 때)
function keepTyping(id,draw,now){
  const box=()=>document.getElementById(id),key=e=>e.id||e.getAttribute("oninput")||e.getAttribute("onchange")||"";
  const all=()=>{const b=box();return b?[...b.querySelectorAll("input,select,textarea")].filter(e=>key(e)&&e.type!=="file"):[]};
  let a=document.activeElement;
  if(_ime&&box()&&box().contains(_ime)&&!(_ime.id==="tin"&&state.view==="stock")){ // 종목 화면의 검색칸은 renderStock이 그대로 둠
    if(!now){_imeQ.set(id,draw);imeWait();return}
    a=_ime;_ime=null;a.blur(); // 조합하던 글자를 확정
  }
  const was=all().map(e=>[e,valDrawn(e),valNow(e),e===a?[e.selectionStart,e.selectionEnd]:0]);
  const btn=a&&box()&&box().contains(a)&&a.getAttribute("onclick")?twins(a,box()).indexOf(a):-1; // 단추에 있던 초점은 새로 그린 같은 단추로
  draw();
  const next=new Map(all().map(e=>[key(e),e]));
  was.forEach(([old,drawn,mine,at])=>{
    const e=next.get(key(old));if(!e||e===old)return;
    // 칠 때마다 값을 저장하는 칸(oninput)은 다시 그린 값이 맞음. 나머지는 이용자가 친 글을 남김
    if(mine!==drawn&&(valNow(e)===drawn||!old.oninput)){if(isTick(e))e.checked=mine;else e.value=mine;if(e.tagName==="SELECT"&&e.onchange)e.onchange()}
    if(at){e.focus({preventScroll:true});try{e.setSelectionRange(at[0],at[1])}catch(x){}}
  });
  if(btn>=0&&!a.isConnected&&document.activeElement===document.body){const l=twins(a,box()),e=l[btn]||l[0];if(e)e.focus({preventScroll:true})}
}

// ═══ 뷰: 시장 ═══
function renderMarket(){document.getElementById("app").innerHTML=`<h1>⟦시장¦Market⟧</h1><p class="lede">⟦주요 지수를 한눈에 보여드려요.¦Major indexes at a glance.⟧</p><button class="btn" id="mBtn" onclick="loadMarket()">⟦지수 불러오기¦Load indexes⟧</button><div id="mBody" style="margin-top:16px"></div>`}
window.loadMarket=async()=>{const b=document.getElementById("mBtn"),body=document.getElementById("mBody");b.disabled=true;b.textContent="⟦불러오는 중···¦Loading···⟧";try{const d=cGet("indices")||await finApi("indices");cSet("indices",d);body.innerHTML=`<div class="card"><div style="display:flex;flex-wrap:wrap">${d.indices.map(it=>{const cc=chgCol(it.changePercent);return `<div style="flex:1 1 180px;padding:16px 20px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-width:160px"><div style="font-size:12.5px;color:var(--faint)">${esc(it.name)} <span style="font-size:10.5px">(${it.symbol})</span></div><div style="font-size:19px;font-weight:700;margin-top:4px;font-family:Inter">${it.price!=null?"$"+fmtP(it.price):"—"}</div><div style="font-size:13px;font-weight:700;color:${cc};font-family:Inter">${chgTxt(it.changePercent)}</div></div>`}).join("")}</div></div><p style="font-size:11.5px;color:var(--faint);margin-top:12px">⟦지수는 대표 ETF(SPY·QQQ·DIA·IWM) 시세로 표시됩니다 (Finnhub).¦Indexes are shown with quotes for representative ETFs (SPY·QQQ·DIA·IWM) (Finnhub).⟧</p>`;b.style.display="none"}catch(e){body.innerHTML=`<div class="err">${esc(e.message)}</div>`;b.disabled=false;b.textContent="⟦다시 시도¦Try again⟧"}};

// ═══ 뷰: 관심종목 ═══
// 백업·복원 화면 (규칙은 아래 '사용자 데이터' 부분)
function udLine(d){var n=udCount(d);return [["⟦관심종목¦Watchlist⟧",n.watchlist],["⟦보유 종목¦Holdings⟧",n.portfolio],["⟦가격 알림¦Price alerts⟧",n.alerts],["⟦일정¦Events⟧",n.mycal+n.econRemind],["⟦메모¦Memos⟧",n.memos]].map(function(x){return x[0]+" "+x[1]}).join(" · ")+" · ⟦모의투자¦Paper trading⟧ "+(n.paper?"⟦있음¦yes⟧":"⟦없음¦none⟧")}
function backupCode(){return "AIRON1:"+btoa(unescape(encodeURIComponent(JSON.stringify(udCollect()))))}
window.quickBackup=()=>{try{const code=backupCode(),ask=()=>window.prompt("⟦아래 코드를 복사해 보관하세요¦Copy and save the code below⟧",code);if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(()=>toast("⟦백업 코드가 복사됐어요¦Backup code copied⟧"),ask);else ask()}catch(e){toast("⟦백업 실패¦Backup failed⟧")}};
window.fileBackup=()=>{try{const a=document.createElement("a"),d=new Date(),u=URL.createObjectURL(new Blob([JSON.stringify(udCollect())],{type:"application/json"}));a.href=u;a.download="astroiron-backup-"+d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0")+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast("⟦백업 파일을 저장했어요¦Backup file saved⟧")}catch(e){toast("⟦백업 실패¦Backup failed⟧")}};
window.toggleRestore=()=>{const el=document.getElementById("bkRestore"),b=document.getElementById("bkOpen");if(!el)return;const on=el.hidden;el.hidden=!on;if(b)b.setAttribute("aria-expanded",String(on))};
window.openBackup=()=>{const go=()=>{const el=document.getElementById("bkPanel");if(el)el.scrollIntoView({behavior:"instant",block:"center"});return !!el};if(!go()){switchView("my");setTimeout(go,150)}};
window.readBackupFile=(inp)=>{const f=inp.files&&inp.files[0];if(!f)return;if(f.size>3e6){toast("⟦파일이 너무 커요¦File is too large⟧");return}const r=new FileReader();r.onload=()=>{document.getElementById("bkIn").value=String(r.result||"");previewBackup()};r.onerror=()=>toast("⟦파일을 읽지 못했어요¦Couldn't read the file⟧");r.readAsText(f);inp.value=""};
const BK_ERR={empty:"⟦백업 파일을 고르거나 코드를 붙여넣어 주세요¦Choose a backup file or paste your code⟧",bad:"⟦읽을 수 없는 백업이에요. 지금 데이터는 그대로예요¦This backup can't be read. Your data is unchanged⟧",none:"⟦비어 있는 백업이에요. 지금 데이터는 그대로예요¦This backup is empty. Your data is unchanged⟧"};
window.previewBackup=()=>{
  const ta=document.getElementById("bkIn"),box=document.getElementById("bkPrev");if(!ta||!box)return;const r=udParse(ta.value);
  if(r.err){box.innerHTML='<p class="bk-err">'+BK_ERR[r.err]+"</p>";return}
  box.innerHTML='<div class="bk-prev"><p><b>⟦백업 내용¦In this backup⟧</b>'+(r.data.at?" · "+new Date(r.data.at).toLocaleString("⟦ko-KR¦en-US⟧",{dateStyle:"medium",timeStyle:"short"}):"")+"<br>"+udLine(r.data)+(r.drop?"<br>⟦잘못된 항목 ¦Invalid items skipped: ⟧"+r.drop+"⟦개는 뺍니다¦⟧":"")+"</p><p><b>⟦지금 이 기기¦On this device now⟧</b><br>"+udLine(udCollect())+'</p><div class="bk-row"><button type="button" class="btn-sm" onclick="importBackup(\'merge\')">⟦합치기(권장)¦Merge (recommended)⟧</button><button type="button" class="btn-g bk-b" onclick="importBackup(\'replace\')">⟦백업으로 바꾸기¦Replace with backup⟧</button></div><small>⟦합치기: 없는 것만 더하고, 겹치는 종목은 지금 값을 유지해요. 모의투자는 이 기기에 기록이 없을 때만 가져와요.¦Merge adds what is missing and keeps current values for duplicates. Paper trading is brought in only if this device has none.⟧</small></div>';
};
window.importBackup=(mode)=>{
  const ta=document.getElementById("bkIn");if(!ta)return;const r=udParse(ta.value);if(r.err){toast(BK_ERR[r.err]);return}
  if(mode==="replace"&&!window.confirm("⟦지금 이 기기의 목록을 백업 내용으로 바꿀까요? 로그인했다면 계정에 저장된 목록도 바뀌어요. 복원한 뒤 되돌릴 수 있어요.¦Replace the lists on this device with the backup? If you're signed in, your account changes too. You can undo this afterwards.⟧"))return;
  const cur=udCollect();
  if(!setListLocal("udUndo",cur))return;
  if(!udWrite(udRestore(cur,r.data,mode==="replace"?"replace":"merge"))){udWrite(cur);localStorage.removeItem("udUndo");render();toast("⟦저장 공간이 모자라 복원하지 못했어요. 지금 데이터는 그대로예요¦Not enough storage to restore. Your data is unchanged⟧");return}
  cloudPushDebounced();toast("⟦복원했어요¦Restored⟧");render();
};
window.undoRestore=()=>{let u=null;try{u=JSON.parse(localStorage.getItem("udUndo")||"null")}catch(e){}if(!u)return;if(udWrite(u)){localStorage.removeItem("udUndo");cloudPushDebounced();toast("⟦복원 전으로 되돌렸어요¦Restore undone⟧");render()}};
function backupPanel(){
  let u=null;try{u=JSON.parse(localStorage.getItem("udUndo")||"null");if(u&&Date.now()-u.at>7*86400e3){localStorage.removeItem("udUndo");u=null}}catch(e){}
  return `<section class="card bk" id="bkPanel"><h2>⟦데이터 백업 · 복원¦Data backup · restore⟧</h2>
    <p>⟦지금 이 기기¦On this device⟧: ${udLine(udCollect())}</p>
    ${u?'<p class="bk-undo">⟦방금 복원한 내용을 되돌릴 수 있어요 (7일 동안).¦You can undo the last restore for 7 days.⟧ <button type="button" class="btn-g bk-b" onclick="undoRestore()">⟦되돌리기¦Undo⟧</button></p>':""}
    <div class="bk-row"><button type="button" class="btn-sm" onclick="fileBackup()">⟦파일로 저장¦Save as file⟧</button><button type="button" class="btn-g bk-b" onclick="quickBackup()">⟦코드 복사¦Copy code⟧</button><button type="button" class="btn-g bk-b" id="bkOpen" aria-expanded="false" aria-controls="bkRestore" onclick="toggleRestore()">⟦복원하기¦Restore⟧</button></div>
    <small>⟦백업에는 보유 수량과 평단이 들어 있으니 다른 사람에게 보내지 마세요.¦Backups include your share counts and average costs, so don't share them.⟧</small>
    <div id="bkRestore" hidden><label class="btn-g bk-b bk-file">⟦백업 파일 고르기¦Choose backup file⟧<input type="file" accept=".json,.txt,application/json,text/plain" onchange="readBackupFile(this)"></label><textarea id="bkIn" aria-label="⟦백업 코드¦Backup code⟧" placeholder="⟦또는 백업 코드 붙여넣기 (AIRON1:...)¦or paste backup code (AIRON1:...)⟧"></textarea><button type="button" class="btn-sm" onclick="previewBackup()">⟦내용 확인¦Check contents⟧</button><div id="bkPrev" aria-live="polite"></div></div>
  </section>`;
}
// 그룹(g)과 순서는 관심종목 항목에 함께 저장 → 로그인하면 기기 사이에도 이어짐
function wlGroups(w){const o=[];w.forEach(x=>{if(x.g&&!o.includes(x.g))o.push(x.g)});return o}
function wlGroup(w){const g=window._wlG||"";return g&&wlGroups(w).includes(g)?g:""}
const wlOpts=w=>wlGroups(w).map(x=>`<option value="${esc(x)}">`).join(""); // 그룹 이름 추천 목록
const wlChips=(w,g)=>{const gs=wlGroups(w);return gs.length?`<div class="wl-g" role="group" aria-label="⟦그룹¦Groups⟧">${["",...gs].map(x=>`<button type="button" class="chip ${x===g?"on":""}" aria-pressed="${x===g}" data-g="${esc(x)}" onclick="wlPick(this.dataset.g)">${x?esc(x):"⟦전체¦All⟧"} ${x?w.filter(y=>y.g===x).length:w.length}</button>`).join("")}</div>`:""};
function wlNext(t){ // 가장 가까운 실적·배당락일(일정 자료를 받은 뒤에만 표시)
  const it=(window._wlEv||{})[t];if(!it)return "";const today=new Date().toLocaleDateString("sv",{timeZone:"America/New_York"}),o=[];
  const dd=d=>{const n=Math.round((Date.parse(d)-Date.parse(today))/864e5);return n===0?"⟦오늘¦today⟧":"D-"+n};
  if(it.earn&&it.earn.d>=today)o.push("⟦실적¦Earnings⟧ "+dd(it.earn.d)+(it.earn.est?" ⟦(추정)¦(est.)⟧":""));
  if(it.div&&it.div>=today)o.push("⟦배당락¦Ex-div⟧ "+dd(it.div)+" ⟦(추정)¦(est.)⟧");
  return o.map(x=>"<span>"+x+"</span>").join("");
}
function renderWatchlist(){
  const w=getList("watchlist"),g=wlGroup(w),ed=!!window._wlEdit&&w.length>0;
  const base=g?w.filter(x=>x.g===g):w,wo=ed?base:sortWatch(base);
  const row=(x,i)=>{const t=x.ticker,nm=esc(showName(t,x.name)),memo=getList("discuss_"+t).length;
    return ed?`<li class="wl-r ed" draggable="true" data-t="${esc(t)}"><span class="wl-h" aria-hidden="true">⠿</span><span class="wl-n"><b>${esc(t)}</b><small>${nm}</small></span>
      <input class="wl-gi" list="wlGs" maxlength="12" value="${esc(x.g||"")}" placeholder="⟦그룹¦Group⟧" aria-label="${nm} ⟦그룹¦group⟧" onchange="this.value=wlSetGroup('${t}',this.value)">
      <button type="button" class="wl-b" onclick="wlMove('${t}',-1)" ${i?"":"disabled"} aria-label="${nm} ⟦위로¦move up⟧">↑</button><button type="button" class="wl-b" onclick="wlMove('${t}',1)" ${i<wo.length-1?"":"disabled"} aria-label="${nm} ⟦아래로¦move down⟧">↓</button>
      <button type="button" class="wl-b" onclick="toggleWatch('${t}','${jsq(x.name)}')" aria-label="${nm} ⟦제거¦remove⟧">✕</button></li>`
    :`<li class="wl-r"><button type="button" class="wl-go" onclick="loadStock('${t}')">${window.aiLogo?'<span aria-hidden="true">'+aiLogo(t,34)+'</span>':""}<span class="wl-n"><b>${nm}</b><small>${esc(t)}${x.g&&!g?" · "+esc(x.g):""}${memo?" · ⟦메모¦Memo⟧ "+memo:""}</small><em id="wev_${t}">${wlNext(t)}</em></span><span id="wq_${t}"></span><span class="wl-xr" id="wx_${t}"></span></button><button type="button" class="wl-s" onclick="toggleWatch('${t}','${jsq(x.name)}')" aria-label="${nm} ⟦관심종목에서 빼기¦remove from watchlist⟧">★</button></li>`};
  document.getElementById("app").innerHTML=myTabs("watchlist")+`<div class="wl-top"><h1 style="margin:0">⟦관심종목¦Watchlist⟧</h1>${w.length?`<div><button class="btn-sm" onclick="wlEdit()" aria-pressed="${ed}">${ed?"⟦완료¦Done⟧":"⟦편집¦Edit⟧"}</button> ${ed?"":'<button class="btn-sm" id="wR" onclick="refreshWatchAll()">⟦새로고침¦Refresh⟧</button>'}</div>`:""}</div><p class="lede">${ed?"⟦끌거나 화살표로 순서를 바꾸고, 그룹 이름을 적어 나눠 보세요.¦Drag or use the arrows to reorder. Type a group name to organize your list.⟧":"⟦☆로 추가한 종목이 모여요.¦Stocks added with ☆ appear here.⟧"} <span id="wAt" class="sd-at">${w.length&&!ed?watchAt():""}</span></p>
  ${storeNote()}
  ${w.length&&!ed?watchBriefCardHtml():""}
  ${w.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:34px 20px;text-align:center"><div style="font-size:14px;color:var(--sub);margin-bottom:6px">⟦아직 관심종목이 없어요.¦No stocks on your watchlist yet.⟧</div><div style="font-size:12px;color:var(--sub);margin-bottom:14px">⟦인기 종목으로 시작해 보세요¦Start with popular stocks⟧</div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">'+["AAPL","NVDA","TSLA","MSFT","AMZN","META","AMD","GOOGL"].map(t=>`<button class="tk" onclick="loadStock(\'${t}\')"><b>${t}</b></button>`).join("")+'</div></div>':`<div id="wlGc">${wlChips(w,g)}</div>${base.length>1&&!ed?watchSortBar():""}<ul class="card wll" id="wlList">${wo.map(row).join("")}</ul><datalist id="wlGs">${wlOpts(w)}</datalist>`}`;
  document.getElementById("app").insertAdjacentHTML("beforeend",backupPanel());
  if(ed)wlDrag();else if(w.length){try{hydrateWatch()}catch(e){}wlEvents()}
}
window.wlPick=g=>{window._wlG=g;renderWatchlist()};
window.wlEdit=()=>{window._wlEdit=!window._wlEdit;if(window._wlEdit){try{localStorage.setItem("wlSort","manual")}catch(e){}}renderWatchlist()};
window.wlSetGroup=(t,v)=>{const g=String(v||"").replace(/[<>"'`\\]/g,"").trim().slice(0,12);setList("watchlist",getList("watchlist").map(x=>{if(x.ticker!==t)return x;const y={...x};if(g)y.g=g;else delete y.g;return y}));if(window._wlEdit)wlGroupsUp();else renderWatchlist();return g};
// 편집 중에는 줄을 다시 그리지 않고 묶음 단추의 수와 추천 목록만 고침 → 다음 칸으로 옮긴 초점과 누르던 단추가 그대로. 보던 묶음은 비어도 편집을 끝낼 때까지 남김
function wlGroupsUp(){
  const w=getList("watchlist"),c=document.getElementById("wlGc"),o=document.getElementById("wlGs"),n=document.createElement("div");if(!c||!o)return;
  o.innerHTML=wlOpts(w);n.innerHTML=wlChips(w,"");
  const was=new Map([...c.querySelectorAll("[data-g]")].map(b=>[b.dataset.g,b]));if(!was.size){c.innerHTML=n.innerHTML;return}
  n.querySelectorAll("[data-g]").forEach(b=>{const x=was.get(b.dataset.g);if(x){x.textContent=b.textContent;was.delete(b.dataset.g)}else c.firstElementChild.append(b)});
  was.forEach((x,g)=>{if(!g)return;if(x.classList.contains("on"))x.textContent=g+" 0";else x.remove()});
  if(c.querySelectorAll("[data-g]").length<2)c.innerHTML="";
}
// 보이는 목록(그룹) 안에서의 자리바꿈을 전체 순서에 반영
function wlPlace(t,before){const w=getList("watchlist"),it=w.find(x=>x.ticker===t);if(!it||t===before)return;const r=w.filter(x=>x!==it),i=before==null?r.length:r.findIndex(x=>x.ticker===before);if(i<0)return;r.splice(i,0,it);setList("watchlist",r);renderWatchlist()}
window.wlMove=(t,d)=>{const w=getList("watchlist"),g=wlGroup(w),v=(g?w.filter(x=>x.g===g):w).map(x=>x.ticker),i=v.indexOf(t),j=i+d;if(i<0||j<0||j>=v.length)return;
  if(d<0)wlPlace(t,v[j]);else wlPlace(v[j],t);
  const b=document.querySelectorAll('#wlList [data-t="'+t+'"] .wl-b')[d<0?0:1];if(b)(b.disabled?b.parentNode.querySelector(".wl-b:not([disabled])"):b).focus()};
function wlDrag(){const ul=document.getElementById("wlList");if(!ul)return;let cur=null;const clr=()=>ul.querySelectorAll(".over").forEach(x=>x.classList.remove("over"));
  ul.addEventListener("dragstart",e=>{const li=e.target.closest&&e.target.closest("li");if(!li||e.target.tagName==="INPUT")return;cur=li.dataset.t;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",cur)});
  ul.addEventListener("dragover",e=>{if(!cur)return;e.preventDefault();clr();const li=e.target.closest("li");if(li)li.classList.add("over")});
  ul.addEventListener("dragend",()=>{cur=null;clr()});
  ul.addEventListener("drop",e=>{if(!cur)return;e.preventDefault();const li=e.target.closest("li");if(!li)return;const ts=[...ul.children].map(x=>x.dataset.t),a=ts.indexOf(cur),b=ts.indexOf(li.dataset.t);const t=cur;cur=null;if(a===b)return clr();if(a>b)wlPlace(t,ts[b]);else{const w=getList("watchlist").map(x=>x.ticker),n=w.slice(w.indexOf(ts[b])+1).find(x=>x!==t);wlPlace(t,n==null?null:n)}});
}
// watch_events 응답 → {티커:{earn:{d,est},div}}
function wlEvMap(items){const o={};items.forEach(it=>{o[it.s]={earn:it.ne?{d:it.ne.day,est:!!it.ne.est}:null,div:it.nd?it.nd.day:null}});return o}
async function wlEvents(){
  const w=getList("watchlist").map(x=>x.ticker);if(!w.length)return;const k="wev_"+w.slice().sort().join(",");let d=cGet(k);
  if(!d){try{d=await finApi("watch_events",{symbols:w.join(",")});if((d.items||[]).length&&!d.failed)cSet(k,d)}catch(e){return}}
  window._wlEv=wlEvMap(d.items||[]);if(state.view!=="watchlist"||window._wlEdit)return;
  w.forEach(t=>{const el=document.getElementById("wev_"+t);if(el)el.innerHTML=wlNext(t)});
}
window.refreshWatch=async()=>{const b=document.getElementById("wR");b.disabled=true;b.textContent="⟦불러오는 중···¦Loading···⟧";for(const x of getList("watchlist")){try{const q=await finApi("quote",{symbol:x.ticker});const el=document.getElementById("wq_"+x.ticker);if(el){el.innerHTML=`<span style="text-align:right;display:inline-block"><span style="font-size:14px;font-weight:700;font-family:Inter">$${fmtP(q.price)}</span><br/><span style="font-size:12px;font-weight:700;color:${chgCol(q.changePercent)};font-family:Inter">${chgTxt(q.changePercent)}</span></span>`}}catch{}}b.disabled=false;b.textContent="⟦현재가 새로고침¦Refresh current price⟧"};

// ═══ 관심종목 정렬 ═══
function getWatchSort(){try{return localStorage.getItem("wlSort")||"manual"}catch(e){return "manual"}}
window.setWatchSort=function(m){try{localStorage.setItem("wlSort",m)}catch(e){}window._wlSortSig=null;renderWatchlist()};
function sortWatch(list){const m=getWatchSort();const q=window._wq||{};
  if(m==="name")return list.slice().sort((a,b)=>a.ticker.localeCompare(b.ticker));
  if(m==="chgDesc"||m==="chgAsc"){const val=t=>{const qq=q[t]||cGet("hq_"+t);return qq&&qq.changePercent!=null?qq.changePercent:null};
    return list.slice().sort((a,b)=>{const va=val(a.ticker),vb=val(b.ticker);if(va==null&&vb==null)return 0;if(va==null)return 1;if(vb==null)return -1;return m==="chgDesc"?vb-va:va-vb})}
  return list}
function watchSortBar(){const m=getWatchSort();const opt=[["manual","⟦기본¦Default⟧"],["chgDesc","⟦상승순¦Top gainers⟧"],["chgAsc","⟦하락순¦Top losers⟧"],["name","⟦이름순¦Name⟧"]];
  return '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px" role="group" aria-label="⟦관심종목 정렬¦Sort watchlist⟧">'+opt.map(o=>'<button class="tk" onclick="setWatchSort(\''+o[0]+'\')" aria-pressed="'+(m===o[0])+'" style="font-size:11.5px'+(m===o[0]?';background:var(--fill);color:#fff;border-color:var(--fill)':'')+'">'+o[1]+'</button>').join("")+'</div>'}
const watchAt=()=>pxAtAll(getList("watchlist").map(x=>(window._wq||{})[x.ticker])).txt;
function paintWatchCell(t,q){const wa=document.getElementById("wAt");if(wa&&!window._wlEdit)wa.textContent=watchAt();const el=document.getElementById("wq_"+t),xr=document.getElementById("wx_"+t);if(xr)xr.innerHTML=extMini(t,q);if(el&&!(q&&q.price!=null)){if(!el.innerHTML)el.innerHTML='<span style="color:var(--faint)">—</span>'}else if(el){el.innerHTML='<span style="text-align:right;display:inline-block"><span style="font-size:14px;font-weight:700;font-family:Inter">$'+fmtP(q.price)+'</span><br/><span style="font-size:12px;font-weight:700;color:'+chgCol(q.changePercent)+';font-family:Inter">'+chgTxt(q.changePercent)+'</span>'+(pxOlder(q)?'<br/><span style="font-size:11px;color:var(--faint)">'+pxOlder(q)+'</span>':"")+'</span>'}}
async function hydrateWatch(){const w=getList("watchlist");if(!w.length)return;window._wq=window._wq||{};let fetched=false;
  await Promise.all(w.map(async(x)=>{const o=window._wq[x.ticker];let q=o&&!pxOld(o.g||0)?o:null;if(!q)try{q=await quoteOf(x.ticker);fetched=true}catch(e){q=o}if(q)window._wq[x.ticker]=q;paintWatchCell(x.ticker,q)}));
  watchExt().then(ok=>{if(ok)w.forEach(x=>paintWatchCell(x.ticker,window._wq[x.ticker]))});
  const m=getWatchSort();const sig=w.map(x=>x.ticker).join(",")+"|"+m;
  if((m==="chgDesc"||m==="chgAsc")&&fetched&&window._wlSortSig!==sig){window._wlSortSig=sig;renderWatchlist();return}
  loadWatchBrief()}

// ═══ 아침 브리핑 입력 수집 (밤사이 시세 + 이유 뉴스 + 오늘 일정) — 홈·관심종목 공용 ═══
async function gatherBriefInputs(){
  const w=getList("watchlist").slice(0,12);
  const holdings=[];
  await Promise.all(w.map(async(x)=>{try{const q=await quoteOf(x.ticker);if(q&&q.price!=null)holdings.push({ticker:x.ticker,price:+(+q.price).toFixed(2),changePct:q.changePercent!=null?+(+q.changePercent).toFixed(2):null})}catch(e){}}));
  // 변동 큰 종목의 뉴스로 '⟦이유¦Reason⟧' ⟦보강¦add⟧
  let news=[];
  try{
    const movers=holdings.filter(h=>h.changePct!=null).sort((a,b)=>Math.abs(b.changePct)-Math.abs(a.changePct)).slice(0,3).map(h=>h.ticker);
    if(movers.length){const ck="brief_news_"+movers.slice().sort().join(",");let nd=cGet(ck);if(!nd){nd=await finApi("watch_news",{query:movers.join(",")});if(!nd.failed)cSet(ck,nd)}
      news=((nd&&nd.news)||[]).slice(0,6).map(n=>({t:String(n.title||n.headline||"").slice(0,90),tk:n.related||n.ticker||n.symbol||""})).filter(n=>n.t);}
  }catch(e){}
  // 오늘 일정 (경제지표 + 관심종목 실적 + 내 일정)
  let agenda=[];
  try{
    const todayStr=new Date().toLocaleDateString("sv"); // 보는 사람의 날짜(UTC로 구하면 한국 아침 9시 전에는 어제가 됨)
    (typeof ECON_EVENTS!=="undefined"?ECON_EVENTS:[]).forEach(e=>{if(e&&e.d===todayStr)agenda.push(e.t)});
    mktDays(todayStr,todayStr).forEach(x=>agenda.push(x.t));
    const em=window._earnCal||{};(em[todayStr]||[]).forEach(tk=>agenda.push(tk+" ⟦실적 발표¦earnings⟧"));
    getList("mycal").forEach(e=>{if(e&&e.d===todayStr&&e.title)agenda.push(e.title)});
  }catch(e){}
  return {holdings, news, agenda:agenda.slice(0,6), count:holdings.length};
}

// ═══ 홈 아침 브리핑 히어로 카드 (리텐션 · "⟦매일 와야 하는 이유¦Why check every day⟧") ═══
function mbGreeting(){
  const d=new Date();const h=d.getHours();const wd=["⟦일¦Sun⟧","⟦월¦Mon⟧","⟦화¦Tue⟧","⟦수¦Wed⟧","⟦목¦Thu⟧","⟦금¦Fri⟧","⟦토¦Sat⟧"][d.getDay()];
  const date=⟦(d.getMonth()+1)+"월 "+d.getDate()+"일 ("+wd+")"¦wd+", "+d.toLocaleDateString("en-US",{month:"short",day:"numeric"})⟧;
  let g;
  if(h<6)g="⟦밤사이 시장 정리¦Overnight market recap⟧";
  else if(h<11)g="⟦좋은 아침이에요¦Good morning⟧";
  else if(h<18)g="⟦오늘의 시장 브리핑¦Today’s market briefing⟧";
  else g="⟦장 마감 브리핑¦Market close briefing⟧";
  return {g,date};
}
function mbPushCta(){
  try{
    if(typeof FCM_VAPID_KEY==="undefined"||!FCM_VAPID_KEY)return "";
    if(typeof fbEnabled==="function"&&!fbEnabled())return "";
    if(window.Notification&&(Notification.permission==="granted"||Notification.permission==="denied"))return "";
    return '<button class="btn-g" onclick="enablePush()" style="font-size:11px;color:var(--steel);font-weight:700">⟦매일 아침 알림 받기¦Get a daily morning alert⟧</button>';
  }catch(e){return ""}
}
function morningBriefCardHtml(){
  const w=getList("watchlist");const gr=mbGreeting();
  if(!w.length){
    return '<div class="card" style="margin-bottom:16px;border-left:3px solid var(--steel)"><div style="padding:16px 18px"><div style="font-size:14px;font-weight:800;margin-bottom:5px">'+gr.g+'</div><div style="font-size:13px;color:var(--sub);line-height:1.65;margin-bottom:12px">⟦관심종목을 추가하면 밤사이 움직임과 그 이유를 매일 아침 정리해 드립니다.¦Add stocks to your watchlist and we will recap overnight moves and the reasons behind them every morning.⟧</div><button class="btn-sm" onclick="switchView(\'watchlist\')">⟦관심종목 추가¦Add stocks⟧</button></div></div>';
  }
  return '<div class="card" id="mbCard" style="margin-bottom:16px;border-left:3px solid var(--steel)"><div style="padding:16px 18px">'+
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><span style="font-size:14px;font-weight:800">'+gr.g+'</span><span id="mbTone"></span><span style="font-size:11px;color:var(--faint);margin-left:auto">'+gr.date+'</span></div>'+
    '<div id="mbBody" style="font-size:13.5px;line-height:1.7"><span style="color:var(--faint)">⟦불러오는 중…¦Loading…⟧</span></div>'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:10px"><span id="mbProv" style="font-size:10px;color:var(--faint)"></span><span style="display:flex;gap:14px;align-items:center">'+mbPushCta()+'<button class="btn-g" onclick="loadMorningBrief(true)" style="font-size:11px;color:var(--steel)">⟦↻ 새로고침¦↻ Refresh⟧</button></span></div>'+
  '</div></div>';
}
function morningBriefHtml(b){
  const row=(label,val)=>'<div style="display:flex;gap:12px;margin-bottom:8px"><span style="flex:0 0 40px;color:var(--steel);font-size:11px;font-weight:700;padding-top:2px">'+label+'</span><div style="flex:1;min-width:0">'+esc(val)+'</div></div>';
  let h="";
  if(b.headline)h+=row("⟦밤사이¦Overnight⟧",b.headline);
  const why=b.why||b.mover;if(why)h+=row("⟦이유¦Reason⟧",why);
  const ag=b.agenda||b.watch;if(ag)h+=row("⟦오늘¦Today⟧",ag);
  h+='<div style="font-size:10px;color:var(--faint);margin-top:4px">⟦참고용¦For reference only⟧</div>';
  return h;
}
function paintMorningBrief(b){const el=document.getElementById("mbBody");const tn=document.getElementById("mbTone");const pv=document.getElementById("mbProv");if(tn)tn.innerHTML=wbToneBadge(b.tone);if(pv)pv.textContent="";if(el)el.innerHTML=morningBriefHtml(b)}
window.loadMorningBrief=async function(force){
  const card=document.getElementById("mbCard");const el=document.getElementById("mbBody");if(!card||!el)return;
  const w=getList("watchlist");if(!w.length)return;
  const sig="mbrief_"+w.map(x=>x.ticker).join(",")+"|"+new Date().toDateString();
  if(!force){const c=aiCache(sig,30);if(c){paintMorningBrief(c);return}}
  let inp;try{inp=await gatherBriefInputs()}catch(e){inp=null}
  if(!inp||!inp.holdings.length){card.style.display="none";return}
  let r;try{r=await aiApi("watch_brief",inp)}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.headline){el.innerHTML='<span style="font-size:12px;color:var(--faint)">⟦AI 브리핑을 지금 불러올 수 없어요. 아래에서 시세를 확인하세요.¦Could not load the AI briefing right now. Check quotes below.⟧</span>';const tn=document.getElementById("mbTone");if(tn)tn.innerHTML="";return}
  aiCacheSet(sig,r);paintMorningBrief(r);
};

// ═══ 오늘의 관심종목 브리핑 (NVIDIA 무료 AI) ═══
function watchBriefCardHtml(){
  return `<div class="card" id="watchBriefCard" style="margin-bottom:14px;border-left:3px solid var(--steel)"><div style="padding:14px 18px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span style="font-size:13px;font-weight:800">⟦관심종목 브리핑¦Watchlist briefing⟧</span><span id="wbTone"></span><span id="wbProv" style="font-size:10px;color:var(--faint);margin-left:auto"></span></div><div id="watchBrief" style="font-size:13px;line-height:1.7"><span style="color:var(--faint)">⟦불러오는 중…¦Loading…⟧</span></div></div></div>`;
}
function wbToneBadge(t){const m=({positive:["⟦긍정 흐름¦Bullish trend⟧","var(--up)"],negative:["⟦약세 흐름¦Bearish trend⟧","var(--down)"],neutral:["⟦혼조¦Mixed⟧","var(--steel)"]})[t];if(!m)return "";return '<span class="pill" style="font-size:10px;font-weight:700;background:color-mix(in srgb,'+m[1]+' 14%,transparent);color:'+m[1]+'">'+m[0]+'</span>'}
function watchBriefHtml(b){return morningBriefHtml(b)}
function paintWatchBrief(b){const el=document.getElementById("watchBrief");const tn=document.getElementById("wbTone");const pv=document.getElementById("wbProv");if(tn)tn.innerHTML=wbToneBadge(b.tone);if(pv)pv.textContent=b._provider?String(b._provider).toUpperCase():"";if(el)el.innerHTML=watchBriefHtml(b)}
async function fillWatchQuotes(){await Promise.all(getList("watchlist").map(async(x)=>{try{paintWatchCell(x.ticker,await quoteOf(x.ticker))}catch(e){}}))}
window.loadWatchBrief=async function(force){
  const w=getList("watchlist");const card=document.getElementById("watchBriefCard");const el=document.getElementById("watchBrief");if(!card||!el)return;
  const sig="wbrief_"+w.map(x=>x.ticker).join(",")+"|"+new Date().toDateString();
  fillWatchQuotes();
  if(!force){const c=aiCache(sig,30);if(c){paintWatchBrief(c);return}}
  let inp;try{inp=await gatherBriefInputs()}catch(e){inp=null}
  if(!inp||!inp.holdings.length){card.style.display="none";return}
  let r;try{r=await aiApi("watch_brief",inp)}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.headline){el.innerHTML='<span style="font-size:12px;color:var(--faint)">⟦AI 브리핑은 지금 불러올 수 없어요. 시세는 아래 목록에서 확인하세요.¦Could not load the AI briefing right now. Check quotes in the list below.⟧</span>';const tn=document.getElementById("wbTone");if(tn)tn.innerHTML="";return}
  aiCacheSet(sig,r);paintWatchBrief(r);
};
window.refreshWatchAll=async function(){
  const b=document.getElementById("wR");if(b){b.disabled=true;b.textContent="⟦불러오는 중···¦Loading···⟧"}
  window._wq=window._wq||{};
  await Promise.all(getList("watchlist").map(async(x)=>{try{const q=await finApi("quote",{symbol:x.ticker});cSet("hq_"+x.ticker,q);window._wq[x.ticker]=q;paintWatchCell(x.ticker,q)}catch(e){}}));
  window._wlSortSig=null;
  try{await loadWatchBrief(true)}catch(e){}
  if(b){b.disabled=false;b.textContent="⟦새로고침¦Refresh⟧"}
  const m=getWatchSort();if(m==="chgDesc"||m==="chgAsc")renderWatchlist();
};

⟦// ═══ 포트폴리오: 본체는 /js/portfolio-ko.js (탭을 열 때만 불러옴) ═══¦// ═══ 포트폴리오: 본체는 /js/portfolio-en.js (탭을 열 때만 불러옴) ═══⟧
let pQ={};
let _pfP=null;
function loadPortfolio(){if(typeof renderPortfolioReal==="function")return Promise.resolve();if(_pfP)return _pfP;_pfP=new Promise((ok,no)=>{const s=document.createElement("script");s.src="⟦/js/portfolio-ko.js?v=0¦/js/portfolio-en.js?v=0⟧";s.onload=()=>ok();s.onerror=()=>{_pfP=null;no(new Error("portfolio"))};document.head.appendChild(s)});return _pfP}
function renderPortfolio(){if(typeof renderPortfolioReal==="function")return renderPortfolioReal();const app=document.getElementById("app");app.innerHTML='<div style="padding:60px 0;text-align:center;color:var(--faint)">⟦불러오는 중…¦Loading…⟧</div>';loadPortfolio().then(()=>{if(state.view==="portfolio")window.renderPortfolio()}).catch(()=>{if(state.view==="portfolio")app.innerHTML='<div style="padding:60px 0;text-align:center;color:var(--faint)">⟦포트폴리오를 불러오지 못했어요. 새로고침해 주세요.¦Could not load the portfolio. Please refresh.⟧</div>'})}
// ═══ 뷰: 계산기 ═══
const calcIn=(id,name)=>`<label class="calcf"><span>${name}</span><input id="${id}" inputmode="decimal" autocomplete="off"/></label>`;
window.calcExample=(k)=>{const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v};if(k==="r"){set("r_buy",180);set("r_sell",200);set("r_qty",10);calcReturn()}else if(k==="c"){set("c_p",1000);set("c_r",8);set("c_y",10);calcCompound()}else if(k==="d"){set("d_inv",10000);set("d_y",4);calcDiv()}};
function renderCalc(){
  document.getElementById("app").innerHTML=`<h1>⟦투자 계산기¦Investment calculators⟧</h1><p class="lede">⟦수익률·복리·배당을 빠르게 계산해요. 처음이면 각 계산기의¦Quickly calculate returns, compound growth, and dividends. New here? Try the example in each calculator⟧ <b>⟦예시 채우기¦Load example⟧</b>⟦를 눌러보세요.¦below.⟧</p>
  <div class="card" style="margin-bottom:16px;padding:20px"><h2 style="margin-bottom:8px">⟦수익률 계산기¦Return calculator⟧</h2><div class="calchint"><b>⟦사용법¦How to use⟧</b> ⟦· 매수가, 현재가(또는 매도가), 수량을 입력하면 손익과 수익률을 계산해요.¦· Enter the purchase price, current price (or sale price), and share count to calculate profit/loss and return.⟧<br/><b>⟦예시¦Example⟧</b> ⟦· 매수¦· Buy at⟧ $⟦180, 현재¦180, current price⟧ $⟦200, 10주 →¦200, 10 shares →⟧ <b style="color:var(--up)">+$200 (+11.1%)</b></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${calcIn("r_buy","⟦매수가¦Purchase price⟧ ($)")}${calcIn("r_sell","⟦현재가·매도가¦Current or sale price⟧ ($)")}${calcIn("r_qty","⟦수량(주)¦Shares⟧")}</div>
    <div style="display:flex;gap:8px"><button class="btn-sm" onclick="calcReturn()">⟦계산¦Calculate⟧</button><button class="btn-g" onclick="calcExample('r')">⟦예시 채우기¦Load example⟧</button></div><div id="r_out" role="status" style="margin-top:12px"></div></div>
  <div class="card" style="margin-bottom:16px;padding:20px"><h2 style="margin-bottom:8px">⟦복리 계산기¦Compound growth calculator⟧</h2><div class="calchint"><b>⟦사용법¦How to use⟧</b> ⟦· 원금, 기대 연 수익률(%), 투자 기간(년)을 넣으면 복리로 불어난 미래 가치를 계산해요.¦· Enter your principal, expected annual return (%), and investment period (years) to calculate future value with compounding.⟧<br/><b>⟦예시¦Example⟧</b> ⟦· 원금¦·⟧ $⟦1,000, 연 8%, 10년 →¦1,000 principal, 8% annual return, 10 years →⟧ <b>⟦약¦About⟧ $2,159</b> ⟦(원금의 2.16배)¦(2.16x your principal)⟧</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${calcIn("c_p","⟦원금¦Principal⟧ ($)")}${calcIn("c_r","⟦연 수익률¦Annual return⟧ (%)")}${calcIn("c_y","⟦기간(년)¦Period (years)⟧")}</div>
    <div style="display:flex;gap:8px"><button class="btn-sm" onclick="calcCompound()">⟦계산¦Calculate⟧</button><button class="btn-g" onclick="calcExample('c')">⟦예시 채우기¦Load example⟧</button></div><div id="c_out" role="status" style="margin-top:12px"></div></div>
  <div class="card" style="padding:20px"><h2 style="margin-bottom:8px">⟦배당 수익 계산기¦Dividend income calculator⟧</h2><div class="calchint"><b>⟦사용법¦How to use⟧</b> ⟦· 투자금과 연 배당수익률(%)을 넣으면 연·분기·월 배당을 계산해요.¦· Enter your investment amount and annual dividend yield (%) to calculate annual · quarterly · monthly dividends.⟧<br/><b>⟦예시¦Example⟧</b> ⟦· 투자금¦·⟧ $⟦10,000, 배당수익률 4% →¦10,000 invested, 4% dividend yield →⟧ <b>⟦연 ¦⟧$⟦400¦400/year⟧</b> ⟦· 분기¦·⟧ $⟦100 · 월 약¦100/quarter · about⟧ $⟦33¦33/month⟧</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${calcIn("d_inv","⟦투자금¦Investment⟧ ($)")}${calcIn("d_y","⟦배당수익률¦Dividend yield⟧ (%)")}</div>
    <div style="display:flex;gap:8px"><button class="btn-sm" onclick="calcDiv()">⟦계산¦Calculate⟧</button><button class="btn-g" onclick="calcExample('d')">⟦예시 채우기¦Load example⟧</button></div><div id="d_out" role="status" style="margin-top:12px"></div></div>`;
}
const outBox=(html)=>`<div style="background:var(--soft);border-radius:10px;padding:14px 16px;font-size:14px;line-height:1.7">${html}</div>`;
window.calcReturn=()=>{const b=parseFloat(document.getElementById("r_buy").value),s=parseFloat(document.getElementById("r_sell").value),q=parseFloat(document.getElementById("r_qty").value)||1;if(!b||!s)return;const pnl=(s-b)*q,pct=(s-b)/b*100;const col=pnl>=0?"var(--up)":"var(--down)";document.getElementById("r_out").innerHTML=outBox(`⟦손익:¦Profit/loss:⟧ <b style="color:${col};font-family:Inter">${pnl>=0?"+":""}$${fmtP(pnl)}</b> ⟦· 수익률:¦· Return:⟧ <b style="color:${col};font-family:Inter">${pct>=0?"+":""}${fmt2(pct)}%</b>`)};
window.calcCompound=()=>{const p=parseFloat(document.getElementById("c_p").value),r=parseFloat(document.getElementById("c_r").value),y=parseFloat(document.getElementById("c_y").value);if(!p||!r||!y)return;const fv=p*Math.pow(1+r/100,y);const gain=fv-p;document.getElementById("c_out").innerHTML=outBox(`⟦¦After ⟧${y}⟦년 후:¦ years:⟧ <b style="font-family:Inter">$${fmt(fv,0)}</b> ⟦· 수익:¦· Gain:⟧ <b style="color:var(--up);font-family:Inter">+$${fmt(gain,0)}</b> ⟦(원금의 ¦(⟧${fmt(fv/p,2)}⟦배)¦x your principal)⟧`)};
window.calcDiv=()=>{const inv=parseFloat(document.getElementById("d_inv").value),y=parseFloat(document.getElementById("d_y").value);if(!inv||!y)return;const annual=inv*y/100;document.getElementById("d_out").innerHTML=outBox(`⟦연간 배당:¦Annual dividends:⟧ <b style="font-family:Inter">$${fmtP(annual)}</b> ⟦· 월 평균:¦· Monthly average:⟧ <b style="font-family:Inter">$${fmtP(annual/12)}</b> ⟦· 분기:¦· Quarterly:⟧ <b style="font-family:Inter">$${fmtP(annual/4)}</b>`)};

// 내비 실측 → sticky 헤더 위치 보정
// 메뉴 높이는 실제로 바뀔 때만 다시 잰다(화면을 그릴 때마다 재면 휴대폰에서 0.2초 넘게 멈춤)
let _navEl=null,_navRO=null,_navPx=0;
function _navPut(n){const h=n.offsetHeight;if(h!==_navPx){_navPx=h;document.documentElement.style.setProperty("--navh",h+"px")}}
function setNavH(){try{const n=document.querySelector("nav");if(!n)return;if(typeof ResizeObserver!=="function"){_navPut(n);return}if(n===_navEl)return;if(_navRO)_navRO.disconnect();_navEl=n;_navRO=new ResizeObserver(()=>_navPut(n));_navRO.observe(n)}catch{}}
window.addEventListener("resize",setNavH);
let _ptResizeT;window.addEventListener("resize",()=>{clearTimeout(_ptResizeT);_ptResizeT=setTimeout(paintParticles,300)});
// 탭을 오래 떠났다 돌아와도 앱이 계속 살아있게: 즉시 갱신 + 폴링 재가동
function resumeLive(){
  if(document.hidden)return;
  if(Date.now()-(window._bootT||0)<5000)return; // 첫 로드 직후 pageshow·focus로 또 불러오지 않게
  try{
    if(state.view==="home"){ if(!window._homePoll)startHomePoll(); pollHome(); }
    else if(state.view==="stock"){ if(!window._stockPoll)window._stockPoll=setInterval(liveStock,25000); liveStock(); }
    else if(state.view==="news"){ startNewsPoll(); }
    else if(state.view==="watchlist"&&!window._wlEdit)hydrateWatch();
  }catch(e){}
}
document.addEventListener("visibilitychange",resumeLive);
try{window.addEventListener("focus",resumeLive);window.addEventListener("pageshow",resumeLive);}catch(e){}

// ═══ AI 뉴스 센터 ═══
function newsSentBadge(sen){const m=({positive:["⟦긍정¦Bullish⟧","#16A34A","▲"],negative:["⟦부정¦Bearish⟧","#DC2626","▼"],neutral:["⟦중립¦Neutral⟧","#B45309","•"]})[sen]||["⟦중립¦Neutral⟧","#B45309","•"];return `<span class="pill" style="font-size:10px;font-weight:700;background:color-mix(in srgb,${m[1]} 15%,transparent);color:color-mix(in srgb,${m[1]} 60%,var(--ink))">${m[2]} ${m[0]}</span>`}
function newsImpactBadge(imp){const m=({high:["⟦영향 큼¦High impact⟧","#7C3AED"],medium:["⟦영향 보통¦Medium impact⟧","#2563EB"],low:["⟦영향 작음¦Low impact⟧","#64748B"]})[imp];if(!m)return "";return `<span class="pill" style="font-size:10px;font-weight:700;background:color-mix(in srgb,${m[1]} 14%,transparent);color:color-mix(in srgb,${m[1]} 60%,var(--ink))">${m[0]}</span>`}
function newsSentBanner(){const sN=window._newsSent;if(!sN)return "";const col=sN.sentiment==="positive"?"#16A34A":sN.sentiment==="negative"?"#DC2626":"#B45309";const kw=(sN.keywords||[]).slice(0,6).map(k=>`<span class="pill" style="font-size:10.5px;background:var(--soft);color:var(--sub);border:1px solid var(--line)">#${esc(k)}</span>`).join(" ");return `<div class="card" style="margin-bottom:14px;border-left:4px solid ${col}"><div style="padding:14px 18px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px"><span style="font-size:12px;font-weight:800;color:var(--steel)">⟦AI 감성 분석¦AI sentiment analysis⟧</span>${newsSentBadge(sN.sentiment)}${sN.score!=null?`<span style="font-size:11px;color:var(--faint)">⟦점수¦Score⟧ ${sN.score>0?"+":""}${sN.score}</span>`:""}${sN.provider?`<span style="font-size:10px;color:var(--faint)">· ${String(sN.provider).toUpperCase()}</span>`:""}</div><div style="font-size:13px;line-height:1.6">${esc(sN.overall||"")}</div>${kw?`<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${kw}</div>`:""}<div style="font-size:10px;color:var(--faint);margin-top:6px">⟦참고용 · 투자권유 아님¦For reference only · Not investment advice⟧</div></div></div>`}
function newsAiArea(it,idx){
  if(it._ai==="loading")return '<div class="skel" style="height:30px"></div>';
  if(it._ai&&it._ai.summary)return `<div style="font-size:12.5px;line-height:1.6;color:var(--sub);border-left:3px solid var(--steel);padding-left:10px">${esc(it._ai.summary)}</div>`;
  if(it._ai&&it._ai.err)return '<div style="font-size:11.5px;color:var(--faint)">⟦AI 요약을 사용할 수 없어요.¦AI summary is unavailable.⟧</div>';
  return `<button class="btn-g" onclick="event.stopPropagation();aiNews(${idx})">⟦AI 요약·분석¦AI summary · analysis⟧</button>`;
}
// 뉴스 이미지: 언론사 로고뿐인 그림은 쓰지 않고, 기사와 관련된 회사가 있으면 그 회사 로고를 보인다
const NW_LOGO=/finnhub\/logo\/|cloudinary\.com\/whirlpooldata\/|cnbc_\w*share\.|yahoo_finance_en/i;
const NW_CO=[["NVDA",/\bNvidia\b/i],["AAPL",/\bApple\b/],["MSFT",/\bMicrosoft\b/i],["GOOGL",/\b(Google|Alphabet)\b/],["AMZN",/\bAmazon\b(?! (rain|river|basin|forest|jungle))/],["META",/\bMeta\b(?!-)/],["TSLA",/\bTesla\b/],["INTC",/\bIntel\b/],["AMD",/\bAMD\b/],["AVGO",/\bBroadcom\b/i],["TSM",/\bTSMC\b/],["MU",/\bMicron\b/],["QCOM",/\bQualcomm\b/i],["PLTR",/\bPalantir\b/i],["NFLX",/\bNetflix\b/i],["DIS",/\bDisney\b/],["BA",/\bBoeing\b/],["NKE",/\bNike\b/],["PFE",/\bPfizer\b/i],["LLY",/\bEli Lilly\b/i],["MRNA",/\bModerna\b/],["JPM",/\bJP ?Morgan\b/i],["GS",/\bGoldman Sachs\b/i],["COIN",/\bCoinbase\b/i],["WMT",/\bWalmart\b/i],["COST",/\bCostco\b/i],["SBUX",/\bStarbucks\b/i],["CVX",/\bChevron\b/],["XOM",/\bExxon/],["ORCL",/\bOracle\b/],["CRM",/\bSalesforce\b/i],["UBER",/\bUber\b/],["ABNB",/\bAirbnb\b/i],["CMCSA",/\bComcast\b/i]];
function newsPhoto(it){const u=String(it&&it.image||"");return /^https?:/.test(u)&&!NW_LOGO.test(u)?u:""}
function newsCo(it){if(it&&it.related&&it.related[0])return it.related[0];let s="",at=1e9;for(const [k,r] of NW_CO){const m=r.exec(String(it&&it.title||""));if(m&&m.index<at){at=m.index;s=k}}return s}
function newsMark(it,px){const s=newsCo(it);return s&&window.aiLogo?aiLogo(s,px):""}
function newsCard(it,idx,big){
  const rel=(it.related||[]).map(t=>`<button class="tkchip" onclick="event.stopPropagation();loadStock('${esc(t)}')">${esc(t)}</button>`).join(" ");
  const meta=`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--faint);margin-top:7px"><span class="pill" style="font-size:10px;background:color-mix(in srgb,var(--steel) 12%,transparent);color:color-mix(in srgb,var(--steel) 80%,var(--ink))">${esc(it.category)}</span>${(it._sent||it.sentiment)?newsSentBadge(it._sent||it.sentiment):""}${it._impact?newsImpactBadge(it._impact):""}<span style="font-weight:600;color:var(--sub)">${esc(it.source||"")}</span><span>·</span><span>${relTime(it.datetime)}</span></div>`;
  const photo=newsPhoto(it);const mark=photo?"":newsMark(it,44);const thumb=photo?`<img src="${esc(photo)}" alt="" loading="lazy" decoding="async" onerror="this.style.display='none'" class="${big?"nthumb-big":"nthumb"}"/>`:mark;
  const titleHtml=(state.newsKo&&it._ko)?`<div style="font-size:${big?"16.5px":"14.5px"};font-weight:700;line-height:1.4">${esc(it._ko)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:3px;line-height:1.4" class="clamp3">${esc(it.title)}</div>`:`<div style="font-size:${big?"17px":"14.5px"};font-weight:700;line-height:1.4" class="${big?"":"clamp3"}">${esc(it.title)}</div>`;
  const inner=`${big&&photo?thumb:""}${titleHtml}${meta}`;
  const bodyHtml=big&&!mark?inner:`<div class="nrow"><div style="flex:1;min-width:0">${inner}</div>${thumb}</div>`;
  const foot=`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px;flex-wrap:wrap"><div style="display:flex;gap:6px;flex-wrap:wrap;min-width:0">${rel}</div><div style="display:flex;align-items:center;gap:12px;white-space:nowrap"><span style="font-size:11px;font-weight:800;color:var(--steel)">⟦AI 정리¦AI recap⟧</span><a href="${esc(it.url)}" target="_blank" rel="noreferrer" onclick="event.stopPropagation()" style="font-size:11px;color:var(--faint);display:inline-block;line-height:26px;min-width:26px">⟦원문 →¦Original →⟧</a></div></div>`;
  return `<div class="card ncard${big?" ncard-top":""}" role="link" tabindex="0" onkeydown="if(event.key==='Enter'&&event.target===this)openNewsReader(${idx})" onclick="openNewsReader(${idx})"><div class="ncard-in">${big?'<div style="font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--steel);margin-bottom:6px">TOP NEWS</div>':""}${bodyHtml}${foot}</div></div>`;
}
window.openNewsReader=async function(idx){
  const it=(window._news||[])[idx];if(!it)return;window._readerIdx=idx;try{trackEvent("news_read",{source:it.source||"",cat:it.category||""})}catch(e){}
  let ov=document.getElementById("newsReader");
  if(!ov){ov=document.createElement("div");ov.id="newsReader";ov.className="nrov";ov.addEventListener("click",e=>{if(e.target===ov)closeNewsReader()});document.body.appendChild(ov);
  }
  const koT=it._ko||"";
  ov.innerHTML='<div class="nrcard"><button class="nrx" onclick="closeNewsReader()" aria-label="⟦닫기¦Close⟧">✕</button>'+
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--faint);margin-bottom:8px;padding-right:28px"><span class="pill" style="font-size:10px;background:color-mix(in srgb,var(--steel) 12%,transparent);color:color-mix(in srgb,var(--steel) 80%,var(--ink))">'+esc(it.category||"⟦뉴스¦News⟧")+'</span>'+((it._sent||it.sentiment)?newsSentBadge(it._sent||it.sentiment):"")+'<span style="font-weight:600;color:var(--sub)">'+esc(it.source||"")+'</span><span>·</span><span>'+relTime(it.datetime)+'</span></div>'+
    '<h2 style="font-size:18px;line-height:1.4;margin:0 0 4px">'+esc(koT||it.title)+'</h2>'+
    (koT?'<div style="font-size:12px;color:var(--faint);line-height:1.45;margin-bottom:10px">'+esc(it.title)+'</div>':'<div style="height:6px"></div>')+
    ((it.related&&it.related.length)?'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">'+it.related.map(t=>'<button class="tk" style="font-size:11px" onclick="closeNewsReader();loadStock(\''+esc(t)+'\')">'+esc(t)+' ⟦분석 →¦Analysis →⟧</button>').join("")+'</div>':'')+
    '<div style="font-size:12px;font-weight:800;color:var(--steel);margin:6px 0 6px">⟦AI 정리¦AI recap⟧</div>'+
    '<div id="nrBody" style="font-size:13.5px;line-height:1.75;color:var(--ink)"><div class="skel" style="height:36px;margin-bottom:8px"></div><div class="skel" style="height:36px"></div></div>'+
    '<div style="font-size:10.5px;color:var(--faint);margin-top:10px;line-height:1.5">⟦AI가 제목을 바탕으로 배경·의미를 정리한 참고용 설명입니다(원문 전재 아님). 정확한 내용은 원문에서 확인하세요.¦AI provides a reference explanation of the background and significance based on the headline (not the full article). Check the original source for accurate information.⟧</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px"><a href="'+esc(it.url)+'" target="_blank" rel="noreferrer" class="btn" style="flex:1;text-align:center;text-decoration:none;padding:12px">⟦원문 보기 →¦View original →⟧</a><button class="btn-g" style="padding:12px 14px" onclick="shareNews('+idx+')" aria-label="⟦공유¦Share⟧">⟦공유¦Share⟧</button><button class="btn-g" style="padding:12px 16px" onclick="closeNewsReader()">⟦닫기¦Close⟧</button></div></div>';
  ov.classList.add("show");try{document.body.style.overflow="hidden"}catch(e){}
  if(it._exp){paintReaderBody(it._exp);return}
  try{const r=await aiApi("news_explain",{title:it.title,related:(it.related||[]).slice(0,4)});
    if(window._readerIdx!==idx)return;
    if(r&&!r.aiUnavailable&&(r.summary||(r.points&&r.points.length))){it._exp=r;paintReaderBody(r)}else paintReaderBody({err:true});
  }catch(e){paintReaderBody({err:true})}
};
window.shareNews=async function(idx){
  const it=(window._news||[])[idx];if(!it)return;
  const title=((it._ko||it.title)||"").trim();
  const url=location.origin+"⟦/#news¦/en/#news⟧";
  const txt=title+(it.source?(" · "+it.source):"")+" ⟦— ASTRO IRON 세계 뉴스¦— ASTRO IRON World News⟧";
  try{if(navigator.share){await navigator.share({title:"⟦ASTRO IRON 뉴스¦ASTRO IRON News⟧",text:txt,url});try{trackEvent("news_share",{source:it.source||""})}catch(_){}return}}catch(e){if(e&&e.name==="AbortError")return}
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt+" "+url);toast("⟦링크 복사됨¦Link copied⟧");try{trackEvent("news_share",{source:it.source||""})}catch(_){}return}}catch(e){}
  toast(url);
};
function paintReaderBody(r){const el=document.getElementById("nrBody");if(!el)return;
  if(r.err){el.innerHTML='<div style="color:var(--faint);font-size:12.5px">⟦지금은 AI 정리를 불러올 수 없어요. 아래 원문에서 확인해 주세요.¦AI recap is unavailable right now. Check the original article below.⟧</div>';return}
  let h='';
  if(r.summary)h+='<div>'+esc(r.summary)+'</div>';
  if(r.points&&r.points.length)h+='<ul style="margin:10px 0 0;padding-left:18px">'+r.points.map(p=>'<li style="margin-bottom:5px">'+esc(p)+'</li>').join("")+'</ul>';
  if(r.impact)h+='<div style="margin-top:12px;padding:10px 12px;background:var(--soft);border-radius:10px;font-size:12.5px;line-height:1.6"><b style="color:var(--steel)">⟦시장 관점¦Market perspective⟧</b> · '+esc(r.impact)+'</div>';
  el.innerHTML=h||'<div style="color:var(--faint)">⟦요약 정보가 없어요.¦No summary available.⟧</div>';
}
window.closeNewsReader=function(){const ov=document.getElementById("newsReader");if(ov)ov.classList.remove("show");try{document.body.style.overflow=""}catch(e){}};
const NEWS_COUNTRIES=[["","⟦🌐 미국 증시 (전체)¦🌐 US stock markets (all)⟧"],["US","⟦🇺🇸 미국¦🇺🇸 US⟧"],["KR","⟦🇰🇷 한국¦🇰🇷 South Korea⟧"],["JP","⟦🇯🇵 일본¦🇯🇵 Japan⟧"],["CN","⟦🇨🇳 중국¦🇨🇳 China⟧"],["GB","⟦🇬🇧 영국¦🇬🇧 UK⟧"],["DE","⟦🇩🇪 독일¦🇩🇪 Germany⟧"],["FR","⟦🇫🇷 프랑스¦🇫🇷 France⟧"],["IN","⟦🇮🇳 인도¦🇮🇳 India⟧"],["TW","⟦🇹🇼 대만¦🇹🇼 Taiwan⟧"],["CA","⟦🇨🇦 캐나다¦🇨🇦 Canada⟧"],["AU","⟦🇦🇺 호주¦🇦🇺 Australia⟧"],["BR","⟦🇧🇷 브라질¦🇧🇷 Brazil⟧"],["MX","⟦🇲🇽 멕시코¦🇲🇽 Mexico⟧"],["IT","⟦🇮🇹 이탈리아¦🇮🇹 Italy⟧"],["ES","⟦🇪🇸 스페인¦🇪🇸 Spain⟧"],["NL","⟦🇳🇱 네덜란드¦🇳🇱 Netherlands⟧"],["SE","⟦🇸🇪 스웨덴¦🇸🇪 Sweden⟧"],["CH","⟦🇨🇭 스위스¦🇨🇭 Switzerland⟧"],["PL","⟦🇵🇱 폴란드¦🇵🇱 Poland⟧"],["RU","⟦🇷🇺 러시아¦🇷🇺 Russia⟧"],["TR","⟦🇹🇷 튀르키예¦🇹🇷 Türkiye⟧"],["SA","⟦🇸🇦 사우디¦🇸🇦 Saudi Arabia⟧"],["AE","🇦🇪 UAE"],["ZA","⟦🇿🇦 남아공¦🇿🇦 South Africa⟧"],["HK","⟦🇭🇰 홍콩¦🇭🇰 Hong Kong⟧"],["SG","⟦🇸🇬 싱가포르¦🇸🇬 Singapore⟧"],["VN","⟦🇻🇳 베트남¦🇻🇳 Vietnam⟧"],["ID","⟦🇮🇩 인도네시아¦🇮🇩 Indonesia⟧"],["TH","⟦🇹🇭 태국¦🇹🇭 Thailand⟧"],["MY","⟦🇲🇾 말레이시아¦🇲🇾 Malaysia⟧"],["PH","⟦🇵🇭 필리핀¦🇵🇭 Philippines⟧"]];
// ═══ 세계 뉴스 지도 ═══ 지리: world-geo.json(Natural Earth, 퍼블릭 도메인 · Equal Earth 투영 · _tools/build-worldmap.mjs로 생성)
// 뉴스를 모으는 나라(ISO 3166-1 코드). 서버 GNEWS_ED와 같은 목록 — 여기 없는 나라는 지도에 회색으로만 그린다
const WORLD_GEO=[["US","⟦미국¦United States⟧"],["CA","⟦캐나다¦Canada⟧"],["MX","⟦멕시코¦Mexico⟧"],["BR","⟦브라질¦Brazil⟧"],["GB","⟦영국¦United Kingdom⟧"],["FR","⟦프랑스¦France⟧"],["ES","⟦스페인¦Spain⟧"],["DE","⟦독일¦Germany⟧"],["NL","⟦네덜란드¦Netherlands⟧"],["CH","⟦스위스¦Switzerland⟧"],["IT","⟦이탈리아¦Italy⟧"],["SE","⟦스웨덴¦Sweden⟧"],["PL","⟦폴란드¦Poland⟧"],["TR","⟦튀르키예¦Türkiye⟧"],["RU","⟦러시아¦Russia⟧"],["SA","⟦사우디아라비아¦Saudi Arabia⟧"],["AE","⟦아랍에미리트¦UAE⟧"],["ZA","⟦남아프리카공화국¦South Africa⟧"],["IN","⟦인도¦India⟧"],["CN","⟦중국¦China⟧"],["HK","⟦홍콩¦Hong Kong⟧"],["TW","⟦대만¦Taiwan⟧"],["KR","⟦한국¦South Korea⟧"],["JP","⟦일본¦Japan⟧"],["SG","⟦싱가포르¦Singapore⟧"],["MY","⟦말레이시아¦Malaysia⟧"],["TH","⟦태국¦Thailand⟧"],["VN","⟦베트남¦Vietnam⟧"],["PH","⟦필리핀¦Philippines⟧"],["ID","⟦인도네시아¦Indonesia⟧"],["AU","⟦호주¦Australia⟧"]];
const WSUP=new Map(WORLD_GEO),WSTEP=[1,10,20,30,45]; // 색 단계의 시작값(기사 수). 고정이라 같은 색은 언제나 같은 뜻
const WREG={all:["⟦전체¦All⟧",[]],na:["⟦북미¦N. America⟧",["US","CA","MX"]],eu:["⟦유럽¦Europe⟧",["GB","FR","DE","ES","IT","NL","CH","SE","PL"]],as:["⟦아시아¦Asia⟧",["CN","JP","KR","IN","HK","TW","SG","TH","VN","PH","ID","MY"]],me:["⟦중동¦Middle East⟧",["TR","SA","AE"]],oc:["⟦호주¦Australia⟧",["AU"]]};
const WSHORT={SA:"⟦사우디¦Saudi Arabia⟧",ZA:"⟦남아공¦South Africa⟧",AE:"UAE",GB:"⟦영국¦UK⟧"},WTOP=["KR","US","JP","CN","GB","DE","IN"]; // 지도 위 짧은 이름 · 이름이 겹칠 때 먼저 보일 나라
let _wNames=null;
function wName(c){if(WSUP.has(c))return WSUP.get(c);try{_wNames=_wNames||new Intl.DisplayNames(["⟦ko¦en⟧"],{type:"region"});return _wNames.of(c)||c}catch(e){const g=window._wgeo&&_wgeo.c[c];return g?g.n:c}}
function wStep(n){let k=0;WSTEP.forEach((v,i)=>{if(n>=v)k=i+1});return k}
function wTime(ms){return new Date(ms).toLocaleTimeString("⟦ko-KR¦en-US⟧",{hour:"2-digit",minute:"2-digit",hour12:false⟦¦,timeZone:"America/New_York"⟧})+"⟦¦ ET⟧"}
function wCount(c){const h=window._wheat;return h&&h.counts&&h.counts[c]!=null?h.counts[c]:null}
function wTotal(){const h=window._wheat;return h&&h.counts?Object.values(h.counts).reduce((a,b)=>a+b,0):0}
function wRank(){const h=window._wheat;return h&&h.counts?Object.entries(h.counts).filter(x=>WSUP.has(x[0])).sort((a,b)=>b[1]-a[1]||wName(a[0]).localeCompare(wName(b[0]))):[]}
function renderMap(){
  const lg=WSTEP.map((v,i)=>'<span class="wlg"><i class="wk'+(i+1)+'"></i>'+v+(WSTEP[i+1]?"–"+(WSTEP[i+1]-1):"+")+'</span>').join("");
  document.getElementById("app").innerHTML=`<h1 style="margin:0 0 4px">⟦세계 뉴스 지도¦Global News Map⟧</h1>
  <p class="lede" style="margin-bottom:12px">⟦색은 나라별 최근 12시간 경제 기사 수예요. 나라를 누르면 최신 뉴스가 열려요.¦Color shows how many business articles each country had in the last 12 hours. Select a country to see its latest headlines.⟧</p>
  <div class="wbar"><div class="wsearch"><input id="wq" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="wqlist" aria-autocomplete="list" aria-label="⟦나라 찾기¦Find a country⟧" placeholder="⟦나라 찾기 (예: 일본, Japan)¦Find a country (e.g. Japan)⟧"/><div id="wqlist" role="listbox" aria-label="⟦나라 검색 결과¦Country results⟧" hidden></div></div>
    <div class="wpreset" id="wpreset" role="group" aria-label="⟦지역으로 이동¦Go to region⟧">${Object.keys(WREG).map(k=>`<button type="button" class="${k==="all"?"on":""}" data-r="${k}" onclick="wPreset('${k}',this)">${WREG[k][0]}</button>`).join("")}</div></div>
  <div class="wgrid2"><div class="wcol">
    <div class="worldwrap" id="worldMapBox">
      <div id="wmapLoading" class="wload">⟦세계 지도를 불러오는 중…¦Loading world map…⟧</div>
      <div class="whud"><button type="button" aria-label="⟦확대¦Zoom in⟧" onclick="wZoom(1.6,null,null,true)">＋</button><button type="button" aria-label="⟦축소¦Zoom out⟧" onclick="wZoom(0.625,null,null,true)">－</button><button type="button" aria-label="⟦원위치¦Reset view⟧" onclick="wReset()">⟳</button><button type="button" aria-label="⟦지도 공유¦Share map⟧" title="⟦지도 공유¦Share map⟧" onclick="shareMap()"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.7l7.2-4.3M8.4 13.3l7.2 4.3"/></svg></button></div>
      <div class="wtip" id="wtip" aria-hidden="true"></div>
    </div>
    <div class="wlegend" id="wheatlgd"><b>⟦기사 수¦Articles⟧</b><span class="wlg"><i class="wk0"></i>0</span>${lg}<span class="wlg"><i class="wkx"></i>⟦수집 안 함¦Not covered⟧</span><span class="wlg" id="wlgf" hidden><i class="wkf"></i>⟦가져오지 못함¦Unavailable⟧</span></div>
    <div class="wstat" id="wstat" role="status">⟦뉴스 수를 불러오는 중…¦Loading news counts…⟧</div>
  </div><aside class="wpanel card" id="wpanel" aria-label="⟦선택한 나라의 뉴스¦News for the selected country⟧"></aside>
  <div class="wmore"><details class="wtable"><summary>⟦나라별 뉴스 수를 표로 보기¦View counts as a table⟧</summary><div id="wtable"></div></details>
    <p class="wsrc">⟦기사 수는 구글 뉴스의 나라별 경제 피드에 실린 기사 중 최근 12시간 것을 센 값이에요. 피드에 실리는 수에 한도가 있어 그 나라의 전체 기사 수와는 달라요. 지도: Natural Earth(1:5천만), 면적 비율이 실제와 같은 Equal Earth 투영. 국경 표시는 참고용이며 아주 작은 섬과 남극은 생략했어요.¦Counts are articles from the last 12 hours in each country’s Google News business feed. Feeds are capped, so this is not the total published in a country. Map: Natural Earth (1:50m), Equal Earth equal-area projection. Boundaries are for reference; very small islands and Antarctica are omitted.⟧</p></div></div>
  <div id="worldBrief" style="margin-top:16px"></div>`;
  wPanel();wSearchBind();ensureWorldMap();loadWorldHeat();try{loadWorldBrief()}catch(e){}
  if(!window._wPoll)window._wPoll=setInterval(()=>{if(state.view!=="map"){clearInterval(window._wPoll);window._wPoll=0;return}if(!document.hidden)loadWorldHeat(true)},300000);
}
async function ensureWorldMap(){
  if(window._wgeo){paintWorldMap();return}
  try{
    if(!window._wgeoP)window._wgeoP=fetch("/world-geo.json?v=1").then(r=>{if(!r.ok)throw new Error("geo "+r.status);return r.json()});
    window._wgeo=await window._wgeoP;if(state.view==="map")paintWorldMap();
  }catch(e){window._wgeoP=null;const b=document.getElementById("wmapLoading");if(b)b.innerHTML='⟦지도를 불러오지 못했어요. 나라 찾기와 목록은 그대로 쓸 수 있어요.¦Could not load the map. Country search and the list still work.⟧ <button type="button" class="btn-g" onclick="this.parentNode.textContent=\'…\';ensureWorldMap()">⟦다시 시도¦Try again⟧</button>'}
}
// 공유 경계선(arc)을 이어 나라 모양을 만든다: 두 나라가 같은 선을 쓰므로 국경이 벌어지거나 겹치지 않음
function wShapes(){
  const G=window._wgeo;if(G.d)return G;
  const pts=G.arcs.map(a=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push(x+","+y)}return p}),use=new Uint8Array(pts.length);
  G.d={};for(const c in G.c){let d="";G.c[c].p.forEach(poly=>poly.forEach(r=>{const q=[];r.forEach((i,k)=>{const a=pts[i<0?~i:i];use[i<0?~i:i]++;const s=i<0?a.slice().reverse():a;for(let j=k?1:0;j<s.length;j++)q.push(s[j])});d+="M"+q.join("L")+"Z"}));G.d[c]=d}
  G.coast="";G.border="";pts.forEach((p,i)=>{const s="M"+p.join("L");if(use[i]>1)G.border+=s;else if(use[i])G.coast+=s});
  G.arcs=null;return G;
}
function paintWorldMap(){
  const box=document.getElementById("worldMapBox");if(!box||!window._wgeo)return;
  const G=wShapes(),W=window._MW=G.w,H=window._MH=G.h,cent=window._wcent={};let land="",sup="",dots="",l1="",l2="";
  for(const c in G.c){const g=G.c[c],nm=esc(wName(c)),on=WSUP.has(c);cent[c]={cx:g.l[0],cy:g.l[1],x0:g.b[0],y0:g.b[1],x1:g.b[2],y1:g.b[3]};
    const t='<text x="'+g.l[0]+'" y="'+g.l[1]+'" data-p="'+(WTOP.includes(c)?(20-WTOP.indexOf(c))*1e9:(on?1e9:0)+g.a)+'">'+(WSHORT[c]||nm)+'</text>';
    if(on){l1+=t;const at=' data-c="'+c+'" tabindex="0" role="button" aria-label="'+nm+'"';
      if(g.a<900)dots+='<g class="wn wdotg"'+at+' transform="translate('+g.l[0]+','+g.l[1]+')"><circle class="whit" r="14"/><circle class="wdot" r="4.5"/></g>';
      else sup+='<path class="wn" d="'+G.d[c]+'"'+at+'/>'}
    else{l2+=t;land+='<path class="wland" d="'+G.d[c]+'" data-c="'+c+'"/>'}}
  const old=document.getElementById("wsvg");if(old)old.remove();const ld=document.getElementById("wmapLoading");if(ld)ld.remove();
  box.insertAdjacentHTML("afterbegin",'<svg id="wsvg" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="⟦세계 지도. 나라를 누르면 뉴스가 열립니다¦World map. Select a country to open its news⟧"><defs><pattern id="whatch" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="whb" width="60" height="60"/><rect class="whl" width="22" height="60"/></pattern></defs><g id="wg"><path class="wgrat" d="'+G.g+'"/>'+land+sup+'<image id="wrelief" width="'+W+'" height="'+H+'" preserveAspectRatio="none"/><path class="wborder" d="'+G.border+'"/><path class="wcoast" d="'+G.coast+'"/><path id="whov"/><path id="wsel"/>'+dots+'<g id="wlabels2" class="wlbl wlbl2"></g><g id="wlabels" class="wlbl">'+l1+'</g></g></svg>');
  // 지형 음영은 장식이라 지도가 뜬 뒤에 받음(데이터 절약 모드면 생략)
  if(!(navigator.connection&&navigator.connection.saveData))_idle(()=>{const i=document.getElementById("wrelief");if(i)i.setAttribute("href","/img/world-relief.webp?v=2")},1500);
  window._wl2=l2; // 작은 나라 이름 205개는 확대할 때 만든다(처음 그리는 시간의 절반을 차지했음)
  _map={s:1,x:0,y:0};wApply();bindMapGestures();applyHeat();wMark();
}
let _map={s:1,x:0,y:0},_wRaf=0;
function wApply(){if(!_wRaf)_wRaf=requestAnimationFrame(()=>{_wRaf=0;wDraw()})}
function wDraw(){
  const g=document.getElementById("wg"),svg=document.getElementById("wsvg");if(!g||!svg)return;
  g.setAttribute("transform","translate("+_map.x.toFixed(1)+","+_map.y.toFixed(1)+") scale("+_map.s.toFixed(3)+")");
  svg.classList.toggle("wsvg-zoomed",_map.s>=2.2);const rl=document.getElementById("wrelief");if(rl)rl.style.opacity=(.7*Math.max(0,Math.min(1,(7-_map.s)/4))).toFixed(2); // 많이 확대하면 음영 이미지가 뭉개지므로 서서히 숨김
  svg.style.touchAction=_map.s>1.01?"none":"pan-y"; // 전체 보기일 때는 지도 위에서도 페이지가 위아래로 밀리게
  wLabels();
}
// 나라 이름·작은 나라 표시점: 화면에서 늘 같은 크기로 보이고, 이름이 겹치면 뉴스가 있는 나라·넓은 나라를 남기고 숨김(확대하면 다시 나타남)
function wLabels(){
  const svg=document.getElementById("wsvg");if(!svg)return;const s=_map.s;
  if(!svg._lw||svg._lwAt!==innerWidth){svg._lw=svg.getBoundingClientRect().width||1000;svg._lwAt=innerWidth}
  if(svg._lsz===s+"|"+svg._lw)return;svg._lsz=s+"|"+svg._lw;
  const u=(window._MW||1000)/svg._lw/s,put=[],sm=svg._lw<600;
  svg.querySelectorAll(".wdotg").forEach(d=>d.setAttribute("transform",d.getAttribute("transform").replace(/\).*/,") scale("+(u*(sm?.8:1)).toFixed(3)+")")));
  [["wlabels",sm?10:11.5,true],["wlabels2",sm?9:10,s>=2.2]].forEach(function(g){
    const el=document.getElementById(g[0]);if(!el)return;const fs=g[1]*u;el.setAttribute("font-size",fs.toFixed(1));if(!g[2])return;if(g[0]==="wlabels2"&&!el.firstChild)el.innerHTML=window._wl2||"";
    if(!el._ls)el._ls=[...el.children].map(function(t){let w=0;for(const c of t.textContent)w+=c.charCodeAt(0)>0x2E7F?1:.6;return {t:t,x:+t.getAttribute("x"),y:+t.getAttribute("y"),w:w,p:+t.getAttribute("data-p")||0}}).sort(function(a,b){return b.p-a.p});
    el._ls.forEach(function(l){const hw=l.w*fs/2+3*u,r=[l.x-hw,l.y-fs*.95,l.x+hw,l.y+fs*.4],hit=l.p*s*s<5000||put.some(function(q){return r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]});l.t.style.display=hit?"none":"";if(!hit)put.push(r)});
  });
}
function wClamp(){_map.s=Math.max(1,Math.min(12,_map.s));const W=window._MW||1000,H=window._MH||500;_map.x=Math.max(W-W*_map.s,Math.min(0,_map.x));_map.y=Math.max(H-H*_map.s,Math.min(0,_map.y))}
function curCenter(){const W=window._MW||1000,H=window._MH||500;return [(W/2-_map.x)/_map.s,(H/2-_map.y)/_map.s]}
// 자연스러운 줌: 배율은 로그-스케일, 중심점은 easeInOutCubic 보간
function wFlyTo(ts,cx,cy){
  const W=window._MW||1000,H=window._MH||500;
  ts=Math.max(1,Math.min(12,ts));
  const setAt=(s,ccx,ccy)=>{_map.s=s;_map.x=W/2-ccx*s;_map.y=H/2-ccy*s;wClamp()};
  if(window._wraf)cancelAnimationFrame(window._wraf);
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches){setAt(ts,cx,cy);wApply();return}
  const s0=_map.s,c0=curCenter(),ls0=Math.log(s0),ls1=Math.log(ts),t0=performance.now(),dur=520;
  function step(){
    const p=Math.min(1,(performance.now()-t0)/dur),e=p<0.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
    setAt(Math.exp(ls0+(ls1-ls0)*e),c0[0]+(cx-c0[0])*e,c0[1]+(cy-c0[1])*e);wDraw();
    window._wraf=p<1?requestAnimationFrame(step):0;
  }
  window._wraf=requestAnimationFrame(step);
}
window.wZoom=function(f,cx,cy,anim){const W=window._MW||1000,H=window._MH||500;const ns=Math.max(1,Math.min(12,_map.s*f));
  if(!anim){const fx=(cx==null?W/2:cx),fy=(cy==null?H/2:cy),k=ns/_map.s;_map.x=fx-(fx-_map.x)*k;_map.y=fy-(fy-_map.y)*k;_map.s=ns;wClamp();wApply();return}
  if(cx==null){const c=curCenter();wFlyTo(ns,c[0],c[1])}else wFlyTo(ns,cx,cy);
};
function wRegOn(k){document.querySelectorAll("#wpreset button").forEach(b=>b.classList.toggle("on",b.dataset.r===k))}
window.wReset=function(){wFlyTo(1,(window._MW||1000)/2,(window._MH||500)/2);wRegOn("all")};
function wFit(codes,max){
  const W=window._MW,H=window._MH,cs=(codes||[]).map(a=>(window._wcent||{})[a]).filter(Boolean);if(!cs.length)return false;
  const x0=Math.min(...cs.map(c=>c.x0)),y0=Math.min(...cs.map(c=>c.y0)),x1=Math.max(...cs.map(c=>c.x1)),y1=Math.max(...cs.map(c=>c.y1));
  wFlyTo(Math.min(max||12,W/Math.max(1,(x1-x0)*1.25),H/Math.max(1,(y1-y0)*1.25)),(x0+x1)/2,(y0+y1)/2);return true;
}
window.wPreset=function(k){wRegOn(k);if(!wFit(WREG[k]&&WREG[k][1]))wFlyTo(1,(window._MW||1000)/2,(window._MH||500)/2)};
function wTipText(c){const n=wCount(c),nm=wName(c),h=window._wheat;if(!WSUP.has(c))return [nm,"⟦뉴스를 모으지 않는 나라¦Not covered⟧"];if(!h)return [nm,"⟦불러오는 중¦Loading⟧"];if(n==null)return [nm,"⟦뉴스 수를 가져오지 못했어요¦Count unavailable⟧"];const t=wTotal();return [nm,"⟦기사 ¦⟧"+n+"⟦건¦ articles⟧"+(t?" · ⟦전체의 ¦⟧"+(n/t*100).toFixed(1)+"%⟦¦ of total⟧":"")]}
function wTipShow(c,cx,cy){const t=document.getElementById("wtip"),b=document.getElementById("worldMapBox"),h=document.getElementById("whov");if(!t||!b)return;
  if(!c){t.classList.remove("show");if(h)h.removeAttribute("d");return}
  const x=wTipText(c);t.innerHTML="<b>"+esc(x[0])+"</b><span>"+esc(x[1])+"</span>";const r=b.getBoundingClientRect();t.classList.add("show");
  const tw=t.offsetWidth,l=Math.max(6,Math.min(r.width-tw-6,cx-r.left-tw/2)),up=cy-r.top>64;t.style.left=l+"px";t.style.top=(cy-r.top+(up?-54:18))+"px";
  if(h){if(WSUP.has(c)&&window._wgeo.d)h.setAttribute("d",window._wgeo.d[c]);else h.removeAttribute("d")}}
function bindMapGestures(){
  const svg=document.getElementById("wsvg");if(!svg)return;
  const W=window._MW,H=window._MH,toVB=(x,y)=>{const r=svg.getBoundingClientRect();return [(x-r.left)/(r.width||1)*W,(y-r.top)/(r.height||1)*H]},toMap=(x,y)=>{const p=toVB(x,y);return [(p[0]-_map.x)/_map.s,(p[1]-_map.y)/_map.s]},cc=t=>{const n=t&&t.closest&&t.closest("[data-c]");return n?n.getAttribute("data-c"):""};
  svg.addEventListener("wheel",e=>{if(e.deltaY>0&&_map.s<=1.001)return;e.preventDefault();const p=toVB(e.clientX,e.clientY);wZoom(e.deltaY<0?1.2:1/1.2,p[0],p[1])},{passive:false}); // 다 축소된 뒤에는 페이지가 스크롤되게
  svg.addEventListener("dblclick",e=>{e.preventDefault();const p=toMap(e.clientX,e.clientY);wZoom(2,p[0],p[1],true)});
  let drag=false,lx=0,ly=0;window._wmMoved=false;
  function move(e){if(!drag||svg._pinch)return;const dx=e.clientX-lx,dy=e.clientY-ly;if(!window._wmMoved&&Math.abs(dx)+Math.abs(dy)<=4)return;window._wmMoved=true;const r=svg.getBoundingClientRect();_map.x+=dx/(r.width||1)*W;_map.y+=dy/(r.height||1)*H;lx=e.clientX;ly=e.clientY;wClamp();wApply()}
  function up(){if(!drag)return;drag=false;svg.classList.remove("grab");window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);setTimeout(()=>{window._wmMoved=false},70)}
  svg.addEventListener("pointerdown",e=>{if(e.button)return;drag=true;window._wmMoved=false;lx=e.clientX;ly=e.clientY;svg.classList.add("grab");window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",up)});
  svg.addEventListener("click",e=>{if(window._wmMoved)return;const c=cc(e.target);if(c)wSelect(c)});
  svg.addEventListener("keydown",e=>{const c=cc(e.target);if((e.key==="Enter"||e.key===" ")&&c){e.preventDefault();e.stopPropagation();wSelect(c)}else if(e.key==="+"||e.key==="=")wZoom(1.6,null,null,true);else if(e.key==="-")wZoom(0.625,null,null,true);else if(e.key==="Escape")wReset()});
  svg.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;if(drag&&window._wmMoved){wTipShow("");return}wTipShow(cc(e.target),e.clientX,e.clientY)});
  svg.addEventListener("pointerleave",()=>wTipShow(""));
  svg.addEventListener("focusin",e=>{const c=cc(e.target);if(!c||!e.target.matches(":focus-visible"))return;const r=e.target.getBoundingClientRect();wTipShow(c,r.left+r.width/2,r.top+r.height/2)});
  svg.addEventListener("focusout",()=>wTipShow(""));
  let pd=0;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  svg.addEventListener("touchstart",e=>{if(e.touches.length===2){pd=dist(e.touches);svg._pinch=true}},{passive:true});
  svg.addEventListener("touchend",e=>{if(e.touches.length<2){pd=0;svg._pinch=false;if(e.touches.length){lx=e.touches[0].clientX;ly=e.touches[0].clientY}}},{passive:true});
  svg.addEventListener("touchmove",e=>{if(e.touches.length===2){if(e.cancelable)e.preventDefault();const t=e.touches,nd=dist(t);if(pd){const p=toVB((t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2);wZoom(nd/pd,p[0],p[1])}pd=nd;window._wmMoved=true}},{passive:false});
}
// 나라 선택: 지도 표시 + 옆(휴대폰은 아래) 패널에 최신 뉴스
window.wSelect=function(c,from){
  if(!c)return;state.mapCountry=c;try{trackEvent("map_country",{country:c})}catch(e){}
  wMark();wPanel();
  if(from&&wFit([c],6))wRegOn("");
  if(innerWidth<900){const p=document.getElementById("worldMapBox"),nv=document.querySelector("nav");if(p)try{window.scrollTo({top:p.getBoundingClientRect().top+scrollY-(nv?nv.offsetHeight:0),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}catch(e){}} // 휴대폰: 지도와 뉴스가 함께 보이게
};
window.wUnselect=function(){state.mapCountry="";wMark();wPanel();const q=document.getElementById("wq");if(q)q.value=""};
function wMark(){const c=state.mapCountry,s=document.getElementById("wsel"),G=window._wgeo;if(s){if(c&&G&&G.d&&G.d[c])s.setAttribute("d",G.d[c]);else s.removeAttribute("d")}
  document.querySelectorAll("#wsvg .wn").forEach(p=>{const on=p.getAttribute("data-c")===c;p.classList.toggle("on",on);p.setAttribute("aria-pressed",on)})}
function wPanel(){
  const el=document.getElementById("wpanel");if(!el)return;const c=state.mapCountry,h=window._wheat,rank=wRank(),tot=wTotal();
  if(!c){
    const mx=rank.length?rank[0][1]:0;
    el.innerHTML='<h2>⟦뉴스가 많은 나라¦Most covered countries⟧</h2><p class="wp-s">⟦최근 12시간 경제 기사 수¦Business articles, last 12 hours⟧</p>'+(rank.length?'<ol class="wrank">'+rank.slice(0,10).map(r=>'<li><button type="button" onclick="wSelect(\''+r[0]+'\',1)"><span class="wr-n">'+esc(wName(r[0]))+'</span><span class="wr-b"><i style="width:'+(mx?r[1]/mx*100:0).toFixed(1)+'%"></i></span><span class="wr-v">'+r[1]+'</span></button></li>').join("")+'</ol>':h===false?'<p class="wp-e">⟦뉴스 수를 가져오지 못했어요.¦Could not load news counts.⟧ <button type="button" class="btn-g" onclick="loadWorldHeat(true)">⟦다시 시도¦Try again⟧</button></p>':Array(6).fill('<div class="skel" style="height:22px;margin:12px 0"></div>').join(""));
    return;
  }
  const n=wCount(c),i=rank.findIndex(r=>r[0]===c),sup=WSUP.has(c);
  const at=h&&h.at&&h.at[c];
  const facts=!sup?"":n==null?'<p class="wp-s">'+(h?"⟦기사 수를 가져오지 못했어요¦Article count unavailable⟧":"⟦기사 수를 불러오는 중¦Loading article count⟧")+'</p>':'<dl class="wfact"><div><dt>⟦12시간 기사¦Articles, 12h⟧</dt><dd>'+n+'</dd></div><div><dt>⟦순위¦Rank⟧</dt><dd>'+(i+1)+'<small> / '+rank.length+'</small></dd></div><div><dt>⟦전체 중 비중¦Share⟧</dt><dd>'+(tot?(n/tot*100).toFixed(1):"0")+'<small>%</small></dd></div></dl>'+(at?'<p class="wp-t">'+wTime(at)+' ⟦집계¦count⟧'+(Date.now()-at>30*6e4?" · ⟦갱신이 늦어지고 있어요¦update delayed⟧":"")+'</p>':"");
  el.innerHTML='<div class="wp-h"><h2>'+esc(wName(c))+'</h2><button type="button" class="wp-x" aria-label="⟦선택 해제¦Clear selection⟧" onclick="wUnselect()">✕</button></div>'+facts+(sup?'<h3>⟦최신 뉴스¦Latest news⟧ <small>⟦경제·국내, 최근 24시간¦business and national, last 24 hours⟧</small></h3><div id="wnews" aria-live="polite"></div>':'<p class="wp-e">⟦아직 이 나라의 뉴스는 모으지 않아요. 지도에 색이 있는 나라를 골라 주세요.¦We don’t cover news from this country yet. Choose a colored country on the map.⟧</p>');
  if(sup)wNews(c);
}
async function wNews(c,force){
  const box=()=>state.mapCountry===c&&document.getElementById("wnews");let el=box();if(!el)return;
  const ck="world_"+c;let d=force?null:cGet(ck);
  if(!d){el.innerHTML=Array(5).fill('<div class="skel" style="height:40px;margin-bottom:10px"></div>').join("");
    try{d=await finApi("worldnews",{country:c});if(d&&d.country&&d.country!==c)throw new Error("country mismatch");if(d&&d.news&&d.news.length)cSet(ck,d)}catch(e){d=null}}
  el=box();if(!el)return;
  if(!d||!Array.isArray(d.news)){el.innerHTML='<p class="wp-e">⟦뉴스를 가져오지 못했어요.¦Could not load the news.⟧ <button type="button" class="btn-g" onclick="wNews(\''+c+'\',1)">⟦다시 시도¦Try again⟧</button></p>';return}
  if(!d.news.length){el.innerHTML='<p class="wp-e">⟦지금은 표시할 뉴스가 없어요.¦No news to show right now.⟧ <button type="button" class="btn-g" onclick="wNews(\''+c+'\',1)">⟦다시 확인¦Check again⟧</button></p>';return}
  const list=d.news.slice(0,8),draw=()=>{const b=box();if(!b)return;b.innerHTML=trNote()+list.map(it=>'<a class="wni" href="'+(/^https?:/.test(it.url||"")?esc(it.url):"#")+'" target="_blank" rel="noreferrer"><b>'+esc((state.newsKo&&it._ko)?it._ko:it.title)+'</b><span>'+esc(it.source||"")+(it.datetime?" · "+relTime(it.datetime):"")+(it.category?" · "+esc(it.category):"")+'</span></a>').join("")+'<button type="button" class="morebtn" onclick="openCountry(\''+c+'\')">⟦뉴스 전체 보기·AI 요약¦All news and AI summaries⟧ →</button>'};
  draw();if(state.newsKo&&list.some(x=>!x._ko)){try{if(await translateTitles(list)){cSet(ck,d);draw()}}catch(e){}}
}
function wSearchBind(){
  const q=document.getElementById("wq"),l=document.getElementById("wqlist");if(!q||!l)return;let hit=[],cur=-1;
  const norm=s=>String(s||"").toLowerCase().replace(/[\s.·-]/g,"");
  const close=()=>{l.hidden=true;q.setAttribute("aria-expanded","false");q.removeAttribute("aria-activedescendant");cur=-1};
  const mark=()=>{[...l.children].forEach((x,i)=>{const on=i===cur;x.classList.toggle("on",on);x.setAttribute("aria-selected",on);if(on)q.setAttribute("aria-activedescendant",x.id)})};
  const pick=c=>{q.value=wName(c);close();if(WSUP.has(c)||window._wcent)wSelect(c,1)};
  const show=()=>{const v=norm(q.value);if(!v){close();return}
    const G=window._wgeo,all=G?Object.keys(G.c):[...WSUP.keys()];let en=null;try{en=new Intl.DisplayNames(["en"],{type:"region"})}catch(e){}
    hit=all.map(c=>{const ks=[wName(c),G&&G.c[c]?G.c[c].n:"",en?en.of(c):""].map(norm);const r=c.toLowerCase()===v?0:ks.some(k=>k.startsWith(v))?1:ks.some(k=>k.includes(v))?2:9;return [c,r+(WSUP.has(c)?0:.5)]}).filter(x=>x[1]<9).sort((a,b)=>a[1]-b[1]).slice(0,8).map(x=>x[0]);
    l.innerHTML=hit.length?hit.map((c,i)=>'<div role="option" id="wqo'+i+'" data-c="'+c+'" aria-selected="false">'+esc(wName(c))+'<small>'+(WSUP.has(c)?(wCount(c)!=null?wCount(c)+"⟦건¦ articles⟧":""):"⟦수집 안 함¦Not covered⟧")+'</small></div>').join(""):'<div class="wqn">⟦맞는 나라가 없어요¦No matching country⟧</div>';
    cur=hit.length?0:-1;l.hidden=false;q.setAttribute("aria-expanded","true");mark()};
  q.addEventListener("input",show);q.addEventListener("focus",()=>{if(q.value)show()});q.addEventListener("blur",()=>setTimeout(close,150));
  q.addEventListener("keydown",e=>{if(e.isComposing)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(!hit.length)return;e.preventDefault();cur=(cur+(e.key==="ArrowDown"?1:-1)+hit.length)%hit.length;mark()}else if(e.key==="Enter"){if(l.hidden)show();if(cur>=0&&hit[cur])pick(hit[cur])}else if(e.key==="Escape")close()});
  l.addEventListener("pointerdown",e=>{const o=e.target.closest("[data-c]");if(o){e.preventDefault();pick(o.dataset.c)}});
}
window.openCountry=function(code){try{trackEvent("map_country",{country:code})}catch(e){}state.view="news";state.newsWatch=false;state.newsCountry=code;state.newsCat="⟦전체¦All⟧";state.newsShow=12;window._news=null;window._newsSent=null;render();loadNews(true);try{window.scrollTo({top:0,behavior:"smooth"})}catch(e){}};
window.shareMap=async function(){
  const url=location.origin+"⟦/#map¦/en/#map⟧";
  const txt="⟦세계 뉴스 지도 — 지도에서 나라를 누르면 그 나라 오늘 뉴스가 한국어로. 미국주식·세계경제 한눈에, 무료. ASTRO IRON¦Global News Map — Select a country to see its news for today. US stocks and the global economy at a glance, free. ASTRO IRON⟧";
  try{if(navigator.share){await navigator.share({title:"⟦ASTRO IRON 세계 뉴스 지도¦ASTRO IRON Global News Map⟧",text:txt,url});try{trackEvent("map_share",{})}catch(_){}return}}catch(e){if(e&&e.name==="AbortError")return}
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt+" "+url);toast("⟦링크 복사됨 · 붙여넣기 해서 공유하세요¦Link copied · Paste it to share⟧");try{trackEvent("map_share",{})}catch(_){}return}}catch(e){}
  toast(url);
};
async function loadWorldHeat(force){
  let d=force?null:cGet("worldheat2");
  if(!d){try{d=await finApi("worldheat");if(d&&d.counts&&Object.keys(d.counts).length)cSet("worldheat2",d);else d=null}catch(e){d=null}}
  if(d)window._wheat=d;else if(!window._wheat)window._wheat=false; // 갱신에 실패하면 마지막 값을 그대로 둔다
  if(state.view!=="map")return;applyHeat(!d);if(!state.mapCountry||!document.getElementById("wnews"))wPanel();
}
function applyHeat(stale){
  const h=window._wheat;if(h==null)return;const st=document.getElementById("wstat"),miss=[...WSUP.keys()].filter(c=>wCount(c)==null);
  document.querySelectorAll("#wsvg .wn").forEach(p=>{const c=p.getAttribute("data-c"),n=wCount(c);p.setAttribute("data-h",n==null?"f":wStep(n));p.setAttribute("aria-label",wTipText(c).join(", "))});
  const f=document.getElementById("wlgf");if(f)f.hidden=!miss.length;
  if(st){const ts=h&&h.at?Object.values(h.at):[],last=ts.length?Math.max(...ts):0,ok=WSUP.size-miss.length;
    st.innerHTML=(h?'<i class="'+(stale||miss.length?"warn":"ok")+'"></i>'+WSUP.size+"⟦개국 중 ¦ countries, ⟧"+ok+"⟦개국 집계¦ counted⟧"+(last?" · "+wTime(last)+" ⟦갱신¦updated⟧":"")+(stale?" · ⟦새로 받지 못해 이전 값을 보여 드려요¦showing earlier values⟧":""):'<i class="warn"></i>⟦뉴스 수를 가져오지 못했어요. 지도 색은 비워 두었어요.¦Could not load news counts, so the map is left uncolored.⟧')+' <button type="button" onclick="loadWorldHeat(true)">⟦새로고침¦Refresh⟧</button>'}
  const t=document.getElementById("wtable");if(t)t.innerHTML='<table><thead><tr><th>⟦나라¦Country⟧</th><th>⟦기사 수¦Articles⟧</th><th>⟦비중¦Share⟧</th></tr></thead><tbody>'+wRank().map(r=>'<tr><td>'+esc(wName(r[0]))+'</td><td>'+r[1]+'</td><td>'+(wTotal()?(r[1]/wTotal()*100).toFixed(1):0)+'%</td></tr>').join("")+miss.map(c=>'<tr><td>'+esc(wName(c))+'</td><td colspan="2">⟦가져오지 못함¦Unavailable⟧</td></tr>').join("")+'</tbody></table>';
}
function worldBriefCard(code,ko,flag,items){
  if(!items||!items.length)return '';
  const rows=items.slice(0,3).map(it=>'<a href="'+esc(it.url)+'" target="_blank" rel="noreferrer" class="newslink" style="display:block;font-size:12.5px;line-height:1.5;padding:5px 0;border-top:1px solid var(--line)">'+esc((state.newsKo&&it._ko)?it._ko:it.title)+' <span style="color:var(--faint);font-size:10.5px">· '+esc(it.source||"")+(it.datetime?' · '+relTime(it.datetime):'')+'</span></a>').join("");
  return '<div class="card" style="margin-bottom:10px"><div style="padding:12px 16px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><div style="font-weight:800;font-size:13.5px">'+flag+' '+esc(ko)+'</div><button class="btn-g" style="font-size:11px" onclick="openCountry(\''+code+'\')">⟦전체 →¦All →⟧</button></div>'+rows+'</div></div>';
}
async function loadWorldBrief(){
  const box=document.getElementById("worldBrief");if(!box)return;
  const codes=[["US","⟦미국¦United States⟧","🇺🇸"],["KR","⟦한국¦South Korea⟧","🇰🇷"],["JP","⟦일본¦Japan⟧","🇯🇵"],["CN","⟦중국¦China⟧","🇨🇳"],["GB","⟦영국¦United Kingdom⟧","🇬🇧"],["IN","⟦인도¦India⟧","🇮🇳"]];
  box.innerHTML='<div style="font-size:13px;font-weight:800;margin-bottom:8px">⟦오늘의 세계 브리핑¦Today’s Global Briefing⟧</div>'+Array(3).fill('<div class="skel" style="height:52px;margin-bottom:10px"></div>').join("");
  const results=await Promise.all(codes.map(async c=>{try{const ck="world_"+c[0];let d=cGet(ck);if(!d){d=await finApi("worldnews",{country:c[0]});cSet(ck,d)}return {c,items:(d.news||[]).slice(0,3)}}catch(e){return {c,items:[]}}}));
  const all=results.flatMap(r=>r.items);
  if(state.newsKo){try{await translateTitles(all)}catch(e){}}
  const cur=document.getElementById("worldBrief");if(!cur)return;
  cur.innerHTML='<div style="font-size:13px;font-weight:800;margin-bottom:8px">⟦오늘의 세계 브리핑¦Today’s Global Briefing⟧'+(state.newsKo&&all.some(x=>x._ko)?' <span style="font-size:10px;color:var(--faint);font-weight:500">⟦· 한국어¦· Korean⟧</span>':'')+'</div>'+results.map(r=>worldBriefCard(r.c[0],r.c[1],r.c[2],r.items)).join("");
}

function newsCountryOpts(){var cur=state.newsCountry||"";return NEWS_COUNTRIES.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===cur?" selected":"")+'>'+o[1]+'</option>'}).join("")}
function renderNews(){
  const world=!!state.newsCountry;const watch=!!state.newsWatch;
  let cats;
  if(watch){var _tk=[];(window._news||[]).forEach(function(x){if(x.category&&_tk.indexOf(x.category)<0)_tk.push(x.category)});cats=["⟦전체¦All⟧"].concat(_tk);}
  else if(world)cats=["⟦전체¦All⟧","⟦경제¦Economy⟧","⟦국내¦National⟧"];
  else cats=["⟦전체¦All⟧","⟦글로벌¦Global⟧","Market","Economy","Earnings","Technology","AI","Crypto"];
  const all=window._news||null;const cat=state.newsCat||"⟦전체¦All⟧";const show=state.newsShow||12;
  const filtered=all?(cat==="⟦전체¦All⟧"?all:all.filter(x=>x.category===cat)):null;
  let body;
  if(all===null)body=Array(5).fill('<div class="card" style="margin-bottom:12px"><div style="padding:16px 18px"><div class="skel" style="height:20px;width:80%;margin-bottom:10px"></div><div class="skel" style="height:14px;width:40%"></div></div></div>').join("");
  else if(!filtered.length)body=(watch&&!getList("watchlist").length)?'<div class="empty"><div style="font-size:34px">⭐</div><div style="margin-top:8px;font-size:14px;line-height:1.6">⟦관심종목을 추가하면¦Add stocks to your watchlist to see⟧<br>⟦관련 뉴스가 여기 모여요.¦related news here.⟧<br><span style="font-size:12px">⟦상단¦Top⟧ <b>⟦내 종목¦My Stocks⟧</b> ⟦메뉴에서 추가하세요.¦Add stocks from the menu.⟧</span></div></div>':window._newsFail?'<div class="empty">⟦뉴스를 불러오지 못했어요.¦Couldn\'t load news.⟧<br><button type="button" class="btn-g" style="margin-top:10px" onclick="window._news=null;renderNews();loadNews(true)">⟦다시 시도¦Try again⟧</button></div>':'<div class="empty">⟦표시할 뉴스가 없어요.¦No news to display.⟧</div>';
  else{const idxOf=it=>all.indexOf(it);const list=filtered.slice(0,show);
    const parts=[];
    if(cat==="⟦전체¦All⟧"&&list.length){parts.push(newsCard(list[0],idxOf(list[0]),true));list.slice(1).forEach(it=>parts.push(newsCard(it,idxOf(it),false)))}
    else list.forEach(it=>parts.push(newsCard(it,idxOf(it),false)));
    if(filtered.length>show)parts.push(`<button class="morebtn" onclick="newsMore()">⟦더보기 (+¦Show more (+⟧${Math.min(12,filtered.length-show)})</button>`);
    if(!isPro())parts.push(coupangBanner());
    body=parts.join("");
  }
  document.getElementById("app").innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><h1 style="margin:0">⟦뉴스¦News⟧</h1><span class="live"><span class="live-dot"></span>LIVE</span></div>
  <p class="lede" style="margin-bottom:12px">${watch?"⟦내 관심종목 관련 뉴스만 모아서. 제목·출처·원문 링크만 표시합니다.¦News about your watchlist only. Titles, sources, and original links are shown.⟧":world?"⟦선택한 나라의 최근 24시간 경제·국내 뉴스. 제목·출처·원문 링크만 표시합니다.¦Business and national news from the selected country in the last 24 hours. Titles, sources, and original links are shown.⟧":"⟦미국 증시 헤드라인과 글로벌 뉴스. 제목·출처·원문 링크만 표시하고, 요약·감성 분석은 AI가 생성합니다.¦US market headlines and global news. Titles, sources, and original links are shown; AI generates summaries and sentiment analysis.⟧"}</p>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
    <select class="sel" aria-label="⟦나라 선택¦Select a country⟧" onchange="setNewsCountry(this.value)">${newsCountryOpts()}</select>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="chip ${watch?"on":""}" style="white-space:nowrap" onclick="setNewsWatch(${watch?"false":"true"})">⟦관심종목¦Watchlist⟧</button><button class="chip" style="white-space:nowrap" onclick="aiNewsSentiment()">⟦감성분석¦Sentiment Analysis⟧</button><button class="chip ${state.newsKo?"on":""}" style="white-space:nowrap" onclick="toggleNewsKo()">${state.newsKo?"⟦🇰🇷 한국어 ✓¦🇰🇷 Korean ✓⟧":"⟦🇬🇧 원문(영어)¦🇬🇧 Original (English)⟧"}</button></div>
  </div>
  <div class="chiprow">${cats.map(c=>`<button class="chip ${cat===c?"on":""}" onclick="setNewsCat('${c}')">${c}</button>`).join("")}</div>
  ${trNote()}${newsSentBanner()}${body}`;
}
window.setNewsCat=(c)=>{state.newsCat=c;state.newsShow=12;renderNews();autoTransNews()};
window.setNewsCountry=(v)=>{state.newsCountry=v;state.newsWatch=false;state.worldMap=false;state.newsCat="⟦전체¦All⟧";state.newsShow=12;window._news=null;window._newsSent=null;renderNews();loadNews(true)};
window.setNewsWatch=(on)=>{state.newsWatch=(on===true||on==="true");if(state.newsWatch){state.newsCountry="";state.worldMap=false}state.newsCat="⟦전체¦All⟧";state.newsShow=12;window._news=null;window._newsSent=null;renderNews();loadNews(true)};
// ── 제목 번역 ── 원문을 먼저 보이고 되는 대로 바꾼다. 번역이 안 되면 10분 동안 자동으로 다시 묻지 않고 목록 위(.tr-note)에 원문임을 알린다
let _trOff=0,_trBusy=0,_trN=0,_gone=0;["beforeunload","pagehide","pageshow"].forEach(k=>window.addEventListener(k,e=>{if(k!=="pageshow"||e.persisted)_gone=Date.now()}));try{_trOff=+sessionStorage.getItem("trOff")||0}catch(e){}
const trOff=()=>Date.now()<_trOff;
function trSet(off){_trOff=off?Date.now()+6e5:0;try{off?sessionStorage.setItem("trOff",_trOff):sessionStorage.removeItem("trOff")}catch(e){}}
const trText=()=>!state.newsKo?"":_trBusy?"⟦제목을 한국어로 옮기는 중이에요. 먼저 원문으로 보여 드려요.¦Translating headlines into Korean. Showing the originals for now.⟧":trOff()?"⟦지금은 번역이 되지 않아 원문 제목으로 보여 드려요.¦Korean translation is unavailable right now, so headlines are in the original language.⟧ <button type=\"button\" onclick=\"trAgain()\">⟦다시 시도¦Try again⟧</button>":"";
const trNote=()=>'<div class="tr-note" role="status">'+trText()+'</div>';
function paintTr(){const h=trText();document.querySelectorAll(".tr-note").forEach(e=>{if(e._h!==h){e._h=h;e.innerHTML=h}})}
window.trAgain=()=>{trSet(false);if(state.view==="map")wNews(state.mapCountry);else setNewsKo(true)};
// first: 먼저 써 볼 번역기(home.js가 Azure를 넘김). 그래도 안 되면 AI에 12개씩, 한 묶음이라도 실패하면 멈춤
async function translateTitles(items,first){
  const list=(items||[]).filter(x=>x&&x.title&&!x._ko);
  if(!list.length||trOff())return false;
  let ok=false;const n=++_trN;_trBusy++;paintTr();
  try{
    if(first)ok=await first(list);
    if(!ok)for(let i=0;i<list.length;i+=12){
      const part=list.slice(i,i+12),r=await aiApi("translate_news",{titles:part.map(x=>x.title)},undefined,undefined,undefined,20000);
      if(!r||!Array.isArray(r.items)||!r.items.some(Boolean))break;
      part.forEach((x,k)=>{if(r.items[k])x._ko=r.items[k]});ok=true;
    }
  }catch(e){}
  _trBusy--;if(n===_trN&&(ok||Date.now()-_gone>5e3))trSet(!ok); // 앞 화면의 늦은 실패와, 새로고침·이동으로 끊긴 요청은 적지 않음
  paintTr();return ok;
}
// 옮기는 중에 목록이 바뀌면(_koBusy=2) 끝난 뒤 새 목록을 이어서 옮김
async function autoTransNews(withToast){
  if(!state.newsKo)return;if(window._koBusy){window._koBusy=2;return}
  const all=window._news||[];if(!all.length){if(withToast)toast("⟦뉴스를 불러오는 중이에요¦Loading news⟧");return}
  const cat=state.newsCat||"⟦전체¦All⟧";const show=state.newsShow||12;
  const list=(cat==="⟦전체¦All⟧"?all:all.filter(x=>x.category===cat)).slice(0,show);
  if(!list.some(x=>x&&x.title&&!x._ko)){if(withToast)toast("⟦이미 번역됨¦Already translated⟧");return}
  window._koBusy=1;let changed=false,more;
  try{changed=await translateTitles(list)}finally{more=window._koBusy===2;window._koBusy=0}
  if(changed&&state.view==="news")renderNews();
  if(more&&state.view==="news")autoTransNews();
  if(changed&&withToast)toast("⟦번역 완료 ✓¦Translation complete ✓⟧");
}
async function autoTransStock(withToast){
  if(!state.newsKo)return;if(window._koBusyS){window._koBusyS=2;return}
  const d=state.data;if(!d||!d.news||!d.news.length){if(withToast)toast("⟦뉴스를 불러오는 중이에요¦Loading news⟧");return}
  if(!d.news.some(x=>x&&x.title&&!x._ko)){if(withToast)toast("⟦이미 번역됨¦Already translated⟧");return}
  window._koBusyS=1;let changed=false,more;
  try{changed=await translateTitles(d.news.slice(0,20))}finally{more=window._koBusyS===2;window._koBusyS=0}
  if(changed&&state.view==="stock"&&state.tab==="news")render();
  if(more&&state.view==="stock"&&state.tab==="news")autoTransStock();
  if(changed&&withToast)toast("⟦번역 완료 ✓¦Translation complete ✓⟧");
}
window.setNewsKo=function(on){on=!!on;state.newsKo=on;if(on)trSet(false);try{localStorage.setItem("⟦newsKo¦en_newsKo⟧",on?"1":"0")}catch(e){}
  if(state.view==="news"){renderNews();if(on)autoTransNews(true);else toast("⟦영어 원문 보기¦View original in English⟧")}
  else{render();if(on)autoTransStock(true);else toast("⟦영어 원문 보기¦View original in English⟧")}
};
window.toggleNewsKo=()=>setNewsKo(!state.newsKo);
window.stab=function(t){state.tab=t;render();if(t==="news")autoTransStock()};
window.newsMore=()=>{state.newsShow=(state.newsShow||12)+12;renderNews();autoTransNews()};
window.aiNewsSentiment=async()=>{const all=window._news||[];const cat=state.newsCat||"⟦전체¦All⟧";const show=state.newsShow||12;if(!all.length){toast("⟦뉴스를 불러오는 중이에요. 잠시 후 다시 눌러주세요¦Loading news. Please try again shortly⟧");return}const list=(cat==="⟦전체¦All⟧"?all:all.filter(x=>x.category===cat)).slice(0,show);toast("⟦NVIDIA 감성 분석 중…¦Analyzing NVIDIA sentiment…⟧");try{const r=await aiApi("news_sentiment",{titles:list.map(x=>x.title)});if(r.aiUnavailable||!r.items){toast("⟦감성 분석을 불러오지 못했어요¦Could not load sentiment analysis⟧");return}list.forEach((x,i)=>{if(r.items[i]){x._sent=r.items[i].sentiment;x._impact=r.items[i].impact}});window._newsSent={overall:r.overall,sentiment:r.sentiment,score:r.score,keywords:r.keywords||[],provider:r._provider};renderNews();toast("⟦감성 분석 완료 ✓¦Sentiment analysis complete ✓⟧")}catch(e){toast("⟦감성 분석 오류 · 잠시 후 다시 시도해 주세요¦Sentiment analysis error · Please try again shortly⟧")}};
window.aiNews=async(idx)=>{const it=(window._news||[])[idx];if(!it)return;it._ai="loading";const el=document.getElementById("nai_"+idx);if(el)el.innerHTML='<div class="skel" style="height:30px"></div>';const r=await aiApi("news_summary",{news:[it.title]});it._ai=(r.aiUnavailable||!r.summary)?{err:true}:{summary:r.summary};const el2=document.getElementById("nai_"+idx);if(el2)el2.innerHTML=newsAiArea(it,idx)};
let _newsN=0; // 나라·관심종목을 바꾼 뒤 늦게 온 앞의 답은 버림
async function loadNews(fresh){const n=++_newsN;try{let d;if(state.newsWatch){const w=getList("watchlist").map(x=>x.ticker);if(!w.length){window._news=[];if(state.view==="news")renderNews();return}const ck="watch_"+w.slice().sort().join(",");d=(!fresh&&cGet(ck))||await finApi("watch_news",{query:w.join(",")});if(!d.failed)cSet(ck,d);else if(!(d.news||[]).length)throw 0}else if(state.newsCountry){const ck="world_"+state.newsCountry;d=(!fresh&&cGet(ck))||await finApi("worldnews",{country:state.newsCountry});if((d.news||[]).length)cSet(ck,d);else if(d.partial)throw 0}else{d=(!fresh&&cGet("news_center"))||await finApi("market_news");if(!(d.news||[]).length)throw 0;cSet("news_center",d)}if(n!==_newsN)return;const fresh2=(d.news||[]);const merged=fresh2.map(nw=>{const old=(window._news||[]).find(o=>o.url===nw.url);return old?{...nw,_ai:old._ai,_sent:old._sent,_impact:old._impact,_ko:nw._ko||(old.title===nw.title?old._ko:undefined)}:nw});window._news=merged;window._newsFail=0}catch{if(n!==_newsN)return;window._news=window._news||[];window._newsFail=1}if(state.view==="news"){renderNews();autoTransNews()}}
function startNewsPoll(){if(window._newsPoll)return;window._newsPoll=setInterval(()=>{if(state.view==="news"&&!document.hidden)loadNews(true)},90000)}
function stopNewsPoll(){if(window._newsPoll){clearInterval(window._newsPoll);window._newsPoll=null}}

// ═══ 가격 알림 · 공유 · 딥링크 ═══
function toast(msg){let el=document.getElementById("toast");if(!el){el=document.createElement("div");el.id="toast";el.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--charcoal);color:var(--bg);padding:12px 18px;border-radius:12px;font-size:13.5px;z-index:100;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:90%;text-align:center";document.body.appendChild(el)}el.textContent=msg;el.style.opacity="1";clearTimeout(window._toastT);window._toastT=setTimeout(()=>{el.style.transition="opacity .5s";el.style.opacity="0"},5000)}
window.reqNotif=()=>{if(window.Notification)Notification.requestPermission().then(()=>keepTyping("app",render))};
// 조건: ge/le=목표가, up/dn=기준가에서 몇 % 오르거나 내리면(기준가로 목표가를 계산해 저장 → 예전 앱·백업과 그대로 호환)
function alCond(a){return (a.dir==="ge"?"≥":"≤")+" $"+fmtP(a.price)+(a.pct?" ("+(a.dir==="ge"?"+":"−")+a.pct+"%"+(a.from?" ⟦· 기준¦from⟧ $"+fmtP(a.from):"")+")":"")}
function alForm(p,a){const pc=!!(a&&a.pct),d=a?(pc?(a.dir==="ge"?"up":"dn"):a.dir):"ge";
  return `<select id="${p}Dir" onchange="alKind('${p}')" aria-label="⟦알림 조건¦Alert condition⟧">${[["ge","⟦이 가격 이상¦At or above⟧"],["le","⟦이 가격 이하¦At or below⟧"],["up","⟦% 오르면¦Rises by %⟧"],["dn","⟦% 내리면¦Falls by %⟧"]].map(o=>`<option value="${o[0]}" ${o[0]===d?"selected":""}>${o[1]}</option>`).join("")}</select><input id="${p}Price" inputmode="decimal" value="${a?(pc?a.pct:a.price):""}" aria-label="⟦목표가(달러) 또는 변동률(%)¦Target price in dollars, or percent⟧" placeholder="${pc?"⟦예: 5 (%)¦e.g. 5 (%)⟧":"⟦목표가 ($)¦Target price ($)⟧"}">`}
window.alKind=p=>{const v=document.getElementById(p+"Dir").value,i=document.getElementById(p+"Price"),pc=v==="up"||v==="dn";if(pc!==/%/.test(i.placeholder))i.value="";i.placeholder=v==="up"||v==="dn"?"⟦예: 5 (%)¦e.g. 5 (%)⟧":"⟦목표가 ($)¦Target price ($)⟧"};
// 입력값 → {price,dir,pct?,from?}. 잘못된 값이면 안내하고 null
function alRead(p,now){
  const v=parseFloat(String((document.getElementById(p+"Price")||{}).value||"").replace(/[,$%\s]/g,"")),k=(document.getElementById(p+"Dir")||{}).value||"ge";
  if(!(v>0)){toast("⟦숫자를 입력해 주세요.¦Enter a number.⟧");return null}
  if(k==="ge"||k==="le")return {price:v,dir:k};
  if(k==="dn"&&v>=100){toast("⟦내림 비율은 100%보다 작아야 해요.¦A fall must be less than 100%.⟧");return null}
  if(!(now>0)){toast("⟦현재가를 아직 받지 못했어요. 잠시 후 다시 시도해 주세요.¦The current price isn’t loaded yet. Try again in a moment.⟧");return null}
  return {price:+(now*(1+(k==="up"?v:-v)/100)).toFixed(now<1?4:2),dir:k==="up"?"ge":"le",pct:v,from:now};
}
function alertSetter(sym,name){
  const mine=getList("alerts").filter(a=>a.ticker===sym&&!a.done);
  return `<div class="aibox" style="margin-top:16px"><div style="font-size:13px;font-weight:700;margin-bottom:10px">⟦🔔 가격 알림¦🔔 Price Alerts⟧</div>
    <div class="al-f">${alForm("al")}<button class="btn-sm" onclick="addAlert('${sym}','${jsq(name)}')">⟦추가¦Add⟧</button></div>
    ${mine.length?`<div style="margin-top:10px">${mine.map(a=>`<div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;padding:6px 0;border-top:1px solid var(--line)"><span>${alCond(a)}</span><button class="al-x" onclick="delAlert(${a.id})">⟦삭제¦Delete⟧</button></div>`).join("")}</div>`:'<div style="font-size:11.5px;color:var(--sub);margin-top:8px">⟦브라우저 알림을 허용하면 목표가 도달 시 알려드려요. (사이트가 열려 있을 때 감지 · 이 기기 기준)¦Allow browser notifications to get an alert when your target price is reached. (Detected while the site is open · This device only)⟧</div>'}
  </div>`;
}
window.addAlert=(sym,name)=>{const d=state.data,now=d&&d.symbol===sym&&d.quote?d.quote.price:null,c=alRead("al",now);if(!c)return;
  const list=getList("alerts");if(list.some(a=>!a.done&&a.ticker===sym&&a.dir===c.dir&&a.price===c.price)){toast("⟦같은 알림이 이미 있어요.¦You already have this alert.⟧");return}
  const a={id:Date.now(),ticker:sym,name,...c,done:false};list.push(a);setList("alerts",list);
  try{if(window.Notification&&Notification.permission==="default")Notification.requestPermission()}catch{}startAlertPoll();toast("⟦알림 추가됨:¦Alert added:⟧ "+sym+" "+alCond(a));render()};
window.alEdit=id=>{window._alEd=window._alEd===id?null:id;renderAlerts();const i=document.getElementById("aePrice");if(i)i.focus()};
window.alSave=async id=>{const a=getList("alerts").find(x=>x.id===id);if(!a)return;let now=null;const k=document.getElementById("aeDir").value;
  if(k==="up"||k==="dn"){try{now=(await finApi("quote",{symbol:a.ticker})).price}catch(e){}}
  if(!document.getElementById("aePrice"))return;const c=alRead("ae",now);if(!c)return;
  setList("alerts",getList("alerts").map(x=>x.id===id?{id:x.id,ticker:x.ticker,name:x.name,...c,done:false}:x));window._alEd=null;startAlertPoll();toast("⟦알림을 저장했어요.¦Alert saved.⟧");render()};
window.alClear=()=>{setList("alerts",getList("alerts").filter(a=>!a.done));render()};
window.delAlert=(id)=>{setList("alerts",getList("alerts").filter(a=>a.id!==id));render()};
function fireAlert(a,price){const msg=a.ticker+" $"+fmtP(price)+" ⟦— 목표¦— target⟧ "+(a.dir==="ge"?"≥":"≤")+" $"+fmtP(a.price)+" ⟦도달¦reached⟧";try{if(window.Notification&&Notification.permission==="granted"){new Notification("⟦ASTRO IRON 가격 알림¦ASTRO IRON Price Alert⟧",{body:msg});return}}catch{}toast("🔔 "+msg)}
async function checkAlerts(){
  const list=getList("alerts").filter(a=>!a.done);if(!list.length){stopAlertPoll();return}
  const syms=[...new Set(list.map(a=>a.ticker))];const prices={};
  for(let i=0;i<syms.length;i+=30){try{const r=await finApi("quotes",{symbols:syms.slice(i,i+30).join(",")});Object.keys(r.quotes||{}).forEach(k=>{prices[k]=r.quotes[k].price})}catch{}}
  let changed=false;const all=getList("alerts");
  all.forEach(a=>{if(a.done)return;const p=prices[a.ticker];if(p==null)return;const hit=a.dir==="ge"?p>=a.price:p<=a.price;if(hit){a.done=true;a.hitPrice=p;a.hitAt=Date.now();changed=true;fireAlert(a,p)}});
  if(changed){setList("alerts",all);if(state.view==="alerts"||state.view==="home")keepTyping("app",render)}
}
function startAlertPoll(){if(window._alertPoll)return;checkAlerts();window._alertPoll=setInterval(checkAlerts,60000)}
function stopAlertPoll(){if(window._alertPoll){clearInterval(window._alertPoll);window._alertPoll=null}}
window.shareStock=async(sym)=>{
  const low=(sym||"").toLowerCase();
  // 공유 링크는 크롤러(카톡·X 등)가 종목별 미리보기를 읽도록: 랜딩 있으면 정적 랜딩, 없으면 실주소 경로
  const url=SEO_PAGES.has(low)?(location.origin+"⟦/stocks/¦/en/stocks/⟧"+low+".html"):(location.origin+"⟦/stock/¦/en/stock/⟧"+sym);
  let txt=sym+" ⟦· ASTRO IRON에서 실시간 시세·AI 분석 보기¦· View real-time quotes and AI analysis on ASTRO IRON⟧";
  try{const d=state.data;if(d&&d.symbol===sym&&d.quote&&d.quote.price!=null){const nm=(d.profile&&d.profile.name)||sym;const c=d.quote.changePercent;txt=nm+" ("+sym+") $"+fmtP(d.quote.price)+(c==null?"":" "+chgTxt(c))+" · ASTRO IRON";}}catch(e){}
  if(navigator.share){try{await navigator.share({title:"ASTRO IRON · "+sym,text:txt,url:url});try{trackEvent("share_stock",{ticker:sym})}catch(_){}return}catch(e){if(e&&e.name==="AbortError")return}}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(()=>toast("⟦링크 복사됨 ·¦Link copied ·⟧ "+url)).catch(()=>toast(url))}else toast(url);
};
function alRow(a,hit){const when=a.hitAt?new Date(a.hitAt).toLocaleString("⟦ko-KR¦en-US⟧",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"";
  return `<li class="wl-r" style="flex-wrap:wrap"><button type="button" class="wl-go" onclick="loadStock('${a.ticker}')"><span class="wl-n"><b>${esc(showName(a.ticker,a.name))}</b><small>${a.ticker} · ${alCond(a)}</small>${hit?`<em><span>${when?when+" · ":""}${a.hitPrice?"$"+fmtP(a.hitPrice)+"⟦에 도달¦ reached⟧":"⟦도달¦reached⟧"}</span></em>`:""}</span></button><button class="al-x" onclick="alEdit(${a.id})" aria-expanded="${window._alEd===a.id}">${hit?"⟦다시 켜기¦Set again⟧":"⟦수정¦Edit⟧"}</button><button class="al-x" onclick="delAlert(${a.id})">⟦삭제¦Delete⟧</button>${window._alEd===a.id?`<div class="al-f" style="flex:1 1 100%;padding:4px 0 10px">${alForm("ae",a)}<button class="btn-sm" onclick="alSave(${a.id})">⟦저장¦Save⟧</button></div>`:""}</li>`}
function renderAlerts(){
  const list=getList("alerts");const active=list.filter(a=>!a.done);const done=list.filter(a=>a.done);
  const needPerm=window.Notification&&Notification.permission!=="granted";const denied=window.Notification&&Notification.permission==="denied";
  document.getElementById("app").innerHTML=myTabs("alerts")+`<h1>⟦가격 알림¦Price alerts⟧</h1><p class="lede">⟦목표가에 도달하면 알림으로 알려드려요. (사이트가 열려 있을 때 1분 간격으로 감지)¦We’ll notify you when your target price is reached. (Checked every minute while the site is open)⟧</p>
  ${storeNote()}
  ${fbEnabled()&&FCM_VAPID_KEY?`<button class="btn-sm" style="margin-bottom:14px" onclick="enablePush()">⟦🔔 앱이 꺼져도 받는 백그라운드 푸시 켜기¦🔔 Turn on background push notifications, even when the app is closed⟧</button>`:""}
  ${needPerm?`<div class="aiwarn" style="margin-bottom:16px">⟦브라우저 알림이 꺼져 있어요.¦Browser notifications are off.⟧${denied?" ⟦브라우저 주소창의 자물쇠 → 알림 허용으로 바꿔주세요.¦Change notification permissions using the lock icon in your browser’s address bar.⟧":' <button class="btn-g" onclick="reqNotif()">⟦알림 허용¦Allow notifications⟧</button>'} ⟦알림을 못 받아도 사이트 안에서는 배너로 표시됩니다.¦Alerts will still appear as banners on the site.⟧</div>`:""}
  ${active.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:40px 20px;text-align:center;color:var(--sub);font-size:14px">⟦설정된 알림이 없어요.¦No alerts set.⟧<br/>⟦종목을 검색해¦Search for a stock and open the⟧ <b>⟦개요 탭¦Overview tab⟧</b>⟦에서 목표가나 변동률을 추가하세요.¦ to add a target price or percent move.⟧</div>':`<ul class="card wll">${active.map(a=>alRow(a,false)).join("")}</ul>`}
  ${done.length?`<div class="wl-top" style="margin:22px 0 10px"><h2 style="margin:0;font-size:14.5px">⟦도달한 알림¦Triggered alerts⟧</h2><button class="al-x" onclick="alClear()">⟦기록 비우기¦Clear history⟧</button></div><ul class="card wll">${done.sort((x,y)=>(y.hitAt||0)-(x.hitAt||0)).map(a=>alRow(a,true)).join("")}</ul>`:""}`;
}
// 딥링크(해시 라우팅)
function setDocMeta(){
  try{
    var t="⟦ASTRO IRON · 미국주식 실시간 시세·AI 분석¦ASTRO IRON · Real-Time US Stock Quotes and AI Analysis⟧";
    var d="⟦FOMC 성명·CPI·고용보고서 등 미국 증시를 움직이는 공식 발표를 한국어로 가장 먼저. 직전 대비 바뀐 문장 비교와 발표 알림, 미국주식 실시간 시세·차트·AI 분석까지 무료.¦Fed FOMC statements, CPI and jobs reports as soon as they're released — with line-by-line changes vs. the previous release and alerts, plus free real-time US stock quotes, charts and AI analysis.⟧";
    var canon=location.origin+"⟦/¦/en/⟧";
    if(state.view==="stock"&&state.symbol){
      ⟦var nm=koName(state.symbol)||(state.data&&state.data.profile&&state.data.profile.name)||state.symbol;¦var nm=(state.data&&state.data.profile&&state.data.profile.name)||state.symbol;⟧
      var p=state.data&&state.data.quote&&state.data.quote.price;
      t=nm+" ("+state.symbol+"⟦) 주가 실시간·차트·AI 분석 | ASTRO IRON¦) Real-Time Stock Prices, Charts, and AI Analysis | ASTRO IRON⟧";
      d=nm+"("+state.symbol+"⟦) 실시간 주가¦) Real-time stock prices⟧"+(p!=null?" $"+fmtP(p):"")+" ⟦· 차트·재무·배당·투자의견·최근 뉴스·AI 분석을 한국어로.¦· Charts, financials, dividends, analyst ratings, recent news, and AI analysis.⟧";
      canon=SEO_PAGES.has(String(state.symbol).toLowerCase())?location.origin+"⟦/stocks/¦/en/stocks/⟧"+String(state.symbol).toLowerCase()+".html":location.origin+"⟦/stock/¦/en/stock/⟧"+state.symbol; // 정적 종목 페이지가 있으면 그쪽이 대표 주소
    } else if(state.view==="news"){ t="⟦미국·세계 증시 뉴스 실시간 | ASTRO IRON¦Live US and Global Stock Market News | ASTRO IRON⟧"; d="⟦미국 증시 헤드라인과 전세계 뉴스를 한국어로. AI 요약·감성분석 제공.¦US market headlines and global news. AI summaries and sentiment analysis included.⟧"; }
    else if(state.view==="map"){ t="⟦세계 뉴스 지도 · 나라별 오늘의 소식 | ASTRO IRON¦Global News Map · Today’s News by Country | ASTRO IRON⟧"; d="⟦세계 지도에서 나라를 눌러 그 나라 오늘의 경제·국내 뉴스를 한국어로 확인하세요.¦Select a country on the world map to read today's business and national headlines from that country.⟧"; }
    else if(state.view==="cal"){ t="⟦전세계 경제 캘린더 · FOMC·ECB·BoJ·한국은행 | ASTRO IRON¦Global Economic Calendar · FOMC, ECB, BoJ, Bank of Korea | ASTRO IRON⟧"; d="⟦미국·유럽·일본·한국·중국 중앙은행 금리결정과 주요 지표·관심종목 실적 일정을 한눈에.¦See rate decisions from the US, Europe, Japan, South Korea, and China, along with key indicators and earnings dates for your watchlist.⟧"; }
    else if(state.view==="my"){ t="⟦내 종목 · 관심종목·포트폴리오·알림 | ASTRO IRON¦My stocks · Watchlist, Portfolio, Alerts | ASTRO IRON⟧"; d="⟦관심종목, 포트폴리오, 가격 알림, 모의투자를 한곳에서. 로그인 없이 바로 쓸 수 있어요.¦Your watchlist, portfolio, price alerts and paper trading in one place. No sign-in needed.⟧"; }
    document.title=t;
    var setM=function(sel,attr,val){var el=document.querySelector(sel);if(el)el.setAttribute(attr,val)};
    setM('meta[name="description"]','content',d);
    setM('link[rel="canonical"]','href',canon);
    setM('meta[property="og:title"]','content',t);
    setM('meta[property="og:description"]','content',d);
    setM('meta[property="og:url"]','content',canon);
    setM('meta[name="twitter:title"]','content',t);
    setM('meta[name="twitter:description"]','content',d);
    try{gaPage()}catch(e){}
  }catch(e){}
}
// ═══ 주소와 뒤로가기 ═══
// 화면을 옮기면 방문 기록을 하나 더해 뒤로가기로 앞 화면에 돌아가고, 보던 탭과 위치를 되살림.
// 창(뉴스 읽기·로그인·주문 등)을 열 때도 하나 더해, 휴대폰의 뒤로가기가 사이트를 떠나지 않고 창만 닫음.
// history.state: k 화면 번호, tab 종목 탭, q 찾지 못한 검색어, dlg 열린 창 수
const _nav={rep:true,k:"",sym:"",pos:{},left:false,wait:0,dl:[],fo:{}};
function routeUrl(){
  const b="⟦/¦/en/⟧";
  if(state.view==="stock")return state.symbol?b+"stock/"+state.symbol:b+"#stock";
  return b+(state.view&&state.view!=="home"?"#"+state.view:"");
}
const navHere=()=>location.pathname+location.hash===routeUrl();
const adHash=()=>location.hash==="#google_vignette"; // 전면 광고가 떠 있는 동안 구글이 주소 끝에 붙였다 떼는 표시(화면 이름이 아님)
function toY(y){try{window.scrollTo({top:y,left:0,behavior:"instant"})}catch(e){window.scrollTo(0,y)}}
// 화면을 떠날 때: 보던 위치를 적어 둠
function navLeave(){if(_nav.left)return;_nav.left=true;if(_nav.k)_nav.pos[_nav.k]=Math.round(window.scrollY);const c=_seen.get(_nav.sym);if(c)c.t=Date.now()}
function syncHash(){try{
  if(_nav.wait||!window._bootT||(adHash()&&_nav.url===routeUrl()))return; // 창을 닫아 되돌아가는 중(끝나면 다시 불림)이거나, 아직 처음 주소를 읽기 전
  _nav.url=routeUrl();
  const st=history.state||{},here=navHere(),tab=state.view==="stock"&&state.tab!=="overview"?state.tab:"",q=state.view==="stock"&&!state.symbol?state.q||"":"";
  _nav.left=false;_nav.sym=state.view==="stock"?state.symbol:"";
  if(here&&st.k){_nav.k=st.k;if((st.tab||"")!==tab||(st.q||"")!==q)history.replaceState({...st,tab,q},"");return}
  const next={k:_nav.rep&&st.k?st.k:Date.now().toString(36)+Math.random().toString(36).slice(2,6),tab,q,dlg:0};
  if(here)history.replaceState(next,"");
  else if(_nav.rep||st.dlg)history.replaceState(next,"",routeUrl()); // 처음 열 때·뒤로 왔을 때·창 안에서 옮길 때는 지금 기록을 바꿈
  else history.pushState(next,"",routeUrl());
  _nav.k=next.k;if(!here&&!_nav.rep)toY(0);
}catch(e){}}
function routeFromHash(back){
  let h="";try{h=decodeURIComponent((location.hash||"").replace(/^#/,"")).trim()}catch(e){}
  if(h&&!adHash()){
    if(h.toLowerCase().startsWith("stock/")){const sym=h.slice(6).toUpperCase();if(sym){loadStock(sym,back);return}}
    if(h==="stock"&&back&&back.q){loadStock(back.q,back);return}
    if(h==="market"||h==="stock"||/^(ct|loginerr)=/.test(h)){switchView("home");return}
    if(h==="board"){switchView("my");return}
    if(["home","watchlist","portfolio","paper","calc","alerts","my","cal","compare","news","map"].includes(h)){switchView(h);return}
    loadStock(h.toUpperCase(),back);return}
  var mp=(location.pathname||""⟦).match(/^\/stock\/([A-Za-z0-9.]¦).match(/^\/en\/stock\/([A-Za-z0-9.]⟧{1,6})\/?$/);
  if(mp){loadStock(mp[1].toUpperCase(),back);return}
  switchView("home")}
window.routeFromHash=routeFromHash;
// 주소에 맞는 화면을 열고 위치를 되살림(방문 기록은 늘리지 않음)
function navRoute(){const s=history.state||{};_nav.rep=true;try{routeFromHash(s)}finally{_nav.rep=false}restoreY(_nav.pos[s.k]||0)}
let _rsT=0;
function restoreY(y){ // 자료가 채워지며 화면이 길어지는 동안 맞춤. 이용자가 움직이면 바로 멈춤
  clearTimeout(_rsT);const t0=Date.now(),ev=["wheel","touchstart","mousedown","keydown"],stop=()=>{clearTimeout(_rsT);ev.forEach(n=>removeEventListener(n,stop,true))};let h=0,same=0;
  ev.forEach(n=>addEventListener(n,stop,{capture:true,passive:true}));
  (function step(){
    if(Math.abs(window.scrollY-y)>2)toY(y);
    const H=document.documentElement.scrollHeight;same=H===h&&Math.abs(window.scrollY-y)<=2?same+1:0;h=H;
    if(!y||same>=4||Date.now()-t0>3000)stop();else _rsT=setTimeout(step,150);
  })();
}
const DLG={newsReader:()=>closeNewsReader(),evInfoBg:e=>e.remove(),proModal:()=>hidePro(),inviteModal:()=>closeInvite(),briefModal:()=>closeBrief(),acctModal:()=>closeAcct(),axSheet:()=>axClose(),ppSheet:()=>closeSheet(),ppConfirmBg:e=>e.classList.remove("show")};
const dlgOpen=id=>{const e=document.getElementById(id);return !!e&&(id==="evInfoBg"||id==="axSheet"||e.classList.contains("show"))};
const DLGS=Object.keys(DLG).map(i=>"#"+i).join();
// 창이 닫히면 그 창을 열었던 단추로 초점을 돌려줌(글 쓰는 칸은 휴대폰 자판이 올라오므로 빼고). 이미 다른 곳으로 옮겨 갔으면 그대로 둠
function focusBack(ids){
  const a=document.activeElement;if(a&&a!==document.body&&!ids.some(id=>{const e=document.getElementById(id);return e&&e.contains(a)}))return;
  let f=_nav.fo[_nav.dl[_nav.dl.length-1]||""];if(!f)return;
  if(!f.isConnected)f=f.getAttribute("onclick")&&twins(f,document)[0];
  if(f&&!/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))f.focus({preventScroll:true});
}
// 새로 열린 창으로 초점을 옮김 → 키보드·화면 낭독기가 뒤 화면이 아니라 창에서 시작. 창이 제 모습을 갖춘 다음 장면에서 옮김(바로 옮기면 창이 깜빡임)
function dlgFocus(e){requestAnimationFrame(()=>{if(!e.isConnected||!dlgOpen(e.id)||e.contains(document.activeElement))return;e.tabIndex=-1;e.style.outline="none";e.focus({preventScroll:true})})}
// 열린 창 수와 방문 기록을 맞춤: 새 창이 열리면 기록을 더하고, ✕로 닫으면 그만큼 되돌아감
function dlgSync(){
  if(_nav.wait)return;
  const shut=_nav.dl.filter(id=>!dlgOpen(id));_nav.dl=_nav.dl.filter(dlgOpen);for(const id in DLG)if(!_nav.dl.includes(id)&&dlgOpen(id)){_nav.dl.push(id);dlgFocus(document.getElementById(id))}
  if(shut.length)focusBack(shut);
  try{
    const st=history.state||{},n=_nav.dl.length,d=st.dlg||0;
    if(n>d)for(let i=d+1;i<=n;i++)history.pushState({...st,dlg:i},"");
    else if(n<d)navDrop(d-n,n);
  }catch(e){}
}
// 닫힌 창의 기록만큼 되돌아감. 1초 안에 안 되면(돌아갈 기록이 없거나 브라우저가 느림) 다시 되돌아가지 않고 지금 기록의 창 수만 고침 → 늦게 되돌아가도 앞 화면으로 넘어가지 않음
function navDrop(by,left){_nav.wait=setTimeout(()=>{try{history.replaceState({...history.state,dlg:left},"")}catch(e){}navBack()},1000);history.go(-by)}
function navBack(){clearTimeout(_nav.wait);_nav.wait=0;syncHash();dlgSync()}
function navPop(){
  if(adHash())return;
  if(_nav.wait){navBack();return}
  const s=history.state||{};
  _nav.dl=_nav.dl.filter(dlgOpen);
  const shut=[];while(_nav.dl.length>(s.dlg||0)){const id=_nav.dl.pop();shut.push(id);try{DLG[id](document.getElementById(id))}catch(e){}}
  if(shut.length)focusBack(shut);
  if((s.dlg||0)>_nav.dl.length)try{history.replaceState({...s,dlg:_nav.dl.length},"")}catch(e){} // 앞으로 가기로 온, 이미 닫힌 창의 기록
  if(s.k&&s.k===_nav.k)return; // 같은 화면에서 창만 닫힘
  navLeave();navRoute();
}
function navInit(){
  _nav.rep=false;
  try{const s=history.state||{};
    if(s.dlg)navDrop(s.dlg,0); // 창을 연 채 새로고침하면 창은 없고 그 기록만 남음 → 뒤로가기가 헛돌지 않게
    const nt=(performance.getEntriesByType("navigation")[0]||{}).type;_nav.pos=JSON.parse(sessionStorage.getItem("axPos")||"{}")||{};
    if((nt==="back_forward"||nt==="reload")&&_nav.pos[s.k])restoreY(_nav.pos[s.k]);
  }catch(e){}
  addEventListener("popstate",navPop);
  addEventListener("focusin",e=>{const d=e.target.closest&&e.target.closest(DLGS);_nav.fo[d?d.id:""]=e.target});
  addEventListener("keydown",e=>{
    if(e.key!=="Escape")return;_nav.dl=_nav.dl.filter(dlgOpen);const id=_nav.dl[_nav.dl.length-1];if(!id)return;
    e.stopImmediatePropagation();if(e.isComposing)return;try{DLG[id](document.getElementById(id))}catch(x){}
  },true);
  addEventListener("hashchange",()=>{if(!adHash()&&!_nav.wait&&!navHere()){navLeave();navRoute()}});
  addEventListener("pagehide",()=>{try{_nav.left=false;navLeave();_nav.left=false;const p=Object.entries(_nav.pos).slice(-40);sessionStorage.setItem("axPos",JSON.stringify(Object.fromEntries(p)))}catch(e){}});
  try{const mo=new MutationObserver(l=>{l.forEach(m=>m.addedNodes.forEach(e=>{if(DLG[e.id])mo.observe(e,{attributes:true,attributeFilter:["class"]})}));dlgSync()});
    mo.observe(document.body,{childList:true});for(const id in DLG){const e=document.getElementById(id);if(e)mo.observe(e,{attributes:true,attributeFilter:["class"]})}
  }catch(e){}
}

// ═══ 종목 비교 ═══
function cmpTable(list){
  window._cmp=window._cmp||{};
  list.forEach(t=>{if(!window._cmp[t]){window._cmp[t]="loading";Promise.all([finApi("quote",{symbol:t}).catch(()=>null),finApi("financials",{symbol:t}).catch(()=>({metrics:{}})),finApi("sparkline",{symbol:t}).catch(()=>({spark:[]}))]).then(([q,f,sp])=>{window._cmp[t]={quote:q,fin:(f&&f.metrics)||{},spark:(sp&&sp.spark)||[]};if(state.view==="compare"){const b=document.getElementById("cmpBody");if(b)b.innerHTML=cmpTable(getList("compare"))}})}});
  if(!list.every(t=>window._cmp[t]&&window._cmp[t]!=="loading"))return '<div class="skel" style="height:240px"></div>';
  const chartRow=`<tr><td style="padding:12px 14px;color:var(--sub)">⟦최근 1개월¦Past month⟧</td>${list.map(t=>{const c=window._cmp[t];return `<td style="padding:10px 14px;text-align:right">${c.spark&&c.spark.length>1?`<div style="display:inline-block">${sparkline(c.spark,c.spark.at(-1)>=c.spark[0])}</div>`:'<span style="color:var(--faint)">—</span>'}</td>`}).join("")}</tr>`;
  const rows=[
    ["⟦현재가¦Current price⟧",t=>{const q=window._cmp[t].quote;return q&&q.price!=null?"$"+fmtP(q.price):"—"}],
    ["⟦등락률¦Change (%)⟧",t=>{const q=window._cmp[t].quote;if(!q||q.changePercent==null)return "—";const up=q.changePercent>=0;return `<span style="color:${up?"var(--up)":"var(--down)"}">${up?"+":""}${fmt2(q.changePercent)}%</span>`}],
    ["PER",t=>fmt(window._cmp[t].fin.per,1)],
    ["PBR",t=>fmt(window._cmp[t].fin.pbr,2)],
    ["ROE",t=>window._cmp[t].fin.roe!=null?fmt(window._cmp[t].fin.roe,1)+"%":"—"],
    ["EPS",t=>epsTxt(window._cmp[t].fin.eps,window._cmp[t].fin.epsCurrency)],
    ["⟦배당수익률¦Dividend yield⟧",t=>window._cmp[t].fin.dividendYield!=null?fmt(window._cmp[t].fin.dividendYield,2)+"%":"—"],
    ["⟦베타¦Beta⟧",t=>fmt(window._cmp[t].fin.beta,2)],
    ["⟦52주 최고¦52-week high⟧",t=>window._cmp[t].fin.high52?"$"+fmtP(window._cmp[t].fin.high52):"—"],
    ["⟦52주 최저¦52-week low⟧",t=>window._cmp[t].fin.low52?"$"+fmtP(window._cmp[t].fin.low52):"—"],
  ];
  return `<div class="card" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr><th style="text-align:left;padding:12px 14px;font-size:12px;color:var(--faint)">⟦지표¦Metrics⟧</th>${list.map(t=>`<th style="text-align:right;padding:12px 14px;font-family:Inter"><button type="button" class="tkb" onclick="loadStock('${t}')">${esc(t)} →</button></th>`).join("")}</tr></thead><tbody>${chartRow}${rows.map(r=>`<tr style="border-top:1px solid var(--line)"><td style="padding:11px 14px;color:var(--sub)">${r[0]}</td>${list.map(t=>`<td style="text-align:right;padding:11px 14px;font-family:Inter;font-weight:600">${r[1](t)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p style="font-size:11px;color:var(--faint);margin-top:10px">⟦지표는 Finnhub 기준 · 종목 헤더를 누르면 상세 분석으로 이동¦Metrics from Finnhub · Select a stock header to view detailed analysis⟧</p>`;
}
function renderCompare(){
  const list=getList("compare");
  document.getElementById("app").innerHTML=`<h1>⟦종목 비교¦Compare Stocks⟧</h1><p class="lede">⟦최대 3개 종목을 나란히 비교해요. 티커를 추가해 보세요.¦Compare up to 3 stocks side by side. Add a ticker to get started.⟧</p>
  <div class="srow" id="searchWrap" style="margin-bottom:14px"><input id="cmpIn" aria-label="⟦비교할 종목 추가¦Add a stock to compare⟧" placeholder="⟦티커 추가 · 예) NVDA, AAPL¦Add ticker · e.g. NVDA, AAPL⟧" ${list.length>=3?"disabled":""} autocomplete="off"/><button class="btn" onclick="addCompare()" ${list.length>=3?"disabled":""}>⟦추가¦Add⟧</button></div>
  ${list.length?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${list.map(t=>`<span class="tk"><b>${esc(t)}</b><button type="button" class="tkb" onclick="delCompare('${t}')" aria-label="⟦${esc(t)} 빼기¦Remove ${esc(t)}⟧" style="color:var(--faint);margin:-8px -10px -8px 0;padding:8px 10px;font-weight:700">✕</button></span>`).join("")}</div>`:""}
  <div id="cmpBody">${list.length<2?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:40px 20px;text-align:center;color:var(--faint);font-size:14px">⟦2개 이상 추가하면 비교표가 나타나요.¦Add at least 2 stocks to see a comparison.⟧<br/><span style="font-size:12px;color:var(--sub)">⟦예) NVDA · AMD · TSM¦e.g. NVDA · AMD · TSM⟧</span></div>':cmpTable(list)}</div>`;
  bindCompareSearch();
}
window.addCompare=()=>{const el=document.getElementById("cmpIn");let t=(el&&el.value||"").trim().toUpperCase().replace(/\s+/g,"");if(!/^[A-Z0-9.]{1,6}$/.test(t))return;const list=getList("compare");if(list.includes(t)||list.length>=3)return;list.push(t);setList("compare",list);renderCompare()};
window.delCompare=(t)=>{setList("compare",getList("compare").filter(x=>x!==t));renderCompare()};
window.exportPortfolioCSV=()=>{const p=getList("portfolio");if(!p.length)return;const rows=[["⟦티커¦Ticker⟧","⟦수량¦Shares⟧","⟦평단(USD)¦Average cost (USD)⟧","⟦현재가(USD)¦Current price (USD)⟧","⟦평가금액(USD)¦Market value (USD)⟧","⟦손익(USD)¦Gain or loss (USD)⟧","⟦수익률(%)¦Return (%)⟧"]];p.forEach(h=>{const q=pQ[h.ticker];const pnl=q?(q.price-h.price)*h.qty:"";const pct=q?((q.price-h.price)/h.price*100).toFixed(2):"";rows.push([h.ticker,h.qty,h.price,q?q.price:"",q?(q.price*h.qty).toFixed(2):"",pnl===""?"":pnl.toFixed(2),pct])});const csv="\ufeff"+rows.map(r=>r.join(",")).join("\r\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="astroiron_portfolio.csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
window.addCompareTicker=(t)=>{t=(t||"").toUpperCase();const list=getList("compare");if(!/^[A-Z0-9.]{1,6}$/.test(t)||list.includes(t)||list.length>=3){closeAc();return}list.push(t);setList("compare",list);closeAc();renderCompare()};
function bindCompareSearch(){bindAc("cmpIn","compare",()=>addCompare())}

// ═══ 라우터 ═══
// ═══ 뷰: 캘린더 (월 그리드 · 경제일정 + 개인일정) ═══
function calUpcoming(){
  var today=new Date();today.setHours(0,0,0,0);var todayStr=today.toISOString().slice(0,10);
  var items=[];
  (typeof ECON_EVENTS!=="undefined"?ECON_EVENTS:[]).forEach(function(e){if(e.d>=todayStr)items.push({d:e.d,t:e.t,kind:"econ"})});
  var em=window._earnCal||{};Object.keys(em).forEach(function(d){if(d>=todayStr)(em[d]||[]).forEach(function(tk){items.push({d:d,t:tk+" ⟦실적 발표¦earnings⟧",kind:"earn",tk:tk})})});
  getList("mycal").forEach(function(e){if(e.d>=todayStr)items.push({d:e.d,t:e.title,kind:"mine"})});
  items.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});items=items.slice(0,10);
  if(!items.length)return "";
  var col={econ:"#3B6FE0",earn:"var(--up)",mine:"var(--steel)"};
  var rows=items.map(function(e){var dd=econDday(e.d);var dtxt=dd===0?"⟦오늘¦Today⟧":dd===1?"⟦내일¦Tomorrow⟧":"D-"+dd;var attr=e.kind==="earn"?'onclick="loadStock(\''+e.tk+'\')"':e.kind==="econ"?'onclick="evInfo(this.dataset.ev)" data-ev="'+esc(e.t)+'"':'';var cur=attr?';cursor:pointer':'';return '<div '+attr+' style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-top:1px solid var(--line)'+cur+'"><span style="width:8px;height:8px;border-radius:2px;background:'+col[e.kind]+';flex:0 0 auto"></span><span style="flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(e.t)+(e.kind==="econ"?' <span style="color:var(--steel);font-size:11px">ⓘ</span>':'')+'</span><span style="font-size:11.5px;font-weight:700;color:var(--faint);white-space:nowrap">'+dtxt+' · '+e.d.slice(5).replace("-","/")+'</span></div>';}).join("");
  return '<div class="card" style="margin-top:16px"><div style="padding:12px 16px 2px;font-size:13px;font-weight:800">⟦다가오는 일정¦Upcoming Events⟧</div><div style="padding:0 14px 10px">'+rows+'</div></div>';
}
function renderMyCal(){
  const app=document.getElementById("app");if(!app)return;
  const now=new Date();
  if(!window._calYM)window._calYM={y:now.getFullYear(),m:now.getMonth()};
  const y=window._calYM.y,m=window._calYM.m;
  const startWd=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate();
  const pad=n=>String(n).padStart(2,"0");
  const todayStr=new Date().toISOString().slice(0,10);
  const mycal=getList("mycal");
  const evOf=ds=>({econ:(typeof ECON_EVENTS!=="undefined"?ECON_EVENTS:[]).filter(e=>e.d===ds),mine:mycal.filter(e=>e.d===ds),earn:((window._earnCal&&window._earnCal[ds])||[])});
  const total=Math.ceil((startWd+dim)/7)*7;let cells="";
  for(let idx=0;idx<total;idx++){
    const dn=idx-startWd+1;
    if(dn<1||dn>dim){cells+='<div class="calc-cell calc-out"></div>';continue}
    const ds=y+"-"+pad(m+1)+"-"+pad(dn),o=evOf(ds),dow=idx%7,nc=dow===0?"color:var(--wk-sun)":dow===6?"color:var(--wk-sat)":"";
    let lab="",shown=0;
    o.econ.slice(0,1).forEach(e=>{lab+='<div class="calc-ev calc-econ">'+esc(e.t.replace(/\s*\(.*\)/,""))+'</div>';shown++});
    (o.earn||[]).slice(0,2).forEach(t=>{lab+='<div class="calc-ev calc-earn">⟦실적¦Earnings⟧ '+esc(t)+'</div>';shown++});
    o.mine.slice(0,2).forEach(e=>{lab+='<div class="calc-ev calc-mine">'+esc(e.title)+'</div>';shown++});
    const more=(o.econ.length+o.mine.length+(o.earn?o.earn.length:0))-shown;
    cells+='<div class="calc-cell'+(window._calSel===ds?' calc-sel':'')+'" onclick="calPick(\''+ds+'\')"><div class="calc-num" style="'+nc+'">'+(ds===todayStr?'<span class="calc-today">'+dn+'</span>':dn)+'</div>'+lab+(more>0?'<div class="calc-more">+'+more+'</div>':'')+'</div>';
  }
  let panel="";
  if(window._calSel){
    const ds=window._calSel,o=evOf(ds),dt=new Date(ds+"T00:00:00");
    panel='<div class="card" style="margin-top:16px"><div style="padding:14px 18px 4px"><h2 style="font-size:15px">'⟦+(dt.getMonth()+1)+'월 '+dt.getDate()+'일 ('+¦+dt.toLocaleDateString(⟧"⟦일월화수목금토¦en-US⟧"⟦[dt.getDay()]+¦,{weekday:"short",month:"short",day:"numeric"})+⟧'⟦)¦⟧</h2></div><div style="padding:2px 18px 8px">'+
      o.econ.map(e=>'<div role="button" tabindex="0" onclick="evInfo(this.dataset.ev)" data-ev="'+esc(e.t)+'" style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px;cursor:pointer"><span style="width:8px;height:8px;border-radius:2px;background:var(--accent);flex:0 0 auto"></span>'+esc(e.t)+'<span style="color:var(--steel);font-size:11px;margin-left:4px">⟦ⓘ 설명¦ⓘ Details⟧</span></div>').join("")+
      (o.earn||[]).map(t=>'<div style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px"><span style="width:8px;height:8px;border-radius:2px;background:var(--up);flex:0 0 auto"></span><b onclick="loadStock(\''+esc(t)+'\')" style="cursor:pointer">'+esc(t)+'</b> ⟦실적 발표¦earnings⟧<span style="color:var(--faint);font-size:11px;margin-left:4px">⟦· 관심종목¦· Watchlist⟧</span></div>').join("")+
      o.mine.map(e=>'<div style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px"><span style="width:8px;height:8px;border-radius:2px;background:var(--steel);flex:0 0 auto"></span><span style="flex:1;min-width:0">'+(e.t?'<b>'+esc(e.t)+'</b> ':'')+esc(e.title)+(e.note?'<span style="color:var(--faint);font-size:11px"> · '+esc(e.note)+'</span>':'')+'</span><button onclick="delMyCal('+e.id+')" style="font-size:11px;color:var(--faint);background:none;border:none">⟦삭제¦Delete⟧</button></div>').join("")+
      ((o.econ.length+o.mine.length+(o.earn?o.earn.length:0))===0?'<div style="font-size:12.5px;color:var(--faint);padding:6px 0">⟦등록된 일정이 없어요.¦No events added.⟧</div>':"")+
      '</div><div style="padding:8px 18px 16px;border-top:1px solid var(--line)"><div style="display:flex;gap:8px;margin:10px 0 8px"><input id="calT" type="time" style="padding:8px 10px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="calTitle" aria-label="⟦일정 제목¦Event title⟧" maxlength="60" placeholder="⟦일정 제목¦Event title⟧" style="flex:1;min-width:0;padding:9px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/></div><input id="calNote" aria-label="⟦메모(선택)¦Note (optional)⟧" maxlength="200" placeholder="⟦메모 (선택)¦Note (optional)⟧" style="width:100%;padding:9px 12px;margin-bottom:8px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addMyCal()">⟦이 날짜에 일정 추가¦Add event on this date⟧</button></div></div>';
  }
  app.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><button class="btn-g" style="font-size:20px;padding:2px 12px" onclick="calNav(-1)">‹</button><h1 style="margin:0;font-size:20px">'+y+'. '+(m+1)+'.</h1><button class="btn-g" style="font-size:20px;padding:2px 12px" onclick="calNav(1)">›</button></div><p class="lede" style="margin-bottom:12px">⟦파란=전세계 경제일정(🇺🇸미국·🇪🇺유럽·🇯🇵일본·🇰🇷한국·🇨🇳중국·🇬🇧영국),¦Blue = global economic events (🇺🇸US · 🇪🇺Europe · 🇯🇵Japan · 🇰🇷South Korea · 🇨🇳China · 🇬🇧UK),⟧ <span style="color:var(--up);font-weight:700">⟦초록=관심종목 실적¦Green = watchlist earnings⟧</span>⟦, 회색=내 일정. 날짜를 눌러 개인 일정을 추가하세요.¦, gray = your events. Select a date to add a personal event.⟧</p><div class="calc-grid calc-head">'+["⟦일¦Sun⟧","⟦월¦Mon⟧","⟦화¦Tue⟧","⟦수¦Wed⟧","⟦목¦Thu⟧","⟦금¦Fri⟧","⟦토¦Sat⟧"].map((w,i)=>'<div class="calc-wd" style="'+(i===0?'color:var(--wk-sun)':i===6?'color:var(--wk-sat)':'')+'">'+w+'</div>').join("")+'</div><div class="calc-grid">'+cells+'</div>'+calUpcoming()+panel;var _ek=y+'|'+m+'|'+getList('watchlist').length;if(window._earnCalKey!==_ek){window._earnCalKey=_ek;setTimeout(loadEarningsCal,20)}
}
window.toggleHomeMore=()=>{state.homeMore=!state.homeMore;render()};
window.calNav=(d)=>{let y=window._calYM.y,m=window._calYM.m+d;if(m<0){m=11;y--}if(m>11){m=0;y++}window._calYM={y,m};render()};
window.calPick=(ds)=>{window._calSel=(window._calSel===ds?null:ds);render()};
window.addMyCal=()=>{const ds=window._calSel;if(!ds){toast("⟦날짜를 먼저 선택하세요¦Select a date first⟧");return}const t=(document.getElementById("calT")||{}).value,title=((document.getElementById("calTitle")||{}).value||"").trim(),note=((document.getElementById("calNote")||{}).value||"").trim();if(!title){toast("⟦제목을 입력해 주세요¦Enter a title⟧");return}setList("mycal",[...getList("mycal"),{id:Date.now(),d:ds,t,title,note}]);toast("⟦일정이 추가됐어요¦Event added⟧");render()};
window.delMyCal=(id)=>{setList("mycal",getList("mycal").filter(e=>e.id!==id));render()};
// ═══ 경제일정 설명 팝업 (클릭 → 무엇/왜/영향/체크 + 최근 결과 AI) ═══
const EVKB=[
 {k:/FOMC|연준|연방공개시장/i,t:"⟦FOMC · 미 연준 기준금리 결정¦FOMC · Fed Interest Rate Decision⟧",def:"⟦미국 중앙은행(Fed)이 기준금리를 올릴지·내릴지·동결할지 정하고, 향후 금리 경로 전망(점도표)을 함께 공개합니다.¦The US central bank (Fed) decides whether to raise, lower, or hold interest rates and releases its outlook for the future rate path (dot plot).⟧",who:"⟦연 8회 · 미국 연방준비제도(FOMC)¦8 times a year · US Federal Reserve (FOMC)⟧",why:"⟦미국 금리는 전 세계 주식·채권·환율·코인 가격의 기준점이라 가장 영향이 큰 이벤트입니다.¦US interest rates set the benchmark for global stocks, bonds, currencies, and crypto, making this a high-impact event.⟧",impact:"⟦금리 인하(비둘기)면 → 주식·성장주·비트코인 강세, 달러 약세. 인상·매파적이면 → 증시 약세, 달러 강세.¦A rate cut (dovish) can lift stocks, growth stocks, and Bitcoin while weakening the dollar. A rate hike or hawkish tone can weigh on stocks and strengthen the dollar.⟧",watch:"⟦금리 결정 자체보다 파월 의장 회견과 점도표(향후 인하 횟수)가 시장을 더 움직입니다.¦Markets often move more on Chair Powell’s press conference and the dot plot (projected number of cuts) than on the rate decision itself.⟧"},
 {k:/CPI|소비자물가/i,t:"⟦CPI · 소비자물가지수¦CPI · Consumer Price Index⟧",def:"⟦한 달간 물가가 얼마나 올랐는지 보여주는 대표 인플레이션 지표입니다.¦A key inflation measure showing how much prices changed over the past month.⟧",who:"⟦매월 · 미국 노동부¦Monthly · US Department of Labor⟧",why:"⟦인플레이션은 연준 금리 결정의 핵심 변수라, CPI가 금리 방향을 좌우합니다.¦Inflation is a key factor in Fed rate decisions, so CPI can influence the direction of interest rates.⟧",impact:"⟦예상보다 높으면 → 금리 인하 지연 우려로 증시 약세·달러 강세. 낮으면 → 안도 랠리·달러 약세.¦A higher-than-expected reading can delay rate cuts, weighing on stocks and strengthening the dollar. A lower reading can spark a relief rally and weaken the dollar.⟧",watch:"⟦헤드라인보다 변동성 큰 항목을 뺀¦The more volatile components are excluded from the headline figure in the⟧ '⟦근원(Core) CPI¦Core CPI⟧'⟦, 전년比·전월比 수치.¦, reported year over year and month over month.⟧"},
 {k:/ECB/i,t:"⟦ECB · 유럽중앙은행 기준금리¦ECB · European Central Bank Interest Rate⟧",def:"⟦유로존 21개국의 기준금리를 결정합니다.¦Sets interest rates for the 21 eurozone countries.⟧",who:"⟦약 6주마다 · 유럽중앙은행¦About every 6 weeks · European Central Bank⟧",why:"⟦유로화 가치와 유럽 증시, 나아가 글로벌 위험선호에 영향을 줍니다.¦Affects the euro, European stocks, and global risk appetite.⟧",impact:"⟦인하 → 유로 약세·유럽 증시 강세. 라가르드 총재 발언이 방향을 좌우.¦A rate cut can weaken the euro and lift European stocks. President Lagarde’s comments can set the direction.⟧",watch:"⟦금리 결정 + 성명서 톤, 경제성장·물가 전망.¦Rate decision + statement tone, economic growth and inflation outlook.⟧"},
 {k:/BoE|영란/i,t:"⟦BoE · 영란은행 기준금리¦BoE · Bank of England Interest Rate⟧",def:"⟦영국의 기준금리를 결정합니다.¦Sets the UK’s interest rate.⟧",who:"⟦연 8회 · 영란은행(Bank of England)¦8 times a year · Bank of England⟧",why:"⟦파운드 환율과 영국 증시(FTSE)에 직접 영향.¦Directly affects the pound and UK stocks (FTSE).⟧",impact:"⟦인상 → 파운드 강세. 통화정책보고서의 물가·성장 전망도 중요.¦A rate hike can strengthen the pound. The inflation and growth outlook in the monetary policy report also matters.⟧",watch:"⟦금리 + 투표 구성(몇 대 몇), 향후 인하 신호.¦Rate + vote split, signals about future cuts.⟧"},
 {k:/BoJ|일본은행|금융정책결정/i,t:"⟦BoJ · 일본은행 금융정책결정회의¦BoJ · Bank of Japan Monetary Policy Meeting⟧",def:"⟦일본의 기준금리와 통화완화(YCC 등) 정책을 결정합니다.¦Sets Japan’s interest rate and monetary easing policies (including YCC).⟧",who:"⟦연 8회 · 일본은행¦8 times a year · Bank of Japan⟧",why:"⟦엔화·닛케이는 물론, 엔 캐리 트레이드를 통해 글로벌 시장 변동성에 영향.¦Affects the yen and Nikkei, as well as global market volatility through the yen carry trade.⟧",impact:"⟦긴축(완화 축소) → 엔 강세 → 엔 캐리 청산 우려로 전 세계 증시 변동성 확대.¦Tighter policy (less easing) can strengthen the yen and raise concerns about carry trade unwinds, increasing volatility in global stocks.⟧",watch:"⟦정책 변경 여부 + 우에다 총재 발언, 전망 리포트.¦Policy changes + Governor Ueda’s comments and outlook report.⟧"},
 {k:/고용보고서|비농업|NFP/i,t:"⟦미국 고용보고서 (비농업 · NFP)¦US Jobs Report (Nonfarm Payrolls · NFP)⟧",def:"⟦농업을 뺀 신규 일자리 수와 실업률을 발표하는 노동시장 핵심 지표입니다.¦A key labor market report on new jobs outside agriculture and the unemployment rate.⟧",who:"⟦매월 첫째 주 금요일 · 미국 노동부¦First Friday of each month · US Department of Labor⟧",why:"⟦고용이 뜨거우면 인플레·금리 부담, 식으면 침체 우려 — 연준 금리와 직결.¦A hot labor market can fuel inflation and rate concerns; a cooling one can raise recession fears. Both can affect Fed policy.⟧",impact:"⟦고용 강세 → 금리 인하 지연으로 증시 약세(때론¦Strong job growth → rate cuts may be delayed, weighing on stocks (sometimes⟧ '⟦경기 호조¦strong economic growth⟧'⟦로 강세). 약세 → 인하 기대↑.¦can lift stocks). Weak data → greater expectations for rate cuts.⟧",watch:"⟦비농업 취업자수(NFP), 실업률, 평균 시간당 임금(임금발 인플레).¦Nonfarm payrolls (NFP), unemployment rate, and average hourly earnings (wage inflation).⟧"},
 {k:/LPR|PBoC|인민은행/i,t:"⟦중국 LPR · 인민은행 대출우대금리¦China LPR · PBoC Loan Prime Rate⟧",def:"⟦중국의 사실상 기준금리(대출우대금리)를 고시합니다.¦China announces its benchmark lending rate (Loan Prime Rate).⟧",who:"⟦매월 · 중국 인민은행(PBoC)¦Monthly · People’s Bank of China (PBoC)⟧",why:"⟦위안화, 중국 증시, 원자재·신흥국 자산에 영향.¦Affects the yuan, Chinese stocks, commodities, and emerging-market assets.⟧",impact:"⟦인하 → 경기부양 기대로 원자재·중국 관련주·신흥국 강세.¦A rate cut can support commodities, China-related stocks, and emerging markets on hopes for economic stimulus.⟧",watch:"⟦1년·5년물 LPR 인하 폭, 경기부양 신호.¦The size of the 1-year and 5-year LPR cuts and signals about economic stimulus.⟧"},
 {k:/한국은행|금통위|BOK|Bank of Korea/i,t:"⟦한국은행 기준금리 결정¦Bank of Korea Interest Rate Decision⟧",def:"⟦한국의 기준금리를 금융통화위원회가 결정합니다.¦The Monetary Policy Board sets South Korea’s interest rate.⟧",who:"⟦연 8회 · 한국은행¦8 times a year · Bank of Korea⟧",why:"⟦원화 환율, 코스피, 대출금리에 직접 영향.¦Directly affects the won, KOSPI, and borrowing rates.⟧",impact:"⟦인하 → 원화 약세·증시 유동성 개선. 미국과의 금리차도 원달러 환율의 변수.¦A rate cut can weaken the won and improve stock market liquidity. The rate gap with the US also affects the USD/KRW exchange rate.⟧",watch:"⟦금리 + 총재 회견, 성장·물가 전망, 미국과 금리차.¦Rate + Governor’s press conference, growth and inflation outlook, and the rate gap with the US.⟧"},
 {k:/PCE|개인소비지출/i,t:"⟦PCE · 개인소비지출 물가¦PCE · Personal Consumption Expenditures Price Index⟧",def:"⟦연준이 가장 중시하는 인플레이션 지표입니다.¦The Fed’s most closely watched inflation measure.⟧",who:"⟦매월 · 미국 상무부¦Monthly · US Department of Commerce⟧",why:"⟦연준의 물가 목표(2%)는 CPI가 아니라 근원 PCE 기준입니다.¦The Fed’s 2% inflation target is based on core PCE, not CPI.⟧",impact:"⟦근원 PCE가 높으면 → 금리 인하 지연 우려. 낮으면 → 인하 기대.¦High core PCE can delay rate cuts. Low core PCE can raise expectations for cuts.⟧",watch:"⟦근원(Core) PCE 전년比.¦Core PCE, year over year.⟧"},
 {k:/실업수당|신규 실업/i,t:"⟦주간 신규 실업수당 청구¦Weekly Initial Jobless Claims⟧",def:"⟦매주 발표되는 단기 노동시장 온도계입니다.¦A weekly snapshot of short-term labor market conditions.⟧",who:"⟦매주 목요일 · 미국 노동부¦Every Thursday · US Department of Labor⟧",why:"⟦고용 흐름을 가장 빠르게 보여줍니다.¦One of the fastest ways to gauge employment trends.⟧",impact:"⟦급증 → 침체 우려. 낮게 유지 → 노동시장 견조.¦A sharp increase can raise recession fears. Low claims can signal a solid labor market.⟧",watch:"⟦4주 이동평균 추세.¦4-week moving average trend.⟧"}
];
window.evInfo=function(name){
 var e=EVKB.find(function(x){return x.k.test(name||"")});
 var t=(name||"").replace(/^[^\uAC00-\uD7A3A-Za-z]+/,"").trim();
 var old=document.getElementById("evInfoBg"); if(old) old.remove();
 var bg=document.createElement("div"); bg.id="evInfoBg";
 bg.style.cssText="position:fixed;inset:0;z-index:120;background:rgba(6,12,24,.6);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;padding:0";
 bg.onclick=function(ev){if(ev.target===bg)bg.remove()};
 var row=function(ic,lab,val){return val?'<div style="display:flex;gap:9px;padding:9px 0;border-top:1px solid var(--line)"><span style="flex:0 0 auto">'+ic+'</span><div><div style="font-size:11.5px;color:var(--faint);font-weight:700;margin-bottom:2px">'+lab+'</div><div style="font-size:13.5px;line-height:1.6;color:var(--ink)">'+val+'</div></div></div>':''};
 var body=e?(row('📌','⟦무엇인가요¦What is it⟧',esc(e.def))+row('🏛️','⟦발표¦Release⟧',esc(e.who))+row('❓','⟦왜 중요¦Why it matters⟧',esc(e.why))+row('📈','⟦시장 영향¦Market impact⟧',esc(e.impact))+row('👀','⟦무엇을 볼까¦What to watch⟧',esc(e.watch))):'<div style="font-size:13.5px;color:var(--sub);padding:10px 0;line-height:1.6">⟦이 일정 요약이 아직 준비되지 않았어요. 아래 AI 설명을 눌러보세요.¦The summary for this event is not ready yet. Select the AI explanation below.⟧</div>';
 bg.innerHTML='<div style="width:100%;max-width:560px;background:var(--bg);border-radius:20px 20px 0 0;padding:18px 20px 26px;max-height:86vh;overflow:auto">'
  +'<div style="width:40px;height:4px;border-radius:3px;background:var(--line-d);margin:0 auto 14px"></div>'
  +'<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><h2 style="font-size:17px;margin:0;flex:1">'+esc(e?e.t:t)+'</h2><button onclick="var b=document.getElementById(\'evInfoBg\');if(b)b.remove()" aria-label="⟦닫기¦Close⟧" style="background:none;border:none;font-size:20px;color:var(--faint);cursor:pointer;min-width:40px;min-height:40px">✕</button></div>'
  +body
  +'<button id="evAiBtn" style="margin-top:16px;width:100%;padding:12px;border-radius:12px;border:1px solid var(--steel);background:var(--soft);color:var(--steel);font-weight:800;font-size:13.5px;cursor:pointer">⟦최근 발표 결과·이번 전망 AI 설명¦AI explanation of latest release and upcoming outlook⟧</button>'
  +'<div id="evAi" style="margin-top:12px;font-size:13.5px;line-height:1.7;color:var(--ink)"></div>'
  +'</div>';
 document.body.appendChild(bg);
 document.getElementById("evAiBtn").onclick=async function(){
   var b=this,boxx=document.getElementById("evAi");b.disabled=true;b.textContent="⟦AI 설명 불러오는 중…¦Loading AI explanation…⟧";
   try{var r=await aiApi("chat",{event:(e?e.t:t)},(e?e.t:t)+" ⟦— 이 경제 이벤트가 무엇이고, 가장 최근 발표에서 대체로 어떤 결과가 나왔는지, 이번에 시장이 무엇을 주목할지 초보 투자자용으로 4~5문장 한국어로. 확실하지 않은 구체 수치는 지어내지 말 것.¦— Explain in 4–5 sentences of plain English for beginner investors what this economic event is, what the latest release generally showed, and what the market will watch this time. Do not invent specific figures if uncertain.⟧");
     boxx.textContent=(r&&(r.answer||r.text))||"⟦설명을 불러오지 못했어요.¦Could not load the explanation.⟧";b.style.display="none";
   }catch(err){boxx.textContent="⟦AI 설명을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.¦Could not load the AI explanation. Please try again shortly.⟧";b.disabled=false;b.textContent="⟦다시 시도¦Try again⟧";}
 };
};
async function loadEarningsCal(){
  if(!window._calYM)return;
  var w=getList("watchlist").map(x=>x.ticker);
  if(!w.length){window._earnCal={};if(state.view==="cal")keepTyping("app",render);return}
  var y=window._calYM.y,m=window._calYM.m,pad=function(n){return String(n).padStart(2,"0")};
  var from=y+"-"+pad(m+1)+"-01",to=y+"-"+pad(m+1)+"-"+pad(new Date(y,m+1,0).getDate());
  var ck="earn_"+from+"_"+w.slice().sort().join(",");
  var d=cGet(ck);
  if(!d){try{d=await finApi("earnings_cal",{query:w.join(","),from:from,to:to});if(!d.failed)cSet(ck,d)}catch(e){d={earnings:[]}}}
  var map={};(d.earnings||[]).forEach(function(e){(map[e.date]=map[e.date]||[]).push(e.ticker)});
  // 관심종목 배당락일(기록·추정) + Finnhub에 없는 다음 실적일(추정)
  var wk="wev_"+w.slice().sort().join(","),wv=cGet(wk);
  if(!wv){try{wv=await finApi("watch_events",{symbols:w.join(",")});if(!wv.failed)cSet(wk,wv)}catch(e){wv={items:[]}}}
  var dv={},est={},today=new Date().toISOString().slice(0,10),inM=function(x){return x>=from&&x<=to};
  var hasFut={};Object.keys(map).forEach(function(dd){if(dd>=today)map[dd].forEach(function(t){hasFut[t]=1})});
  (wv.items||[]).forEach(function(it){
    (it.divs||[]).forEach(function(x){if(inM(x.d))(dv[x.d]=dv[x.d]||[]).push({s:it.s,amt:x.a})});
    if(it.nd&&inM(it.nd.day)&&!(dv[it.nd.day]||[]).some(function(x){return x.s===it.s}))(dv[it.nd.day]=dv[it.nd.day]||[]).push({s:it.s,amt:it.nd.amt,est:1});
    if(it.ne&&!hasFut[it.s]&&inM(it.ne.day)&&!(map[it.ne.day]||[]).includes(it.s)){(map[it.ne.day]=map[it.ne.day]||[]).push(it.s);if(it.ne.est)est[it.s]=1}
  });
  window._earnCal=map;window._earnEst=est;window._divCal=dv;if(state.view==="cal")keepTyping("app",render);
}
⟦// ═══ 모의투자: 본체는 /js/paper-ko.js (첫 로딩을 가볍게 — 탭을 열 때만 불러옴) ═══¦// ═══ 모의투자: 본체는 /js/paper-en.js (첫 로딩을 가볍게 — 탭을 열 때만 불러옴) ═══⟧
let _paperP=null;
function loadPaper(){if(typeof renderPaperReal==="function")return Promise.resolve();if(_paperP)return _paperP;_paperP=new Promise((ok,no)=>{const s=document.createElement("script");s.src="⟦/js/paper-ko.js?v=0¦/js/paper-en.js?v=0⟧";s.onload=()=>ok();s.onerror=()=>{_paperP=null;no(new Error("paper"))};document.head.appendChild(s)});return _paperP}
function renderPaper(){if(typeof renderPaperReal==="function")return renderPaperReal();const app=document.getElementById("app");app.innerHTML='<div style="padding:60px 0;text-align:center;color:var(--faint)">⟦불러오는 중…¦Loading…⟧</div>';loadPaper().then(()=>{if(state.view==="paper")window.renderPaper()}).catch(()=>{if(state.view==="paper")app.innerHTML='<div style="padding:60px 0;text-align:center;color:var(--faint)">⟦모의투자를 불러오지 못했어요. 새로고침해 주세요.¦Could not load paper trading. Please refresh.⟧</div>'})}
window.paperTradeFrom=(t)=>{switchView("paper");loadPaper().then(()=>setTimeout(()=>openSheet("buy",t),90)).catch(()=>{})};
function render(){
  if(!navHere())navLeave();
  if(state.view!=="stock"&&state.loading){_lsN++;state.loading=false} // 받는 중에 다른 화면으로 옮기면 그 답은 버림
  if(state.view!=="home")stopHomePoll();
  if(state.view!=="news")stopNewsPoll();
  const nv=/^(watchlist|portfolio|alerts|paper|compare|calc)$/.test(state.view)?"my":state.view;
  const views=[["home","⟦홈¦Home⟧"],["news","⟦뉴스¦News⟧"],["map","⟦지도¦Map⟧"],["cal","⟦캘린더¦Calendar⟧"],["my","⟦내 종목¦My stocks⟧"]];
  document.getElementById("viewnav").innerHTML=views.map(v=>{let c="";if(v[0]==="watchlist"&&getList("watchlist").length)c=` (${getList("watchlist").length})`;if(v[0]==="alerts"){const n=getList("alerts").filter(a=>!a.done).length;if(n)c=` (${n})`}return `<button class="vitem ${nv===v[0]?"on":""}" role="tab" aria-selected="${nv===v[0]?"true":"false"}" onclick="switchView('${v[0]}')">${v[1]}${c}</button>`}).join("");
  try{document.querySelectorAll("#bnav button").forEach(function(b){var on=b.getAttribute("data-view")===nv;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false")})}catch(e){}
  {const bd=document.getElementById("bellDot");if(bd){const n=getList("alerts").filter(a=>!a.done).length;if(n){bd.textContent=n>9?"9+":String(n);bd.style.display="block"}else bd.style.display="none"}}
  const q=document.getElementById("quotaBtn");{var _n=Math.max(0,FREE-getUsage());q.textContent=(window.innerWidth<=740?("AI "⟦+_n+"회"):(¦+_n):(⟧"⟦오늘 AI¦AI⟧ "+_n+"⟦회¦ left today⟧"));q.className=isPro()?"pro":""}
  if(state.view==="home")renderHome();
  else if(state.view==="stock")renderStock();
  else if(state.view==="market")renderMarket();
  else if(state.view==="watchlist")renderWatchlist();
  else if(state.view==="portfolio")renderPortfolio();
  else if(state.view==="paper")renderPaper();
  else if(state.view==="calc")renderCalc();
  else if(state.view==="my"&&window.renderMy)renderMy();
  else if(state.view==="cal")renderMyCal();
  else if(state.view==="map")renderMap();
  else if(state.view==="compare")renderCompare();
  else if(state.view==="alerts")renderAlerts();
  else if(state.view==="news"){renderNews();autoTransNews();if(!window._newsLoaded){window._newsLoaded=true;loadNews()}startNewsPoll();}
  {const ab=document.getElementById("aboutSection");if(ab)ab.style.display=(state.view==="home"?"block":"none")}
  setNavH();syncHash();setDocMeta();window._rendered=true;
}
window.render=render;
window.switchView=(v)=>{state.view=v;state.error=null;closeAc();render()};
window.goHome=()=>{state.symbol="";state.q=null;state.error=null;state.data=null;state.tab="overview";closeAc();switchView("home")};

// ═══ 다크모드 ═══
function applyTheme(t){document.documentElement.setAttribute("data-theme",t);localStorage.setItem("theme",t);paintStars();paintParticles()}
document.getElementById("themeBtn").addEventListener("click",()=>{const cur=document.documentElement.getAttribute("data-theme");applyTheme(cur==="dark"?"light":"dark")});
(function(){const saved=localStorage.getItem("theme");if(saved)document.documentElement.setAttribute("data-theme",saved);else if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.setAttribute("data-theme","dark")})();

// 별밭
const SKY_ON=false; // app.css가 #stars·#particles를 숨기므로 그리지 않음
function paintStars(){if(!SKY_ON)return;const dark=document.documentElement.getAttribute("data-theme")==="dark";const col=dark?"#8FA5D0":"#2B3A55";let s="";for(let i=0;i<80;i++){const x=Math.random()*100,y=Math.random()*100,r=(Math.random()*1.3+.4)*.12,o=(Math.random()*.5+.15)*(1-y/110)*(dark?1.5:1);s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${Math.max(0,o)}"/>`}document.getElementById("stars").innerHTML=s}
⟦const PARTICLE_COUNT=40; // 밀도 조절: 이 값만 바꾸면 됨¦const PARTICLE_COUNT=40; // Adjust density: change this value only⟧
function paintParticles(){
  const box=document.getElementById("particles");if(!box||!SKY_ON)return;
  const dark=document.documentElement.getAttribute("data-theme")==="dark";
  if(!dark){box.innerHTML="";return}
  const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let n=window.innerWidth<640?Math.round(PARTICLE_COUNT*0.6):PARTICLE_COUNT;
  ⟦if(reduce)n=Math.min(n,14); // 접근성: 모션 감축 시 DOM·부하도 축소¦if(reduce)n=Math.min(n,14); // Accessibility: reduce motion and DOM load⟧
  let h="";
  for(let i=0;i<n;i++){const size=(Math.random()*3+1).toFixed(1);const r=Math.floor(Math.random()*100+155),g=Math.floor(Math.random()*155+100);const col=`rgba(${r},${g},255,${(Math.random()*0.5+0.3).toFixed(2)})`;h+=`<div class="pt" style="width:${size}px;height:${size}px;background:${col};top:${(Math.random()*100).toFixed(1)}%;left:${(Math.random()*100).toFixed(1)}%;--d:${(Math.random()*20+10).toFixed(1)}s;--dl:${(Math.random()*10).toFixed(1)}s"></div>`}
  box.innerHTML=h;
}
paintStars();paintParticles();

// 모달
function showPro(){trackEvent("click_premium_preview",{feature:"pro_unlock",user_status:"free_tier"});try{fillBuyBox()}catch(e){}document.getElementById("proModal").classList.add("show")}
function hidePro(){document.getElementById("proModal").classList.remove("show")}
window.showPro=showPro;
// ═══ 친구 초대(바이럴) ═══
function myRefCode(){try{if(_fb&&_fb.user&&_fb.user.uid)return _fb.user.uid.slice(0,12);var c=localStorage.getItem("refCode");if(!c){c="d"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);localStorage.setItem("refCode",c)}return c}catch(e){return "guest"}}
function inviteLink(){return location.origin+"⟦/?ref=¦/en/?ref=⟧"+encodeURIComponent(myRefCode())}
function grantPro(days,msg){try{var cur=+localStorage.getItem("proExp")||0;var base=Math.max(cur,Date.now());localStorage.setItem("proExp",String(base+days*86400000));if(msg)toast(msg);try{render()}catch(e){}}catch(e){}}
function flushInviteCredit(){try{var ref=localStorage.getItem("pendingInvite");if(!ref)return;if(!(_fb&&_fb.ready&&_fb.db&&firebase&&firebase.firestore))return;_fb.db.collection("invites").doc(String(ref).slice(0,40)).set({count:firebase.firestore.FieldValue.increment(1),updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}).then(function(){localStorage.removeItem("pendingInvite")}).catch(function(){})}catch(e){}}
function handleRef(){try{
  var u=new URL(location.href);var ref=u.searchParams.get("ref");if(!ref)return;
  u.searchParams.delete("ref");history.replaceState(history.state,"",u.pathname+(u.search||"")+(u.hash||""));
  if(ref===myRefCode()||localStorage.getItem("refWelcomed"))return;
  localStorage.setItem("refWelcomed","1");localStorage.setItem("referredBy",ref);localStorage.setItem("pendingInvite",ref);
  if(!isPro())grantPro(3,"⟦초대 링크 환영! PRO 3일이 지급됐어요¦Invite link welcome! You received 3 days of PRO⟧");
  flushInviteCredit();
}catch(e){}}
window.openInvite=async function(){
  var link=inviteLink();var loggedIn=!!(_fb&&_fb.user);
  var ov=document.getElementById("inviteModal");
  if(!ov){ov=document.createElement("div");ov.id="inviteModal";ov.className="nrov";ov.addEventListener("click",function(e){if(e.target===ov)closeInvite()});document.body.appendChild(ov)}
  ov.innerHTML='<div class="nrcard"><button class="nrx" onclick="closeInvite()" aria-label="⟦닫기¦Close⟧">✕</button>'+
   '<h2 style="font-size:19px;margin:0 0 6px">⟦친구 초대하고 PRO 받기¦Invite friends and get PRO⟧</h2>'+
   '<p style="font-size:13.5px;color:var(--sub);line-height:1.7;margin:0 0 12px">⟦내 링크로 친구가 들어오면¦When a friend joins through your link,⟧ <b>⟦친구는 PRO 3일¦your friend gets 3 days of PRO⟧</b>⟦을 받고, 나는¦and you get⟧ <b>⟦3명 초대 시 PRO 7일 · 10명 시 30일¦7 days for 3 invites · 30 days for 10 invites⟧</b>⟦을 받아요.¦ too.⟧</p>'+
   '<div style="display:flex;gap:8px;margin-bottom:10px"><input id="invLink" readonly value="'+esc(link)+'" style="flex:1;min-width:0;padding:11px 12px;font-size:12.5px;border-radius:10px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="copyInvite()">⟦복사¦Copy⟧</button></div>'+
   '<button class="btn" style="width:100%;padding:13px" onclick="shareInvite()">⟦친구에게 공유하기¦Share with friends⟧</button>'+
   '<div id="invCount" style="font-size:13px;color:var(--sub);margin-top:14px;text-align:center">'+(loggedIn?"⟦초대 집계 불러오는 중…¦Loading invite count…⟧":'<span style="color:var(--faint)">⟦구글 로그인하면 초대 수가 기기 간 정확히 집계돼요.¦Sign in with Google to accurately track invites across devices.⟧</span>')+'</div>'+
   '<div style="font-size:10.5px;color:var(--faint);margin-top:12px;line-height:1.5">⟦PRO는 AI 심화 분석 잠금 해제 혜택입니다. 초대 집계는 로그인 시 가장 정확합니다.¦PRO unlocks in-depth AI analysis. Sign in for the most accurate invite count.⟧</div></div>';
  ov.classList.add("show");try{document.body.style.overflow="hidden"}catch(e){}
  if(loggedIn)loadInviteCount();
};
window.closeInvite=function(){var ov=document.getElementById("inviteModal");if(ov)ov.classList.remove("show");try{document.body.style.overflow=""}catch(e){}};
window.copyInvite=function(){var l=inviteLink();if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(l).then(function(){toast("⟦초대 링크 복사됨 📋¦Invite link copied 📋⟧")},function(){toast(l)})}else toast(l)};
window.shareInvite=async function(){try{trackEvent("invite_share",{})}catch(e){}var l=inviteLink();var t="⟦미국주식 실시간·AI 분석 무료 앱 ASTRO IRON! 이 링크로 들어오면 PRO 3일 무료 🎁¦Free app for real-time US stocks and AI analysis: ASTRO IRON! Join with this link and get 3 days of PRO free 🎁⟧";if(navigator.share){try{await navigator.share({title:"⟦ASTRO IRON 초대¦ASTRO IRON invite⟧",text:t,url:l});return}catch(e){if(e&&e.name==="AbortError")return}}copyInvite()};
async function loadInviteCount(){try{if(!(_fb&&_fb.ready&&_fb.db&&_fb.user))return;var doc=await _fb.db.collection("invites").doc(_fb.user.uid.slice(0,12)).get();var n=(doc.exists&&doc.data().count)||0;var claimed=+localStorage.getItem("refClaimed")||0;
  if(n>=10&&claimed<10){grantPro(30,"⟦10명 초대 달성! PRO 30일 지급¦10 invites reached! 30 days of PRO awarded⟧");localStorage.setItem("refClaimed","10")}
  else if(n>=3&&claimed<3){grantPro(7,"⟦🎉 3명 초대 달성! PRO 7일 지급¦🎉 3 invites reached! 7 days of PRO awarded⟧");localStorage.setItem("refClaimed","3")}
  var el=document.getElementById("invCount");if(el)el.innerHTML='⟦초대한 친구¦Friends invited⟧ <b style="color:var(--steel);font-size:16px">'+n+'</b>⟦명¦friends⟧'+(n<3?' ⟦· 3명이면 PRO 7일!¦· Get 7 days of PRO with 3 invites!⟧':n<10?' ⟦· 10명이면 PRO 30일!¦· Get 30 days of PRO with 10 invites!⟧':' ⟦· 최고 등급 🏆¦· Highest tier 🏆⟧');
}catch(e){}}
// ═══ 오늘의 브리핑 공유(카톡 붙여넣기) ═══
async function buildBriefText(){
  var d=new Date();var ds=⟦(d.getMonth()+1)+"월 "+d.getDate()+"일"¦d.toLocaleDateString("en-US",{month:"short",day:"numeric"})⟧;
  var codes=[["US","🇺🇸"],["KR","🇰🇷"],["JP","🇯🇵"],["CN","🇨🇳"]];var picks=[];
  for(var i=0;i<codes.length;i++){var c=codes[i];try{var ck="world_"+c[0];var wd=cGet(ck);if(!wd){wd=await finApi("worldnews",{country:c[0]});cSet(ck,wd)}var it=(wd.news||[])[0];if(it)picks.push({flag:c[1],it:it})}catch(e){}}
  try{if(state.newsKo!==false)await translateTitles(picks.map(function(p){return p.it}))}catch(e){}
  var lines=["📊 "+ds+" ⟦미국·세계 증시 브리핑 (ASTRO IRON)¦US and global market briefing (ASTRO IRON)⟧",""];
  var mkt=aiCache("mkt",720);if(mkt)lines.push("⟦🇺🇸 시장:¦🇺🇸 Market:⟧ "+String(mkt).replace(/\s+/g," ").trim(),"");
  lines.push("⟦오늘의 세계 주요 뉴스¦Top global news today⟧");
  picks.forEach(function(p){lines.push(p.flag+" "+(p.it._ko||p.it.title))});
  lines.push("","⟦실시간·차트·AI분석 무료 astroiron.com¦Real-time quotes · charts · AI analysis free astroiron.com⟧");
  return lines.join("\n");
}
window.openBrief=async function(){
  try{trackEvent("brief_open",{})}catch(e){}
  var ov=document.getElementById("briefModal");
  if(!ov){ov=document.createElement("div");ov.id="briefModal";ov.className="nrov";ov.addEventListener("click",function(e){if(e.target===ov)closeBrief()});document.body.appendChild(ov)}
  ov.innerHTML='<div class="nrcard"><button class="nrx" onclick="closeBrief()" aria-label="⟦닫기¦Close⟧">✕</button><h2 style="font-size:18px;margin:0 0 6px">⟦오늘의 브리핑 공유¦Share today’s briefing⟧</h2><div style="font-size:12px;color:var(--faint);margin-bottom:8px">⟦카톡·오픈채팅에 붙여넣기 좋은 요약이에요.¦A handy summary to paste into KakaoTalk or an open chat.⟧</div><textarea id="briefText" readonly style="width:100%;height:210px;padding:12px;font-size:12.5px;line-height:1.6;border-radius:12px;border:1.5px solid var(--line-d);background:var(--soft);color:var(--ink);resize:none">⟦불러오는 중…¦Loading…⟧</textarea><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="flex:1;padding:12px" onclick="copyBrief()">⟦복사¦Copy⟧</button><button class="btn-g" style="padding:12px 16px" onclick="shareBrief()">⟦공유¦Share⟧</button></div></div>';
  ov.classList.add("show");try{document.body.style.overflow="hidden"}catch(e){}
  var txt=await buildBriefText();window._briefText=txt;var ta=document.getElementById("briefText");if(ta)ta.value=txt;
};
window.closeBrief=function(){var ov=document.getElementById("briefModal");if(ov)ov.classList.remove("show");try{document.body.style.overflow=""}catch(e){}};
window.copyBrief=function(){var t=window._briefText||"";if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){toast("⟦복사됐어요 · 카톡에 붙여넣기 📋¦Copied · Paste into KakaoTalk 📋⟧")},function(){toast("⟦복사 실패¦Copy failed⟧")})}else toast("⟦길게 눌러 복사해 주세요¦Press and hold to copy⟧")};
window.shareBrief=async function(){var t=window._briefText||"";if(navigator.share){try{await navigator.share({text:t});return}catch(e){if(e&&e.name==="AbortError")return}}copyBrief()};
document.getElementById("quotaBtn").addEventListener("click",()=>toast("⟦AI 분석은 모든 이용자에게 하루¦AI analysis is free for everyone,⟧ "+FREE+"⟦회 무료로 같게 제공돼요. 오늘 남은 횟수¦ a day, the same for all users. Left today:⟧ "+Math.max(0,FREE-getUsage())+"⟦회¦⟧"));
try{document.getElementById("authBtn").addEventListener("click",function(){if(_fb&&_fb.user){try{openAcct()}catch(e){if(window.confirm("⟦로그아웃할까요?¦Log out?⟧"))fbLogout();}}else{fbLogin();}})}catch(e){}
document.getElementById("proModal").addEventListener("click",hidePro);
document.getElementById("closeModal").addEventListener("click",hidePro);
document.getElementById("unlockBtn").addEventListener("click",async()=>{var raw=document.getElementById("proCode").value.trim();var err=document.getElementById("codeErr");if(!raw){if(err)err.style.display="block";return}try{var r=await fetch("/api/redeem",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:raw})});var d=await r.json().catch(()=>({}));if(r.status===429){toast("⟦시도가 너무 많아요. 1시간 뒤에 다시 시도해 주세요.¦Too many attempts. Please try again in an hour.⟧");return}if(d&&d.ok&&d.token){try{localStorage.setItem("proToken",d.token);localStorage.setItem("proExp",String(d.exp||0))}catch(_){}try{trackEvent&&trackEvent("premium_unlock",{via:"server"})}catch(_){}hidePro();render();return}if(d&&!d.unconfigured){if(err)err.style.display="block";return}}catch(e){}if(await sha256(raw.toUpperCase())===PRO_HASH){try{localStorage.setItem("pro",PRO_HASH)}catch(_){}hidePro();render()}else if(err)err.style.display="block"});
document.getElementById("proCode").addEventListener("input",()=>document.getElementById("codeErr").style.display="none");
document.addEventListener("click",e=>{if(!e.target.closest("#searchWrap"))closeAc()});
document.addEventListener("keydown",e=>{if(state.view!=="stock"||!state.data||state.data.private)return;const tag=(e.target&&e.target.tagName||"").toLowerCase();if(tag==="input"||tag==="textarea"||tag==="select")return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){const idx=TABS.findIndex(x=>x[0]===state.tab);if(idx<0)return;const ni=(idx+(e.key==="ArrowRight"?1:-1)+TABS.length)%TABS.length;state.tab=TABS[ni][0];render()}});

// ═══ Firebase 클라우드 동기화 (선택 · config 입력 시 활성화) ═══
// ↓↓↓ Firebase 콘솔 > ⟦프로젝트 설정¦Project settings⟧ >⟦ 웹 앱 config를 이 객체에 붙여넣으면 로그인·동기화가 켜집니다.¦Paste your web app config into this object to enable sign-in and sync.⟧
//     (이 값들은 공개돼도 되는 클라이언트 식별용입니다. 서버 비밀키는 절대 여기 넣지 마세요.)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyD1sOh487RQRmvxOVA6PX2B_JhExbhDMn0",
  authDomain: /(^|\.)astroiron\.com$/.test(location.hostname) ? location.hostname : "astroiron-46437.firebaseapp.com", // 같은 도메인 로그인(/__/auth 프록시): 사파리·크롬의 제3자 저장소 차단에도 페이지 이동 로그인이 되도록
  projectId: "astroiron-46437",
  storageBucket: "astroiron-46437.firebasestorage.app",
  messagingSenderId: "1053533695091",
  appId: "1:1053533695091:web:5d69e522e720ce10c1ce06",
  measurementId: "G-RN2MWLZ8D3"
};
const FCM_VAPID_KEY = "BH2MqAi3T0vHDy-6hLwa-vsXO2UU2nG3O1pjVFWdE4iKscSfkkGhMCNVeT1wQ91z2TTvjFDXt8ng8OFpREoZ-PM";
const APPCHECK_KEY = "6Lex8E0tAAAAAD8YcJ3FFjYLWon4E9mwXsy-DoD6"⟦; // Firebase 콘솔¦; // Firebase console⟧ > App Check > ⟦앱 등록(reCAPTCHA v3)의¦app registration (reCAPTCHA v3)⟧ "⟦사이트 키¦site key⟧"⟦를 여기에 (공개값). 넣으면 외부 스크립트 쓰기 차단. // Firebase 콘솔¦ goes here (public value). Adding it blocks external scripts. // Firebase console⟧ > Cloud Messaging > ⟦웹 푸시 인증서(Web Push certificates)의 키 쌍을 여기에 붙여넣기 // 예:¦Paste the key pair from Web Push certificates here // Example:⟧ {apiKey:"...",authDomain:"xxx.firebaseapp.com",projectId:"xxx",appId:"..."}
let _fb={ready:false,user:null,db:null,auth:null};
function fbEnabled(){return !!(FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey)}
function loadFirebase(){return new Promise((resolve,reject)=>{
  if(window.firebase&&window.firebase.apps)return resolve();
  const urls=["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js"];
  let i=0;const next=()=>{if(i>=urls.length)return resolve();const sc=document.createElement("script");sc.src=urls[i++];sc.onload=next;sc.onerror=()=>reject(new Error("firebase load fail"));document.head.appendChild(sc)};next();
})}
async function initFirebase(){
  if(!fbEnabled()||_fb.ready)return;
  try{
    await loadFirebase();
    firebase.initializeApp(FIREBASE_CONFIG);
    try{if(APPCHECK_KEY&&firebase.appCheck){firebase.appCheck().activate(APPCHECK_KEY,true)}}catch(e){}
    _fb.db=firebase.firestore();_fb.ready=true;try{flushInviteCredit()}catch(e){}
    try{
      _fb.auth=firebase.auth();
      try{await _fb.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)}catch(e){}
      _fb.auth.onAuthStateChanged(function(u){var _pu=_fb.user?_fb.user.uid:null;_fb.user=u||null;if((u?u.uid:null)!==_pu){try{if(state.view==="my")render()}catch(e){}}if(u){try{localStorage.setItem("fbOn","1")}catch(e){}}try{updateAuthUI()}catch(e){}try{syncPremiumFromServer()}catch(e){}if(!u)setSync("off");if(u){try{cloudPull().then(function(){try{if(state.view!=="board")keepTyping("app",render)}catch(e){}})}catch(e){}}});
    }catch(e){}
    try{await _fb.db.enablePersistence({synchronizeTabs:true})}catch(e){}
    try{if(state.view==="my")render()}catch(e){}
  }catch(e){}
}
// 카카오톡·네이버·인스타그램 등 앱 안 브라우저(웹뷰)는 Google이 로그인을 막음(disallowed_useragent) → 외부 브라우저로 넘김
function inAppBrowser(){return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|; wv\)/i.test(navigator.userAgent||"")}
function openExternalBrowser(){
  var u=navigator.userAgent||"",url=location.href;
  if(/KAKAOTALK/i.test(u)){location.href="kakaotalk://web/openExternal?url="+encodeURIComponent(url);return true}
  if(/Line\//i.test(u)){location.href=url.split("#")[0]+(url.indexOf("?")>=0?"&":"?")+"openExternalBrowser=1"+(location.hash||"");return true}
  if(/Android/i.test(u)){location.href="intent://"+location.host+location.pathname+location.search+"#Intent;scheme=https;package=com.android.chrome;end";return true}
  return false
}
window.fbLogin=async()=>{
  if(inAppBrowser()){if(openExternalBrowser())toast("⟦외부 브라우저에서 열어요 · 거기서 로그인해 주세요¦Opening in your browser · please sign in there⟧");else toast("⟦앱 안 브라우저에서는 Google 로그인이 막혀 있어요. 오른쪽 위 ⋯ 메뉴에서¦Google sign-in is blocked inside in-app browsers. Tap the ⋯ menu and choose⟧ '⟦다른 브라우저로 열기¦Open in browser⟧'⟦(Safari·Chrome)를 눌러 주세요 · 이메일 로그인은 여기서도 돼요¦ (Safari/Chrome) · Email sign-in works here too⟧");return}
  if(!fbEnabled()){toast("⟦로그인 설정이 준비되지 않았어요¦Sign-in is not configured yet⟧");return}
  if(!_fb.ready){await initFirebase()}
  if(!_fb.auth){toast("⟦로그인을 초기화하지 못했어요¦Could not initialize sign-in⟧");return}
  try{
    var provider=new firebase.auth.GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});
    await _fb.auth.signInWithPopup(provider);
    toast("⟦로그인됐어요 · 기기 간 동기화가 켜졌어요¦Signed in · Sync across devices is on⟧");
  }catch(e){
    var c=(e&&e.code)||"";
    if(c==="auth/operation-not-allowed")toast("⟦운영자 설정 필요: Firebase 콘솔¦Admin setup required: Firebase console⟧ >⟦ Authentication에서 Google 로그인을 켜주세요¦Enable Google sign-in under Authentication⟧");
    else if(c==="auth/unauthorized-domain")toast("⟦운영자 설정 필요: Firebase 승인된 도메인에 astroiron.com 추가¦Admin setup required: Add astroiron.com to Firebase authorized domains⟧");
    else if(c==="auth/popup-closed-by-user"||c==="auth/cancelled-popup-request"){}
    else if(c==="auth/popup-blocked"){try{await _fb.auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider())}catch(_){toast("⟦팝업이 차단됐어요. 팝업 허용 후 다시 시도해 주세요¦Popup blocked. Allow popups, then try again⟧")}}
    else toast("⟦로그인 실패 · 잠시 후 다시 시도해 주세요¦Sign-in failed · Try again in a moment⟧");
  }
};
// 로그아웃 전에 한 번 더 맞춤. 못 맞췄으면 out 표시를 하지 않아, 다른 계정이 들어와도 앞 계정의 변경은 따로 보관됨
window.fbLogout=async()=>{try{if(_fb.user){clearTimeout(_cloudT);const ok=await Promise.race([cloudSync(),new Promise(r=>setTimeout(r,6000,false))]);const st=udState();if(ok&&st&&st.uid===_fb.user.uid){st.out=1;udSaveState(st)}}if(_fb.auth)await _fb.auth.signOut();_fb.user=null;setSync("off");try{updateAuthUI()}catch(e){}toast("⟦로그아웃됐어요 · 목록은 이 기기에 남아 있어요¦Signed out · your lists stay on this device⟧")}catch(e){}};
window.enablePush=async()=>{
  if(!fbEnabled()||!FCM_VAPID_KEY){toast("⟦푸시 설정이 아직 준비되지 않았어요(관리자 VAPID 키 필요)¦Push setup is not ready yet (admin VAPID key required)⟧");return}
  if(!_fb.ready){await initFirebase()}
  if(!_fb.user){toast("⟦먼저 로그인해 주세요¦Please sign in first⟧");try{await window.fbLogin()}catch(e){}if(!_fb.user)return}
  try{
    const perm=await Notification.requestPermission();if(perm!=="granted"){toast("⟦알림 권한이 필요해요¦Notification permission required⟧");return}
    if(!_fb.messaging){try{_fb.messaging=firebase.messaging()}catch(e){toast("⟦이 브라우저는 웹 푸시를 지원하지 않아요¦This browser does not support web push⟧");return}}
    let reg;try{reg=await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js")||await navigator.serviceWorker.register("/firebase-messaging-sw.js")}catch(e){}
    const token=await _fb.messaging.getToken({vapidKey:FCM_VAPID_KEY,serviceWorkerRegistration:reg});
    if(!token){toast("⟦푸시 토큰 발급 실패¦Failed to issue push token⟧");return}
    await _fb.db.collection("users").doc(_fb.user.uid).collection("devices").doc(token).set({platform:String(navigator.userAgent).slice(0,120),lang:"⟦ko¦en⟧",createdAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
    toast("⟦백그라운드 푸시가 켜졌어요 🔔¦Background notifications are on 🔔⟧");render();
  }catch(e){toast("⟦푸시 설정 실패 · 콘솔(F12) 메시지를 확인해 주세요¦Push setup failed · Check the console (F12) message⟧")}
};

// ═══ 사용자 데이터: 저장·동기화·백업 규칙 (시험: node _tools/userdata-check.mjs) ═══
// 계정에 맞춰지는 목록은 UD_KEYS 다섯 개뿐. 모의투자·투자 메모는 이 기기에만 저장되고 백업 파일로만 옮길 수 있음
var UD_KEYS=["watchlist","portfolio","alerts","econRemind","mycal"],UD_PAPER=["paperPos","paperOrders","paperPending","paperClosed","paperEquityHist"],UD_NUMS=["paperStart","paperCash","paperRealized"];
var UD_TK=/^[A-Z0-9][A-Z0-9.\-^=]{0,14}$/i,UD_TXT=/^[^<>"'`\\]{0,80}$/;
function udKey(k,it){return k==="econRemind"?String(it):String(it&&it[k==="alerts"||k==="mycal"?"id":"ticker"])}
// 필드 순서와 무관한 비교용 글자(Firestore는 필드 순서를 바꿔 돌려줌)
function udCanon(v){if(v===undefined)return "null";if(Array.isArray(v))return "["+v.map(udCanon).join(",")+"]";if(v&&typeof v==="object")return "{"+Object.keys(v).filter(function(x){return v[x]!==undefined}).sort().map(function(x){return JSON.stringify(x)+":"+udCanon(v[x])}).join(",")+"}";return JSON.stringify(v)}
function udSame(k,a,b){var f=function(l){return (Array.isArray(l)?l:[]).map(udCanon).sort().join("\n")};return f(a)===f(b)} // 순서는 무시: 기기마다 순서가 달라도 서로 다시 저장하지 않게
function udMap(k,l){var m=new Map();(Array.isArray(l)?l:[]).forEach(function(it){if(it!=null)m.set(udKey(k,it),it)});return m}
// 세 갈래 병합: base(지난번 맞춘 상태)와 견줘 어느 쪽이 추가·수정·삭제했는지 판단. base가 없으면(첫 로그인) 합집합
// 양쪽이 같은 항목을 다르게 고쳤으면 지금 쓰는 기기 값, 한쪽이 지우고 한쪽이 고쳤으면 고친 쪽을 남김
function udMerge(k,base,local,cloud){
  var B=base?udMap(k,base):null,L=udMap(k,local),C=udMap(k,cloud),out=[];
  L.forEach(function(l,id){var lc=udCanon(l),b=B&&B.has(id)?udCanon(B.get(id)):null;
    if(C.has(id)){var c=C.get(id);out.push(!B||b===lc?c:l)}
    else if(b===null||b!==lc)out.push(l)});
  C.forEach(function(c,id){if(L.has(id))return;if(!B||!B.has(id)||udCanon(B.get(id))!==udCanon(c))out.push(c)});
  return out;
}
// 밖에서 들어온 목록(백업 코드·계정) 검사: 모양이 틀린 항목은 버림 → 화면이 깨지거나 코드가 실행되지 않게
function udFields(it){var o={};Object.keys(it).slice(0,20).forEach(function(f){var v=it[f];if(!/^[a-z]\w{0,19}$/i.test(f))return;if(typeof v==="string")o[f]=v.slice(0,500);else if(typeof v==="boolean"||v===null||(typeof v==="number"&&isFinite(v)))o[f]=v});return o}
function udClean(k,arr){
  var pos=function(v){return typeof v==="number"&&isFinite(v)&&v>0},src=Array.isArray(arr)?arr:[];
  var list=src.slice(0,1000).map(function(it){
    if(k==="econRemind")return typeof it==="string"&&it&&UD_TXT.test(it)?it:null;
    if(!it||typeof it!=="object"||Array.isArray(it))return null;
    var o=udFields(it);
    if(k==="mycal")return pos(o.id)&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(o.d)&&typeof o.title==="string"&&o.title&&(o.t==null||UD_TXT.test(o.t))?o:null;
    ["id","qty","price"].forEach(function(f){if(typeof o[f]==="string"&&o[f].trim()!==""&&isFinite(o[f]))o[f]=+o[f]}); // 예전에 글자로 저장된 숫자
    if(k==="alerts"&&o.dir==null)o.dir="ge";
    if(typeof o.ticker!=="string"||!UD_TK.test(o.ticker))return null;
    if(k==="portfolio")return pos(o.qty)&&pos(o.price)?o:null;
    if(k==="alerts")return pos(o.id)&&pos(o.price)&&(o.dir==="ge"||o.dir==="le")?o:null;
    return o;
  }).filter(function(x){return x!==null});
  list=Array.from(udMap(k,list).values());
  return {list:list,drop:src.length-list.length};
}
function udCleanPaper(p){
  if(!p||typeof p!=="object")return null;var o={};
  UD_NUMS.forEach(function(n){if(typeof p[n]==="number"&&isFinite(p[n])&&(n==="paperRealized"||p[n]>=0))o[n]=p[n]});
  UD_PAPER.forEach(function(n){o[n]=(Array.isArray(p[n])?p[n]:[]).slice(0,2000).filter(function(x){return x&&typeof x==="object"&&!Array.isArray(x)}).map(udFields).filter(function(x){
    if(Object.keys(x).some(function(f){return typeof x[f]==="string"&&!UD_TXT.test(x[f])}))return false;
    if(n==="paperEquityHist")return typeof x.t==="number"&&typeof x.eq==="number";
    if(typeof x.ticker!=="string"||!UD_TK.test(x.ticker)||!(x.qty>0))return false;
    return n!=="paperPos"||x.avg>0})});
  return udPaperUsed(o)?o:null;
}
function udPaperUsed(p){return !!(p&&((p.paperPos||[]).length||(p.paperOrders||[]).length||(p.paperPending||[]).length||(p.paperClosed||[]).length||p.paperStart>0))}
// 백업 글자 → {data,drop} 또는 {err}. 코드(AIRON1:…)와 파일(JSON) 둘 다, 예전 백업도 읽음
function udParse(text){
  var s=String(text||"").trim();if(!s)return {err:"empty"};if(s.length>3e6)return {err:"bad"};var o;
  try{o=JSON.parse(s.charAt(0)==="{"?s:decodeURIComponent(escape(atob(s.replace(/^AIRON1:/,"").replace(/\s+/g,"")))))}catch(e){return {err:"bad"}}
  if(!o||typeof o!=="object"||!UD_KEYS.some(function(k){return Array.isArray(o[k])}))return {err:"bad"};
  var d={},drop=0;UD_KEYS.forEach(function(k){if(!Array.isArray(o[k]))return;var c=udClean(k,o[k]);d[k]=c.list;drop+=c.drop});
  var p=udCleanPaper(o.paper);if(p)d.paper=p;
  if(o.memos&&typeof o.memos==="object"){d.memos={};Object.keys(o.memos).slice(0,500).forEach(function(t){if(!UD_TK.test(t)||!Array.isArray(o.memos[t]))return;var l=o.memos[t].slice(0,200).filter(function(m){return m&&typeof m==="object"&&m.id>0&&typeof m.id==="number"&&typeof m.text==="string"}).map(udFields);if(l.length)d.memos[t]=l})}
  if(typeof o.at==="number"&&o.at>0)d.at=o.at;
  var n=udCount(d);if(!(n.watchlist+n.portfolio+n.alerts+n.econRemind+n.mycal+n.memos)&&!n.paper)return {err:drop?"bad":"none"};
  return {data:d,drop:drop};
}
function udCount(d){var n={};UD_KEYS.forEach(function(k){n[k]=(d[k]||[]).length});n.memos=Object.keys(d.memos||{}).reduce(function(s,t){return s+d.memos[t].length},0);n.paper=udPaperUsed(d.paper);return n}
// 복원 결과 계산. merge: 없는 것만 더하고 겹치면 지금 값 유지 / replace: 백업에 들어 있는 종류만 바꿈
function udRestore(cur,inc,mode){
  var out={memos:Object.assign({},cur.memos||{}),paper:cur.paper||null};
  UD_KEYS.forEach(function(k){var c=cur[k]||[];if(!inc[k]){out[k]=c;return}if(mode==="replace"){out[k]=inc[k];return}var m=udMap(k,c);inc[k].forEach(function(it){var id=udKey(k,it);if(!m.has(id))m.set(id,it)});out[k]=Array.from(m.values())});
  if(inc.memos){if(mode==="replace")out.memos=inc.memos;else Object.keys(inc.memos).forEach(function(t){var have=new Set((out.memos[t]||[]).map(function(m){return m.id}));out.memos[t]=(out.memos[t]||[]).concat(inc.memos[t].filter(function(m){return !have.has(m.id)})).sort(function(a,b){return b.id-a.id})})}
  if(inc.paper&&(mode==="replace"||!udPaperUsed(out.paper)))out.paper=inc.paper;
  return out;
}
// ── 이 기기 저장소 읽기·쓰기 ──
function udLists(){var o={};UD_KEYS.forEach(function(k){o[k]=getList(k)});return o}
function udCollect(){
  var o=udLists(),p={},memos={};o.v=2;o.at=Date.now();
  UD_PAPER.forEach(function(k){p[k]=getList(k)});UD_NUMS.forEach(function(k){var v=parseFloat(localStorage.getItem(k));if(!isNaN(v))p[k]=v});if(udPaperUsed(p))o.paper=p;
  for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("discuss_")===0){var l=getList(k);if(l.length)memos[k.slice(8)]=l}}
  o.memos=memos;return o;
}
function udWrite(d){
  var ok=true,put=function(k,v){if(!setListLocal(k,v))ok=false};
  UD_KEYS.forEach(function(k){put(k,d[k]||[])});
  var old=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("discuss_")===0)old.push(k)}
  old.forEach(function(k){if(!(d.memos||{})[k.slice(8)])localStorage.removeItem(k)});
  Object.keys(d.memos||{}).forEach(function(t){put("discuss_"+t,d.memos[t])});
  var p=d.paper||{};UD_PAPER.forEach(function(k){if(p[k])put(k,p[k]);else localStorage.removeItem(k)});
  UD_NUMS.forEach(function(k){if(p[k]!=null)put(k,p[k]);else localStorage.removeItem(k)});localStorage.removeItem("paperDayBase");localStorage.removeItem("paperSeen");
  return ok;
}
// ── 계정 동기화 ── udSync={uid,base,at,out}: 어느 계정과 언제 맞췄고 그때 목록이 무엇이었는지
var _sync={s:"off"},_syncP=null,_syncAgain=false,_cloudT=null;
function udState(){try{var s=JSON.parse(localStorage.getItem("udSync")||"null");return s&&s.uid?s:null}catch(e){return null}}
function udSaveState(s){return setListLocal("udSync",s)}
// 같은 브라우저에서 다른 계정으로 바뀌면 앞 계정의 목록을 섞지 않음. 아직 못 올린 변경은 그 계정이 다시 로그인할 때까지 따로 보관
function udSwitch(uid){
  var st=udState();if(!st||st.uid===uid)return true;
  var cur=udLists(),mine={},hold=null;
  if(st.out)UD_KEYS.forEach(function(k){var b=udMap(k,(st.base||{})[k]);mine[k]=cur[k].filter(function(it){return !b.has(udKey(k,it))})}); // 로그아웃 뒤에 담은 것만 이어받음
  else if(!setListLocal("udHold_"+st.uid,{base:st.base||null,data:cur}))return false;
  try{hold=JSON.parse(localStorage.getItem("udHold_"+uid)||"null")}catch(e){}
  UD_KEYS.forEach(function(k){setListLocal(k,udMerge(k,null,mine[k]||[],hold&&hold.data?hold.data[k]:[]))});
  udSaveState({uid:uid,base:hold?hold.base:null,at:0});localStorage.removeItem("udHold_"+uid);
  return true;
}
function setSync(s){_sync={s:s};try{updateSyncUI()}catch(e){}}
function cloudSync(){
  if(!_fb.ready||!_fb.user)return Promise.resolve(false);
  if(_syncP){_syncAgain=true;return _syncP}
  _syncP=(async function(){var ok=false,n=0;try{do{_syncAgain=false;ok=await cloudSyncOnce()}while(ok&&_syncAgain&&++n<5)}finally{_syncP=null}return ok})();
  return _syncP;
}
async function cloudSyncOnce(){
  var uid=_fb.user.uid,same=function(){return !!(_fb.user&&_fb.user.uid===uid)};setSync("saving");
  try{
    if(!udSwitch(uid))throw new Error("storage");
    var st=udState(),base=st&&st.uid===uid?st.base:null,ref=_fb.db.collection("users").doc(uid),seen,merged,tm;
    // 읽고-합치고-쓰기를 한 번에(트랜잭션): 두 기기가 동시에 저장해도 한쪽이 사라지지 않음
    var run=_fb.db.runTransaction(async function(tx){
      var doc=await tx.get(ref),cl=(doc.exists&&doc.data().data)||{},diff=false;seen=udLists();merged={};
      UD_KEYS.forEach(function(k){merged[k]=udMerge(k,base&&base[k],seen[k],udClean(k,cl[k]).list);if(!udSame(k,merged[k],cl[k]))diff=true});
      if(!same())throw new Error("user changed");
      if(diff)tx.set(ref,{data:Object.assign({},merged,{updatedAt:firebase.firestore.FieldValue.serverTimestamp()})},{merge:true});
    });
    run.catch(function(){});
    await Promise.race([run,new Promise(function(_,no){tm=setTimeout(function(){no(new Error("timeout"))},15000)})]).finally(function(){clearTimeout(tm)});
    if(!same())return false;
    var now=udLists(),changed=false; // 저장하는 사이 이 기기에서 바뀐 것은 지키고 한 번 더 올림
    UD_KEYS.forEach(function(k){if(udCanon(now[k])!==udCanon(seen[k]))_syncAgain=true;var next=udMerge(k,seen[k],now[k],merged[k]);if(udCanon(next)!==udCanon(now[k])){changed=true;setListLocal(k,next)}});
    udSaveState({uid:uid,base:merged,at:Date.now()});setSync("ok");
    if(changed)udRerender();
    return true;
  }catch(e){if(same())setSync("err");return false}
}
// 다른 기기에서 바뀐 내용이 들어왔을 때만, 입력 중이 아니면 다시 그림
function udRerender(){try{var a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;if(/^(my|home|watchlist|portfolio|alerts|cal)$/.test(state.view))render()}catch(e){}}
function cloudPull(){return cloudSync()}
function cloudPushDebounced(){if(!_fb.ready||!_fb.user)return;clearTimeout(_cloudT);_cloudT=setTimeout(cloudSync,1500)}
window.syncNow=function(){return cloudSync().then(function(ok){toast(ok?"⟦계정에 저장했어요¦Saved to your account⟧":"⟦아직 저장하지 못했어요 · 인터넷 연결을 확인해 주세요¦Not saved yet · check your connection⟧")})};
try{
  window.addEventListener("online",function(){if(_sync.s==="err")cloudSync()});
  document.addEventListener("visibilitychange",function(){var st=udState();if(document.visibilityState==="visible"&&_fb.user&&(_sync.s==="err"||!st||Date.now()-st.at>5*60000))cloudSync()});
}catch(e){}
// ═══ 사용자 데이터 규칙 끝 ═══
// 지금 어디에 저장되는지 한 줄 안내. kind="device"는 로그인해도 이 기기에만 남는 것(모의투자·메모)
function syncText(kind){
  var dev="⟦방문 기록을 지우거나 오래 접속하지 않으면 사라질 수 있어요.¦It can be lost if you clear browsing data or stay away for a long time.⟧";
  if(kind==="device")return ["📱","⟦이 기기에만 저장돼요¦Saved on this device only⟧","⟦로그인해도 다른 기기로 옮겨지지 않아요.¦It isn't synced, even when you sign in.⟧",""];
  if(!_fb.user){
    if(!_fb.ready&&localStorage.getItem("fbOn")&&!((udState()||{}).out))return ["☁","⟦로그인 확인 중…¦Checking sign-in…⟧","",""];
    return ["📱","⟦이 기기에만 저장돼요¦Saved on this device only⟧",dev,'<button type="button" onclick="fbLogin()">⟦로그인해 동기화¦Sign in to sync⟧</button>'];
  }
  if(_sync.s==="err")return ["⚠️","⟦계정에 저장하지 못했어요¦Couldn't save to your account⟧","⟦바뀐 내용은 이 기기에 남아 있고, 연결되면 다시 올려요.¦Your changes are safe on this device and will upload when you're back online.⟧",'<button type="button" onclick="syncNow()">⟦다시 시도¦Try again⟧</button>'];
  var st=udState();
  if(_sync.s==="ok"&&st&&st.at)return ["☁","⟦계정에 저장됨¦Saved to your account⟧ · "+new Date(st.at).toLocaleTimeString("⟦ko-KR¦en-US⟧",{hour:"numeric",minute:"2-digit"}),"⟦같은 계정으로 로그인한 기기에서 이어져요.¦Available on any device where you sign in.⟧",""];
  return ["☁","⟦계정에 저장 중…¦Saving to your account…⟧","",""];
}
function noteInner(kind){var t=syncText(kind);return '<span aria-hidden="true">'+t[0]+'</span><p><b>'+t[1]+'</b>'+(t[2]?" "+t[2]:"")+'</p><span class="ud-act">'+t[3]+'<button type="button" onclick="openBackup()">⟦백업¦Back up⟧</button></span>'}
function storeNote(kind){return '<div class="ud-note" role="status" data-ud="'+(kind||"sync")+'">'+noteInner(kind)+"</div>"}
function updateSyncUI(){document.querySelectorAll("[data-ud]").forEach(function(el){var h=noteInner(el.getAttribute("data-ud"));if(el._h!==h){el._h=h;el.innerHTML=h}})}
function updateAuthUI(){var el=document.getElementById("authBtn");if(!el)return;if(_fb&&_fb.user){var nm=_fb.user.displayName||_fb.user.email||"⟦내 계정¦My account⟧";el.textContent="☁ "+String(nm).split(" ")[0].slice(0,10);el.title="⟦클릭하면 로그아웃¦Click to log out⟧";}else{el.textContent="⟦로그인¦Sign in⟧";el.title="⟦Google로 로그인 · 기기 간 동기화¦Sign in with Google · Sync across devices⟧";}el.style.display=""}
// ═══ 시작(부트) · 방탄 ═══
window._deferredPrompt=null;
try{window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window._deferredPrompt=e;var b=document.getElementById("installBtn");if(b)b.style.display=""})}catch(e){}
window.pwaInstall=async function(){var e=window._deferredPrompt;if(!e){toast("⟦브라우저 메뉴의 ‘홈 화면에 추가/앱 설치’를 사용해 주세요¦Use “Add to Home Screen/Install app” in your browser menu⟧");return}try{e.prompt();await e.userChoice}catch(_){}window._deferredPrompt=null;var b=document.getElementById("installBtn");if(b)b.style.display="none"};
try{window.addEventListener("appinstalled",function(){try{trackEvent&&trackEvent("pwa_installed",{})}catch(e){}var b=document.getElementById("installBtn");if(b)b.style.display="none";toast("⟦앱이 설치됐어요¦App installed⟧")})}catch(e){}
const SEO_PAGES=new Set("aapl abbv abnb abt achr adbe adi afrm ai alab amat amd amgn amzn anet app arkk arm asml asts avgo axp ba baba bac bbai bidu bkng blk bmy c cat ccj cdns ceg cl clsk cmcsa cme cmg cof coin cop cost cpng crcl crdo crm crwd crwv csco cvna cvs cvx dash ddog de dell dgro dia dis divo dkng duk duol ebay el f fdx ftnt gd ge gev gild gld glw gm gme googl gs hd hdv hims hon hood hpe ibit ibm ice intc intu ionq iren isrg iwm jd jepi jepq jnj joby jpm khc klac ko lcid li lly lmt low lrcx lulu lunr lyft ma mara mcd mchp mdb mdlz meli meta mo mpwr mrk mrna mrvl ms msft mstr mu nbis nee net nflx nio nke nobl noc now nu nvda nvdl nvo nxpi oklo on orcl oxy panw path pdd pep pfe pg pins pltr pm pypl qbts qcom qqq qqqm qubt qyld race rblx rddt regn rgti riot rivn rklb roku rtx s sap sbux schd schg schw se shop slb slv smci smh smr snap snow snps sofi sony soun soxl soxx spgi spot spy spyd sqqq stx t team tem ter tgt tjx tlt tmo tmus tqqq tsla tsll tsm ttd twlo txn u uber unh unp upro ups upst v vig vnq voo vrt vrtx vst vti vwo vym vz wbd wday wdc wfc wmt xle xlf xlk xlv xom xpev yum zm zs".split(" ")); // stock-tpl 목록 (종목 페이지 추가 시 갱신)
function _boot(){
  window._bootT=Date.now();
  // 1) 무조건 화면부터 그린다 (다른 무엇도 이걸 막지 못하게)
  try{handleRef()}catch(e){}
  try{applyThemeIcon()}catch(e){}
  try{ if((location.pathname&&location.pathname!=="⟦/¦/en/⟧"&&location.pathname!=="⟦/index.html¦/en/index.html⟧")||(location.hash&&location.hash.length>1)){routeFromHash(history.state||{})}else{render()} }
  catch(e){ try{state.view="home";render()}catch(_){ try{document.getElementById("app").innerHTML='<div style="padding:40px;text-align:center;color:#888">⟦화면을 불러오지 못했어요. 새로고침해 주세요.¦Could not load the page. Refresh and try again.⟧</div>'}catch(__){} } }
  // 2) 부가기능은 렌더 이후, 각각 격리 (하나가 실패해도 앱은 뜬다)
  try{ document.documentElement.classList.remove("rt") }catch(e){}
  try{ navInit() }catch(e){}
  try{ if(getList("alerts").filter(a=>!a.done).length)startAlertPoll() }catch(e){}
  try{ checkEconReminders() }catch(e){}
  try{ if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})} }catch(e){}
  try{ updateAuthUI() }catch(e){}
  try{ _deferHeavy() }catch(e){}
  // 3) 앱이 뜨기 전에 누른 단추(index.html이 기억해 둠)를 이제 누름. 메뉴는 다시 그려졌으므로 같은 일을 하는 단추를 찾음
  try{ const t=Date.now()-(window._tapT||0)<2e4&&window._tap,k=t&&t.getAttribute("onclick");window._tap=null;const b=t&&(t.isConnected?t:[...document.querySelectorAll("[onclick]")].find(x=>x.getAttribute("onclick")===k));if(b)b.click() }catch(e){}
}
function _idle(fn,timeout){try{if(window.requestIdleCallback){requestIdleCallback(function(){try{fn()}catch(e){}},{timeout:timeout})}else{setTimeout(function(){try{fn()}catch(e){}},Math.min(timeout,1200))}}catch(e){try{setTimeout(fn,800)}catch(_){}}}
function _fbHint(){return new Promise(function(res){try{
  if(localStorage.getItem("fbOn")||localStorage.getItem("pendingInvite"))return res(true);
  if(!window.indexedDB)return res(true);
  var done=false,fin=function(v){if(!done){done=true;res(v)}};
  var rq=indexedDB.open("firebaseLocalStorageDb");
  rq.onupgradeneeded=function(){try{rq.transaction.abort()}catch(e){}fin(false)};
  rq.onerror=function(){fin(false)};
  rq.onsuccess=function(){try{var db=rq.result;if(!db.objectStoreNames.contains("firebaseLocalStorage")){db.close();return fin(false)}
    var g=db.transaction("firebaseLocalStorage","readonly").objectStore("firebaseLocalStorage").getAllKeys();
    g.onsuccess=function(){var ks=g.result||[];db.close();fin(ks.some(function(k){return String(k).indexOf("firebase:authUser:")===0}))};
    g.onerror=function(){try{db.close()}catch(e){}fin(true)}}catch(e){fin(true)}};
  setTimeout(function(){fin(true)},3000);
}catch(e){res(true)}})}
function _deferHeavy(){
  var fired=false;
  function go(){if(fired)return;fired=true;try{initAds()}catch(e){}try{_fbHint().then(function(y){if(y)initFirebase()})}catch(e){}}
  ["pointerdown","keydown","scroll","touchstart"].forEach(function(t){try{window.addEventListener(t,go,{passive:true,once:true})}catch(e){}});
  _idle(go,3500);
}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",_boot)}else{_boot()}
