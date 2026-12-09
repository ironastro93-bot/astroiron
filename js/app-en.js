/* 인앱 브라우저(인스타·카톡 등)에서 localStorage 차단 시 메모리로 폴백 → 초기 실행 예외 방지 */
(function(){try{var _t="__probe__";window.localStorage.setItem(_t,"1");window.localStorage.removeItem(_t)}catch(e){try{var mem={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:function(k){return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null},setItem:function(k,v){mem[k]=String(v)},removeItem:function(k){delete mem[k]},clear:function(){mem={}},key:function(i){return Object.keys(mem)[i]||null},get length(){return Object.keys(mem).length}}})}catch(_){}}})();
/* 진단: 렌더 전 오류를 화면에 표시(스크린샷용) */
window._rendered=false;
function _showBootErr(msg){try{if(window._rendered)return;var a=document.getElementById("app");if(a)a.innerHTML='<div style="padding:26px 18px;font-size:12px;color:#c1121f;font-family:monospace;white-space:pre-wrap;word-break:break-word;line-height:1.5">⚠ Loading error (please send us a screenshot of this screen):\n\n'+String(msg).slice(0,500)+'</div>'}catch(e){}}
window.addEventListener("error",function(ev){_showBootErr((ev&&ev.message||"")+"\n"+((ev&&ev.error&&ev.error.stack)||""))});
window.addEventListener("unhandledrejection",function(ev){_showBootErr("promise: "+((ev&&ev.reason&&ev.reason.message)||(ev&&ev.reason)||ev))});
const PRO_HASH="c7257f5ae3597dbf5dbfa1fb5c9876ed4cdf6d59f78306eba955dccb1fd0a255";
// ══ 수익화·분석 설정 (본인 ID/링크 입력 시에만 활성, 비워두면 무시) ══
const ADSENSE_CLIENT="ca-pub-9617531470345660";
const ADSENSE_SLOT="4618119003";   // e.g. "1234567890"
const GA4_ID="G-9GQYWQ2GEQ";
const AFFILIATE={
  broker:{badge:"Broker offers",title:(t)=>`Want to trade ${t} now?`,desc:"Open an account with benefits on US stock fees and currency exchange",link:""},
  book:{badge:"Book recommendation",title:()=>"Finding financial statements hard to understand?",desc:"Financial Statements Masterbook for Beginners (Coupang)",link:"https://link.coupang.com/a/ffh8O80Mx2"}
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
  return `<div style="margin:28px 0 4px;padding-top:18px;border-top:1px solid var(--line);text-align:center;opacity:.78"><div style="font-size:10px;color:var(--faint);margin-bottom:8px;letter-spacing:.04em">Ad</div><iframe src="${a.src}" title="Coupang Partners ad" width="${a.w}" height="${a.h}" frameborder="0" scrolling="no" referrerpolicy="unsafe-url" style="border:0;max-width:100%" loading="lazy"></iframe><div style="font-size:9.5px;color:var(--faint);margin-top:6px;line-height:1.45">This post is part of the Coupang Partners program. We may receive a fixed commission from purchases made through it.</div></div>`;
}
// GA4
function initGA(){if(!GA4_ID||window._gaInit)return;window._gaInit=true;var sc=document.createElement("script");sc.async=true;sc.src="https://www.googletagmanager.com/gtag/js?id="+GA4_ID;document.head.appendChild(sc);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",GA4_ID,{send_page_view:false});try{gaPage()}catch(e){}}
function gaPage(){try{if(!window.gtag)return;var pth=(location.pathname||"/en/")+(location.hash||"");if(!pth)pth="/en/";if(window._gaLast===pth)return;window._gaLast=pth;gtag("event","page_view",{page_title:document.title,page_location:location.href,page_path:pth})}catch(e){}}
function trackEvent(action,params){try{if(GA4_ID&&window.gtag)gtag("event",action,params||{})}catch(e){}}
window.trackEvent=trackEvent;
function applyThemeIcon(){try{var t=document.documentElement.getAttribute("data-theme")==="dark"?"dark":"light";var b=document.getElementById("themeBtn");if(b){b.textContent=(t==="dark"?"☀":"🌙");b.title=(t==="dark"?"Switch to light mode":"Switch to dark mode")}}catch(e){}}
window.setTheme=function(t){try{document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");localStorage.setItem("theme",t==="dark"?"dark":"light")}catch(e){}applyThemeIcon()};
window.toggleTheme=function(){var cur=document.documentElement.getAttribute("data-theme")==="dark"?"dark":"light";setTheme(cur==="dark"?"light":"dark");try{trackEvent("theme_toggle",{to:(cur==="dark"?"light":"dark")})}catch(e){}};
// 쿠키 동의 (동의 전 GA4 미로드)
function mountConsent(){
  const c=localStorage.getItem("cookieConsent");
  if(c==="granted"){initGA();return}
  if(c==="denied")return;
  const bar=document.createElement("div");bar.id="cookieBar";
  bar.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;max-width:640px;margin:0 auto;z-index:200;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;box-shadow:0 10px 34px rgba(0,0,0,.28);font-size:12.5px;color:var(--sub);display:flex;gap:12px;align-items:center;flex-wrap:wrap;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)";
  bar.innerHTML='<div style="flex:1;min-width:200px;line-height:1.55">This site uses cookies for traffic analytics and advertising. For details, see <a href="/en/privacy.html" target="_blank" style="color:var(--steel)">Privacy Policy</a> .</div><div style="display:flex;gap:8px"><button class="btn-g" onclick="setConsent(\'denied\')">Decline</button><button class="btn-sm" onclick="setConsent(\'granted\')">Accept</button></div>';
  document.body.appendChild(bar);
}
window.setConsent=(v)=>{try{localStorage.setItem("cookieConsent",v)}catch(e){}const b=document.getElementById("cookieBar");if(b)b.remove();if(v==="granted")initGA()};
window.aiDwellStart=()=>{clearTimeout(window._aiDwell);window._aiDwell=setTimeout(()=>trackEvent("read_ai_summary_fully",{section:"stock_ai",duration_sec:10}),10000)};
window.aiDwellStop=()=>{clearTimeout(window._aiDwell)};
// AdSense
function initAds(){ /* Ads disabled: do not load scripts */ }
function proTeaser(){
  if(isPro())return "";
  const used=getUsage(),left=Math.max(0,FREE-used),pct=Math.min(100,Math.round(used/FREE*100));
  const feats=["🔓 Unlimited AI analysis and chat","📑 Deep reports (competitors, industry, technicals)","⚖️ AI stock comparison","🩺 AI portfolio checkup","🚫 No ads"];
  return `<div class="card" style="margin-bottom:16px;border:none;background:linear-gradient(135deg,#1E2A5A,#3B2E7E);color:#fff;overflow:hidden;box-shadow:0 10px 30px rgba(30,42,90,.28)"><div style="padding:18px 20px">
    <span style="font-size:11px;font-weight:800;letter-spacing:.12em;background:rgba(255,255,255,.16);padding:3px 8px;border-radius:6px">ASTRO IRON PRO</span>
    <div style="font-size:16.5px;font-weight:800;line-height:1.4;margin-top:10px">AI \ubd84\uc11d\uc744 \ubb34\uc81c\ud55c\uc73c\ub85c \u00b7 \uc804\ubb38\uac00 \uc218\uc900\uc758 \ub9ac\ud3ec\ud2b8</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px 14px;margin:12px 0 4px;font-size:12.5px">${feats.map(t=>`<span style="opacity:.95">${t}</span>`).join("")}</div>
    <div style="margin-top:12px;font-size:11.5px;opacity:.85">\uc624\ub298 \ub0a8\uc740 \ubb34\ub8cc AI \ubd84\uc11d <b>${left}/${FREE}\ud68c</b></div>
    <div style="height:6px;background:rgba(255,255,255,.18);border-radius:4px;margin-top:6px;overflow:hidden"><div style="height:100%;width:${pct}%;background:#7DA3FF"></div></div>
    <button onclick="showPro()" style="margin-top:14px;width:100%;padding:11px;border:none;border-radius:10px;background:#fff;color:#243056;font-weight:800;font-size:13.5px;cursor:pointer">PRO \ubbf8\ub9ac\ubcf4\uae30 \u00b7 \uc6d4 4,900\uc6d0</button>
  </div></div>`;
}
function adUnit(){ return ""; }  /* Ads disabled (account and scripts retained, not displayed on screen) */
// 화면에 실제로 붙었고(폭>0) Safely push only ins elements that are not yet filled with ads
function flushAds(){
  try{
    document.querySelectorAll('ins.adsbygoogle').forEach(function(el){
      if(el.getAttribute('data-adsbygoogle-status'))return;      // Already processed
      if(!el.offsetWidth)return;                                  // Skip if width is 0 (prevent empty ads)
      (window.adsbygoogle=window.adsbygoogle||[]).push({});
    });
  }catch(e){}
}
// 문맥 기반 제휴 배너 (AI 텍스트 키워드 스캔)
function contextualAffiliate(ticker,aiText){
  const fin=/재무|리스크|부채|밸류|valuation|현금흐름/i.test(aiText||"");
  let a=fin?AFFILIATE.book:AFFILIATE.broker;
  if(!a.link)a=(a===AFFILIATE.book?AFFILIATE.broker:AFFILIATE.book); // Fall back to the one with a link
  if(!a.link)return ""; // Hide if neither has one
  const title=typeof a.title==="function"?a.title(ticker):a.title;
  const coupang=/coupa/i.test(a.link);
  const notice=coupang?"This link is part of the Coupang Partners program, and we may receive a fixed commission from it.":"This is an affiliate link. We may receive a commission if you make a purchase.";
  return `<div style="margin:14px 0 4px;border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;background:color-mix(in srgb,var(--steel) 6%,var(--card))"><div style="min-width:0"><span class="pill" style="font-size:10px;background:color-mix(in srgb,var(--steel) 14%,transparent);color:var(--steel)">${esc(a.badge)} · Ad</span><div style="font-size:13.5px;font-weight:700;margin-top:6px">${esc(title)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:2px">${esc(a.desc)}</div></div><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer sponsored" class="btn-sm" style="text-decoration:none;white-space:nowrap">Go to →</a></div><div style="font-size:9.5px;color:var(--faint);margin:0 2px 8px;line-height:1.4">${notice}</div>`;
}
const FREE=5, CACHE_MIN=15;
const IMP={positive:["Bullish","var(--up)"],neutral:["Neutral","var(--hold)"],negative:["Bearish","var(--down)"]};
const SIG={strong_buy:["Strong bullish signal","var(--up)"],buy:["Bullish bias","var(--up)"],hold:["Neutral · wait and see","var(--hold)"],sell:["Bearish bias","var(--down)"],strong_sell:["Strong bearish signal","var(--down)"]};
const REC={strong_buy:["Strong Buy","#22C55E"],buy:["Buy","#3B82F6"],hold:["Neutral","#EAB308"],sell:["Sell","#F97316"],strong_sell:["Strong Sell","#EF4444"]};
const DIR=[["Space · Defense",[["RKLB","Rocket Lab"],["LMT","Lockheed"],["BA","Boeing"],["RTX","RTX"],["ASTS","AST"]]],["Big tech",[["AAPL","Apple"],["MSFT","Microsoft"],["GOOGL","Alphabet"],["AMZN","Amazon"],["META","Meta"],["NFLX","Netflix"]]],["Semiconductors · AI",[["NVDA","NVIDIA"],["AMD","AMD"],["TSM","TSMC"],["AVGO","Broadcom"],["MU","Micron"],["PLTR","Palantir"]]],["ETF",[["SPY","S&P500"],["QQQ","Nasdaq100"],["SCHD","Dividend"],["VOO","Vanguard"],["ARKK","ARK"],["JEPI","JEPI"]]],["EVs · Crypto",[["TSLA","Tesla"],["RIVN","Rivian"],["COIN","Coinbase"],["MSTR","Strategy"]]]];
const TABS=[["overview","Overview"],["chart","Chart"],["financials","Financials"],["dividend","Dividend"],["recommend","Investment outlook"],["earnings","Earnings"],["news","News"],["filings","Filings"],["ai","AI analysis"],["discuss","Notes"]];
const PERIODS=[["1m","1 min"],["5m","5 min"],["15m","15 min"],["1h","1 hour"],["1d","Day"],["1w","Week"],["1mo","Month"]];
const PRIVATE={SPACEX:{name:"SpaceX",industry:"Space · Launch vehicles (Private)",note:"As a private company, it does not have real-time stock prices or charts. We share updates through the latest news."}};

const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const fmt=(n,d=2)=>n==null||isNaN(n)?"—":Number(n).toLocaleString(undefined,{maximumFractionDigits:d});
const getList=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return[]}};
const setListLocal=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const setList=(k,v)=>{setListLocal(k,v);try{cloudPushDebounced()}catch(e){}};
async function sha256(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const tUsageKey=()=>"usage_"+new Date().toISOString().slice(0,10);
const getUsage=()=>parseInt(localStorage.getItem(tUsageKey())||"0",10)||0;
const addUsage=()=>{const n=getUsage()+1;localStorage.setItem(tUsageKey(),n);return n};
const isPro=()=>{try{var e=+localStorage.getItem("proExp")||0;if(e&&Date.now()<e)return true}catch(_){}return localStorage.getItem("pro")===PRO_HASH};
function cGet(k){try{const o=JSON.parse(localStorage.getItem("en_c_"+k)||"null");if(!o)return null;if(Date.now()-o.t>CACHE_MIN*6e4)return null;return o.d}catch{return null}}
function cSet(k,d){try{localStorage.setItem("en_c_"+k,JSON.stringify({t:Date.now(),d}))}catch{}}
function aiCache(k,ttlMin){try{const o=JSON.parse(localStorage.getItem("en_aic_"+k)||"null");if(!o)return null;if(Date.now()-o.t>ttlMin*6e4)return null;return o.d}catch{return null}}
function aiCacheSet(k,d){try{localStorage.setItem("en_aic_"+k,JSON.stringify({t:Date.now(),d}))}catch{}}
// 최근 조회/검색
function pushRecent(sym,name){const r=getList("recent").filter(x=>x.ticker!==sym);r.unshift({ticker:sym,name});setList("recent",r.slice(0,8))}

// ═══ API ═══
// 영어판: API가 돌려주는 한국어 라벨을 영어로 바꿈
const _KO_DATA={"나스닥100":"Nasdaq 100","다우존스":"Dow Jones","러셀2000":"Russell 2000","미국전체":"Total US Market","배당ETF":"Dividend ETF","기술":"Technology","금융":"Financials","에너지":"Energy","헬스케어":"Health Care","임의소비재":"Consumer Discretionary","산업재":"Industrials","필수소비재":"Consumer Staples","유틸리티":"Utilities","소재":"Materials","리츠":"Real Estate","통신":"Communication Services","연간 보고서":"Annual report","분기 보고서":"Quarterly report","수시 공시":"Current report","상장 신고서":"Registration statement","증권 신고서":"Securities registration","경제":"Economy","정치":"Politics","글로벌":"Global","미국 2년물":"US 2-Year","미국 10년물":"US 10-Year","미국 30년물":"US 30-Year","달러인덱스(광의)":"Dollar index (broad)","금 ($/oz)":"Gold ($/oz)","은 ($/oz)":"Silver ($/oz)","WTI 유가 ($/bbl)":"WTI crude ($/bbl)","천연가스 ($/MMBtu)":"Natural gas ($/MMBtu)","금융 데이터 요청이 많아요. 잠시 후 다시 시도해 주세요.":"Too many data requests. Please try again in a moment.","잘못된 티커":"Invalid ticker","티커를 확인해 주세요.":"Please check the ticker.","티커는 영문·숫자 1~6자로 입력해 주세요.":"Tickers are 1 to 6 letters or digits.","금융 데이터를 불러오지 못했어요.":"Could not load market data.","거시 데이터를 불러오지 못했어요.":"Could not load macro data."};
function _enData(x){if(typeof x==="string")return Object.prototype.hasOwnProperty.call(_KO_DATA,x)?_KO_DATA[x]:x;if(Array.isArray(x))return x.map(_enData);if(x&&typeof x==="object"){for(const k in x)x[k]=_enData(x[k]);}return x}
async function finApi(type,params={}){return _enData(await _finApiRaw(type,params))}
async function _finApiRaw(type,params={}){
  const qs=new URLSearchParams({type,...params}).toString();
  let res;
  try{res=await fetch("/api/finance?"+qs)}catch{throw new Error("Could not connect to the server. Check your internet connection.")}
  if(res.status===404)throw new Error("The financial server (api/finance) was not deployed. Please deploy the api folder as well.");
  const ct=res.headers.get("content-type")||"";
  if(!ct.includes("application/json"))throw new Error("The server returned an invalid response.");
  const d=await res.json();
  if(!res.ok||d.error)throw new Error(d.error||("Error ("+res.status+")"));
  return d;
}
async function aiApi(task,context,question,history){
  try{
    const res=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task,context,question,history,lang:"en",premium:isPro(),proToken:(function(){try{return localStorage.getItem("proToken")||""}catch(e){return ""}})()})});
    const d=await res.json().catch(()=>({aiUnavailable:true}));
    if(res.status===404)return{aiUnavailable:true};
    if(d&&d.limited&&d.error){try{toast(d.error)}catch(e){} if(!isPro()){try{showPro()}catch(e){}}}
    if(!res.ok||d.aiUnavailable)return{aiUnavailable:true,...d};
    return d;
  }catch{return{aiUnavailable:true}}
}

let state={view:"home",symbol:"",tab:"overview",data:null,loading:false,error:null,period:"1d",ind:{vol:true,ma:false,ema:false,boll:false,vwap:false,rsi:false,macd:false}};
window.state=state;
try{state.newsKo=localStorage.getItem("en_newsKo")==="1"}catch(e){state.newsKo=false}

// ═══ 종목 로드 ═══
async function loadStock(sym){
  const raw=String(sym!=null?sym:(state.symbol||""));
  sym=raw.trim().toUpperCase().replace(/\s+/g,"");
  if(!sym||state.loading)return;
  if(PRIVATE[sym])return loadPrivate(sym);
  if(!/^[A-Z0-9.]{1,6}$/.test(sym)){
    const hit=resolveQuery(raw);
    if(!hit){state.view="stock";state.error="No search results. Try searching by ticker (e.g. TSLA) or company name (e.g. Tesla, NVIDIA).";state.data=null;render();return}
    sym=hit;
  }else if(!TICKERSET.has(sym)){
    const ex=resolveExact(raw);if(ex)sym=ex;
  }
  if(PRIVATE[sym])return loadPrivate(sym);
  trackEvent("search_ticker",{ticker:sym});
  state.view="stock";state.symbol=sym;state.tab="overview";state.period="1d";state.loading=true;state.error=null;state.data=null;closeAc();render();
  try{
    const [quote,profile]=await Promise.all([finApi("quote",{symbol:sym}),finApi("profile",{symbol:sym}).catch(()=>({}))]);
    if(quote.price==null){throw new Error("Could not find a quote. Check the ticker.")}
    pushRecent(sym,profile?.name||sym);
    state.data={symbol:sym,quote,profile,candles:null,news:null,financials:null,filings:null,recommend:null,earnings:null,peers:null,ai:null,aiState:"idle"};
    state.loading=false;render();
    finApi("candle",{symbol:sym,resolution:state.period}).then(r=>{state.data.candles=r.candles;if(state.tab==="chart")render()}).catch(()=>{state.data.candles=[]});finApi("chart_events",{symbol:sym}).then(r=>{if(state.data&&state.data.symbol===sym){state.data.events=r;if(state.tab==="chart")render()}}).catch(()=>{});
    finApi("financials",{symbol:sym}).then(r=>{state.data.financials=r.metrics;if(state.tab==="financials")render()}).catch(()=>{});
    finApi("news",{symbol:sym}).then(r=>{state.data.news=r.news;if(state.tab==="news"){render();autoTransStock()}}).catch(()=>{state.data.news=[]});
    finApi("filings",{symbol:sym}).then(r=>{state.data.filings=r.filings;if(state.tab==="filings")render()}).catch(()=>{state.data.filings=[]});
    finApi("recommend",{symbol:sym}).then(r=>{state.data.recommend=r.recommend;if(state.tab==="recommend")render()}).catch(()=>{state.data.recommend=[]});
    finApi("earnings",{symbol:sym}).then(r=>{state.data.earnings=r.earnings;if(state.tab==="earnings")render()}).catch(()=>{state.data.earnings=[]});
    finApi("peers",{symbol:sym}).then(r=>{state.data.peers=(r.peers||[]).filter(p=>p&&p!==sym).slice(0,6);if(state.tab==="overview")render()}).catch(()=>{state.data.peers=[]});
    if(!window.EN_SITE&&window._usdkrw==null){const fxc=aiCache("fx",60);if(fxc){window._usdkrw=fxc}else{finApi("fx").then(r=>{if(r&&r.usdkrw){window._usdkrw=r.usdkrw;aiCacheSet("fx",r.usdkrw);if(state.view==="stock")render()}}).catch(()=>{})}}
  }catch(e){state.loading=false;state.error=e.message;render()}
}
window.loadStock=loadStock;
// 종목 상세: 장중(프리/정규/애프터, 화면 보일 때만) 시세 자동 갱신
async function liveStock(){
  try{
    if(state.view!=="stock"||!state.data||!state.data.symbol||document.hidden)return;
    const ss=window.__mktSess&&window.__mktSess(); if(!ss||ss.s==="cls")return;
    const sym=state.data.symbol;
    const q=await finApi("quote",{symbol:sym});
    if(!q||q.price==null||state.symbol!==sym||!state.data)return;
    const prev=state.data.quote&&state.data.quote.price;
    state.data.quote=Object.assign({},state.data.quote,q);
    const pxEl=document.getElementById("ovPx"),chEl=document.getElementById("ovCh"),lv=document.getElementById("ovLive");
    if(pxEl)pxEl.textContent="$"+fmt(q.price);
    if(chEl&&q.changePercent!=null){const up=q.changePercent>=0;chEl.textContent=(up?"+":"")+fmt(q.changePercent)+"%";chEl.style.color=up?"var(--up)":"var(--down)";}
    if(pxEl&&prev!=null&&q.price!==prev){const g=q.price>prev?"glow-up":"glow-down";pxEl.classList.remove("glow-up","glow-down");void pxEl.offsetWidth;pxEl.classList.add(g);}
    const hp=document.getElementById("hdrPx"),hk=document.getElementById("hdrKrw"),hc=document.getElementById("hdrCh");
    if(hp){hp.textContent="$"+fmt(q.price);if(prev!=null&&q.price!==prev){const g=q.price>prev?"glow-up":"glow-down";hp.classList.remove("glow-up","glow-down");void hp.offsetWidth;hp.classList.add(g)}}
    if(hk&&window._usdkrw){hk.textContent="≈ ₩"+fmt(q.price*window._usdkrw,0);hk.style.display=""}
    if(hc&&q.changePercent!=null){const up=q.changePercent>=0;hc.textContent=(up?"▲":"▼")+" "+fmt(Math.abs(q.changePercent))+"%";hc.style.color=up?"var(--up)":"var(--down)"}
    if(lv){try{lv.textContent="· "+new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})+" Refresh";}catch(e){}}
  }catch(e){}
}
if(!window._stockPoll)window._stockPoll=setInterval(liveStock,25000);

// ═══ 비상장 기업 (SpaceX 등) ═══
async function loadPrivate(sym){
  const info=PRIVATE[sym];if(!info)return;
  state.view="stock";state.symbol=sym;state.loading=false;state.error=null;
  state.data={symbol:sym,private:true,info,news:null,stats:null};closeAc();
  try{pushRecent(sym,info.name)}catch{}
  render();
  try{const r=await finApi("keyword_news",{query:info.name});state.data.news=r.news||[]}
  catch{state.data.news=[]}
  if(sym==="SPACEX"){try{state.data.stats=await finApi("spacex_stats")}catch{state.data.stats=null}}
  render();
}
window.loadPrivate=loadPrivate;
function spacexNewsHtml(news){
  if(!news||!news.length)return '<div style="padding:14px 20px;font-size:13px;color:var(--faint)">Could not load the latest news. <button class="btn-g" style="color:var(--steel)" onclick="loadDashboard()">Try again</button></div>';
  return '<div style="padding:4px 20px 12px">'+news.map((n,i)=>`<a class="newslink" href="${esc(n.url)}" target="_blank" rel="noreferrer" style="display:block;padding:11px 0;border-bottom:${i<news.length-1?"1px solid var(--line)":"none"}"><div style="font-size:13.5px;line-height:1.5;font-weight:500">${esc(n.title)}</div><div style="font-size:11px;color:var(--faint);margin-top:4px"><span style="color:var(--steel);font-weight:600">${esc(n.source||"")}</span>${n.datetime?" · "+relTime(n.datetime):""} · Original →</div></a>`).join("")+'</div>';
}
function renderPrivate(d){
  const info=d.info;
  const body=d.news===null?('<div style="padding:6px 20px 14px">'+Array(3).fill('<div class="skel" style="height:34px;margin-bottom:8px"></div>').join("")+'</div>'):spacexNewsHtml(d.news);
  return `<div class="card" style="margin-bottom:36px">
    <div style="padding:22px 26px 18px;border-bottom:1px solid var(--line)">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="font-size:24px">🛰</div><div><div style="font-size:20px;font-weight:700;font-family:Inter">${esc(info.name)}</div><div style="font-size:12.5px;color:var(--sub)">${esc(info.industry)}</div></div><span class="pill" style="margin-left:auto;background:color-mix(in srgb,var(--steel) 14%,transparent);color:var(--steel)">Private · Private</span></div>
      <p style="font-size:12.5px;color:var(--faint);margin-top:12px;line-height:1.6">${esc(info.note)}</p>
      ${d.stats&&d.stats.total!=null?`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));margin-top:14px"><div class="met"><div class="k">Launches to date</div><div class="v">${fmt(d.stats.total,0)} launches</div></div><div class="met"><div class="k">Upcoming launches</div><div class="v">${fmt(d.stats.upcoming,0)} launches</div></div></div><div style="font-size:10.5px;color:var(--faint);margin-top:6px">Launch data: The Space Devs (Launch Library 2)</div>`:""}
    </div>
    <div style="font-size:13px;font-weight:700;padding:14px 20px 2px">Latest news</div>${body}
    <div style="padding:0 26px 20px"><p style="font-size:11px;color:var(--faint);line-height:1.6">We provide only headlines, sources, and links to original articles to respect copyright. Quotes, charts, financials, and filings are not available for private companies.</p></div>
  </div>`;
}

async function changePeriod(p){
  state.period=p;const d=state.data;if(!d)return;d.candles=null;render();
  try{const r=await finApi("candle",{symbol:d.symbol,resolution:p});d.candles=r.candles}catch{d.candles=[]}
  render();
}
window.changePeriod=changePeriod;
window.toggleInd=(k)=>{state.ind[k]=!state.ind[k];render()};

async function runAiAnalysis(){
  const d=state.data;if(!d)return;
  if(!isPro()&&getUsage()>=FREE){showPro();return}
  const ck="stk_"+d.symbol+(isPro()?"_p":"");
  const cachedAi=aiCache(ck,360); // 6-hour cache
  if(cachedAi){d.ai=cachedAi;d.aiState="done";render();return}
  d.aiState="loading";render();
  const ctx={ticker:d.symbol,name:d.profile?.name,price:d.quote.price,changePercent:d.quote.changePercent,high52:d.financials?.high52,low52:d.financials?.low52,per:d.financials?.per,roe:d.financials?.roe,beta:d.financials?.beta,industry:d.profile?.finnhubIndustry};
  const tasks=[aiApi("summary",ctx),aiApi("risk",ctx)];
  if(isPro())tasks.push(aiApi("scenario",ctx));
  const [summary,risk,scenario]=await Promise.all(tasks);
  if(summary.aiUnavailable&&risk.aiUnavailable){d.aiState="unavailable";d.aiError=summary.error||risk.error||"";render();return}
  if(!isPro())addUsage();
  d.ai={summary,risk,scenario:scenario||{aiUnavailable:true}};aiCacheSet(ck,d.ai);d.aiState="done";render();
}
window.runAiAnalysis=runAiAnalysis;

// ═══ 렌더 헬퍼 ═══
function gauge(score,color){const p=(Math.max(-100,Math.min(100,score||0))+100)/2;
  return `<div style="margin:16px 0 4px"><div style="position:relative;height:8px;border-radius:4px;border:1px solid var(--line);background:linear-gradient(90deg,rgba(59,111,224,.2),var(--soft) 45%,var(--soft) 55%,rgba(229,72,77,.2))"><div style="position:absolute;top:0;bottom:0;width:1px;left:50%;background:var(--line-d)"></div><div style="position:absolute;left:calc(${p}% - 7px);top:-4px;width:14px;height:14px;border-radius:50%;background:var(--bg);border:4px solid ${color};box-shadow:0 1px 4px rgba(0,0,0,.18)"></div></div><div style="display:flex;justify-content:space-between;margin-top:10px;font-size:11.5px;color:var(--faint)"><span>Bearish signal</span><span>Neutral</span><span>Bullish signal</span></div></div>`}
// ── 기술적 지표 계산 ──
function _sma(a,p){const o=Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=p)s-=a[i-p];if(i>=p-1)o[i]=s/p}return o}
function _ema(a,p){const o=Array(a.length).fill(null);const k=2/(p+1);let prev=null;for(let i=0;i<a.length;i++){if(a[i]==null){o[i]=null;continue}prev=prev==null?a[i]:a[i]*k+prev*(1-k);o[i]=prev}return o}
function _rsi(a,p){const o=Array(a.length).fill(null);let g=0,l=0;for(let i=1;i<a.length;i++){const d=a[i]-a[i-1],up=Math.max(0,d),dn=Math.max(0,-d);if(i<=p){g+=up;l+=dn;if(i===p){g/=p;l/=p;o[i]=100-100/(1+(l===0?100:g/l))}}else{g=(g*(p-1)+up)/p;l=(l*(p-1)+dn)/p;o[i]=100-100/(1+(l===0?100:g/l))}}return o}
function _macd(a){const e12=_ema(a,12),e26=_ema(a,26);const m=a.map((_,i)=>e12[i]!=null&&e26[i]!=null?e12[i]-e26[i]:null);const sig=_ema(m.map(v=>v==null?0:v),9).map((v,i)=>m[i]==null?null:v);const hist=m.map((v,i)=>v!=null&&sig[i]!=null?v-sig[i]:null);return{m,sig,hist}}
function _boll(a,p,k){const mid=_sma(a,p),up=Array(a.length).fill(null),lo=Array(a.length).fill(null);for(let i=0;i<a.length;i++){if(mid[i]==null)continue;let s=0;for(let j=i-p+1;j<=i;j++)s+=(a[j]-mid[i])**2;const sd=Math.sqrt(s/p);up[i]=mid[i]+k*sd;lo[i]=mid[i]-k*sd}return{mid,up,lo}}
function _vwap(data){const o=Array(data.length).fill(null);let pv=0,vv=0;for(let i=0;i<data.length;i++){const tp=data[i].h!=null?(data[i].h+data[i].l+data[i].c)/3:data[i].c;const v=data[i].v||0;pv+=tp*v;vv+=v;o[i]=vv?pv/vv:data[i].c}return o}
function richChart(data,pos){
  if(!data||data.length<2)return '<p style="font-size:13px;color:var(--faint)">No chart data available.</p>';
  // 캔들(양봉·음봉) 차트: 지표는 전체 데이터로 계산하고, 화면에는 최근 cw개만 그림(확대·축소 버튼)
  const N=data.length,ind=state.ind,allC=data.map(d=>d.c);
  const cw=state.cw==="all"?N:Math.min(N,state.cw||90),s=N-cw,v=data.slice(s),n=v.length;
  const sl=a=>a?a.slice(s):null;
  const ma20=ind.ma?sl(_sma(allC,20)):null,ma60=ind.ma?sl(_sma(allC,60)):null;
  const e12=ind.ema?sl(_ema(allC,12)):null,e26=ind.ema?sl(_ema(allC,26)):null;
  const bb0=ind.boll?_boll(allC,20,2):null,bb=bb0?{up:sl(bb0.up),mid:sl(bb0.mid),lo:sl(bb0.lo)}:null;
  const vw=ind.vwap?sl(_vwap(data)):null,rs=ind.rsi?sl(_rsi(allC,14)):null;
  const mc0=ind.macd?_macd(allC):null,mc=mc0?{m:sl(mc0.m),sig:sl(mc0.sig),hist:sl(mc0.hist)}:null;
  const O=d=>d.o!=null?d.o:d.c,Hh=d=>d.h!=null?d.h:Math.max(O(d),d.c),Ll=d=>d.l!=null?d.l:Math.min(O(d),d.c);
  const W=560,pl=6,pr=52,step=(W-pl-pr)/n,x=i=>pl+step*(i+0.5),bw=Math.max(1,Math.min(14,step*0.68));
  let pmin=Infinity,pmax=-Infinity;v.forEach(d=>{if(Ll(d)<pmin)pmin=Ll(d);if(Hh(d)>pmax)pmax=Hh(d)});
  [ma20,ma60,e12,e26,vw,bb&&bb.up,bb&&bb.lo].forEach(a=>{if(a)a.forEach(z=>{if(z!=null){if(z<pmin)pmin=z;if(z>pmax)pmax=z}})});
  const ppad=(pmax-pmin||1)*0.06;pmin-=ppad;pmax+=ppad;const prg=pmax-pmin||1;
  const top=14,priceH=190,gap=12,labelH=16;let yy=top;const pTop=yy;yy+=priceH;const pBot=yy;
  const yP=z=>pTop+(1-(z-pmin)/prg)*(pBot-pTop);
  let volTop,volBot,rsiTop,rsiBot,mTop,mBot;
  if(ind.vol){yy+=gap;volTop=yy;yy+=46;volBot=yy}
  if(ind.rsi){yy+=gap;rsiTop=yy;yy+=56;rsiBot=yy}
  if(ind.macd){yy+=gap;mTop=yy;yy+=56;mBot=yy}
  const H=yy+labelH,UP="var(--up)",DN="var(--down)";
  const poly=(arr,yf,c,dash)=>{if(!arr)return"";const pts=[];for(let i=0;i<arr.length;i++){if(arr[i]==null)continue;pts.push(x(i).toFixed(1)+","+yf(arr[i]).toFixed(1))}return pts.length>1?`<polyline points="${pts.join(" ")}" fill="none" stroke="${c}" stroke-width="1.2"${dash?` stroke-dasharray="${dash}"`:""}/>`:""};
  const dg=pmax-pmin<2?3:pmax-pmin<20?2:pmax-pmin<500?1:0;
  let svg="";
  // 가격 눈금(가로선 4개)
  for(let k=0;k<=4;k++){const pv=pmin+ppad+(prg-2*ppad)*k/4,yv=yP(pv);svg+=`<line x1="${pl}" y1="${yv.toFixed(1)}" x2="${W-pr}" y2="${yv.toFixed(1)}" stroke="var(--line)" stroke-width="0.6"/><text x="${W-pr+4}" y="${(yv+3).toFixed(1)}" font-size="9" fill="var(--faint)" font-family="Inter">${pv.toFixed(dg)}</text>`}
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
    const dayOf=t=>new Date(t*1000).toLocaleDateString("en-CA",{timeZone:"America/New_York"}),days=v.map(d=>dayOf(d.t));
    const at=day=>{if(day<days[0])return -1;if(state.period==="1d"){const i=days.findIndex(x=>x>=day);return i}let i=-1;for(let k=0;k<n;k++)if(days[k]<=day)i=k;return i};
    (evs.earn||[]).forEach(day=>{const i=at(day);if(i>=0)(mk[i]=mk[i]||[]).push(["E","#7c3aed","Earnings release"])});
    (evs.div||[]).forEach(x=>{const i=at(x.d);if(i>=0)(mk[i]=mk[i]||[]).push(["D","#0d9488","Ex-dividend $"+x.a.toFixed(x.a<0.1?4:2)])});
    Object.keys(mk).forEach(i=>{i=+i;mk[i].forEach(([L,col],k)=>{const cy=Math.min(pBot-7,yP(Ll(v[i]))+10+k*15);svg+=`<circle cx="${x(i).toFixed(1)}" cy="${cy.toFixed(1)}" r="6.2" fill="${col}"/><text x="${x(i).toFixed(1)}" y="${(cy+3).toFixed(1)}" font-size="8.5" font-weight="800" fill="#fff" text-anchor="middle" font-family="Inter">${L}</text>`})});
  }
  const last=v[n-1].c,ly=yP(last),lc=pos?UP:DN;
  svg+=`<line x1="${pl}" y1="${ly.toFixed(1)}" x2="${W-pr}" y2="${ly.toFixed(1)}" stroke="${lc}" stroke-width="0.8" stroke-dasharray="3 3"/><rect x="${W-pr+1}" y="${(ly-7).toFixed(1)}" width="${pr-2}" height="14" rx="3" fill="${lc}"/><text x="${W-pr+4}" y="${(ly+3.2).toFixed(1)}" font-size="9.5" font-weight="700" fill="#fff" font-family="Inter">${last.toFixed(last<1?4:2)}</text>`;
  if(ind.vol){const vols=v.map(d=>d.v||0),mv=Math.max(...vols,1);v.forEach((d,i)=>{const h=(d.v||0)/mv*(volBot-volTop);if(h>0.4)svg+=`<rect x="${(x(i)-bw/2).toFixed(1)}" y="${(volBot-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${d.c>=O(d)?UP:DN}" opacity="0.4"/>`});svg+=`<text x="2" y="${volTop+9}" font-size="8.5" fill="var(--faint)" font-family="Inter">Vol</text>`}
  if(rs){const yR=z=>rsiTop+(1-z/100)*(rsiBot-rsiTop);svg+=`<line x1="${pl}" y1="${yR(70)}" x2="${W-pr}" y2="${yR(70)}" stroke="var(--line)" stroke-dasharray="2 2"/><line x1="${pl}" y1="${yR(30)}" x2="${W-pr}" y2="${yR(30)}" stroke="var(--line)" stroke-dasharray="2 2"/>`+poly(rs,yR,"#A855F7")+`<text x="2" y="${rsiTop+9}" font-size="8.5" fill="var(--faint)" font-family="Inter">RSI</text>`}
  if(mc){let lo=0,hi=0;mc.m.forEach((z,i)=>{[z,mc.sig[i],mc.hist[i]].forEach(w=>{if(w!=null){if(w<lo)lo=w;if(w>hi)hi=w}})});const rg=(hi-lo)||1,yM=z=>mTop+(1-(z-lo)/rg)*(mBot-mTop);mc.hist.forEach((z,i)=>{if(z==null)return;const y0=yM(0),y1=yM(z);svg+=`<rect x="${(x(i)-bw/2).toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(y1-y0).toFixed(1)}" fill="${z>=0?UP:DN}" opacity="0.5"/>`});svg+=`<line x1="${pl}" y1="${yM(0)}" x2="${W-pr}" y2="${yM(0)}" stroke="var(--line)"/>`+poly(mc.m,yM,"#2B7FFF")+poly(mc.sig,yM,"#F97316")+`<text x="2" y="${mTop+9}" font-size="8.5" fill="var(--faint)" font-family="Inter">MACD</text>`}
  const ev=Math.ceil(n/5);
  const lbls=v.map((d,i)=>((n-1-i)%ev===0)?`<text x="${x(i).toFixed(1)}" y="${H-4}" font-size="9" fill="var(--faint)" text-anchor="middle" font-family="Inter">${esc(d.d)}</text>`:"").join("");
  const leg=[];if(ma20)leg.push('<tspan fill="#2B7FFF">MA20</tspan>');if(ma60)leg.push('<tspan fill="#F97316">MA60</tspan>');if(e12)leg.push('<tspan fill="#22C55E">EMA12</tspan>');if(e26)leg.push('<tspan fill="#A855F7">EMA26</tspan>');if(vw)leg.push('<tspan fill="#EAB308">VWAP</tspan>');if(bb)leg.push('<tspan fill="var(--faint)">BB</tspan>');
  const legend=leg.length?`<text x="${pl}" y="9" font-size="9" font-family="Inter">${leg.join('<tspan fill="var(--faint)"> · </tspan>')}</text>`:"";
  window._ch={v,prev:s>0?data[s-1].c:null,W,pl,step,dg,mk};
  const zb=[[60,"60"],[90,"90"],[180,"180"],["all","All"]].filter(z=>z[0]==="all"||z[0]<N);
  const cur=state.cw||90;
  const head=`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 2px 6px"><div id="chInfo" style="flex:1;min-width:200px;font-size:12px;font-variant-numeric:tabular-nums;color:var(--sub)">${chInfoHtml(n-1)}</div>${zb.length>1?`<div style="display:flex;gap:4px">${zb.map(z=>`<button class="chip ${cur===z[0]||(z[0]==="all"&&cur==="all")?"on":""}" style="padding:3px 8px;font-size:11px" onclick="chZoom(${z[0]==="all"?"'all'":z[0]})">${z[1]}</button>`).join("")}</div>`:""}</div>`;
  return head+`<svg id="chSvg" viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:100%;overflow:hidden;touch-action:pan-y" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Candlestick chart" onpointermove="chHover(event)" onpointerdown="chHover(event)" onpointerleave="chHover(null)">${svg}${legend}${lbls}<line id="chX" x1="0" y1="${pTop}" x2="0" y2="${H-labelH}" stroke="var(--sub)" stroke-width="0.7" stroke-dasharray="2 2" visibility="hidden"/></svg>`;
}
function chInfoHtml(i){
  const C=window._ch;if(!C||!C.v[i])return"";const d=C.v[i],pc=i>0?C.v[i-1].c:C.prev,o=d.o!=null?d.o:d.c,f=z=>z==null?"—":Number(z).toFixed(Math.abs(z)<1?4:2);
  const ch=pc?((d.c-pc)/pc*100):null,col=d.c>=o?"var(--up)":"var(--down)";
  return `<b style="color:var(--ink)">${esc(d.d)}</b> O <b>${f(o)}</b> H <b>${f(d.h)}</b> L <b>${f(d.l)}</b> C <b style="color:${col}">${f(d.c)}</b>${ch!=null?` <span style="color:${ch>=0?"var(--up)":"var(--down)"}">(${ch>=0?"+":""}${ch.toFixed(2)}%)</span>`:""}${d.v?` · Vol ${fmt(d.v,0)}`:""}${(C.mk&&C.mk[i]||[]).map(e=>` · <b style="color:${e[1]}">${e[2]}</b>`).join("")}`;
}
function chHover(e){
  const C=window._ch,info=document.getElementById("chInfo"),ln=document.getElementById("chX");if(!C||!info||!ln)return;
  if(!e){info.innerHTML=chInfoHtml(C.v.length-1);ln.setAttribute("visibility","hidden");return}
  const r=e.currentTarget.getBoundingClientRect(),vx=(e.clientX-r.left)/r.width*C.W;
  const i=Math.max(0,Math.min(C.v.length-1,Math.floor((vx-C.pl)/C.step)));const cx=C.pl+C.step*(i+0.5);
  ln.setAttribute("x1",cx);ln.setAttribute("x2",cx);ln.setAttribute("visibility","visible");info.innerHTML=chInfoHtml(i);
}
function chZoom(z){state.cw=z;render()}
function lineChart(data,pos){
  if(!data||data.length<2)return '<p style="font-size:13px;color:var(--faint)">No chart data available.</p>';
  const W=560,H=212,pl=8,pr=48,pt=16,pBot=122,vTop=136,vBot=182;const vs=data.map(d=>d.c);
  const hi=Math.max(...vs),lo=Math.min(...vs);const pad=(hi-lo||1)*0.10;const mn=lo-pad,mx=hi+pad,rg=mx-mn||1; // Top and bottom padding
  const vols=data.map(d=>d.v||0);const mxv=Math.max(...vols,1);const hasVol=vols.some(v=>v>0);
  const col=pos?"var(--up)":"var(--down)";const x=i=>pl+(i/(data.length-1))*(W-pl-pr);const y=v=>pt+(1-(v-mn)/rg)*(pBot-pt);
  const pts=data.map((d,i)=>x(i).toFixed(1)+","+y(d.c).toFixed(1)).join(" ");const area=pl+","+pBot+" "+pts+" "+x(data.length-1)+","+pBot;
  const bw=Math.max(1,(W-pl-pr)/data.length*0.6);
  const bars=hasVol?data.map((d,i)=>{const h=(d.v||0)/mxv*(vBot-vTop);return h>0.4?`<rect x="${(x(i)-bw/2).toFixed(1)}" y="${(vBot-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="var(--faint)" opacity="0.32"/>`:"";}).join(""):"";
  const lbls=data.map((d,i)=>(i%Math.ceil(data.length/5)===0||i===data.length-1)?`<text x="${x(i)}" y="${H-6}" font-size="9.5" fill="var(--faint)" text-anchor="middle" font-family="Inter">${esc(d.d)}</text>`:"").join("");
  const dots=data.map((d,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(d.c).toFixed(1)}" r="7" fill="transparent" style="cursor:crosshair"><title>${esc(d.d)} · $${fmt(d.c)}${d.v?" · Volume "+fmt(d.v,0):""}</title></circle>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-width:100%;overflow:hidden" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Price · volume trend"><polyline points="${area}" fill="${col}" opacity="0.08"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(data.length-1)}" cy="${y(vs[vs.length-1])}" r="4" fill="${col}"/><text x="${x(data.length-1)+6}" y="${y(hi)+4}" font-size="10" fill="var(--faint)" font-family="Inter">${hi.toFixed(1)}</text><text x="${x(data.length-1)+6}" y="${y(lo)+4}" font-size="10" fill="var(--faint)" font-family="Inter">${lo.toFixed(1)}</text>${hasVol?`<text x="2" y="${vTop-3}" font-size="8.5" fill="var(--faint)" font-family="Inter">Volume</text>`:""}${bars}${lbls}${dots}</svg>`;
}
function fiftyTwoWeekBar(price,hi,lo){
  if(price==null||hi==null||lo==null||hi<=lo)return "";
  const pct=Math.max(0,Math.min(100,(price-lo)/(hi-lo)*100));
  return `<div style="margin-top:16px"><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--faint);margin-bottom:6px"><span>52-week low $${fmt(lo)}</span><span style="color:var(--sub);font-weight:700">Current ${fmt(pct,0)}%</span><span>52-week high $${fmt(hi)}</span></div><div style="position:relative;height:8px;border-radius:999px;background:linear-gradient(90deg,var(--down),var(--hold),var(--up))"><div style="position:absolute;top:-3px;left:calc(${pct}% - 7px);width:14px;height:14px;border-radius:50%;background:var(--bg);border:3px solid var(--steel);box-shadow:0 1px 4px rgba(0,0,0,.22)"></div></div></div>`;
}
function myTabs(active){
  const w=getList("watchlist").length,a=getList("alerts").filter(x=>!x.done).length;
  const t=[["watchlist","Watchlist",w],["portfolio","Portfolio",0],["alerts","Alerts",a]];
  return `<div style="display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap">${t.map(x=>`<button class="chip ${active===x[0]?"on":""}" onclick="switchView('${x[0]}')">${x[1]}${x[2]?` (${x[2]})`:""}</button>`).join("")}</div>`;
}
function inWatch(s){return getList("watchlist").some(w=>w.ticker===s)}
window.toggleWatch=(sym,name)=>{const w=getList("watchlist");const ex=w.find(x=>x.ticker===sym);setList("watchlist",ex?w.filter(x=>x.ticker!==sym):[...w,{ticker:sym,name}]);render()};

// ═══ 검색 인덱스 (한국어 별칭 + 랭킹) ═══
const STOCKS=[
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
 ["SPACEX","SpaceX (Private)",70,"스페이스엑스,스페이스x,스페이스,스페이스X"]
].map(a=>({s:a[0],n:a[1],g:a[2],k:(a[3]||"").split(",").filter(Boolean)}));
const TICKERSET=new Set(STOCKS.map(x=>x.s));
function acLabel(e){return e.k&&e.k.length?(e.k[0]+" · "+e.n):e.n}
function localSearch(q){
  q=(q||"").trim();if(!q)return [];const ql=q.toLowerCase();const out=[];
  for(const e of STOCKS){
    const cands=[e.n.toLowerCase()].concat(e.k.map(k=>k.toLowerCase()));
    let best=0;const sl=e.s.toLowerCase();
    if(sl===ql)best=1000;else if(sl.startsWith(ql))best=Math.max(best,620);else if(sl.includes(ql))best=Math.max(best,160);
    for(const c of cands){if(c===ql)best=Math.max(best,900);else if(c.startsWith(ql))best=Math.max(best,460);else if(c.includes(ql))best=Math.max(best,230);}
    if(best>0)out.push({e,score:best+e.g/10,strong:best>=460});
  }
  out.sort((a,b)=>b.score-a.score);return out;
}
function resolveQuery(q){const r=localSearch(q);return (r.length&&r[0].strong)?r[0].e.s:null}
function resolveExact(q){const ql=(q||"").trim().toLowerCase();if(!ql)return null;for(const e of STOCKS){if(e.s.toLowerCase()===ql||e.n.toLowerCase()===ql||e.k.some(k=>k.toLowerCase()===ql))return e.s}return null}

// ═══ 검색 자동완성 (구글식 즉시 표시) ═══
let acItems=[],acSel=-1,acTimer=null;
function hlEsc(text,q){text=String(text||"");q=String(q||"");if(!q)return esc(text);const i=text.toLowerCase().indexOf(q.toLowerCase());if(i<0)return esc(text);return esc(text.slice(0,i))+'<b style="color:var(--steel)">'+esc(text.slice(i,i+q.length))+'</b>'+esc(text.slice(i+q.length))}
function acLocalItems(q){return localSearch(q).slice(0,8).map(r=>({symbol:r.e.s,name:acLabel(r.e)}))}
function showLocalAc(q){window._acQ=q;acItems=acLocalItems(q);acSel=-1;paintAc()}
function suggestAc(){window._acQ="";const rec=getList("recent").slice(0,4).map(x=>({symbol:x.ticker,name:x.name||x.ticker,tag:"Recent"}));const seen=new Set(rec.map(x=>x.symbol));const pop=STOCKS.slice().sort((a,b)=>b.g-a.g).filter(e=>!seen.has(e.s)&&e.s!=="SPACEX").slice(0,6).map(e=>({symbol:e.s,name:acLabel(e),tag:"Popular"}));acItems=[...rec,...pop];acSel=-1;paintAc()}
function bindSearch(){
  const inp=document.getElementById("tin");if(!inp)return;
  inp.addEventListener("input",()=>{window._acMode="stock";state.symbol=inp.value.toUpperCase();clearTimeout(acTimer);const q=inp.value.trim();if(!q){suggestAc();return}showLocalAc(q);acTimer=setTimeout(()=>doAutocomplete(q),180)});
  inp.addEventListener("focus",()=>{window._acMode="stock";const q=inp.value.trim();if(!q)suggestAc();else showLocalAc(q)});
  inp.addEventListener("keydown",e=>{
    const box=document.getElementById("acBox");
    if(box&&acItems.length){if(e.key==="ArrowDown"){e.preventDefault();acSel=(acSel+1)%acItems.length;paintAc()}else if(e.key==="ArrowUp"){e.preventDefault();acSel=(acSel-1+acItems.length)%acItems.length;paintAc()}else if(e.key==="Enter"){e.preventDefault();if(acSel>=0)loadStock(acItems[acSel].symbol);else loadStock();return}else if(e.key==="Escape")closeAc()}
    else if(e.key==="Enter")loadStock();
  });
}
async function doAutocomplete(q){
  window._acQ=q;
  const loc=acLocalItems(q);
  const seen=new Set(loc.map(x=>x.symbol));
  try{const r=await finApi("search",{query:q});
    const el=document.getElementById(window._acMode==="compare"?"cmpIn":"tin");
    if(el&&el.value.trim()!==q)return; // Ignore if input has changed
    const srv=(r.results||[]).filter(x=>x&&x.symbol&&!seen.has(x.symbol));
    acItems=[...loc,...srv].slice(0,12);if(acSel>=acItems.length)acSel=-1;paintAc();
  }catch(e){/* Keep local results */}
}
function paintAc(){
  const wrap=document.getElementById("searchWrap");if(!wrap)return;
  let box=document.getElementById("acBox");
  if(!acItems.length){closeAc();return}
  if(!box){box=document.createElement("div");box.id="acBox";box.className="ac";wrap.appendChild(box)}
  const q=window._acQ||"";
  box.innerHTML=acItems.map((x,i)=>`<div class="ac-item ${i===acSel?"sel":""}" onclick="${window._acMode==='compare'?`addCompareTicker('${x.symbol}')`:`loadStock('${x.symbol}')`}"><b style="font-family:Inter;font-size:13px;min-width:52px">${hlEsc(x.symbol,q)}</b><span style="font-size:13px;color:var(--sub);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${hlEsc(x.name,q)}</span>${x.tag?`<span style="font-size:10.5px;color:var(--faint);margin-left:auto;flex:0 0 auto">${esc(x.tag)}</span>`:""}</div>`).join("");
}
function closeAc(){const b=document.getElementById("acBox");if(b)b.remove();acItems=[];acSel=-1}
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
    '<rect x="0" y="'+(H-11)+'" width="10" height="10" rx="2" style="fill:var(--line-d)"/><text x="14" y="'+(H-2)+'" style="fill:var(--faint)">Estimate</text>'+
    '<rect x="46" y="'+(H-11)+'" width="10" height="10" rx="2" style="fill:var(--up)"/><text x="60" y="'+(H-2)+'" style="fill:var(--faint)">Above consensus</text>'+
    '<rect x="92" y="'+(H-11)+'" width="10" height="10" rx="2" style="fill:var(--down)"/><text x="106" y="'+(H-2)+'" style="fill:var(--faint)">Below consensus</text></g>';
  return '<div style="overflow-x:auto;margin-bottom:14px"><svg viewBox="0 0 '+W+' '+(H+2)+'" width="100%" style="max-width:'+Math.max(340,W)+'px" role="img" aria-label="Quarterly EPS actual vs. estimate chart">'+zeroLine+bars+legend+'</svg></div>';
}
// ═══ 오늘 왜 움직이나 — 최근 뉴스 근거 한글 설명(기존 chat AI 활용) ═══
function moveReasonCard(d,q){
  if(!q||q.changePercent==null||Math.abs(q.changePercent)<2.5)return "";
  const up=q.changePercent>=0, col=up?"var(--up)":"var(--down)";
  return '<div class="card" style="margin-bottom:16px;border-left:3px solid '+col+'"><div style="padding:15px 18px">'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div style="font-size:14px;font-weight:800">Why did '+(up?" rise":" fall")+'?</div><div style="font-size:14px;font-weight:700;color:'+col+';font-family:Inter">'+(up?"+":"")+fmt(q.changePercent)+'%</div></div>'+
    '<div id="moveWhy"><button class="btn-sm" style="font-size:12px;margin-top:10px" onclick="explainMove()">See why in recent news</button><div style="font-size:11px;color:var(--faint);margin-top:7px">AI explains based on recent news · for reference only</div></div>'+
  '</div></div>';
}
function moveWhyHtml(ans){
  return '<div style="font-size:13.5px;line-height:1.75;margin-top:4px">'+esc(ans)+'</div><div style="font-size:10px;color:var(--faint);margin-top:9px">AI interpretation based on recent news · not investment advice</div>';
}
window.explainMove=async function(){
  const d=state.data;const q=d&&d.quote;const box=document.getElementById("moveWhy");if(!d||!q||!box)return;
  if(!isPro()&&getUsage()>=FREE){showPro();return}
  const ck="movewhy_"+d.symbol+"_"+new Date().toDateString();
  const cached=aiCache(ck,180);if(cached){box.innerHTML=moveWhyHtml(cached);return}
  box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:8px 0">Reviewing recent news…</div>';
  let news=d.news;
  if(!news||!news.length){try{const r=await finApi("news",{symbol:d.symbol});news=r.news||[];d.news=news}catch(e){news=[]}}
  const heads=(news||[]).slice(0,6).map(n=>n&&n.title).filter(Boolean);
  const name=(d.profile&&d.profile.name)||d.symbol;
  const chg=(q.changePercent>=0?"+":"")+fmt(q.changePercent)+"%";
  const ques=name+"("+d.symbol+") stock moved "+chg+" today. Based on the recent headlines above, 'why it moved this way' Explain in 2–3 sentences in Korean for beginner investors. If the news does not point to a clear individual cause, 'say it appears to reflect broader market trends rather than a specific catalyst' . Do not make trading recommendations or state target prices.";
  let r;try{r=await aiApi("chat",{ticker:d.symbol,name:name,price:q.price,changePercent:q.changePercent,headlines:heads},ques)}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.answer){box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:8px 0">Could not retrieve the reason right now. Check the latest updates in the [News] tab.</div>';return}
  if(!isPro())addUsage();
  aiCacheSet(ck,r.answer);box.innerHTML=moveWhyHtml(r.answer);
};
// ═══ 무기②: 영문 SEC 공시 한글 AI 요약 ═══
function filingSumHtml(r){
  let h='<div style="margin-top:10px;padding:12px 14px;background:var(--soft);border-radius:10px;border-left:3px solid var(--steel)">';
  if(r.title)h+='<div style="font-size:13px;font-weight:700;margin-bottom:6px">🇰🇷 '+esc(r.title)+'</div>';
  if(r.what)h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.65;margin-bottom:8px">'+esc(r.what)+'</div>';
  if(r.keys&&r.keys.length)h+='<ul style="margin:0 0 8px;padding-left:18px">'+r.keys.map(k=>'<li style="font-size:12.5px;line-height:1.65;margin-bottom:3px">'+esc(k)+'</li>').join("")+'</ul>';
  if(r.impact)h+='<div style="font-size:12px;color:var(--steel)"><b>Investment outlook</b> · '+esc(r.impact)+'</div>';
  h+='<div style="font-size:10px;color:var(--faint);margin-top:9px">AI summary of original SEC filings · May contain errors · Not investment advice · Check the original for important details</div></div>';
  return h;
}
window.summarizeFiling=async function(i){
  const d=state.data;const f=d&&d.filings&&d.filings[i];const box=document.getElementById("fsum_"+i);
  if(!f||!box)return;
  if(box.getAttribute("data-open")==="1"){box.innerHTML="";box.removeAttribute("data-open");return;}
  const ck="fsum_"+f.url;const cached=aiCache(ck,1440);
  if(cached){box.innerHTML=filingSumHtml(cached);box.setAttribute("data-open","1");return;}
  box.setAttribute("data-open","1");
  box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:10px 0">🇰🇷 AI is summarizing the English filing in Korean… (Long filings may take 10 seconds or more)</div>';
  let r;try{r=await aiApi("filing_summary",{url:f.url,filingType:f.type,company:(d.profile&&d.profile.name)||d.symbol})}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.what){box.innerHTML='<div style="font-size:12px;color:var(--faint);padding:10px 0">Could not load summary'+(r&&r.error?' ('+esc(r.error)+')':'')+'. Check the original link.</div>';return;}
  aiCacheSet(ck,r);box.innerHTML=filingSumHtml(r);
};
// ═══ 실적 한글 AI 요약 ═══
function earningsBriefHtml(r){
  let h='<div style="margin-top:12px;padding:12px 14px;background:var(--soft);border-radius:10px;border-left:3px solid var(--steel)">';
  if(r.headline)h+='<div style="font-size:13px;font-weight:700;margin-bottom:6px">🇰🇷 '+esc(r.headline)+'</div>';
  if(r.detail)h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.7;margin-bottom:7px">'+esc(r.detail)+'</div>';
  if(r.impact)h+='<div style="font-size:12px;color:var(--steel)"><b>Reference</b> · '+esc(r.impact)+'</div>';
  h+='<div style="font-size:10px;color:var(--faint);margin-top:9px">AI summary · for reference only, not investment advice</div></div>';
  return h;
}
window.summarizeEarnings=async function(){
  const d=state.data;const box=document.getElementById("earnSum");const e=d&&d.earnings;
  if(!box)return;
  if(!e||!e.length){box.innerHTML='<div style="font-size:12px;color:var(--faint);margin-top:10px">No earnings data available to summarize.</div>';return;}
  const ck="earnsum_"+d.symbol+"_"+e.length;const cached=aiCache(ck,720);
  if(cached){box.innerHTML=earningsBriefHtml(cached);return;}
  box.innerHTML='<div style="font-size:12px;color:var(--faint);margin-top:10px">🇰🇷 AI is summarizing earnings trends…</div>';
  const rows=e.slice(0,8).map(x=>({year:x.year,q:x.quarter,actual:x.actual,est:x.estimate,surprisePct:x.surprisePercent}));
  let r;try{r=await aiApi("earnings_brief",{company:(d.profile&&d.profile.name)||d.symbol,earnings:rows})}catch(ex){r=null}
  if(!r||r.aiUnavailable||!r.headline){box.innerHTML='<div style="font-size:12px;color:var(--faint);margin-top:10px">Could not load summary.</div>';return;}
  aiCacheSet(ck,r);box.innerHTML=earningsBriefHtml(r);
};

function renderStockResult(){
  const d=state.data;const q=d.quote;const cc=q.changePercent>=0?"var(--up)":"var(--down)";const wl=inWatch(d.symbol);const name=d.profile?.name||d.symbol;
  let t="";
  if(state.tab==="overview"){
    t=`<div id="sdChart" class="hc hc-compact"></div>`+moveReasonCard(d,q)+`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">
      <div class="met"><div class="k">Current is <span id="ovLive" style="font-size:10px;color:var(--faint);font-weight:700;letter-spacing:0"></span></div><div class="v" id="ovPx">$${fmt(q.price)}</div></div>
      <div class="met"><div class="k">Change vs. prior close</div><div class="v" id="ovCh" style="color:${cc}">${q.changePercent>=0?"+":""}${fmt(q.changePercent)}%</div></div>
      <div class="met"><div class="k">High / Low</div><div class="v" style="font-size:15px">$${fmt(q.high)} / $${fmt(q.low)}</div></div>
      <div class="met"><div class="k">Open / Previous close</div><div class="v" style="font-size:15px">$${fmt(q.open)} / $${fmt(q.prevClose)}</div></div></div>
      ${d.profile?.finnhubIndustry?`<div style="margin-top:14px;font-size:13.5px;color:var(--sub)">Industry: ${esc(d.profile.finnhubIndustry)}${d.profile.marketCapitalization?` · Market cap $${fmt(d.profile.marketCapitalization/1000,1)}B`:""}${d.profile.country?` · ${esc(d.profile.country)}`:""}</div>`:""}
      <p style="margin-top:16px;font-size:12px;color:var(--faint);line-height:1.6">Figures are based on public Finnhub data and may be delayed by up to 15 minutes due to the free service. For in-depth analysis, go to the [AI Analysis] tab (AI-generated · for reference only).</p>
      `;
    if(d.peers&&d.peers.length)t+=`<div class="card" style="margin-top:16px"><div style="padding:14px 18px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">Similar stocks</div><div style="display:flex;flex-wrap:wrap;gap:8px">${d.peers.map(p=>`<button class="tk" onclick="loadStock('${esc(p)}')"><b style="font-family:Inter">${esc(p)}</b></button>`).join("")}</div><div style="font-size:11px;color:var(--faint);margin-top:8px">Same industry · related companies (Finnhub)</div></div></div>`;
    t+=alertSetter(d.symbol,name);
  }
  else if(state.tab==="chart"){
    const INDS=[["vol","Volume"],["ma","MA"],["ema","EMA"],["boll","Volume"],["vwap","VWAP"],["rsi","RSI"],["macd","MACD"]];
    t=`<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${PERIODS.map(p=>`<button class="chip ${state.period===p[0]?"on":""}" onclick="changePeriod('${p[0]}')">${p[1]}</button>`).join("")}</div>`;
    t+=`<div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">${INDS.map(x=>`<button class="chip ${state.ind[x[0]]?"on":""}" onclick="toggleInd('${x[0]}')">${x[1]}</button>`).join("")}</div>`;
    t+=d.candles===null?'<div class="skel" style="height:260px"></div>':`<div style="background:var(--soft);border-radius:12px;padding:12px 10px 6px;overflow:hidden;touch-action:pan-y">${richChart(d.candles,q.changePercent>=0)}</div><p style="font-size:11.5px;color:var(--faint);margin-top:12px">Free Yahoo Finance data · Red candles close higher, blue candles close lower · Tap or hover the chart for open, high, low and close · Indicators are for reference only.</p>`;
  }
  else if(state.tab==="financials"){
    if(d.financials===null)t='<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">'+Array(8).fill('<div class="skel" style="height:64px"></div>').join("")+'</div>';
    else{const m=d.financials;const F=[["PER",fmt(m.per,1)],["PBR",fmt(m.pbr,2)],["ROE",m.roe!=null?fmt(m.roe,1)+"%":"—"],["EPS",fmt(m.eps,2)],["Beta",fmt(m.beta,2)],["Dividend yield",m.dividendYield!=null?fmt(m.dividendYield,2)+"%":"—"],["52-week high",m.high52?"$"+fmt(m.high52):"—"],["52-week low",m.low52?"$"+fmt(m.low52):"—"]];
      t=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${F.map(f=>`<div class="met"><div class="k">${f[0]}</div><div class="v">${f[1]}</div></div>`).join("")}</div>${fiftyTwoWeekBar(q.price,m.high52,m.low52)}<p style="font-size:11.5px;color:var(--faint);margin-top:12px">Basic Finnhub metrics. Some values may be unavailable for certain stocks.</p>`;}
  }
  else if(state.tab==="news"){
    if(d.news===null)t=Array(4).fill('<div class="skel" style="height:56px;margin-bottom:10px"></div>').join("");
    else if(!d.news.length)t='<p style="font-size:14px;color:var(--sub)">Could not load news from the past 7 days.</p>';
    else t='<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="chip '+(state.newsKo?"on":"")+'" onclick="setNewsKo('+(state.newsKo?"false":"true")+')">'+(state.newsKo?"🇰🇷 Korean ✓":"🇬🇧 Original (English)")+'</button></div>'+d.news.map((n,i)=>`<a class="newslink" href="${esc(n.url)}" target="_blank" rel="noreferrer" style="display:block;padding:13px 0;border-bottom:${i<d.news.length-1?"1px solid var(--line)":"none"}">${(state.newsKo&&n._ko)?`<div style="font-size:14px;line-height:1.5;font-weight:600">${esc(n._ko)}</div><div style="font-size:11px;color:var(--faint);margin-top:2px;line-height:1.4">${esc(n.title)}</div>`:`<div style="font-size:14px;line-height:1.5;font-weight:500">${esc(n.title)}</div>`}<div style="font-size:11.5px;color:var(--faint);margin-top:5px;display:flex;gap:8px;align-items:center"><span style="font-weight:600;color:var(--steel)">${esc(n.source)}</span><span>·</span><span>${relTime(n.datetime)}</span><span style="margin-left:auto">Original →</span></div></a>`).join("")+'<p style="font-size:11.5px;color:var(--faint);margin-top:14px">We provide only headlines, sources, and links to original articles to respect copyright. Summaries are in the [AI Analysis] tab.</p>';
  }
  else if(state.tab==="filings"){
    if(d.filings===null)t=Array(3).fill('<div class="skel" style="height:48px;margin-bottom:10px"></div>').join("");
    else if(!d.filings.length)t='<p style="font-size:14px;color:var(--sub)">Could not load recent SEC filings. (They may be unavailable for ETFs or foreign companies.)</p>';
    else t='<div style="font-size:12px;color:var(--sub);margin-bottom:10px;line-height:1.5">🇰🇷 <b>English filings, in Korean</b> — AI summarizes the key points from original 10-K · 10-Q · 8-K filings. (For US-stock investors only)</div>'+d.filings.map((f,i)=>`<div style="border-bottom:${i<d.filings.length-1?"1px solid var(--line)":"none"};padding:13px 0"><div style="display:flex;align-items:center;gap:12px"><span style="flex-shrink:0;font-size:11px;font-weight:700;color:var(--steel);font-family:Inter;background:color-mix(in srgb,var(--steel) 12%,transparent);padding:4px 9px;border-radius:7px">${esc(f.type)}</span><div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:500">${esc(f.label||f.desc)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:2px">${esc(f.desc)}</div></div><span style="flex-shrink:0;font-size:11.5px;color:var(--faint);font-family:Inter">${esc(f.date)}</span></div><div style="display:flex;gap:10px;align-items:center;margin-top:9px"><button class="btn-sm" style="font-size:11.5px;padding:6px 12px" onclick="summarizeFiling(${i})">🇰🇷 Korean summary</button><a href="${esc(f.url)}" target="_blank" rel="noreferrer" style="font-size:11.5px;color:var(--faint);align-self:center">Original (English) →</a></div><div id="fsum_${i}"></div></div>`).join("")+'<p style="font-size:11.5px;color:var(--faint);margin-top:14px">Official SEC EDGAR filing. Korean summary is AI-generated from the original for reference only and may contain errors.</p>';
  }
  else if(state.tab==="dividend"){
    if(d.financials===null)t='<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">'+Array(4).fill('<div class="skel" style="height:64px"></div>').join("")+'</div>';
    else{const m=d.financials;const hasDiv=m.dividendYield!=null&&m.dividendYield>0;
      const D=[["Dividend yield",m.dividendYield!=null?fmt(m.dividendYield,2)+"%":"—"],["Dividend per share",m.dividendPerShare!=null?"$"+fmt(m.dividendPerShare,2):"—"],["Payout ratio",m.payoutRatio!=null?fmt(m.payoutRatio,1)+"%":"—"],["5-year dividend growth rate",m.dividendGrowth!=null?fmt(m.dividendGrowth,1)+"%":"—"]];
      t=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${D.map(f=>`<div class="met"><div class="k">${f[0]}</div><div class="v">${f[1]}</div></div>`).join("")}</div>`;
      t+= hasDiv?'<p style="font-size:12.5px;color:var(--sub);margin-top:14px;line-height:1.6">This stock pays dividends. Figures are annualized estimates from Finnhub. Check company filings in the [Filings] tab for actual ex-dividend and payment dates.</p>':'<p style="font-size:13.5px;color:var(--faint);margin-top:14px">No current dividend data available. (The stock may not pay dividends or may be an ETF.)</p>';
    }
  }
  else if(state.tab==="recommend"){
    if(d.recommend===null)t=Array(3).fill('<div class="skel" style="height:46px;margin-bottom:10px"></div>').join("");
    else if(!d.recommend.length)t='<p style="font-size:14px;color:var(--sub)">No analyst ratings data available. (May be unavailable for small-cap stocks or ETFs.)</p>';
    else t=d.recommend.map(r=>{const tot=(r.strongBuy||0)+(r.buy||0)+(r.hold||0)+(r.sell||0)+(r.strongSell||0)||1;const seg=[["Strong Buy",r.strongBuy,"var(--up)"],["Buy",r.buy,"color-mix(in srgb,var(--up) 55%,var(--soft))"],["Neutral",r.hold,"var(--hold)"],["Sell",r.sell,"color-mix(in srgb,var(--down) 55%,var(--soft))"],["Strong Sell",r.strongSell,"var(--down)"]];
        return `<div style="margin-bottom:16px"><div style="font-size:12px;color:var(--faint);margin-bottom:6px;font-family:Inter">${esc(r.period)}</div><div style="display:flex;height:22px;border-radius:6px;overflow:hidden;border:1px solid var(--line)">${seg.map(x=>x[1]?`<div style="width:${x[1]/tot*100}%;background:${x[2]}"></div>`:"").join("")}</div><div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;font-size:11.5px;color:var(--sub)">${seg.map(x=>`<span><b style="font-family:Inter">${x[1]||0}</b> ${x[0]}</span>`).join("")}</div></div>`;
      }).join("")+'<p style="font-size:11.5px;color:var(--faint);margin-top:6px">Aggregate Finnhub analyst ratings. For reference only and not investment advice.</p>';
  }
  else if(state.tab==="earnings"){
    if(d.earnings===null)t=Array(3).fill('<div class="skel" style="height:44px;margin-bottom:10px"></div>').join("");
    else if(!d.earnings.length)t='<p style="font-size:14px;color:var(--sub)">No earnings surprise data available.</p>';
    else t='<div style="margin-bottom:16px"><button class="btn-sm" style="font-size:12px" onclick="summarizeEarnings()">🇰🇷 AI earnings summary</button><div style="font-size:11px;color:var(--faint);margin-top:6px">A simple Korean-language explanation of EPS surprises</div><div id="earnSum"></div></div>'+earningsChart(d.earnings)+'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="color:var(--faint);font-size:11.5px"><th style="text-align:left;padding:8px 6px">Quarter</th><th style="text-align:right;padding:8px 6px">Estimated EPS</th><th style="text-align:right;padding:8px 6px">Actual EPS</th><th style="text-align:right;padding:8px 6px">Surprise</th></tr></thead><tbody>'+d.earnings.map(e=>{const up=(e.surprisePercent??0)>=0;const col=up?"var(--up)":"var(--down)";return `<tr style="border-top:1px solid var(--line);font-family:Inter"><td style="text-align:left;padding:10px 6px">${esc(e.year)} Q${esc(e.quarter)}</td><td style="text-align:right;padding:10px 6px">${e.estimate!=null?fmt(e.estimate,2):"—"}</td><td style="text-align:right;padding:10px 6px;font-weight:700">${e.actual!=null?fmt(e.actual,2):"—"}</td><td style="text-align:right;padding:10px 6px;color:${col};font-weight:700">${e.surprisePercent!=null?(up?"+":"")+fmt(e.surprisePercent,1)+"%":"—"}</td></tr>`;}).join("")+'</tbody></table></div><p style="font-size:11.5px;color:var(--faint);margin-top:12px">Finnhub actual vs. estimated EPS for recent quarters. A positive surprise means earnings exceeded estimates.</p>';
  }
  else if(state.tab==="ai")t=renderAiTab(d);
  else if(state.tab==="discuss")t=renderDiscuss(d.symbol);

  return `<div class="card sd">
    <div class="sd-head">
      <div class="sd-id"><div class="sd-sym">${esc(d.symbol)}</div><h1 class="sd-name">${esc(name)}</h1></div>
      <div class="sd-quote"><div id="hdrPx" class="sd-px">$${fmt(q.price)}</div>${window._usdkrw&&q.price!=null?`<div id="hdrKrw" style="font-size:11.5px;color:var(--faint);font-family:Inter;margin-top:1px">≈ ₩${fmt(q.price*window._usdkrw,0)}</div>`:`<div id="hdrKrw" style="display:none"></div>`}<div id="hdrCh" class="sd-ch" style="color:${cc}">${q.changePercent>=0?"▲":"▼"} ${fmt(Math.abs(q.changePercent))}%</div>
      <div class="sd-actions"><button class="sbtn${wl?" on":""}" onclick="toggleWatch('${d.symbol}','${esc(name)}')">${wl?"★ Watchlist":"☆ Add to watchlist"}</button> <button class="sbtn" onclick="shareStock('${d.symbol}')">Share</button> <button class="sbtn pri" onclick="paperTradeFrom('${d.symbol}')">Paper trade</button></div></div>
    </div>
    <div class="sd-tabs" role="tablist">${TABS.map(x=>`<button role="tab" aria-selected="${state.tab===x[0]}" class="tab ${state.tab===x[0]?"on":""}" onclick="stab('${x[0]}')">${x[1]}</button>`).join("")}</div>
    <div class="sd-body">${t}</div>
    ${!isPro()?`<div class="sd-ad">${adUnit()}</div>`:""}
  </div>`;
}

function paywallBox(title,teaser){
  return `<div class="pw"><div class="pw-blur">${teaser}</div><div class="pw-over"><div style="max-width:320px"><div style="font-size:22px;margin-bottom:2px">🔒</div><div style="font-size:14px;font-weight:700;margin-bottom:4px">${esc(title)}</div><div style="font-size:12px;color:var(--sub);margin-bottom:12px;line-height:1.5">Unlock with Premium · For reference only</div><button class="btn-sm" onclick="showPro()">Unlock →</button></div></div></div>`;
}
function renderAiTab(d){
  if(d.aiState==="idle")return `<div class="aibox"><p style="font-size:14px;line-height:1.6;margin-bottom:8px">Based on the real-time data above, AI summarizes the risks${isPro()?"· investment scenarios":""} for you.</p>${isPro()?'<span class="pill" style="background:color-mix(in srgb,var(--steel) 12%,transparent);color:var(--steel);margin-bottom:12px">PRO in-depth analysis</span>':`<p style="font-size:12px;color:var(--faint);margin-bottom:12px">${Math.max(0,FREE-getUsage())} free uses remaining · concise analysis</p>`}<div><button class="btn-sm" onclick="runAiAnalysis()">Run AI analysis</button></div></div>`;
  if(d.aiState==="loading")return '<div class="aibox"><div class="skel" style="height:20px;width:55%;margin-bottom:12px"></div><div class="skel" style="height:70px"></div></div>';
  if(d.aiState==="unavailable")return `<div class="aiwarn">⚠ AI analysis is currently unavailable. You can still use real-time financial data (quotes · charts · news · filings · financials) in the tabs above.${d.aiError?`<div style="font-size:12px;color:var(--faint);margin-top:8px">Reason: ${esc(d.aiError)} · Add ANTHROPIC_API_KEY and <b>redeploy (Redeploy)</b> and payment method setup may be required.</div>`:""}<br/><button class="btn-g" style="margin-top:10px" onclick="runAiAnalysis()">Try again</button></div>`;
  const ai=d.ai,s=ai.summary,r=ai.risk,sc=ai.scenario;let t="";
  if(s&&!s.aiUnavailable){const rc=REC[s.signal]||REC.hold;const sc100=Math.round((Math.max(-100,Math.min(100,s.score||0))+100)/2);
    t+=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px"><div style="font-size:15px;font-weight:700">AI investment analysis${isPro()?' <span class="pill" style="background:color-mix(in srgb,var(--steel) 12%,transparent);color:var(--steel);font-size:10px">PRO</span>':""}</div><span style="background:${rc[1]};color:#fff;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700">${rc[0]}</span></div>`;
    t+=`<div style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px"><span style="color:var(--sub)">AI Score</span><span style="font-weight:700;font-family:Inter">${s.score>0?"+":""}${s.score} / 100</span></div><div style="width:100%;height:8px;border-radius:999px;background:var(--line);overflow:hidden"><div style="width:${sc100}%;height:100%;background:${rc[1]};transition:width .5s"></div></div></div>`;
    if(s.overview)t+=`<p style="margin:0 0 12px;font-size:13px;color:var(--sub)"><b>Overview</b> · ${esc(s.overview)}</p>`;
    t+=`<div style="margin-bottom:14px"><div style="font-size:12.5px;font-weight:700;color:var(--up);margin-bottom:6px">Key reasons</div><ul style="margin:0;padding-left:18px">${(s.bullPoints||[]).map(p=>`<li style="font-size:13.5px;line-height:1.6;margin-bottom:4px">${esc(p)}</li>`).join("")}</ul></div>`;
    t+=`<div style="margin-bottom:16px"><div style="font-size:12.5px;font-weight:700;color:var(--down);margin-bottom:6px">Risk</div><ul style="margin:0;padding-left:18px">${(s.bearPoints||[]).map(p=>`<li style="font-size:13.5px;line-height:1.6;margin-bottom:4px">${esc(p)}</li>`).join("")}</ul></div>`;
    if(s.growth)t+=`<p style="margin:0 0 14px;font-size:13.5px;color:var(--sub)"><b>Growth</b> · ${esc(s.growth)}</p>`;
    t+=`<blockquote style="margin:0;border-left:4px solid ${rc[1]};padding:6px 0 6px 14px;font-style:italic;font-size:14px;line-height:1.7;color:var(--ink)">"${esc(s.summary)}"</blockquote>`;
  }
  if(r&&!r.aiUnavailable)t+=`<div class="aibox" style="margin-bottom:14px"><div style="font-size:13px;font-weight:700;margin-bottom:10px">Risk analysis</div><div style="font-size:13.5px;line-height:1.7"><b>Short-term volatility:</b> ${esc(r.shortTermVolatility)}<br/><b>Growth potential:</b> ${esc(r.growthPotential)}<br/><b>Long-term outlook:</b> ${esc(r.longTermOutlook)}<br/><b>Current risk:</b> ${(r.currentRisks||[]).map(esc).join(", ")}</div></div>`;
  if(sc&&!sc.aiUnavailable)t+=`<div class="aibox"><div style="font-size:13px;font-weight:700;margin-bottom:10px">Investment scenarios <span class="pill" style="background:color-mix(in srgb,var(--steel) 12%,transparent);color:var(--steel);font-size:10.5px">PRO</span></div><div style="font-size:13.5px;line-height:1.7"><b style="color:var(--up)">Bull case:</b> ${esc(sc.bull)}<br/><b style="color:var(--hold)">Neutral case:</b> ${esc(sc.neutral)}<br/><b style="color:var(--down)">Bear case:</b> ${esc(sc.bear)}</div></div>`;
  else if(!isPro())t+=paywallBox("Investment scenarios (bull · neutral · bear)",'<div style="font-size:13px;font-weight:700;margin-bottom:10px">Investment scenarios <span class="pill" style="background:color-mix(in srgb,var(--steel) 12%,transparent);color:var(--steel);font-size:10.5px">PRO</span></div><div style="font-size:13.5px;line-height:1.8"><b style="color:var(--up)">Bull case:</b> ●●●●● ●●●● ●●●<br/><b style="color:var(--hold)">Neutral case:</b> ●●● ●●●●● ●●<br/><b style="color:var(--down)">Bear case:</b> ●●●● ●● ●●●●●</div>');
  t+=renderStockDeep(d);
  t+=contextualAffiliate(d.symbol, JSON.stringify(d.ai||{}));
  t+='<p style="font-size:11.5px;color:var(--faint);margin-top:14px;line-height:1.6">AI analysis is based on the real-time data above and is for reference only, not investment advice.</p>';
  return '<div onmouseenter="aiDwellStart()" onmouseleave="aiDwellStop()">'+t+'</div>';
}
function renderStockDeep(d){
  if(d.aiDeepState==="loading")return '<div class="aibox" style="margin-top:14px"><div class="skel" style="height:16px;width:50%;margin-bottom:10px"></div><div class="skel" style="height:80px"></div></div>';
  if(d.aiDeepState==="error")return '<div class="aiwarn" style="margin-top:14px">Could not load in-depth analysis.<br/><button class="btn-g" style="margin-top:8px" onclick="runDeepAnalysis()">Try again</button></div>';
  const x=d.aiDeep;
  if(!x)return '<div style="margin-top:14px"><button class="btn-sm" onclick="runDeepAnalysis()">In-depth analysis (growth · competitors)</button><div style="font-size:11px;color:var(--faint);margin-top:6px">AI analyzes financials and recent news together</div></div>';
  let h='<div class="aibox" style="margin-top:14px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div style="font-size:13px;font-weight:800">In-depth analysis</div>'+(x.aiScore!=null?`<span class="pill" style="background:color-mix(in srgb,var(--steel) 14%,transparent);color:var(--steel);font-weight:800">AI score ${x.aiScore}</span>`:"")+'</div><div style="font-size:13.5px;line-height:1.7">';
  if(x.growth)h+=`<b>Growth:</b> ${esc(x.growth)}<br/>`;
  if(x.financialHealth)h+=`<b>Financial health:</b> ${esc(x.financialHealth)}<br/>`;
  if(x.competitive)h+=`<b>Competitive landscape:</b> ${esc(x.competitive)}<br/>`;
  if(x.moat)h+=`<b>Moat:</b> ${esc(x.moat)}`;
  h+='</div>';
  if((x.opportunities||[]).length)h+=`<div style="margin-top:10px"><div style="font-size:12px;font-weight:700;color:var(--up);margin-bottom:4px">Opportunities</div><ul style="margin:0;padding-left:18px">${x.opportunities.map(o=>`<li style="font-size:13px;line-height:1.6">${esc(o)}</li>`).join("")}</ul></div>`;
  if((x.threats||[]).length)h+=`<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--down);margin-bottom:4px">Threats</div><ul style="margin:0;padding-left:18px">${x.threats.map(o=>`<li style="font-size:13px;line-height:1.6">${esc(o)}</li>`).join("")}</ul></div>`;
  if(x.verdict)h+=`<blockquote style="margin:12px 0 0;border-left:4px solid var(--steel);padding:4px 0 4px 12px;font-size:13.5px;line-height:1.7;color:var(--ink)">${esc(x.verdict)}</blockquote>`;
  h+=(x._provider?`<div style="font-size:10px;color:var(--faint);margin-top:8px">· ${String(x._provider).toUpperCase()} analysis · for reference only, not investment advice</div>`:"")+'</div>';
  return h;
}
window.runDeepAnalysis=async()=>{
  const d=state.data;if(!d)return;
  const ck="deep_"+d.symbol;const c=aiCache(ck,360);if(c){d.aiDeep=c;d.aiDeepState="done";render();return}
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
  if(_hitList(FILTER.hard,nh))return{block:true,cat:"hard",msg:"Cannot post content containing inappropriate language (profanity, sexual content, or insults)"};
  if(_hitList(FILTER.spam,nt))return{block:true,cat:"spam",msg:"Cannot post ads or direct users to external channels"};
  if(_hitList(FILTER.invest,nt))return{block:true,cat:"invest",msg:"Avoid definitive statements such as buy or sell recommendations, as required by our policy"};
  if(/(.)\1{7,}/.test(nt))return{block:true,cat:"spam",msg:"Cannot post meaningless repeated characters"};
  return{block:false};
}
window.moderateText=moderate;
try{JSON.parse(decodeURIComponent(escape(atob("WyLshKDqsITqsJwiLCLshKDqsJXqsJwiLCLshLHqtIDqs4QiLCLshLnjhLEiLCLshLntlZgiLCLjhYXjhYXtlZgiLCLslrTrr7jrkqTsp4QiLCLslaDrr7jrkqTsp4QiLCLsl5Drr7jrkqTsp4QiLCLri4jslaDrr7giLCLri4jslrTrr7giLCLrs7Tsp7EiLCLjhLHjhYHjhLgiLCLquLDrqqjrnaAiLCLjhYLjhYgiLCLjhYjjhYjruagiXQ==")))).forEach(w=>{if(FILTER.hard.indexOf(w)<0)FILTER.hard.push(w)})}catch(e){}
function _badNick(n){return !!(_hitList(FILTER.hard,normHard(n))||_hitList(FILTER.spam,normText(n)))}
// ═══ AI 검수: 규칙 필터가 못 잡는 변형·우회 표현(성희롱·욕설·광고)을 AI가 판정 ═══
// 판정 결과는 글 id별로 기기에 저장(1=숨김, 0=정상) → 같은 글을 다시 묻지 않음. AI 장애 시엔 통과(fail-open).
const _MOD_KEY="boardMod1";let _modMap=null,_modBusy=false,_modFailAt=0;
const _MOD_MSG={sexual:"Sexual or harassing content can't be posted",abuse:"Abusive or hateful language can't be posted",spam:"Ads or links to outside channels can't be posted"};
function _modGet(){if(!_modMap){try{_modMap=JSON.parse(localStorage.getItem(_MOD_KEY)||"{}")||{}}catch(e){_modMap={}}}return _modMap}
function _modSave(){try{const m=_modGet(),ks=Object.keys(m);if(ks.length>1500)ks.slice(0,ks.length-1000).forEach(k=>delete m[k]);localStorage.setItem(_MOD_KEY,JSON.stringify(m))}catch(e){}}
async function aiModerate(items,ms){
  try{const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),ms||6000);
    const res=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,body:JSON.stringify({task:"board_mod",context:{items},lang:"en"})});
    clearTimeout(tm);const d=await res.json().catch(()=>null);if(!d||d.aiUnavailable||!Array.isArray(d.r))return null;
    return items.map((_,i)=>{const x=d.r.find(y=>y&&+y.i===i);return x?{b:x.b===true,c:String(x.c||"")}:null});
  }catch(e){return null}
}
function _modBlocked(id){return _modGet()[id]===1}
async function scanBoardAI(){
  if(_modBusy||!boardShared()||Date.now()-_modFailAt<60000)return;const m=_modGet();
  const todo=_boardList().filter(x=>x.id&&!(x.id in m)&&!(x.bot||x.uid==="__ironbot__")&&!moderate(x.text).block&&!_badNick(x.name)).slice(-60);
  if(!todo.length)return;_modBusy=true;let changed=false;
  try{for(let i=0;i<todo.length;i+=20){const ch=todo.slice(i,i+20);const r=await aiModerate(ch.map(x=>({n:x.name,t:x.text})),20000);
    if(!r){_modFailAt=Date.now();break}ch.forEach((x,j)=>{if(r[j]){m[x.id]=r[j].b?1:0;if(r[j].b)changed=true}});_modSave()}}finally{_modBusy=false}
  if(changed&&state.view==="board")paintBoardMsgs(false);
}
window.validateNick=(nick)=>{const n=String(nick||"").trim();if(!n)return{ok:false,msg:"Please enter a username"};const len=[...n].length;if(len<2||len>16)return{ok:false,msg:"Username must be 2–16 characters"};if(_hitList(FILTER.hard,normHard(n))||_hitList(FILTER.spam,normText(n)))return{ok:false,msg:"Username contains a phrase that cannot be used"};return{ok:true,nick:n}};
function renderDiscuss(ticker){
  const posts=getList("discuss_"+ticker);
  return `<p style="font-size:12px;color:var(--faint);margin-bottom:12px;line-height:1.6">${ticker} investment memo (saved on this device only)</p>
  <div style="display:flex;gap:8px;margin-bottom:16px"><input id="discInput" placeholder="Write a memo…" style="flex:1;padding:10px 14px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addDisc('${ticker}')">Post</button></div>
  ${posts.filter(p=>!moderate(p.text).block).length===0?'<p style="font-size:13.5px;color:var(--faint);text-align:center;padding:20px 0">No memos yet.</p>':posts.filter(p=>!moderate(p.text).block).map(p=>`<div style="padding:12px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:14px;line-height:1.55">${esc(p.text)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:4px">${esc(p.at)}</div></div><button onclick="delDisc('${ticker}',${p.id})" style="font-size:12px;color:var(--faint);background:none;border:none">Delete</button></div>`).join("")}<div style="font-size:12px;color:var(--faint);line-height:1.6;padding-top:20px;margin-top:18px;border-top:1px solid var(--line)">This discussion and these memos do not represent the official views of ASTRO IRON. Authors are responsible for all posts.<br>Please refrain from insulting or defaming others, spreading false information, or giving investment advice. Violations may result in legal liability under applicable laws.<br>ASTRO IRON does not monitor user posts continuously and may take action after reviewing a report.<br><br><a href="/en/community-policy.html" target="_blank" rel="noreferrer" style="color:var(--sub);text-decoration:underline">View full community guidelines</a></div>`;
}
window.addDisc=(t)=>{const el=document.getElementById("discInput");const v=el.value.trim();if(!v)return;const _m=moderate(v);if(_m.block){toast(_m.msg);return}const k="discuss_"+t;const p=[{id:Date.now(),text:v,at:new Date().toLocaleString("en-US",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})},...getList(k)];setList(k,p);render()};
window.delDisc=(t,id)=>{const k="discuss_"+t;setList(k,getList(k).filter(p=>p.id!==id));render()};

// ═══ 뷰: 글로벌 시장 대시보드 ═══
function miniCell(it){
  const has=it.changePercent!=null;const up=has&&it.changePercent>=0;const sym=it.symbol||it.name;
  const clickable=it.symbol&&it.symbol!=="SPACEX";
  return `<div class="qcell" data-sym="${esc(sym)}" ${clickable?`onclick="loadStock('${esc(it.symbol)}')" style="cursor:pointer"`:""}><div class="qn">${esc(it.name)}${it.symbol?` <span style="opacity:.55">${esc(it.symbol)}</span>`:""}</div><div class="qp">${it.price!=null?"$"+fmt(it.price,2):"—"}</div><div class="qc" style="color:${has?(up?"var(--up)":"var(--down)"):"var(--faint)"}">${has?(up?"▲":"▼")+" "+fmt(Math.abs(it.changePercent),2)+"%":"—"}</div></div>`;
}
function spacexChip(){return `<div class="qcell" data-sym="SPACEX" onclick="loadPrivate('SPACEX')" style="cursor:pointer"><div class="qn">SpaceX <span style="opacity:.55">Unlisted</span></div><div class="qp" style="font-size:13px;color:var(--steel)">View news →</div><div class="qc" style="color:var(--faint)">Private</div></div>`}
function indicesMarquee(items){const cells=items.map(miniCell).join("")+spacexChip();return `<div class="marquee"><div class="marquee-track">${cells}${cells}</div></div>`}
function cryptoRow(items){return `<div style="display:flex;flex-wrap:wrap;gap:10px;padding:14px 16px">${items.map(miniCell).join("")}</div>`}
function updateQuoteCells(items){
  window._lastQ=window._lastQ||{};
  items.forEach(it=>{
    const sym=it.symbol||it.name;if(!sym)return;
    const cells=document.querySelectorAll('.qcell[data-sym="'+sym.replace(/"/g,'')+'"]');
    if(!cells.length)return;
    const has=it.changePercent!=null,up=has&&it.changePercent>=0,prev=window._lastQ[sym];
    cells.forEach(el=>{
      const pEl=el.querySelector(".qp"),cEl=el.querySelector(".qc");
      if(pEl)pEl.textContent=it.price!=null?"$"+fmt(it.price,2):"—";
      if(cEl){cEl.textContent=has?(up?"▲":"▼")+" "+fmt(Math.abs(it.changePercent),2)+"%":"—";cEl.style.color=has?(up?"var(--up)":"var(--down)"):"var(--faint)"}
      if(prev!=null&&it.price!=null&&it.price!==prev){const g=it.price>prev?"glow-up":"glow-down";el.classList.remove("glow-up","glow-down");void el.offsetWidth;el.classList.add(g);setTimeout(()=>el.classList.remove(g),1100)}
    });
    if(it.price!=null)window._lastQ[sym]=it.price;
  });
}
// 30초 실시간 폴링 (홈에서만)
async function pollHome(){
  if(state.view!=="home"||document.hidden)return;
  window._pollTick=(window._pollTick||0)+1;
  try{const ss=window.__mktSess&&window.__mktSess();if(ss&&ss.s==="cls"&&window._pollTick%4!==0)return}catch(e){}
  updatePulse("refreshing");
  try{
    const [idx,cry]=await Promise.all([finApi("indices"),finApi("crypto")]);
    if(idx&&idx.indices){cSet("dash_idx",idx);updateQuoteCells(idx.indices)}
    if(cry&&cry.crypto){cSet("dash_crypto",cry);updateQuoteCells(cry.crypto)}
    let rk=null;window._pollN=(window._pollN||0)+1;
    if(window._pollN%4===0){try{rk=await finApi("ranking");if(rk&&rk.ranking){cSet("dash_rank",rk);renderRank(rk.ranking)}}catch{}}
    if(idx&&idx.indices)renderMarketScore({indices:idx.indices,movers:(rk&&rk.ranking)||(window._collected&&window._collected.movers)||[]});
    if(window._collected){if(idx&&idx.indices)window._collected.indices=idx.indices;if(cry&&cry.crypto)window._collected.crypto=cry.crypto;}paintPulse();updatePulse("live");window._pulseFail=0;
  }catch(e){
    updatePulse("error");
    // 재연결 백오프: 다음 정규 주기 전에 8초 뒤 한 번 더 시도
    window._pulseFail=(window._pulseFail||0)+1;
    if(window._pulseFail<=3)setTimeout(()=>{if(state.view==="home"&&!document.hidden)pollHome()},8000);
  }
}
function startHomePoll(){stopHomePoll();window._homePoll=setInterval(pollHome,15000)}
function stopHomePoll(){if(window._homePoll){clearInterval(window._homePoll);window._homePoll=null}}
function relTime(sec){if(!sec)return "";const diff=Date.now()/1000-sec;if(diff<3600)return Math.max(1,Math.floor(diff/60))+" min ago";if(diff<86400)return Math.floor(diff/3600)+" hr ago";return Math.floor(diff/86400)+" days ago"}
function heatColor(p){if(p==null)return "var(--soft)";const a=Math.min(1,Math.abs(p)/4);const pct=Math.round(a*68+8);return p>=0?`color-mix(in srgb,var(--up) ${pct}%,var(--card))`:`color-mix(in srgb,var(--down) ${pct}%,var(--card))`}
function heatCell(it){const p=it.changePercent,has=p!=null;return `<button onclick="loadStock('${it.symbol}')" style="flex:1 1 98px;min-width:94px;border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:${heatColor(p)};text-align:left;cursor:pointer;color:var(--ink)"><div style="font-size:12.5px;font-weight:700;font-family:Inter">${esc(it.symbol)}</div><div style="font-size:10.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.name)}</div><div style="font-size:12.5px;font-weight:700;font-family:Inter;margin-top:3px">${has?(p>=0?"+":"")+fmt(p,2)+"%":"—"}</div></button>`}
function renderHeat(id,items){const el=document.getElementById(id);if(el)el.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px;padding:14px 16px">${(items||[]).map(heatCell).join("")}</div>`}
function sparkline(vals,pos){
  if(!vals||vals.length<2)return "";
  const W=88,H=28,mn=Math.min(...vals),mx=Math.max(...vals),rg=mx-mn||1;
  const col=pos?"var(--up)":"var(--down)";
  const pts=vals.map((v,i)=>(i/(vals.length-1)*W).toFixed(1)+","+((1-(v-mn)/rg)*H).toFixed(1)).join(" ");
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
function quoteCard(name,sym,price,changePercent,spark,unit){
  const has=changePercent!=null;const cc=has&&changePercent>=0?"var(--up)":has?"var(--down)":"var(--faint)";
  const pfx=unit==="%"?"":unit==="$"?"$":"";const sfx=unit==="%"?"%":"";
  return `<div style="flex:1 1 158px;min-width:150px;padding:14px 16px;border-right:1px solid var(--line);border-bottom:1px solid var(--line)">
    <div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="font-size:11.5px;color:var(--faint)">${esc(name)}${sym?` <span style="font-size:9.5px">${esc(sym)}</span>`:""}</div></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:5px;gap:6px">
      <div><div style="font-size:16px;font-weight:700;font-family:Inter">${price!=null?pfx+fmt(price,unit==="%"?2:2)+sfx:"—"}</div>
      <div style="font-size:11.5px;font-weight:700;color:${cc};font-family:Inter">${has?(changePercent>=0?"▲":"▼")+" "+fmt(Math.abs(changePercent))+"%":"—"}</div></div>
      <div style="flex-shrink:0">${spark&&spark.length?sparkline(spark,!has||changePercent>=0):""}</div>
    </div></div>`;
}
function magNews(news){
  if(!news||!news.length)return '<div style="padding:14px 20px;font-size:13px;color:var(--faint)">Could not load news.</div>';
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
 {d:"2026-09-10",t:"🇪🇺 ECB rate decision",c:"Monetary policy",note:"European Central Bank · Eurozone monetary policy"},
 {d:"2026-09-11",t:"🇺🇸 CPI inflation (Aug)",c:"Inflation",note:"Inflation check before FOMC"},
 {d:"2026-09-16",t:"🇺🇸 FOMC rate decision",c:"Monetary policy",note:"Fed rates · economic projections (SEP)"},
 {d:"2026-09-17",t:"🇬🇧 BoE rate decision",c:"Monetary policy",note:"Bank of England monetary policy"},
 {d:"2026-09-18",t:"🇯🇵 BoJ monetary policy meeting",c:"Monetary policy",note:"Bank of Japan · yen · Nikkei impact"},
 {d:"2026-10-02",t:"🇺🇸 Jobs report (nonfarm)",c:"Employment",note:"NFP · unemployment rate"},
 {d:"2026-10-20",t:"🇨🇳 PBoC loan prime rate (LPR)",c:"Monetary policy",note:"People’s Bank of China rate announcement"},
 {d:"2026-10-22",t:"🇰🇷 Bank of Korea rate decision",c:"Monetary policy",note:"BOK · won · KOSPI impact"},
 {d:"2026-10-28",t:"🇺🇸 FOMC rate decision",c:"Monetary policy",note:"Fed monetary policy meeting"},
 {d:"2026-10-29",t:"🇪🇺 ECB rate decision",c:"Monetary policy",note:"European Central Bank monetary policy"},
 {d:"2026-10-30",t:"🇯🇵 BoJ monetary policy meeting",c:"Monetary policy",note:"Bank of Japan · outlook report"},
 {d:"2026-11-05",t:"🇬🇧 BoE rate decision",c:"Monetary policy",note:"Bank of England · monetary policy report"},
 {d:"2026-11-06",t:"🇺🇸 Jobs report (nonfarm)",c:"Employment",note:"Labor market momentum"},
 {d:"2026-11-20",t:"🇨🇳 PBoC loan prime rate (LPR)",c:"Monetary policy",note:"People’s Bank of China rate announcement"},
 {d:"2026-11-26",t:"🇰🇷 Bank of Korea rate decision",c:"Monetary policy",note:"BOK · final meeting of the year"},
 {d:"2026-12-04",t:"🇺🇸 Jobs report (nonfarm)",c:"Employment",note:"Year-end employment check"},
 {d:"2026-12-09",t:"🇺🇸 FOMC rate decision",c:"Monetary policy",note:"Final rate decision of the year"},
 {d:"2026-12-17",t:"🇪🇺 ECB rate decision",c:"Monetary policy",note:"European Central Bank · year-end decision"},
 {d:"2026-12-17",t:"🇬🇧 BoE rate decision",c:"Monetary policy",note:"Bank of England · year-end decision"},
 {d:"2026-12-18",t:"🇯🇵 BoJ monetary policy meeting",c:"Monetary policy",note:"Bank of Japan · year-end meeting"},
 {d:"2026-12-21",t:"🇨🇳 PBoC loan prime rate (LPR)",c:"Monetary policy",note:"People’s Bank of China rate announcement"}
];
function econDday(ds){const now=new Date();now.setHours(0,0,0,0);const d=new Date(ds+"T00:00:00");return Math.round((d-now)/86400000)}
function renderEconCal(){
  const el=document.getElementById("econCal");if(!el)return;
  const up=ECON_EVENTS.filter(e=>econDday(e.d)>=0).slice(0,6);
  if(!up.length){el.innerHTML='<div style="padding:14px 20px;font-size:12.5px;color:var(--faint)">No upcoming events.</div>';return}
  const cc={"Monetary policy":"var(--steel)","Inflation":"var(--up)","Employment":"#16a34a","Growth":"#7C3AED"};
  const rem=getList("econRemind");
  el.innerHTML='<div>'+up.map(e=>{
    const dd=econDday(e.d),dt=new Date(e.d+"T00:00:00"),md=(dt.getMonth()+1)+"/"+dt.getDate(),wk=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][dt.getDay()];
    const badge=dd===0?"D-DAY":("D-"+dd),on=rem.includes(e.d);
    return `<div style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid var(--line)"><div style="text-align:center;min-width:50px"><div style="font-size:13px;font-weight:800;font-family:Inter">${md}</div><div style="font-size:10px;color:var(--faint)">${wk} · ${badge}</div></div><div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700">${e.t}</div><div style="font-size:11px;color:var(--faint);margin-top:1px">${e.note}</div></div><span style="font-size:10px;font-weight:700;color:${cc[e.c]||"var(--faint)"};border:1px solid ${cc[e.c]||"var(--line)"};padding:2px 7px;border-radius:20px;white-space:nowrap">${e.c}</span><button onclick="toggleEconRemind('${e.d}')" title="Alerts" style="background:none;border:none;cursor:pointer;font-size:15px;line-height:1">${on?"🔔":"🔕"}</button></div>`;
  }).join("")+'</div><div style="padding:8px 16px 14px;font-size:9.5px;color:var(--faint)">Tentative schedule · may change based on official announcements (Fed · BLS · BEA)</div>';
}
window.toggleEconRemind=(d)=>{const l=getList("econRemind"),ex=l.includes(d);setList("econRemind",ex?l.filter(x=>x!==d):[...l,d]);if(!ex){try{if(window.Notification&&Notification.permission==="default")Notification.requestPermission()}catch{}toast("Alerts are on · We will notify you when you visit on the event date")}renderEconCal()};
function checkEconReminders(){try{const rem=getList("econRemind"),nt=getList("econNotified");rem.forEach(d=>{const dd=econDday(d);if(dd>=0&&dd<=1&&!nt.includes(d)){const ev=ECON_EVENTS.find(e=>e.d===d);if(ev){const msg=(dd===0?"Today":"Tomorrow")+" · "+ev.t;if(window.Notification&&Notification.permission==="granted"){try{new Notification("ASTRO IRON Economic Calendar",{body:msg})}catch{}}toast(msg);setList("econNotified",[...nt,d])}}})}catch(e){}}
function mktSessionBadge(){try{var ss=ppSession();var map={reg:["#16A34A","Regular session open"],pre:["#B45309","Pre-market"],post:["#B45309","After-hours"],closed:["#6B7280","US market closed"]};var c=map[ss.k]||map.closed;return '<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;padding:3px 10px;border-radius:20px;background:color-mix(in srgb,'+c[0]+' 15%,transparent);color:'+c[0]+';vertical-align:middle;margin-left:10px;white-space:nowrap"><span style="width:6px;height:6px;border-radius:50%;background:'+c[0]+';display:inline-block"></span>'+c[1]+'</span>'}catch(e){return ""}}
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
  document.getElementById("app").innerHTML=`<div style="margin-bottom:22px"><h1 style="display:inline">Market Pulse</h1>${mktSessionBadge()}<p class="lede">US stocks at a glance · News, calendar, and watchlist in one place.</p>
    <div class="srow" id="searchWrap"><input id="tin" placeholder="Search ticker · company name · e.g., TSLA, Apple, RKLB" value="${esc(state.symbol)}" autocomplete="off" aria-label="Search ticker or company name"/><button class="btn" onclick="loadStock()">Analysis</button></div></div>
  ${morningBriefCardHtml()}
  <div id="idxBoard" class="idxgrid"><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div><div class="qcell idxc" aria-hidden="true"><span class="skel" style="height:14px;width:55%"></span><span class="skel" style="height:24px;width:70%;margin-top:12px"></span><span class="skel" style="height:52px;margin:12px -16px 0;border-radius:0"></span></div></div>
  <div id="pulseStrip" class="pstrip"><div class="pcell"><div class="skel" style="height:14px;width:60%;margin-bottom:6px"></div><div class="skel" style="height:16px;width:80%"></div></div><div class="pcell"><div class="skel" style="height:14px;width:60%;margin-bottom:6px"></div><div class="skel" style="height:16px;width:80%"></div></div><div class="pcell"><div class="skel" style="height:14px;width:60%;margin-bottom:6px"></div><div class="skel" style="height:16px;width:80%"></div></div></div>
  <div id="pulseStatus" onclick="pollHome()" title="Refresh now" style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--faint);margin:-6px 0 14px;cursor:pointer"><span class="live-dot" style="background:var(--faint)"></span> Live connection initializing…</div>
  <div style="font-size:12px;font-weight:800;color:var(--sub);letter-spacing:.02em;margin:2px 2px 9px">Quick links</div>
  <div class="qagrid">
    ${[["news","News"],["cal","Calendar"],["watchlist","Watchlist"],["portfolio","Portfolio"],["paper","Paper trading"],["map","Global map"]].map(f=>`<button class="qa" onclick="switchView('${f[0]}')"><div style="height:24px;display:flex;align-items:center;justify-content:center;color:var(--steel)">${navIcon(f[0])}</div><div style="font-weight:700;font-size:12.5px;margin-top:9px;color:var(--ink)">${f[1]}</div></button>`).join("")}
  </div>
  <div class="card mktcard" style="margin-bottom:16px"><div style="padding:18px 20px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><div style="font-size:11px;letter-spacing:.1em;opacity:.82;text-transform:uppercase">Today’s market</div><div id="mktSentiment" style="font-size:19px;font-weight:800;margin-top:4px">Loading</div></div><div id="mktScore" style="min-width:56px;height:56px;padding:0 6px;border-radius:50%;background:var(--hold);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;font-family:'Inter',sans-serif">–</div></div>
    <div id="mktSummary" style="font-size:13px;line-height:1.65;margin-top:12px;opacity:.96;min-height:40px"></div>
    <div style="font-size:10.5px;opacity:.68;margin-top:10px">Based on tracked stocks’ advance ratio · For reference only</div>
  </div></div>
  ${watch.length?`<div class="card" style="margin-bottom:16px"><div style="padding:14px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line)"><h2 style="font-size:14.5px">Watchlist (${watch.length})</h2><button class="btn-g" onclick="switchView('watchlist')">All →</button></div><div style="padding:4px 12px 8px">${watch.slice(0,5).map(w=>`<div class="tk" style="border:none;width:100%;justify-content:space-between;background:none;padding:11px 8px" onclick="loadStock('${w.ticker}')"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${w.ticker}</b> <span>${esc(w.name)}</span></span><span id="hwq_${w.ticker}" style="color:var(--faint);font-size:12.5px;white-space:nowrap">·</span></div>`).join("")}</div></div>`:""}
  <div class="card" style="margin-bottom:16px"><div style="padding:18px 20px 8px;display:flex;align-items:center;gap:8px"><h2 style="font-size:15px">Popular stocks in real time</h2><span class="live"><span class="live-dot"></span>LIVE</span></div>
  <div id="dashRank"><div style="padding:6px 20px 14px">${Array(5).fill('<div class="skel" style="height:34px;margin-bottom:12px"></div>').join("")}</div></div>
  <div style="padding:4px 20px 15px;font-size:9.5px;color:var(--faint)">By trading volume · Yahoo Finance · Up to 15 min delay</div></div>
  <button onclick="toggleHomeMore()" style="width:100%;padding:12px;background:var(--soft);border:1px solid var(--line);border-radius:12px;color:var(--sub);font-weight:700;font-size:13px;cursor:pointer;margin-bottom:16px">${state.homeMore?"Collapse market details ▲":"＋ Market details · heatmap · sectors · crypto · rates · commodities ▾"}</button>
  ${state.homeMore?`<div class="homeGrid">
  ${dashSection("US stock heatmap · top movers","dashMovers","Popular stocks by gain · Click to analyze (Finnhub)")}
  ${dashSection("Sector ETF heatmap","dashSectors","11 SPDR sector ETFs by gain (Finnhub)")}
  ${dashSection("Cryptocurrency","dashCrypto","BTC·ETH·SOL (Finnhub)")}
  ${dashSection("US Treasury yields","dashTreasury","2Y·10Y·30Y (FRED)")}
  ${dashSection("Dollar · commodities","dashMacro","Dollar index · gold · silver · oil · gas (FRED)")}
  </div>`:""}
  ${recent.length?`<div style="margin-bottom:20px"><h2 style="margin-bottom:12px;font-size:14.5px">Recent searches</h2><div style="display:flex;flex-wrap:wrap;gap:8px">${recent.map(r=>`<button class="tk" onclick="loadStock('${r.ticker}')"><b>${r.ticker}</b><span>${esc(r.name)}</span></button>`).join("")}</div></div>`:""}`;
  bindSearch();
  paintPulse();
  loadDashboard();
  startHomePoll();
  try{fillHomeWatch()}catch(e){}
  try{loadMorningBrief()}catch(e){}
}
async function fillHomeWatch(){
  var w=getList("watchlist").slice(0,5);
  await Promise.all(w.map(async(x)=>{try{var ck="hq_"+x.ticker;var q=cGet(ck);if(!q){q=await finApi("quote",{symbol:x.ticker});cSet(ck,q)}var el=document.getElementById("hwq_"+x.ticker);if(el&&q&&q.price!=null){var cc=q.changePercent>=0?"var(--up)":"var(--down)";var a=q.changePercent>=0?"\u25B2":"\u25BC";el.innerHTML='<b style="font-family:Inter;color:var(--ink)">$'+fmt(q.price)+'</b> <span style="color:'+cc+';font-weight:700;font-size:11.5px">'+a+' '+fmt(Math.abs(q.changePercent||0),1)+'%</span>'}}catch(e){}}));
}

// 대시보드 전체 로드 (병렬, 각각 독립적으로 실패 처리)
async function loadDashboard(){
  const collected={};window._collected=collected;updatePulse("refreshing");
  const fill=(id,html)=>{const el=document.getElementById(id);if(el)el.innerHTML=html};
  const errHtml=(msg)=>`<div style="padding:14px 20px;font-size:12.5px;color:var(--faint)">${esc(msg)}</div>`;
  // 지수
  (async()=>{try{const d=cGet("dash_idx")||await finApi("indices");cSet("dash_idx",d);collected.indices=d.indices;
    // 스파크라인 병렬
    (d.indices||[]).forEach(it=>{if(it.price!=null)(window._lastQ=window._lastQ||{})[it.symbol||it.name]=it.price});
    maybeSummary(collected);renderMarketScore(collected);updatePulse("live");
  }catch(e){fill("dashIdx",errHtml(e.message))}})();
  // 크립토
  (async()=>{try{const d=cGet("dash_crypto")||await finApi("crypto");cSet("dash_crypto",d);collected.crypto=d.crypto;
    fill("dashCrypto",cryptoRow(d.crypto));(d.crypto||[]).forEach(it=>{if(it.price!=null)(window._lastQ=window._lastQ||{})[it.symbol||it.name]=it.price});maybeSummary(collected);
  }catch(e){fill("dashCrypto",errHtml(e.message))}})();
  // 원/달러 환율(무키·Yahoo)
  (async()=>{try{const d=cGet("dash_fx")||await finApi("fx");cSet("dash_fx",d);collected.usdkrw=window.EN_SITE?null:d.usdkrw;paintPulse()}catch(e){}})();
  // 미국 주식 히트맵 (시장 상세)
  if(state.homeMore)(async()=>{try{const d=cGet("dash_movers")||await finApi("movers");cSet("dash_movers",d);collected.movers=d.movers;renderHeat("dashMovers",d.movers);renderMarketScore(collected)}catch(e){fill("dashMovers",errHtml(e.message))}})();
  // 인기 종목 랭킹(넓은 유니버스, 더보기)
  (async()=>{try{window._rankShow=6;const d=cGet("dash_rank")||await finApi("ranking");cSet("dash_rank",d);renderRank(d.ranking)}catch(e){renderRank([])}})();
  // 섹터 ETF (시장 상세)
  if(state.homeMore)(async()=>{try{const d=cGet("dash_sectors")||await finApi("sectors");cSet("dash_sectors",d);renderHeat("dashSectors",d.sectors)}catch(e){fill("dashSectors",errHtml(e.message))}})();
  // 국채 (시장 상세)
  if(state.homeMore)(async()=>{try{const d=cGet("dash_tr")||await macroApi("treasury");cSet("dash_tr",d);collected.treasury=d.items;
    fill("dashTreasury",`<div style="display:flex;flex-wrap:wrap">${d.items.map(it=>quoteCard(it.name,"",it.latest,it.changePercent,it.spark,"%")).join("")}</div>`);maybeSummary(collected);
  }catch(e){fill("dashTreasury",errHtml(e.noKey?"Treasury yields appear after you set up FRED_API_KEY.":e.message))}})();
  // 달러+원자재 (시장 상세)
  if(state.homeMore)(async()=>{try{const [dol,com]=await Promise.all([cGet("dash_dol")||macroApi("dollar"),cGet("dash_com")||macroApi("commodity")]);cSet("dash_dol",dol);cSet("dash_com",com);
    collected.dollar=dol.items;collected.commodity=com.items;
    const all=[...dol.items,...com.items];
    fill("dashMacro",`<div style="display:flex;flex-wrap:wrap">${all.map(it=>quoteCard(it.name,"",it.latest,it.changePercent,it.spark,it.unit)).join("")}</div>`);maybeSummary(collected);
  }catch(e){fill("dashMacro",errHtml(e.noKey?"Dollar · commodities appear after you set up FRED_API_KEY.":e.message))}})();
}

// 실시간 상태 표시
function pulseNum(label,val,chg){
  const c=(chg==null)?"var(--faint)":(chg>=0?"var(--up)":"var(--down)");
  const a=(chg==null)?"":(chg>=0?"\u25B2":"\u25BC");
  return `<div class="pcell"><div class="pl">${label}</div><div class="pv">${val}</div><div class="pc" style="color:${c}">${chg==null?"\u00B7":a+" "+fmt(Math.abs(chg))+"%"}</div></div>`;
}
function idxSpark(v,up){if(!v||v.length<2)return "";const W=240,H=52,mn=Math.min(...v),mx=Math.max(...v),rg=mx-mn||1;const line=v.map((x,i)=>(i/(v.length-1)*W).toFixed(1)+","+(4+(1-(x-mn)/rg)*(H-8)).toFixed(1)).join(" ");const c=up?"var(--up)":"var(--down)";return '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,'+H+' '+line+' '+W+','+H+'" fill="'+c+'" opacity=".1"/><polyline points="'+line+'" fill="none" stroke="'+c+'" stroke-width="1.75" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>'}
function paintIdxBoard(idx){const el=document.getElementById("idxBoard");if(!el||!idx||!idx.length)return;
  const list=["SPY","QQQ","DIA","IWM"].map(s=>idx.find(x=>x.symbol===s)).filter(Boolean);if(!list.length)return;
  if(!el.dataset.ready){el.innerHTML=list.map(x=>'<button type="button" class="qcell idxc" data-sym="'+esc(x.symbol)+'" onclick="loadStock(\''+esc(x.symbol)+'\')"><span class="idx-h"><span class="idx-n">'+esc(x.name)+'</span><span class="idx-s">'+esc(x.symbol)+'</span></span><span class="qp"></span><span class="qc"></span><span class="idx-sp"></span></button>').join("");el.dataset.ready="1"}
  list.forEach(x=>{const c=el.querySelector('.idxc[data-sym="'+x.symbol+'"]');if(!c)return;const has=x.changePercent!=null,up=has&&x.changePercent>=0;
    c.querySelector(".qp").textContent=x.price!=null?"$"+Number(x.price).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}):"\u2014";
    const q=c.querySelector(".qc");q.textContent=has?(up?"\u25B2":"\u25BC")+" "+fmt(Math.abs(x.changePercent),2)+"%":"\u2014";q.style.color=has?(up?"var(--up)":"var(--down)"):"var(--faint)";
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
  if(t10)cells.push(pulseNum("US 10Y",t10.latest!=null?fmt(t10.latest)+"%":"\u2014",t10.changePercent));
  const dxy=find(c.dollar,/\ub2ec\ub7ec|DXY|Dollar/i);
  if(dxy)cells.push(pulseNum("Dollar index",dxy.latest!=null?fmt(dxy.latest):"\u2014",dxy.changePercent));
  const krw=c.usdkrw;if(krw!=null)cells.push(pulseNum("USD/KRW","\u20a9"+fmt(krw,0),null));
  const btc=find(c.crypto,/BTC|\ube44\ud2b8/i);
  if(btc)cells.push(pulseNum("Bitcoin",btc.price!=null?"$"+fmt(btc.price):"\u2014",btc.changePercent));
  if(cells.length)el.innerHTML=cells.join("");
}
function updatePulse(st){
  const el=document.getElementById("pulseStatus");if(!el)return;
  const now=new Date(),z=n=>String(n).padStart(2,"0");const t=z(now.getHours())+":"+z(now.getMinutes())+":"+z(now.getSeconds());
  if(st==="live"){window._pulseAt=t;el.innerHTML=`<span class="live-dot" style="background:#22C55E"></span> Live · updated ${t} · auto-refreshes every 15 sec<div class="pbar"><i></i></div>`;el.style.color="var(--sub)"}
  else if(st==="refreshing"){el.innerHTML=`<span class="live-dot" style="background:#EAB308"></span> Updating…${window._pulseAt?" · Last updated "+window._pulseAt:""}`;el.style.color="var(--faint)"}
  else{el.innerHTML=`<span class="live-dot" style="background:#EF4444;animation:none"></span> Reconnecting… Retrying soon${window._pulseAt?" · Last updated "+window._pulseAt:""}`;el.style.color="var(--sub)"}
}
// AI 시장 점수(추종 종목 등락 breadth) + 인기 종목 + 네이티브 광고
function renderMarketScore(c){
  const all=[];[...(c.movers||[]),...(c.indices||[])].forEach(x=>{if(x&&x.changePercent!=null)all.push(x)});
  if(!all.length)return;
  const ups=all.filter(x=>x.changePercent>=0).length;const score=Math.round(ups/all.length*100);
  const sen=score>=70?["Bullish","var(--up)"]:score>=56?["Buyers in control","#E86A3A"]:score>=45?["Neutral · wait and see","#94A3B8"]:score>=30?["Sellers in control","#5B7FD0"]:["Bearish","var(--down)"];
  const se=document.getElementById("mktSentiment");if(se)se.textContent=sen[0];
  const sc=document.getElementById("mktScore");if(sc){sc.textContent=score;sc.style.background=sen[1]}
  try{paintAutoSummary(c)}catch(e){}
}
function volFmt(v){if(v==null)return "—";if(v>=1e9)return (v/1e9).toFixed(2)+"B shares";if(v>=1e6)return (v/1e6).toFixed(2)+"M shares";if(v>=1e4)return (v/1e3).toFixed(1)+"K shares";return Math.round(v).toLocaleString()+" shares"}
function rankRow(x,i){const rank=i+1,up=x.changePercent>=0;const rc=rank===1?"#F5C451":rank<=3?"var(--steel)":"var(--faint)";const arrow=x.changePercent==null?"—":(up?"▲":"▼");
  return `<div class="rankrow" onclick="loadStock('${x.symbol}')"><span class="rk" style="color:${rc}">${rank}</span><div style="flex:1;min-width:0"><div class="tk">${esc(x.symbol)}</div><div class="nm">${esc(x.name)}</div></div><div style="text-align:right"><div class="vol"><span class="vlab">Volume</span> ${volFmt(x.volume)}</div><div class="chg">${x.changePercent!=null?`<span style="color:${up?"var(--up)":"var(--down)"}">${arrow} ${fmt(Math.abs(x.changePercent),1)}%</span>`:'<span style="color:var(--faint)">—</span>'}</div></div></div>`;
}
function rankAd(){ return ""; }  /* Disable recommended/native block */
function renderRank(list){
  const el=document.getElementById("dashRank");if(!el)return;
  if(list)window._rankAll=list;const all=window._rankAll||[];
  if(!window._rankShow)window._rankShow=6;
  if(!all.length){el.innerHTML='<div style="padding:14px 20px;font-size:12.5px;color:var(--faint)">Could not load data.</div>';return}
  const show=Math.min(window._rankShow,all.length);
  const parts=all.slice(0,show).map((x,i)=>rankRow(x,i));
  if(show>=6)parts.splice(5,0,rankAd()); // Native ad between ranks 5 and 6
  const more=all.length>show?`<button class="morebtn flat" onclick="rankMore()">Show more (+${Math.min(10,all.length-show)})</button>`:"";
  el.innerHTML=parts.join("")+more;
}
window.rankMore=()=>{window._rankShow=(window._rankShow||10)+10;renderRank()};
// 데이터가 충분히 모이면 AI 시장 요약 1회 실행
let summaryDone=false;
function mktFailHtml(){return '<span style="color:var(--sub)">Could not load the AI summary. Real-time data is working normally.</span> <button class="btn-g" style="margin-left:6px" onclick="retryMktSummary()">Try again</button>'}
window.retryMktSummary=async()=>{const el=document.getElementById("mktSummary");if(!el||!window._mktCtx)return;el.innerHTML='<span style="color:var(--sub)">Reloading…</span>';const r=await aiApi("market_summary",window._mktCtx);if(r.aiUnavailable||!r.summary){el.innerHTML=mktFailHtml();return}el.innerHTML=esc(r.summary)+'<div style="font-size:11px;color:var(--faint);margin-top:8px">AI summary · For reference only, not investment advice</div>'};
// 데이터만으로 즉시 만드는 시장 한 줄 요약(AI 없이도 항상 채워짐)
function mktAutoSummary(c){
  const idx=(c.indices||[]).filter(x=>x&&x.changePercent!=null);
  if(!idx.length)return "";
  // 점수(renderMarketScore)와 'Same universe · same range'to set the wording → Labels and summaries always stay in sync
  const all=[...(c.movers||[]),...idx].filter(x=>x&&x.changePercent!=null);
  const upPct=Math.round(all.filter(x=>x.changePercent>=0).length/all.length*100);
  const head=upPct>=70?"A bullish trend, with more advancing stocks.":upPct>=56?"Slightly more stocks are advancing.":upPct>=45?"A mixed market, with plenty of moves in both directions.":upPct>=30?"Slightly more stocks are declining.":"A bearish trend, with more declining stocks.";
  const brief=idx.slice(0,3).map(x=>x.name+" "+(x.changePercent>=0?"+":"")+(+x.changePercent).toFixed(1)+"%").join("  ·  ");
  let extra="";
  const btc=(c.crypto||[]).find(x=>/BTC|비트|Bitcoin/i.test(x.name||""));
  if(btc&&btc.changePercent!=null)extra="  Bitcoin "+(btc.changePercent>=0?"+":"")+(+btc.changePercent).toFixed(1)+"%.";
  return head+"  Major indexes: "+brief+"."+extra;
}
// 점수가 갱신될 때마다 요약도 같은 데이터로 다시 그림(라벨-요약 일치 + 폴링 시 계속 갱신)
function paintAutoSummary(c){
  const el=document.getElementById("mktSummary");if(!el)return;
  const s=mktAutoSummary(c);if(s)el.textContent=s;
}
function maybeSummary(c){paintPulse();
  if(!c.indices||!c.indices.length)return; // Continue if only indexes are available
  // 데이터 기반 요약만 사용(AI 비사용) — 항상 즉시·정확·갱신마다 반영, 잘림/멈춤 없음
  paintAutoSummary(c);
}
window.loadMktSummary=async()=>{const el=document.getElementById("mktSummary");if(!el||!window._mktCtx)return;el.innerHTML='<span style="color:var(--sub)">Summarizing…</span>';const r=await aiApi("market_summary",window._mktCtx);if(r.aiUnavailable||!r.summary){el.innerHTML=mktFailHtml();return}aiCacheSet("mkt",r.summary);el.innerHTML=esc(r.summary)+'<div style="font-size:11px;color:var(--faint);margin-top:8px">AI summary · For reference only, not investment advice</div>'};

async function macroApi(group){
  let res;
  try{res=await fetch("/api/macro?group="+group)}catch{throw new Error("Server connection failed")}
  if(res.status===404)throw new Error("The macro server has not been deployed.");
  const d=_enData(await res.json().catch(()=>({error:"Response error"})));
  if(res.status===503&&d.noKey)throw {noKey:true,message:d.error};
  if(!res.ok||d.error)throw new Error(d.error||"Error");
  return d;
}

// ═══ 뷰: 종목 분석 ═══
function renderStock(){
  let h=`<div style="margin-bottom:24px"><div class="srow" id="searchWrap"><input id="tin" placeholder="Search ticker · company name · e.g. TSLA, Apple" value="${esc(state.symbol)}" autocomplete="off" aria-label="Search ticker or company name"/><button class="btn" onclick="loadStock()">Analysis</button></div></div>`;
  if(state.loading)h+=`<div class="card" style="margin-bottom:32px"><div style="padding:22px 26px"><div class="skel" style="height:24px;width:40%;margin-bottom:10px"></div><div class="skel" style="height:40px;width:60%"></div></div></div>`;
  if(state.error&&!state.loading)h+=`<div class="err" style="margin-bottom:32px" role="alert"><div style="font-weight:700;margin-bottom:4px">⚠ Could not load stocks</div><div style="color:var(--sub);line-height:1.6">${esc(state.error)}</div><div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn-sm" onclick="loadStock('${esc(state.symbol)}')">Try again</button><button class="btn-g" onclick="goHome()">Home</button></div></div>`;
  if(state.data&&state.data.private)h+=renderPrivate(state.data);
  else if(state.data&&!state.loading)h+=renderStockResult();
  document.getElementById("app").innerHTML=h;bindSearch();
}

// ═══ 뷰: 시장 ═══
function renderMarket(){document.getElementById("app").innerHTML=`<h1>Market</h1><p class="lede">View major indexes in real time.</p><button class="btn" id="mBtn" onclick="loadMarket()">Load indexes</button><div id="mBody" style="margin-top:16px"></div>`}
window.loadMarket=async()=>{const b=document.getElementById("mBtn"),body=document.getElementById("mBody");b.disabled=true;b.textContent="Loading···";try{const d=cGet("indices")||await finApi("indices");cSet("indices",d);body.innerHTML=`<div class="card"><div style="display:flex;flex-wrap:wrap">${d.indices.map(it=>{const cc=it.changePercent>=0?"var(--up)":"var(--down)";return `<div style="flex:1 1 180px;padding:16px 20px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-width:160px"><div style="font-size:12.5px;color:var(--faint)">${esc(it.name)} <span style="font-size:10.5px">(${it.symbol})</span></div><div style="font-size:19px;font-weight:700;margin-top:4px;font-family:Inter">${it.price!=null?"$"+fmt(it.price):"—"}</div><div style="font-size:13px;font-weight:700;color:${cc};font-family:Inter">${it.changePercent!=null?(it.changePercent>=0?"▲":"▼")+" "+fmt(Math.abs(it.changePercent))+"%":"—"}</div></div>`}).join("")}</div></div><p style="font-size:11.5px;color:var(--faint);margin-top:12px">Indexes use real-time quotes for representative ETFs (SPY·QQQ·DIA·IWM) (Finnhub).</p>`;b.style.display="none"}catch(e){body.innerHTML=`<div class="err">${esc(e.message)}</div>`;b.disabled=false;b.textContent="Try again"}};

// ═══ 뷰: 관심종목 ═══
function backupData(){return {v:1,watchlist:getList("watchlist"),portfolio:getList("portfolio"),alerts:getList("alerts"),econRemind:getList("econRemind"),mycal:getList("mycal")}}
window.quickBackup=()=>{try{const code="AIRON1:"+btoa(unescape(encodeURIComponent(JSON.stringify(backupData()))));const done=()=>toast("Backup code copied");if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(code).then(done,()=>window.prompt("Copy and save the code below",code))}else{window.prompt("Copy and save the code below",code)}}catch(e){toast("Backup failed")}};
window.toggleRestore=()=>{const el=document.getElementById("bkRestore");if(el)el.style.display=(el.style.display==="none"?"block":"none")};
window.importBackup=(mode)=>{mode=mode||"merge";const ta=document.getElementById("bkIn");if(!ta)return;let code=(ta.value||"").trim();if(!code){toast("Paste your code");return}if(code.indexOf("AIRON1:")===0)code=code.slice(7);let obj;try{obj=JSON.parse(decodeURIComponent(escape(atob(code))))}catch(e){toast("Invalid code");return}if(!obj||typeof obj!=="object"){toast("Invalid code");return}const mergeObj=(k,key)=>{const inc=Array.isArray(obj[k])?obj[k]:[];if(mode==="replace"){setList(k,inc);return}const mm={};[...getList(k),...inc].forEach(it=>{const kk=(it&&it[key]!=null)?String(it[key]):JSON.stringify(it);mm[kk]=it});setList(k,Object.values(mm))};mergeObj("watchlist","ticker");mergeObj("portfolio","ticker");mergeObj("alerts","id");mergeObj("mycal","id");{const inc=Array.isArray(obj.econRemind)?obj.econRemind:[];setList("econRemind",mode==="replace"?inc:Array.from(new Set([...getList("econRemind"),...inc])))}toast("Restore complete!");render()};
function backupPanel(){
  return `<div class="card" style="margin-top:16px;padding:18px 20px">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><span style="font-size:16px">🔐</span><b style="font-size:14.5px">Data backup · restore</b></div>
    <div style="font-size:12px;color:var(--faint);line-height:1.6;margin-bottom:14px">Move your watchlist, portfolio, alerts, and calendar to another device with a single code. (Backup recommended before clearing cache)</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-sm" onclick="quickBackup()">Copy backup code</button><button class="btn-g" style="border:1.5px solid var(--line-d);border-radius:9px;padding:8px 14px" onclick="toggleRestore()">Restore from code</button></div>
    <div id="bkRestore" style="display:none;margin-top:12px"><textarea id="bkIn" placeholder="Paste backup code (AIRON1:...)" style="width:100%;height:54px;font-size:11px;font-family:monospace;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--card);color:var(--ink);resize:vertical"></textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="btn-sm" onclick="importBackup('merge')">Merge (recommended)</button><button class="btn-g" style="color:var(--faint)" onclick="importBackup('replace')">Overwrite</button></div></div>
  </div>`;
}
function renderWatchlist(){
  const w=getList("watchlist");
  const wo=w.length?sortWatch(w):w;
  document.getElementById("app").innerHTML=myTabs("watchlist")+`<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px"><h1 style="margin:0">Watchlist</h1>${w.length?'<button class="btn-sm" id="wR" onclick="refreshWatchAll()">Refresh</button>':""}</div><p class="lede">Stocks added with ☆ appear here. (Saved on this device)</p>
  ${w.length?watchBriefCardHtml():""}
  ${w.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:34px 20px;text-align:center"><div style="font-size:14px;color:var(--faint);margin-bottom:6px">No stocks on your watchlist yet.</div><div style="font-size:12px;color:var(--sub);margin-bottom:14px">Start with popular stocks</div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">'+["AAPL","NVDA","TSLA","MSFT","AMZN","META","AMD","GOOGL"].map(t=>`<button class="tk" onclick="loadStock(\'${t}\')"><b>${t}</b></button>`).join("")+'</div></div>':`${w.length>1?watchSortBar():""}<div class="card">${wo.map((x,i)=>`<div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:${i<wo.length-1?"1px solid var(--line)":"none"}"><div onclick="loadStock('${x.ticker}')" style="cursor:pointer;flex:1"><b style="font-family:Inter;font-size:14.5px">${x.ticker}</b><span style="font-size:13px;color:var(--faint);margin-left:8px">${esc(x.name)}</span></div><span id="wq_${x.ticker}" style="margin-right:12px"></span><button class="btn-g" onclick="loadStock('${x.ticker}')" style="color:var(--steel);margin-right:8px">Analyze →</button><button onclick="toggleWatch('${x.ticker}','${esc(x.name)}')" style="font-size:12px;color:var(--faint);background:none;border:none">Remove</button></div>`).join("")}</div>`}`;
  document.getElementById("app").insertAdjacentHTML("beforeend",backupPanel());
  if(w.length){try{hydrateWatch()}catch(e){}}
}
window.refreshWatch=async()=>{const b=document.getElementById("wR");b.disabled=true;b.textContent="Loading···";for(const x of getList("watchlist")){try{const q=await finApi("quote",{symbol:x.ticker});const el=document.getElementById("wq_"+x.ticker);if(el){const cc=q.changePercent>=0?"var(--up)":"var(--down)";el.innerHTML=`<span style="text-align:right;display:inline-block"><span style="font-size:14px;font-weight:700;font-family:Inter">$${fmt(q.price)}</span><br/><span style="font-size:12px;font-weight:700;color:${cc};font-family:Inter">${q.changePercent>=0?"▲":"▼"} ${fmt(Math.abs(q.changePercent))}%</span></span>`}}catch{}}b.disabled=false;b.textContent="Refresh current price"};

// ═══ 관심종목 정렬 ═══
function getWatchSort(){try{return localStorage.getItem("wlSort")||"manual"}catch(e){return "manual"}}
window.setWatchSort=function(m){try{localStorage.setItem("wlSort",m)}catch(e){}window._wlSortSig=null;renderWatchlist()};
function sortWatch(list){const m=getWatchSort();const q=window._wq||{};
  if(m==="name")return list.slice().sort((a,b)=>a.ticker.localeCompare(b.ticker));
  if(m==="chgDesc"||m==="chgAsc"){const val=t=>{const qq=q[t]||cGet("hq_"+t);return qq&&qq.changePercent!=null?qq.changePercent:null};
    return list.slice().sort((a,b)=>{const va=val(a.ticker),vb=val(b.ticker);if(va==null&&vb==null)return 0;if(va==null)return 1;if(vb==null)return -1;return m==="chgDesc"?vb-va:va-vb})}
  return list}
function watchSortBar(){const m=getWatchSort();const opt=[["manual","Default"],["chgDesc","Top gainers"],["chgAsc","Top losers"],["name","Name"]];
  return '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px" role="group" aria-label="Sort watchlist">'+opt.map(o=>'<button class="tk" onclick="setWatchSort(\''+o[0]+'\')" aria-pressed="'+(m===o[0])+'" style="font-size:11.5px'+(m===o[0]?';background:var(--steel);color:#fff;border-color:var(--steel)':'')+'">'+o[1]+'</button>').join("")+'</div>'}
function paintWatchCell(t,q){const el=document.getElementById("wq_"+t);if(el&&q&&q.price!=null){const cc=q.changePercent>=0?"var(--up)":"var(--down)";el.innerHTML='<span style="text-align:right;display:inline-block"><span style="font-size:14px;font-weight:700;font-family:Inter">$'+fmt(q.price)+'</span><br/><span style="font-size:12px;font-weight:700;color:'+cc+';font-family:Inter">'+(q.changePercent>=0?"▲":"▼")+' '+fmt(Math.abs(q.changePercent||0))+'%</span></span>'}}
async function hydrateWatch(){const w=getList("watchlist");if(!w.length)return;window._wq=window._wq||{};let fetched=false;
  await Promise.all(w.map(async(x)=>{let q=window._wq[x.ticker]||cGet("hq_"+x.ticker);if(!q){try{q=await finApi("quote",{symbol:x.ticker});cSet("hq_"+x.ticker,q);fetched=true}catch(e){}}if(q){window._wq[x.ticker]=q;paintWatchCell(x.ticker,q)}}));
  const m=getWatchSort();const sig=w.map(x=>x.ticker).join(",")+"|"+m;
  if((m==="chgDesc"||m==="chgAsc")&&fetched&&window._wlSortSig!==sig){window._wlSortSig=sig;renderWatchlist();return}
  loadWatchBrief()}

// ═══ 아침 브리핑 입력 수집 (밤사이 시세 + 이유 뉴스 + 오늘 일정) — 홈·관심종목 공용 ═══
async function gatherBriefInputs(){
  const w=getList("watchlist").slice(0,12);
  const holdings=[];
  await Promise.all(w.map(async(x)=>{try{let q=cGet("hq_"+x.ticker);if(!q){q=await finApi("quote",{symbol:x.ticker});cSet("hq_"+x.ticker,q)}if(q&&q.price!=null)holdings.push({ticker:x.ticker,price:+(+q.price).toFixed(2),changePct:q.changePercent!=null?+(+q.changePercent).toFixed(2):null})}catch(e){}}));
  // 변동 큰 종목의 뉴스로 'Reason' add
  let news=[];
  try{
    const movers=holdings.filter(h=>h.changePct!=null).sort((a,b)=>Math.abs(b.changePct)-Math.abs(a.changePct)).slice(0,3).map(h=>h.ticker);
    if(movers.length){const ck="brief_news_"+movers.slice().sort().join(",");let nd=cGet(ck);if(!nd){nd=await finApi("watch_news",{query:movers.join(",")});cSet(ck,nd)}
      news=((nd&&nd.news)||[]).slice(0,6).map(n=>({t:String(n.title||n.headline||"").slice(0,90),tk:n.related||n.ticker||n.symbol||""})).filter(n=>n.t);}
  }catch(e){}
  // 오늘 일정 (경제지표 + 관심종목 실적 + 내 일정)
  let agenda=[];
  try{
    const todayStr=new Date().toISOString().slice(0,10);
    (typeof ECON_EVENTS!=="undefined"?ECON_EVENTS:[]).forEach(e=>{if(e&&e.d===todayStr)agenda.push(e.t)});
    const em=window._earnCal||{};(em[todayStr]||[]).forEach(tk=>agenda.push(tk+" earnings"));
    getList("mycal").forEach(e=>{if(e&&e.d===todayStr&&e.title)agenda.push(e.title)});
  }catch(e){}
  return {holdings, news, agenda:agenda.slice(0,6), count:holdings.length};
}

// ═══ 홈 아침 브리핑 히어로 카드 (리텐션 · "Why check every day") ═══
function mbGreeting(){
  const d=new Date();const h=d.getHours();const wd=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()];
  const date=(d.getMonth()+1)+"Mon "+d.getDate()+"day ("+wd+")";
  let g;
  if(h<6)g="Overnight market recap";
  else if(h<11)g="Good morning";
  else if(h<18)g="Today’s market briefing";
  else g="Market close briefing";
  return {g,date};
}
function mbPushCta(){
  try{
    if(typeof FCM_VAPID_KEY==="undefined"||!FCM_VAPID_KEY)return "";
    if(typeof fbEnabled==="function"&&!fbEnabled())return "";
    if(window.Notification&&(Notification.permission==="granted"||Notification.permission==="denied"))return "";
    return '<button class="btn-g" onclick="enablePush()" style="font-size:11px;color:var(--steel);font-weight:700">Get a daily morning alert</button>';
  }catch(e){return ""}
}
function morningBriefCardHtml(){
  const w=getList("watchlist");const gr=mbGreeting();
  if(!w.length){
    return '<div class="card" style="margin-bottom:16px;border-left:3px solid var(--steel)"><div style="padding:16px 18px"><div style="font-size:14px;font-weight:800;margin-bottom:5px">'+gr.g+'</div><div style="font-size:13px;color:var(--sub);line-height:1.65;margin-bottom:12px">Add stocks to your watchlist and we will recap overnight moves and the reasons behind them every morning.</div><button class="btn-sm" onclick="switchView(\'watchlist\')">Add stocks</button></div></div>';
  }
  return '<div class="card" id="mbCard" style="margin-bottom:16px;border-left:3px solid var(--steel)"><div style="padding:16px 18px">'+
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><span style="font-size:14px;font-weight:800">'+gr.g+'</span><span id="mbTone"></span><span style="font-size:11px;color:var(--faint);margin-left:auto">'+gr.date+'</span></div>'+
    '<div id="mbBody" style="font-size:13.5px;line-height:1.7"><span style="color:var(--faint)">Loading…</span></div>'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:10px"><span id="mbProv" style="font-size:10px;color:var(--faint)"></span><span style="display:flex;gap:14px;align-items:center">'+mbPushCta()+'<button class="btn-g" onclick="loadMorningBrief(true)" style="font-size:11px;color:var(--steel)">↻ Refresh</button></span></div>'+
  '</div></div>';
}
function morningBriefHtml(b){
  const row=(label,val)=>'<div style="display:flex;gap:12px;margin-bottom:8px"><span style="flex:0 0 40px;color:var(--steel);font-size:11px;font-weight:700;padding-top:2px">'+label+'</span><div style="flex:1;min-width:0">'+esc(val)+'</div></div>';
  let h="";
  if(b.headline)h+=row("Overnight",b.headline);
  const why=b.why||b.mover;if(why)h+=row("Reason",why);
  const ag=b.agenda||b.watch;if(ag)h+=row("Today",ag);
  h+='<div style="font-size:10px;color:var(--faint);margin-top:4px">For reference only</div>';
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
  if(!r||r.aiUnavailable||!r.headline){el.innerHTML='<span style="font-size:12px;color:var(--faint)">Could not load the AI briefing right now. Check quotes below.</span>';const tn=document.getElementById("mbTone");if(tn)tn.innerHTML="";return}
  aiCacheSet(sig,r);paintMorningBrief(r);
};

// ═══ 오늘의 관심종목 브리핑 (NVIDIA 무료 AI) ═══
function watchBriefCardHtml(){
  return `<div class="card" id="watchBriefCard" style="margin-bottom:14px;border-left:3px solid var(--steel)"><div style="padding:14px 18px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span style="font-size:13px;font-weight:800">Watchlist briefing</span><span id="wbTone"></span><span id="wbProv" style="font-size:10px;color:var(--faint);margin-left:auto"></span></div><div id="watchBrief" style="font-size:13px;line-height:1.7"><span style="color:var(--faint)">Loading…</span></div></div></div>`;
}
function wbToneBadge(t){const m=({positive:["Bullish trend","var(--up)"],negative:["Bearish trend","var(--down)"],neutral:["Mixed","var(--steel)"]})[t];if(!m)return "";return '<span class="pill" style="font-size:10px;font-weight:700;background:color-mix(in srgb,'+m[1]+' 14%,transparent);color:'+m[1]+'">'+m[0]+'</span>'}
function watchBriefHtml(b){return morningBriefHtml(b)}
function paintWatchBrief(b){const el=document.getElementById("watchBrief");const tn=document.getElementById("wbTone");const pv=document.getElementById("wbProv");if(tn)tn.innerHTML=wbToneBadge(b.tone);if(pv)pv.textContent=b._provider?String(b._provider).toUpperCase():"";if(el)el.innerHTML=watchBriefHtml(b)}
async function fillWatchQuotes(){await Promise.all(getList("watchlist").map(async(x)=>{try{let q=cGet("hq_"+x.ticker);if(!q){q=await finApi("quote",{symbol:x.ticker});cSet("hq_"+x.ticker,q)}const el=document.getElementById("wq_"+x.ticker);if(el&&q&&q.price!=null){const cc=q.changePercent>=0?"var(--up)":"var(--down)";el.innerHTML='<span style="text-align:right;display:inline-block"><span style="font-size:14px;font-weight:700;font-family:Inter">$'+fmt(q.price)+'</span><br/><span style="font-size:12px;font-weight:700;color:'+cc+';font-family:Inter">'+(q.changePercent>=0?"▲":"▼")+' '+fmt(Math.abs(q.changePercent||0))+'%</span></span>'}}catch(e){}}))}
window.loadWatchBrief=async function(force){
  const w=getList("watchlist");const card=document.getElementById("watchBriefCard");const el=document.getElementById("watchBrief");if(!card||!el)return;
  const sig="wbrief_"+w.map(x=>x.ticker).join(",")+"|"+new Date().toDateString();
  fillWatchQuotes();
  if(!force){const c=aiCache(sig,30);if(c){paintWatchBrief(c);return}}
  let inp;try{inp=await gatherBriefInputs()}catch(e){inp=null}
  if(!inp||!inp.holdings.length){card.style.display="none";return}
  let r;try{r=await aiApi("watch_brief",inp)}catch(e){r=null}
  if(!r||r.aiUnavailable||!r.headline){el.innerHTML='<span style="font-size:12px;color:var(--faint)">Could not load the AI briefing right now. Check quotes in the list below.</span>';const tn=document.getElementById("wbTone");if(tn)tn.innerHTML="";return}
  aiCacheSet(sig,r);paintWatchBrief(r);
};
window.refreshWatchAll=async function(){
  const b=document.getElementById("wR");if(b){b.disabled=true;b.textContent="Loading···"}
  window._wq=window._wq||{};
  await Promise.all(getList("watchlist").map(async(x)=>{try{const q=await finApi("quote",{symbol:x.ticker});cSet("hq_"+x.ticker,q);window._wq[x.ticker]=q;paintWatchCell(x.ticker,q)}catch(e){}}));
  window._wlSortSig=null;
  try{await loadWatchBrief(true)}catch(e){}
  if(b){b.disabled=false;b.textContent="Refresh"}
  const m=getWatchSort();if(m==="chgDesc"||m==="chgAsc")renderWatchlist();
};

// ═══ 뷰: 포트폴리오 ═══
let pQ={};
function pfChatHtml(){var h=window._pfChat||[];if(!h.length)return "";return '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">'+h.map(function(m){if(m.role==="user")return '<div style="align-self:flex-end;max-width:85%;background:var(--steel);color:#fff;padding:8px 12px;border-radius:14px 14px 4px 14px;font-size:13px;line-height:1.6">'+esc(m.text)+'</div>';return '<div style="align-self:flex-start;max-width:90%;background:var(--soft);padding:9px 13px;border-radius:14px 14px 14px 4px;font-size:13px;line-height:1.7;white-space:pre-wrap">'+esc(m.text)+'</div>'}).join("")+'</div>'}
window.clearPfChat=function(){window._pfChat=[];var out=document.getElementById("pqOut");if(out)out.innerHTML="";render()};
function portfolioQAbox(){
  const chips=["Which holdings in my portfolio carry the most risk?","Is my portfolio concentrated in one sector?","What could I look at to make my portfolio more defensive?"];
  return `<div class="card" style="margin-top:16px"><div style="padding:16px 18px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><div style="font-size:14px;font-weight:800">Ask AI about your portfolio</div>${(window._pfChat&&window._pfChat.length)?'<button class="btn-g" style="color:var(--faint);font-size:11px" onclick="clearPfChat()">Clear chat</button>':''}</div>
    <div style="font-size:11.5px;color:var(--faint);margin-bottom:10px">Answers are based on your holdings, weights, and current prices. No personalized trading instructions (for reference only).</div>
    <div style="display:flex;gap:8px"><input id="pqIn" placeholder="e.g., Which holding in my portfolio has the biggest loss?" style="flex:1;min-width:0;padding:10px 12px;font-size:13.5px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)" onkeydown="if(event.key==='Enter')askPortfolioAI()"/><button class="btn-sm" onclick="askPortfolioAI()">Question</button></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${chips.map(c=>`<button class="tk" style="font-size:11.5px" onclick="document.getElementById('pqIn').value=this.textContent;askPortfolioAI()">${c}</button>`).join("")}</div>
    <div id="pqOut" style="margin-top:12px">${pfChatHtml()}</div>
  </div></div>`;
}
window.askPortfolioAI=async()=>{
  const inp=document.getElementById("pqIn");const q=(inp&&inp.value||"").trim();if(!q){toast("Enter a question");return}
  const p=getList("portfolio");if(!p.length){toast("Add holdings first");return}
  if(!isPro()&&getUsage()>=FREE){showPro();return}
  window._pfChat=window._pfChat||[];
  const hist=window._pfChat.slice(-8);
  window._pfChat.push({role:"user",text:q});
  if(inp)inp.value="";
  const out=document.getElementById("pqOut");if(out)out.innerHTML=pfChatHtml()+'<div class="skel" style="height:46px;margin-bottom:4px"></div>';
  if(!Object.keys(pQ).length){await Promise.all(p.map(async(h)=>{try{pQ[h.ticker]=await finApi("quote",{symbol:h.ticker})}catch{}}))}
  const cost=p.reduce((s,h)=>s+h.qty*h.price,0);
  const holdings=p.map(h=>{const qq=pQ[h.ticker];const cur=qq?qq.price:null;const val=(cur||h.price)*h.qty;return {ticker:h.ticker,qty:h.qty,avg:h.price,current:cur,weightPct:+(cost?val/cost*100:0).toFixed(1),plPct:cur!=null?+((cur-h.price)/h.price*100).toFixed(1):null,dayPct:qq&&qq.changePercent!=null?+qq.changePercent.toFixed(1):null}});
  const ctx={holdings,totalCostUSD:Math.round(cost)};
  if(!isPro())addUsage();
  const r=await aiApi("chat",ctx,q,hist);
  const ans=r.aiUnavailable?"AI answers are unavailable right now. Please try again later.":(r.answer||"");
  window._pfChat.push({role:"ai",text:ans});
  if(window._pfChat.length>20)window._pfChat=window._pfChat.slice(-20);
  const out2=document.getElementById("pqOut");if(out2)out2.innerHTML=pfChatHtml()+`<div style="font-size:10.5px;color:var(--faint);margin-top:6px">For reference only · Not investment advice${isPro()?"":" · Free today: "+Math.max(0,FREE-getUsage())+" uses left"} · Remembers previous chats</div>`;
  if(inp)inp.value="";
};
function allocDonut(p,cost){
  if(!p.length||!cost)return "";
  const hasQ=Object.keys(pQ).length>0;
  let dayChg=0,now=0;p.forEach(h=>{const q=pQ[h.ticker];const pr=q?q.price:h.price;now+=pr*h.qty;if(q&&q.change!=null)dayChg+=q.change*h.qty});
  const dayPct=(now-dayChg)?dayChg/(now-dayChg)*100:0;
  const items=p.map(h=>({t:h.ticker,v:h.qty*h.price})).sort((a,b)=>b.v-a.v);
  let top=items.slice(0,6);const restV=items.slice(6).reduce((s,x)=>s+x.v,0);if(restV>0)top.push({t:"Other",v:restV});
  const cols=["#2F6BFF","#22C55E","#EAB308","#EF4444","#8B5CF6","#06B6D4","#94A3B8"];
  const R=54,Cc=2*Math.PI*R;let off=0,segs="",leg="";
  top.forEach((x,i)=>{const frac=x.v/cost,len=frac*Cc,col=cols[i%cols.length];
    segs+=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${col}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(Cc-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;off+=len;
    leg+=`<div style="display:flex;align-items:center;gap:7px;font-size:12.5px;margin:3px 0"><span style="width:10px;height:10px;border-radius:2px;background:${col};flex:0 0 auto"></span><b style="font-family:Inter">${esc(x.t)}</b><span style="color:var(--faint);margin-left:auto">${fmt(frac*100,1)}%</span></div>`;});
  const dayRow=hasQ?`<div style="padding:2px 20px 0;font-size:12.5px;color:var(--faint)">Today’s change <b style="color:${dayChg>=0?"var(--up)":"var(--down)"};font-family:Inter">${dayChg>=0?"+":""}$${fmt(dayChg,0)} (${dayPct>=0?"+":""}${fmt(dayPct)}%)</b></div>`:"";
  return `<div class="card" style="margin-bottom:16px"><div style="padding:16px 20px 4px"><h2 style="font-size:14.5px">Asset allocation</h2></div>${dayRow}<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;padding:8px 20px 18px"><svg width="140" height="140" viewBox="0 0 140 140" style="flex:0 0 auto" role="img" aria-label="Holdings by weight · donut chart">${segs}<text x="70" y="66" text-anchor="middle" style="font-size:11px;fill:var(--faint)">Stock</text><text x="70" y="82" text-anchor="middle" style="font-size:16px;font-weight:800;fill:var(--ink);font-family:Inter">${p.length}</text></svg><div style="flex:1;min-width:160px">${leg}</div></div></div>`;
}
// 원화 환산 + 해외주식 양도소득세 예상(전량 매도 가정) — 서학개미 전용
function fxTaxCard(now,pnl){
  const rate=window._usdkrw;if(!rate||now==null)return "";
  const won=(v)=>"₩"+fmt(Math.round(v),0);
  const valueKRW=now*rate, gainKRW=pnl*rate, DED=2500000;
  const taxBase=Math.max(0,gainKRW-DED), tax=Math.round(taxBase*0.22), net=Math.round(valueKRW-tax);
  const row=(k,v,col)=>'<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px"><span style="color:var(--sub)">'+k+'</span><b style="font-family:Inter'+(col?';color:'+col:'')+'">'+v+'</b></div>';
  let h='<div class="card" style="margin-bottom:16px"><div style="padding:16px 20px">'+
    '<div style="font-size:14px;font-weight:800">KRW conversion · estimated capital gains tax</div>'+
    '<div style="font-size:11.5px;color:var(--faint);margin:3px 0 13px">Assumes full liquidation · exchange rate ₩'+fmt(rate,0)+'/$ basis</div>'+
    row("Market value",won(valueKRW))+
    row("Unrealized gain/loss",(pnl>=0?"+":"-")+won(Math.abs(gainKRW)),pnl>=0?"var(--up)":"var(--down)")+
    '<div style="border-top:1px solid var(--line);margin:4px 0 12px"></div>';
  if(pnl<=0) h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.6">Your position is currently at an unrealized loss, so no capital gains tax applies.</div>';
  else if(gainKRW<=DED) h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.6">Your realized gain is within the annual standard deduction (KRW 2.5 million), so estimated tax is KRW 0.</div>';
  else h+=row("Estimated capital gains tax",won(tax),"var(--down)")+'<div style="display:flex;justify-content:space-between;font-size:14px;margin-top:4px"><span style="font-weight:800">Estimated proceeds after tax</span><b style="font-family:Inter;font-weight:800">'+won(net)+'</b></div>';
  h+='<div style="font-size:10.5px;color:var(--faint);margin-top:12px;line-height:1.55">22% overseas stock capital gains tax (including local income tax) · KRW 2.5 million annual deduction · assumes gains and losses are offset. For reference only; actual tax filing may differ.</div></div></div>';
  return h;
}
function ensureFx(){
  if(window.EN_SITE||window._usdkrw!=null)return;
  const c=aiCache("fx",60);
  if(c){window._usdkrw=c;return}
  finApi("fx").then(r=>{if(r&&r.usdkrw){window._usdkrw=r.usdkrw;aiCacheSet("fx",r.usdkrw);if(state.view==="portfolio")render()}}).catch(()=>{});
}
function renderPortfolio(){
  try{ensureFx()}catch(e){}
  const p=getList("portfolio");const cost=p.reduce((s,h)=>s+h.qty*h.price,0);const hasQ=Object.keys(pQ).length>0;
  const now=p.reduce((s,h)=>s+((pQ[h.ticker]?pQ[h.ticker].price:h.price)*h.qty),0);const pnl=now-cost;const pct=cost?pnl/cost*100:0;
  document.getElementById("app").innerHTML=myTabs("portfolio")+`<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px"><h1 style="margin:0">Portfolio</h1>${p.length?'<div style="display:flex;gap:8px"><button class="btn-g" onclick="exportPortfolioCSV()">Export CSV</button><button class="btn-sm" id="pR" onclick="refreshPort()">Unrealized gain/loss calculator</button></div>':""}</div><p class="lede">Enter your holdings, share count, and average cost to calculate unrealized gain/loss in real time. (Saved on this device)</p>
  <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap"><input id="pT" placeholder="Ticker" style="width:90px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="pQty" placeholder="Shares" inputmode="decimal" style="width:90px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="pP" placeholder="Avg. cost ($)" inputmode="decimal" style="width:110px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addPort()">Add</button></div>
  ${p.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:36px 22px;text-align:center"><div style="font-size:26px;margin-bottom:8px"></div><div style="font-size:14.5px;font-weight:700;margin-bottom:6px">No holdings yet</div><div style="font-size:13px;color:var(--sub);line-height:1.7">Enter <b>ticker · shares · avg. cost ($)</b> above and add it to<br/>calculate unrealized gain/loss · portfolio weight using real-time quotes.<br/><span style="font-size:12px;color:var(--faint)">e.g., AAPL · 10 shares · $180</span></div></div>':`
  <div class="grid" style="grid-template-columns:${hasQ?"repeat(auto-fit,minmax(150px,1fr))":"1fr"};margin-bottom:16px"><div style="background:var(--soft);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">Invested</div><div style="font-size:22px;font-weight:700;font-family:Inter">$${fmt(cost,0)}</div></div>${hasQ?`<div style="background:var(--soft);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">Market value</div><div style="font-size:22px;font-weight:700;font-family:Inter">$${fmt(now,0)}</div></div><div style="background:color-mix(in srgb,${pnl>=0?"var(--up)":"var(--down)"} 8%,transparent);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">Unrealized gain/loss</div><div style="font-size:22px;font-weight:700;color:${pnl>=0?"var(--up)":"var(--down)"};font-family:Inter">${pnl>=0?"+":""}$${fmt(pnl,0)} <span style="font-size:14px">(${pct>=0?"+":""}${fmt(pct)}%)</span></div></div>`:""}</div>
  ${hasQ?fxTaxCard(now,pnl):""}
  ${allocDonut(p,cost)}
  <div class="card">${p.map((h,i)=>{const c=h.qty*h.price;const w=cost?c/cost*100:0;const q=pQ[h.ticker];const pp=q?(q.price-h.price)*h.qty:null;const pc=q?(q.price-h.price)/h.price*100:null;const col=pp>=0?"var(--up)":"var(--down)";return `<div style="padding:14px 18px;border-bottom:${i<p.length-1?"1px solid var(--line)":"none"}"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px;flex-wrap:wrap"><div onclick="loadStock('${h.ticker}')" style="cursor:pointer"><b style="font-family:Inter;font-size:14.5px">${h.ticker}</b><span style="font-size:12.5px;color:var(--faint);margin-left:8px">${h.qty} shares × $${h.price}</span></div><div style="display:flex;align-items:center;gap:12px">${q?`<div style="text-align:right"><div style="font-size:13.5px;font-weight:700;color:${col};font-family:Inter">${pp>=0?"+":""}$${fmt(pp,0)} (${pc>=0?"+":""}${fmt(pc,1)}%)</div><div style="font-size:11.5px;color:var(--faint)">Now $${fmt(q.price)}</div></div>`:`<span style="font-size:13.5px;font-weight:700;font-family:Inter">$${fmt(c,0)}</span>`}<button onclick="delPort('${h.ticker}')" style="font-size:12px;color:var(--faint);background:none;border:none">Delete</button></div></div><div style="height:5px;border-radius:3px;background:var(--line);overflow:hidden"><div style="width:${w}%;height:100%;background:var(--steel)"></div></div><div style="font-size:11.5px;color:var(--faint);margin-top:4px">Weight ${fmt(w,1)}%</div></div>`}).join("")}</div>
  ${isPro()?'<button class="btn-sm" style="margin-top:14px" onclick="aiPortfolioDiag()">AI Portfolio Deep Dive (PRO)</button><div id="pDiag" style="margin-top:12px"></div>':'<div style="margin-top:14px">'+paywallBox("AI Portfolio Analysis",'<div style="font-size:13.5px;line-height:1.8"><b>Sector concentration:</b> ●●●●● ●●●<br/><b>Diversification:</b> ●●● ●●●●●<br/><b>Risk level:</b> ●●●<br/><b>Suggestions:</b> ●●●● ●●●●● ●●</div>')+'</div>'}
  ${portfolioQAbox()}
  <p style="font-size:11.5px;color:var(--faint);margin-top:12px">Current prices are real-time quotes from Finnhub.</p>`}`;
}
window.addPort=()=>{const t=document.getElementById("pT").value.trim().toUpperCase(),q=parseFloat(document.getElementById("pQty").value),p=parseFloat(document.getElementById("pP").value);if(!/^[A-Z0-9.]{1,6}$/.test(t)||!q||!p)return;const list=getList("portfolio").filter(h=>h.ticker!==t);list.push({ticker:t,qty:q,price:p});setList("portfolio",list);render()};
window.delPort=(t)=>{setList("portfolio",getList("portfolio").filter(h=>h.ticker!==t));delete pQ[t];render()};
window.refreshPort=async()=>{const b=document.getElementById("pR");b.disabled=true;b.textContent="Loading···";await Promise.all(getList("portfolio").map(async(h)=>{try{pQ[h.ticker]=await finApi("quote",{symbol:h.ticker})}catch{}}));render()};
function pfBars(list,pal){return list.slice(0,6).map((x,i)=>`<div style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px"><span>${esc(x.k)}</span><b style="font-family:Inter">${fmt(x.pct,0)}%</b></div><div style="height:7px;background:var(--soft);border-radius:4px;overflow:hidden"><div style="width:${Math.min(100,x.pct)}%;height:100%;background:${pal[i%pal.length]}"></div></div></div>`).join("")}
function portfolioDeepHtml(sectors,countries,divScore,r){var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#F59E0B"];var dcol=divScore>=66?"var(--up)":divScore>=40?"var(--steel)":"var(--down)";var h='<div class="aibox">';h+='<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><div style="flex:1"><div style="font-size:12px;color:var(--faint)">Diversification score</div><div style="font-size:22px;font-weight:800;font-family:Inter;color:'+dcol+'">'+divScore+'<span style="font-size:13px;color:var(--faint)">/100</span></div></div><div style="flex:2"><div style="height:8px;background:var(--soft);border-radius:5px;overflow:hidden"><div style="width:'+divScore+'%;height:100%;background:'+dcol+'"></div></div><div style="font-size:11px;color:var(--faint);margin-top:4px">Higher means more diversified</div></div></div>';h+='<div style="font-size:12.5px;font-weight:800;margin:6px 0 8px">Industry weight</div>'+pfBars(sectors,pal);h+='<div style="font-size:12.5px;font-weight:800;margin:12px 0 8px">Country weight</div>'+pfBars(countries,pal);if(r&&!r.aiUnavailable){h+='<div style="border-top:1px solid var(--line);margin:12px 0 0;padding-top:12px"><div style="font-size:12.5px;font-weight:800;margin-bottom:6px">AI analysis'+(r._provider?' <span style="font-size:10px;color:var(--faint);font-weight:500">· '+String(r._provider).toUpperCase()+'</span>':'')+'</div><div style="font-size:13px;line-height:1.7"><b>Risk level:</b> '+esc(r.riskLevel||"—")+'<br/><b>Diversification:</b> '+esc(r.diversification||"—")+'<br/><b>Concentration:</b> '+esc(r.concentration||"—")+'</div>';if((r.rebalance||[]).length)h+='<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--steel);margin-bottom:4px">Rebalancing ideas</div><ul style="margin:0;padding-left:18px">'+r.rebalance.map(x=>'<li style="font-size:13px;line-height:1.6;margin-bottom:3px"><b>'+esc(x.action)+'</b> — '+esc(x.reason)+'</li>').join("")+'</ul></div>';if(r.overall)h+='<div style="font-size:13px;color:var(--sub);margin-top:8px">'+esc(r.overall)+'</div>';h+='</div>'}else{h+='<div style="font-size:12px;color:var(--faint);margin-top:10px">AI analysis is unavailable right now. Weights and diversification scores above are based on live data.</div>'}h+='<div style="font-size:11px;color:var(--faint);margin-top:10px">For reference only, based on general principles · Not personalized investment advice.</div></div>';return h}
window.aiPortfolioDiag=async()=>{const el=document.getElementById("pDiag");if(!el)return;const p=getList("portfolio");if(!p.length){el.innerHTML='<div class="aiwarn">Add holdings first.</div>';return}el.innerHTML='<div class="skel" style="height:120px"></div>';const rows=[];for(const h of p){let prof={};try{prof=cGet("prof_"+h.ticker)||await finApi("profile",{symbol:h.ticker});cSet("prof_"+h.ticker,prof)}catch(e){}const q=pQ[h.ticker];const val=(q?q.price:h.price)*h.qty;rows.push({ticker:h.ticker,val:val,sector:(prof&&prof.finnhubIndustry)||"Other",country:(prof&&prof.country)||"US"})}const total=rows.reduce((s,r)=>s+r.val,0)||1;const byKey=(key)=>{const m={};rows.forEach(r=>{m[r[key]]=(m[r[key]]||0)+r.val});return Object.entries(m).map(([k,v])=>({k:k,pct:v/total*100})).sort((a,b)=>b.pct-a.pct)};const sectors=byKey("sector"),countries=byKey("country");const hhi=rows.reduce((s,r)=>s+Math.pow(r.val/total,2),0);const divScore=Math.round((1-hhi)*100);const ctx={holdings:rows.map(r=>({ticker:r.ticker,weight:Math.round(r.val/total*100),sector:r.sector,country:r.country})),sectors:sectors.map(x=>({sector:x.k,pct:Math.round(x.pct)})),countries:countries.map(x=>({country:x.k,pct:Math.round(x.pct)})),diversificationScore:divScore};let r={aiUnavailable:true};try{r=await aiApi("portfolio_deep",ctx)}catch(e){}el.innerHTML=portfolioDeepHtml(sectors,countries,divScore,r)};

// ═══ 뷰: 계산기 ═══
window.calcExample=(k)=>{const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v};if(k==="r"){set("r_buy",180);set("r_sell",200);set("r_qty",10);calcReturn()}else if(k==="c"){set("c_p",1000);set("c_r",8);set("c_y",10);calcCompound()}else if(k==="d"){set("d_inv",10000);set("d_y",4);calcDiv()}};
function renderCalc(){
  document.getElementById("app").innerHTML=`<h1>Investment calculators</h1><p class="lede">Quickly calculate returns, compound growth, and dividends. New here? Try the example in each calculator <b>Load example</b>below.</p>
  <div class="card" style="margin-bottom:16px;padding:20px"><h2 style="margin-bottom:8px">Return calculator</h2><div class="calchint"><b>How to use</b> · Enter the purchase price, current price (or sale price), and share count to calculate profit/loss and return.<br/><b>Example</b> · Buy at $180, current price $200, 10 shares → <b style="color:var(--up)">+$200 (+11.1%)</b></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><input id="r_buy" placeholder="Purchase price" inputmode="decimal" style="flex:1;min-width:100px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="r_sell" placeholder="Current price / sale price" inputmode="decimal" style="flex:1;min-width:100px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="r_qty" placeholder="Shares" inputmode="decimal" style="width:90px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/></div>
    <div style="display:flex;gap:8px"><button class="btn-sm" onclick="calcReturn()">Calculate</button><button class="btn-g" onclick="calcExample('r')">Load example</button></div><div id="r_out" style="margin-top:12px"></div></div>
  <div class="card" style="margin-bottom:16px;padding:20px"><h2 style="margin-bottom:8px">Compound growth calculator</h2><div class="calchint"><b>How to use</b> · Enter your principal, expected annual return (%), and investment period (years) to calculate future value with compounding.<br/><b>Example</b> · $1,000 principal, 8% annual return, 10 years → <b>About $2,159</b> (2.16x your principal)</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><input id="c_p" placeholder="Principal ($)" inputmode="decimal" style="flex:1;min-width:90px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="c_r" placeholder="Annual return (%)" inputmode="decimal" style="flex:1;min-width:90px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="c_y" placeholder="Period (years)" inputmode="decimal" style="width:90px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/></div>
    <div style="display:flex;gap:8px"><button class="btn-sm" onclick="calcCompound()">Calculate</button><button class="btn-g" onclick="calcExample('c')">Load example</button></div><div id="c_out" style="margin-top:12px"></div></div>
  <div class="card" style="padding:20px"><h2 style="margin-bottom:8px">Dividend income calculator</h2><div class="calchint"><b>How to use</b> · Enter your investment amount and annual dividend yield (%) to calculate annual · quarterly · monthly dividends.<br/><b>Example</b> · $10,000 invested, 4% dividend yield → <b>$400/year</b> · $100/quarter · about $33/month</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><input id="d_inv" placeholder="Investment amount ($)" inputmode="decimal" style="flex:1;min-width:100px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="d_y" placeholder="Dividend yield (%)" inputmode="decimal" style="flex:1;min-width:100px;padding:10px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/></div>
    <div style="display:flex;gap:8px"><button class="btn-sm" onclick="calcDiv()">Calculate</button><button class="btn-g" onclick="calcExample('d')">Load example</button></div><div id="d_out" style="margin-top:12px"></div></div>`;
}
const outBox=(html)=>`<div style="background:var(--soft);border-radius:10px;padding:14px 16px;font-size:14px;line-height:1.7">${html}</div>`;
window.calcReturn=()=>{const b=parseFloat(document.getElementById("r_buy").value),s=parseFloat(document.getElementById("r_sell").value),q=parseFloat(document.getElementById("r_qty").value)||1;if(!b||!s)return;const pnl=(s-b)*q,pct=(s-b)/b*100;const col=pnl>=0?"var(--up)":"var(--down)";document.getElementById("r_out").innerHTML=outBox(`Profit/loss: <b style="color:${col};font-family:Inter">${pnl>=0?"+":""}$${fmt(pnl)}</b> · Return: <b style="color:${col};font-family:Inter">${pct>=0?"+":""}${fmt(pct)}%</b>`)};
window.calcCompound=()=>{const p=parseFloat(document.getElementById("c_p").value),r=parseFloat(document.getElementById("c_r").value),y=parseFloat(document.getElementById("c_y").value);if(!p||!r||!y)return;const fv=p*Math.pow(1+r/100,y);const gain=fv-p;document.getElementById("c_out").innerHTML=outBox(`After ${y} years: <b style="font-family:Inter">$${fmt(fv,0)}</b> · Gain: <b style="color:var(--up);font-family:Inter">+$${fmt(gain,0)}</b> (${fmt(fv/p,2)}x your principal)`)};
window.calcDiv=()=>{const inv=parseFloat(document.getElementById("d_inv").value),y=parseFloat(document.getElementById("d_y").value);if(!inv||!y)return;const annual=inv*y/100;document.getElementById("d_out").innerHTML=outBox(`Annual dividends: <b style="font-family:Inter">$${fmt(annual)}</b> · Monthly average: <b style="font-family:Inter">$${fmt(annual/12)}</b> · Quarterly: <b style="font-family:Inter">$${fmt(annual/4)}</b>`)};

// 내비 실측 → sticky 헤더 위치 보정
function setNavH(){try{const n=document.querySelector("nav");if(n)document.documentElement.style.setProperty("--navh",n.offsetHeight+"px")}catch{}}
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
  }catch(e){}
}
document.addEventListener("visibilitychange",resumeLive);
try{window.addEventListener("focus",resumeLive);window.addEventListener("pageshow",resumeLive);}catch(e){}

// ═══ AI 뉴스 센터 ═══
function newsSentBadge(sen){const m=({positive:["Bullish","#16A34A","▲"],negative:["Bearish","#DC2626","▼"],neutral:["Neutral","#B45309","•"]})[sen]||["Neutral","#B45309","•"];return `<span class="pill" style="font-size:10px;font-weight:700;background:color-mix(in srgb,${m[1]} 15%,transparent);color:${m[1]}">${m[2]} ${m[0]}</span>`}
function newsImpactBadge(imp){const m=({high:["High impact","#7C3AED"],medium:["Medium impact","#2563EB"],low:["Low impact","#64748B"]})[imp];if(!m)return "";return `<span class="pill" style="font-size:10px;font-weight:700;background:color-mix(in srgb,${m[1]} 14%,transparent);color:${m[1]}">${m[0]}</span>`}
function newsSentBanner(){const sN=window._newsSent;if(!sN)return "";const col=sN.sentiment==="positive"?"#16A34A":sN.sentiment==="negative"?"#DC2626":"#B45309";const kw=(sN.keywords||[]).slice(0,6).map(k=>`<span class="pill" style="font-size:10.5px;background:var(--soft);color:var(--sub);border:1px solid var(--line)">#${esc(k)}</span>`).join(" ");return `<div class="card" style="margin-bottom:14px;border-left:4px solid ${col}"><div style="padding:14px 18px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px"><span style="font-size:12px;font-weight:800;color:var(--steel)">AI sentiment analysis</span>${newsSentBadge(sN.sentiment)}${sN.score!=null?`<span style="font-size:11px;color:var(--faint)">Score ${sN.score>0?"+":""}${sN.score}</span>`:""}${sN.provider?`<span style="font-size:10px;color:var(--faint)">· ${String(sN.provider).toUpperCase()}</span>`:""}</div><div style="font-size:13px;line-height:1.6">${esc(sN.overall||"")}</div>${kw?`<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${kw}</div>`:""}<div style="font-size:10px;color:var(--faint);margin-top:6px">For reference only · Not investment advice</div></div></div>`}
function newsAiArea(it,idx){
  if(it._ai==="loading")return '<div class="skel" style="height:30px"></div>';
  if(it._ai&&it._ai.summary)return `<div style="font-size:12.5px;line-height:1.6;color:var(--sub);border-left:3px solid var(--steel);padding-left:10px">${esc(it._ai.summary)}</div>`;
  if(it._ai&&it._ai.err)return '<div style="font-size:11.5px;color:var(--faint)">AI summary is unavailable.</div>';
  return `<button class="btn-g" onclick="event.stopPropagation();aiNews(${idx})">AI summary · analysis</button>`;
}
function newsCard(it,idx,big){
  const rel=(it.related||[]).map(t=>`<button class="tkchip" onclick="event.stopPropagation();loadStock('${esc(t)}')">${esc(t)}</button>`).join(" ");
  const meta=`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--faint);margin-top:7px"><span class="pill" style="font-size:10px;background:color-mix(in srgb,var(--steel) 12%,transparent);color:var(--steel)">${esc(it.category)}</span>${(it._sent||it.sentiment)?newsSentBadge(it._sent||it.sentiment):""}${it._impact?newsImpactBadge(it._impact):""}<span style="font-weight:600;color:var(--sub)">${esc(it.source||"")}</span><span>·</span><span>${relTime(it.datetime)}</span></div>`;
  const thumb=it.image?`<img src="${esc(it.image)}" alt="" loading="lazy" decoding="async" onerror="this.style.display='none'" class="${big?"nthumb-big":"nthumb"}"/>`:"";
  const titleHtml=(state.newsKo&&it._ko)?`<div style="font-size:${big?"16.5px":"14.5px"};font-weight:700;line-height:1.4">${esc(it._ko)}</div><div style="font-size:11.5px;color:var(--faint);margin-top:3px;line-height:1.4" class="clamp3">${esc(it.title)}</div>`:`<div style="font-size:${big?"17px":"14.5px"};font-weight:700;line-height:1.4" class="${big?"":"clamp3"}">${esc(it.title)}</div>`;
  const inner=`${big&&thumb?thumb:""}${titleHtml}${meta}`;
  const bodyHtml=big?inner:`<div class="nrow"><div style="flex:1;min-width:0">${inner}</div>${thumb}</div>`;
  const foot=`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px;flex-wrap:wrap"><div style="display:flex;gap:6px;flex-wrap:wrap;min-width:0">${rel}</div><div style="display:flex;align-items:center;gap:12px;white-space:nowrap"><span style="font-size:11px;font-weight:800;color:var(--steel)">AI recap</span><a href="${esc(it.url)}" target="_blank" rel="noreferrer" onclick="event.stopPropagation()" style="font-size:11px;color:var(--faint)">Original →</a></div></div>`;
  return `<div class="card ncard${big?" ncard-top":""}" role="link" tabindex="0" onkeydown="if(event.key==='Enter')openNewsReader(${idx})" onclick="openNewsReader(${idx})"><div class="ncard-in">${big?'<div style="font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--steel);margin-bottom:6px">TOP NEWS</div>':""}${bodyHtml}${foot}</div></div>`;
}
window.openNewsReader=async function(idx){
  const it=(window._news||[])[idx];if(!it)return;window._readerIdx=idx;try{trackEvent("news_read",{source:it.source||"",cat:it.category||""})}catch(e){}
  let ov=document.getElementById("newsReader");
  if(!ov){ov=document.createElement("div");ov.id="newsReader";ov.className="nrov";ov.addEventListener("click",e=>{if(e.target===ov)closeNewsReader()});document.body.appendChild(ov);
    if(!window._nrKey){window._nrKey=1;document.addEventListener("keydown",e=>{if(e.key==="Escape")closeNewsReader()})}}
  const koT=it._ko||"";
  ov.innerHTML='<div class="nrcard"><button class="nrx" onclick="closeNewsReader()" aria-label="Close">✕</button>'+
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--faint);margin-bottom:8px;padding-right:28px"><span class="pill" style="font-size:10px;background:color-mix(in srgb,var(--steel) 12%,transparent);color:var(--steel)">'+esc(it.category||"News")+'</span>'+((it._sent||it.sentiment)?newsSentBadge(it._sent||it.sentiment):"")+'<span style="font-weight:600;color:var(--sub)">'+esc(it.source||"")+'</span><span>·</span><span>'+relTime(it.datetime)+'</span></div>'+
    '<h2 style="font-size:18px;line-height:1.4;margin:0 0 4px">'+esc(koT||it.title)+'</h2>'+
    (koT?'<div style="font-size:12px;color:var(--faint);line-height:1.45;margin-bottom:10px">'+esc(it.title)+'</div>':'<div style="height:6px"></div>')+
    ((it.related&&it.related.length)?'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">'+it.related.map(t=>'<button class="tk" style="font-size:11px" onclick="closeNewsReader();loadStock(\''+esc(t)+'\')">'+esc(t)+' Analysis →</button>').join("")+'</div>':'')+
    '<div style="font-size:12px;font-weight:800;color:var(--steel);margin:6px 0 6px">AI recap</div>'+
    '<div id="nrBody" style="font-size:13.5px;line-height:1.75;color:var(--ink)"><div class="skel" style="height:36px;margin-bottom:8px"></div><div class="skel" style="height:36px"></div></div>'+
    '<div style="font-size:10.5px;color:var(--faint);margin-top:10px;line-height:1.5">AI provides a reference explanation of the background and significance based on the headline (not the full article). Check the original source for accurate information.</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px"><a href="'+esc(it.url)+'" target="_blank" rel="noreferrer" class="btn" style="flex:1;text-align:center;text-decoration:none;padding:12px">View original →</a><button class="btn-g" style="padding:12px 14px" onclick="shareNews('+idx+')" aria-label="Share">Share</button><button class="btn-g" style="padding:12px 16px" onclick="closeNewsReader()">Close</button></div></div>';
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
  const url=location.origin+"/en/#news";
  const txt=title+(it.source?(" · "+it.source):"")+" — ASTRO IRON World News";
  try{if(navigator.share){await navigator.share({title:"ASTRO IRON News",text:txt,url});try{trackEvent("news_share",{source:it.source||""})}catch(_){}return}}catch(e){if(e&&e.name==="AbortError")return}
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt+" "+url);toast("Link copied");try{trackEvent("news_share",{source:it.source||""})}catch(_){}return}}catch(e){}
  toast(url);
};
function paintReaderBody(r){const el=document.getElementById("nrBody");if(!el)return;
  if(r.err){el.innerHTML='<div style="color:var(--faint);font-size:12.5px">AI recap is unavailable right now. Check the original article below.</div>';return}
  let h='';
  if(r.summary)h+='<div>'+esc(r.summary)+'</div>';
  if(r.points&&r.points.length)h+='<ul style="margin:10px 0 0;padding-left:18px">'+r.points.map(p=>'<li style="margin-bottom:5px">'+esc(p)+'</li>').join("")+'</ul>';
  if(r.impact)h+='<div style="margin-top:12px;padding:10px 12px;background:var(--soft);border-radius:10px;font-size:12.5px;line-height:1.6"><b style="color:var(--steel)">Market perspective</b> · '+esc(r.impact)+'</div>';
  el.innerHTML=h||'<div style="color:var(--faint)">No summary available.</div>';
}
window.closeNewsReader=function(){const ov=document.getElementById("newsReader");if(ov)ov.classList.remove("show");try{document.body.style.overflow=""}catch(e){}};
const NEWS_COUNTRIES=[["","🌐 US stock markets (all)"],["US","🇺🇸 US"],["KR","🇰🇷 South Korea"],["JP","🇯🇵 Japan"],["CN","🇨🇳 China"],["GB","🇬🇧 UK"],["DE","🇩🇪 Germany"],["FR","🇫🇷 France"],["IN","🇮🇳 India"],["TW","🇹🇼 Taiwan"],["CA","🇨🇦 Canada"],["AU","🇦🇺 Australia"],["BR","🇧🇷 Brazil"],["MX","🇲🇽 Mexico"],["IT","🇮🇹 Italy"],["ES","🇪🇸 Spain"],["NL","🇳🇱 Netherlands"],["SE","🇸🇪 Sweden"],["CH","🇨🇭 Switzerland"],["PL","🇵🇱 Poland"],["RU","🇷🇺 Russia"],["TR","🇹🇷 Türkiye"],["SA","🇸🇦 Saudi Arabia"],["AE","🇦🇪 UAE"],["ZA","🇿🇦 South Africa"],["HK","🇭🇰 Hong Kong"],["SG","🇸🇬 Singapore"],["VN","🇻🇳 Vietnam"],["ID","🇮🇩 Indonesia"],["TH","🇹🇭 Thailand"],["MY","🇲🇾 Malaysia"],["PH","🇵🇭 Philippines"]];
// 세계 지도용 좌표(위도,경도) + 국기 — 등거리 투영 x%=(lon+180)/360, y%=(90-lat)/180
const WORLD_GEO=[
 ["US","United States","🇺🇸",38,-97],["CA","Canada","🇨🇦",56,-106],["MX","Mexico","🇲🇽",23,-102],["BR","Brazil","🇧🇷",-10,-52],
 ["GB","United Kingdom","🇬🇧",54,-2],["FR","France","🇫🇷",47,2],["ES","Spain","🇪🇸",40,-4],["DE","Germany","🇩🇪",51,10],
 ["NL","Netherlands","🇳🇱",52,5.5],["CH","Switzerland","🇨🇭",46.8,8.2],["IT","Italy","🇮🇹",42,13],["SE","Sweden","🇸🇪",62,15],
 ["PL","Poland","🇵🇱",52,19],["TR","Türkiye","🇹🇷",39,35],["RU","Russia","🇷🇺",61,90],["SA","Saudi Arabia","🇸🇦",24,45],
 ["AE","UAE","🇦🇪",24,54],["ZA","South Africa","🇿🇦",-29,24],["IN","India","🇮🇳",22,79],["CN","China","🇨🇳",35,105],
 ["HK","Hong Kong","🇭🇰",22.3,114],["TW","Taiwan","🇹🇼",23.7,121],["KR","South Korea","🇰🇷",36.5,128],["JP","Japan","🇯🇵",36,138],
 ["SG","Singapore","🇸🇬",1.3,103.8],["MY","Malaysia","🇲🇾",4,102],["TH","Thailand","🇹🇭",15,101],["VN","Vietnam","🇻🇳",16,108],
 ["PH","Philippines","🇵🇭",13,122],["ID","Indonesia","🇮🇩",-2,118],["AU","Australia","🇦🇺",-25,134]
];
function renderMap(){
  document.getElementById("app").innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><h1 style="margin:0">Global News Map</h1><span class="live"><span class="live-dot"></span>LIVE</span></div>
  <p class="lede" style="margin-bottom:12px">On the map, <b style="color:var(--steel)">a glowing country</b> takes you to its news for today. Zoom and pan with the scroll wheel or touch.</p>
  <div class="worldwrap" id="worldMapBox">
    <div class="whud"><button aria-label="Zoom in" onclick="wZoom(1.6,null,null,true)">＋</button><button aria-label="Zoom out" onclick="wZoom(0.625,null,null,true)">－</button><button aria-label="Reset view" onclick="wReset()" style="font-size:15px">⟳</button><button aria-label="Share map" title="Share map" onclick="shareMap()">🔗</button></div>
    <div class="wpreset" id="wpreset"><button class="on" onclick="wPreset('All',this)">🌐 All</button><button onclick="wPreset('North America',this)">North America</button><button onclick="wPreset('Europe',this)">Europe</button><button onclick="wPreset('Asia',this)">Asia</button><button onclick="wPreset('Australia',this)">Australia</button></div>
    <div class="wlabel" id="wlabel"></div>
    <div class="whint"><span style="color:#57b6ff">●</span> Glowing countries = news available · Explore by dragging, scrolling, double-clicking, or pinching</div>
    <div id="wmapLoading" style="padding:70px 20px;text-align:center;color:rgba(200,220,255,.6);font-size:13px">🛰️ Loading world map…</div>
  </div>
  <div id="worldBrief" style="margin-top:16px"></div>`;
  ensureWorldMap();
}
function ensureWorldMap(){
  if(window.WORLD_PATHS){paintWorldMap();try{loadWorldBrief()}catch(e){}return}
  if(window._wmLoading)return;
  window._wmLoading=true;
  const s=document.createElement("script");s.src="/worldmap.js";s.async=true;
  s.onload=()=>{window._wmLoading=false;if(state.view==="map"){paintWorldMap();try{loadWorldBrief()}catch(e){}}};
  s.onerror=()=>{window._wmLoading=false;const b=document.getElementById("wmapLoading");if(b)b.innerHTML='Could not load the map. Please try again shortly.'};
  document.body.appendChild(s);
}
function pathCentroid(d){let xs=0,ys=0,n=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const re=/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;let m;while((m=re.exec(d))){const x=+m[1],y=+m[2];xs+=x;ys+=y;n++;if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}if(!n)return null;return {cx:xs/n,cy:ys/n,x0,y0,x1,y1,area:(x1-x0)*(y1-y0)}}
function paintWorldMap(){
  const box=document.getElementById("worldMapBox");if(!box||!window.WORLD_PATHS)return;
  const VB=window.WORLD_VB||[0,0,1000,500];const W=VB[2],H=VB[3];window._MW=W;window._MH=H;
  const supSet=new Set(),ko={};WORLD_GEO.forEach(g=>{supSet.add(g[0]);ko[g[0]]=g[1]});
  const PULSE=new Set(["US","KR","JP","CN","GB","IN","DE","BR"]);
  const cent={};window._wcent=cent;
  let labels="",labels2="",pulses="";
  const paths=window.WORLD_PATHS.map(c=>{
    const a2=c.a2,ok=a2&&supSet.has(a2),nm=ok?ko[a2]:(c.n||"");
    const ce=pathCentroid(c.d);
    if(ce&&a2)cent[a2]={cx:(c.cx!=null?c.cx:ce.cx),cy:(c.cy!=null?c.cy:ce.cy),x0:ce.x0,y0:ce.y0,x1:ce.x1,y1:ce.y1};
    const lx=cent[a2]&&cent[a2].cx,ly=cent[a2]&&cent[a2].cy;
    if(ok){
      if(lx!=null)labels+='<text class="wlbl" x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle">'+esc(nm)+'</text>';
      if(lx!=null&&PULSE.has(a2))pulses+='<circle class="wdot" cx="'+lx.toFixed(1)+'" cy="'+ly.toFixed(1)+'" r="1.7"/><circle class="wpulse" cx="'+lx.toFixed(1)+'" cy="'+ly.toFixed(1)+'" r="6" style="animation-delay:'+(Math.random()*2).toFixed(2)+'s"/>';
      return '<path d="'+c.d+'" class="wc'+(state.newsCountry===a2?' on':'')+'" tabindex="0" role="button" data-c="'+a2+'" data-nm="'+esc(nm)+'" aria-label="'+esc(nm)+' News" onkeydown="if(event.key===\'Enter\')openCountry(\''+a2+'\')"></path>';
    }
    if(lx!=null&&ce&&ce.area>18)labels2+='<text class="wlbl2" x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle">'+esc(nm)+'</text>';
    return '<path d="'+c.d+'" class="wland" data-nm="'+esc(nm)+'"/>';
  }).join("");
  const svg='<svg id="wsvg" viewBox="'+VB.join(" ")+'" role="img" aria-label="World map"><defs><filter id="wglow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="2.5" flood-color="#5ab0ff" flood-opacity="0.85"/></filter></defs><g id="wg">'+paths+'<g id="wpulses">'+pulses+'</g><g id="wlabels2" font-size="6">'+labels2+'</g><g id="wlabels" font-size="9">'+labels+'</g></g></svg>';
  const ld=document.getElementById("wmapLoading");if(ld)ld.remove();
  const old=document.getElementById("wsvg");if(old)old.remove();
  box.insertAdjacentHTML("afterbegin",svg);
  _map={s:1,x:0,y:0};wApply();bindMapGestures();
  try{loadWorldHeat()}catch(e){}
}
let _map={s:1,x:0,y:0};
function wApply(){const g=document.getElementById("wg");if(g)g.setAttribute("transform","translate("+_map.x.toFixed(1)+","+_map.y.toFixed(1)+") scale("+_map.s.toFixed(3)+")");const lg=document.getElementById("wlabels");if(lg)lg.setAttribute("font-size",(9/_map.s).toFixed(2));const lg2=document.getElementById("wlabels2");if(lg2)lg2.setAttribute("font-size",(7/_map.s).toFixed(2));const svg=document.getElementById("wsvg");if(svg)svg.classList.toggle("wsvg-zoomed",_map.s>=2.2)}
function wClamp(){_map.s=Math.max(1,Math.min(12,_map.s));const W=window._MW||1000,H=window._MH||500;_map.x=Math.max(W-W*_map.s,Math.min(0,_map.x));_map.y=Math.max(H-H*_map.s,Math.min(0,_map.y))}
function curCenter(){const W=window._MW||1000,H=window._MH||500;return [(W/2-_map.x)/_map.s,(H/2-_map.y)/_map.s]}
// 자연스러운 줌: 배율은 로그-스케일, 중심점은 easeInOutCubic 보간 (구글어스식 flyTo)
function wFlyTo(ts,cx,cy){
  const W=window._MW||1000,H=window._MH||500;
  ts=Math.max(1,Math.min(12,ts));
  const setAt=(s,ccx,ccy)=>{_map.s=s;_map.x=W/2-ccx*s;_map.y=H/2-ccy*s;wClamp()};
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches){setAt(ts,cx,cy);wApply();return}
  const s0=_map.s,c0=curCenter(),ls0=Math.log(s0),ls1=Math.log(ts),t0=(window.performance&&performance.now())||Date.now(),dur=560;
  if(window._wraf)cancelAnimationFrame(window._wraf);
  function step(){
    const t1=(window.performance&&performance.now())||Date.now();let p=Math.min(1,(t1-t0)/dur);
    const e=p<0.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
    setAt(Math.exp(ls0+(ls1-ls0)*e),c0[0]+(cx-c0[0])*e,c0[1]+(cy-c0[1])*e);wApply();
    if(p<1)window._wraf=requestAnimationFrame(step);else window._wraf=0;
  }
  window._wraf=requestAnimationFrame(step);
}
window.wZoom=function(f,cx,cy,anim){const W=window._MW||1000,H=window._MH||500;const ns=Math.max(1,Math.min(12,_map.s*f));
  if(!anim){const fx=(cx==null?W/2:cx),fy=(cy==null?H/2:cy),k=ns/_map.s;_map.x=fx-(fx-_map.x)*k;_map.y=fy-(fy-_map.y)*k;_map.s=ns;wClamp();wApply();return}
  const c=curCenter();let tcx,tcy;
  if(cx==null){tcx=c[0];tcy=c[1]}else{tcx=cx*0.6+c[0]*0.4;tcy=cy*0.6+c[1]*0.4}
  wFlyTo(ns,tcx,tcy);
};
window.wReset=function(){const W=window._MW||1000,H=window._MH||500;wFlyTo(1,W/2,H/2);const pr=document.getElementById("wpreset");if(pr)pr.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",i===0))};
const WCONT={"North America":["US","CA","MX"],"Europe":["GB","FR","DE","ES","IT","NL","CH","SE","PL","TR"],"Asia":["CN","JP","KR","IN","HK","TW","SG","TH","VN","PH","ID","MY"],"Australia":["AU"]};
window.wPreset=function(region,btn){
  const pr=document.getElementById("wpreset");if(pr&&btn)pr.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b===btn));
  const W=window._MW||1000,H=window._MH||500;
  if(region==="All"||!WCONT[region]){wFlyTo(1,W/2,H/2);return}
  const cs=window._wcent||{};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,any=false;
  WCONT[region].forEach(a=>{const c=cs[a];if(c){any=true;x0=Math.min(x0,c.x0);y0=Math.min(y0,c.y0);x1=Math.max(x1,c.x1);y1=Math.max(y1,c.y1)}});
  if(!any){wFlyTo(1,W/2,H/2);return}
  const px=(x1-x0)*0.16+10,py=(y1-y0)*0.16+10;x0-=px;y0-=py;x1+=px;y1+=py;
  const bw=Math.max(1,x1-x0),bh=Math.max(1,y1-y0);let s=Math.max(1,Math.min(12,Math.min(W/bw,H/bh)));
  wFlyTo(s,(x0+x1)/2,(y0+y1)/2);
};
function bindMapGestures(){
  const svg=document.getElementById("wsvg");if(!svg)return;
  const toVB=(cxp,cyp)=>{const r=svg.getBoundingClientRect();return [(cxp-r.left)/(r.width||1)*(window._MW||1000),(cyp-r.top)/(r.height||1)*(window._MH||500)]};
  svg.addEventListener("wheel",e=>{e.preventDefault();const p=toVB(e.clientX,e.clientY);wZoom(e.deltaY<0?1.2:1/1.2,p[0],p[1])},{passive:false});
  svg.addEventListener("dblclick",e=>{e.preventDefault();const p=toVB(e.clientX,e.clientY);wZoom(2,p[0],p[1],true)});
  let drag=false,lx=0,ly=0;window._wmMoved=false;
  function move(e){if(!drag)return;const dx=e.clientX-lx,dy=e.clientY-ly;if(Math.abs(dx)+Math.abs(dy)>4)window._wmMoved=true;const r=svg.getBoundingClientRect();_map.x+=dx/(r.width||1)*(window._MW||1000);_map.y+=dy/(r.height||1)*(window._MH||500);lx=e.clientX;ly=e.clientY;wClamp();wApply()}
  function up(){if(!drag)return;drag=false;svg.classList.remove("grab");window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);setTimeout(()=>{window._wmMoved=false},70)}
  svg.addEventListener("pointerdown",e=>{if(e.button&&e.button!==0)return;drag=true;window._wmMoved=false;lx=e.clientX;ly=e.clientY;svg.classList.add("grab");window.addEventListener("pointermove",move);window.addEventListener("pointerup",up)});
  // 위임 클릭(setPointerCapture 미사용 → 클릭 정상 전달)
  svg.addEventListener("click",e=>{if(window._wmMoved)return;const t=e.target&&e.target.closest&&e.target.closest(".wc");if(t){const c=t.getAttribute("data-c");if(c)openCountry(c)}});
  // 호버 HUD: 모든 나라 이름 표시(지원국은 클릭 가능)
  const lab=document.getElementById("wlabel"),g=document.getElementById("wg");
  if(g&&lab){g.addEventListener("pointerover",e=>{const t=e.target;const nm=t&&t.getAttribute&&t.getAttribute("data-nm");if(nm){const ok=t.classList&&t.classList.contains("wc");lab.textContent=nm+(ok?"  ›":"");lab.classList.toggle("wlabel-on",!!ok);lab.classList.add("show")}});g.addEventListener("pointerout",()=>lab.classList.remove("show"))}
  let pd=0;
  svg.addEventListener("touchstart",e=>{if(e.touches.length===2)pd=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)},{passive:true});
  svg.addEventListener("touchmove",e=>{if(e.touches.length===2){e.preventDefault();const nd=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pd){const mx=(e.touches[0].clientX+e.touches[1].clientX)/2,my=(e.touches[0].clientY+e.touches[1].clientY)/2,p=toVB(mx,my);wZoom(nd/pd,p[0],p[1])}pd=nd;window._wmMoved=true}},{passive:false});
}
window.openCountry=function(code){try{trackEvent("map_country",{country:code})}catch(e){}state.view="news";state.newsWatch=false;state.newsCountry=code;state.newsCat="All";state.newsShow=12;window._news=null;window._newsSent=null;render();loadNews(true);try{window.scrollTo({top:0,behavior:"smooth"})}catch(e){}};
window.shareMap=async function(){
  const url=location.origin+"/en/#map";
  const txt="Global News Map — Select a country to see its news for today in Korean. US stocks and the global economy at a glance, free. ASTRO IRON";
  try{if(navigator.share){await navigator.share({title:"ASTRO IRON Global News Map",text:txt,url});try{trackEvent("map_share",{})}catch(_){}return}}catch(e){if(e&&e.name==="AbortError")return}
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt+" "+url);toast("Link copied · Paste it to share");try{trackEvent("map_share",{})}catch(_){}return}}catch(e){}
  toast(url);
};
async function loadWorldHeat(){
  try{
    let d=cGet("worldheat");
    if(!d){d=await finApi("worldheat");if(d&&d.counts)cSet("worldheat",d)}
    if(d&&d.counts)applyHeat(d.counts);
  }catch(e){}
}
function applyHeat(counts){
  const svg=document.getElementById("wsvg");if(!svg||!counts)return;
  let max=0;for(const k in counts){if(counts[k]>max)max=counts[k]}
  if(max<=0)return;
  svg.querySelectorAll(".wc").forEach(p=>{
    p.classList.remove("wh1","wh2","wh3","wh4","wh5");
    const c=p.getAttribute("data-c"),n=(counts[c]!=null?counts[c]:0),r=n/max;
    const b=r<=0?0:r<0.2?1:r<0.4?2:r<0.6?3:r<0.8?4:5;
    if(b>0&&!p.classList.contains("on"))p.classList.add("wh"+b);
    const nm=p.getAttribute("data-nm")||c;p.setAttribute("aria-label",nm+" News"+(counts[c]!=null?(" About "+n+" items"):""));
  });
  const box=document.getElementById("worldMapBox");
  if(box&&!document.getElementById("wheatlgd")){const l=document.createElement("div");l.id="wheatlgd";l.className="wheatlgd";l.innerHTML='Fewer news stories <i></i> More';box.appendChild(l)}
}
function worldBriefCard(code,ko,flag,items){
  if(!items||!items.length)return '';
  const rows=items.slice(0,3).map(it=>'<a href="'+esc(it.url)+'" target="_blank" rel="noreferrer" class="newslink" style="display:block;font-size:12.5px;line-height:1.5;padding:5px 0;border-top:1px solid var(--line)">'+esc((state.newsKo&&it._ko)?it._ko:it.title)+' <span style="color:var(--faint);font-size:10.5px">· '+esc(it.source||"")+'</span></a>').join("");
  return '<div class="card" style="margin-bottom:10px"><div style="padding:12px 16px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><div style="font-weight:800;font-size:13.5px">'+flag+' '+esc(ko)+'</div><button class="btn-g" style="font-size:11px" onclick="openCountry(\''+code+'\')">All →</button></div>'+rows+'</div></div>';
}
async function loadWorldBrief(){
  const box=document.getElementById("worldBrief");if(!box)return;
  const codes=[["US","United States","🇺🇸"],["KR","South Korea","🇰🇷"],["JP","Japan","🇯🇵"],["CN","China","🇨🇳"],["GB","United Kingdom","🇬🇧"],["IN","India","🇮🇳"]];
  box.innerHTML='<div style="font-size:13px;font-weight:800;margin-bottom:8px">Today’s Global Briefing</div>'+Array(3).fill('<div class="skel" style="height:52px;margin-bottom:10px"></div>').join("");
  const results=await Promise.all(codes.map(async c=>{try{const ck="world_"+c[0];let d=cGet(ck);if(!d){d=await finApi("worldnews",{country:c[0]});cSet(ck,d)}return {c,items:(d.news||[]).slice(0,3)}}catch(e){return {c,items:[]}}}));
  const all=results.flatMap(r=>r.items);
  if(state.newsKo){try{await translateTitles(all)}catch(e){}}
  const cur=document.getElementById("worldBrief");if(!cur)return;
  cur.innerHTML='<div style="font-size:13px;font-weight:800;margin-bottom:8px">Today’s Global Briefing'+(state.newsKo?' <span style="font-size:10px;color:var(--faint);font-weight:500">· Korean</span>':'')+'</div>'+results.map(r=>worldBriefCard(r.c[0],r.c[1],r.c[2],r.items)).join("");
}

function newsCountryOpts(){var cur=state.newsCountry||"";return NEWS_COUNTRIES.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===cur?" selected":"")+'>'+o[1]+'</option>'}).join("")}
function renderNews(){
  const world=!!state.newsCountry;const watch=!!state.newsWatch;
  let cats;
  if(watch){var _tk=[];(window._news||[]).forEach(function(x){if(x.category&&_tk.indexOf(x.category)<0)_tk.push(x.category)});cats=["All"].concat(_tk);}
  else if(world)cats=["All","Economy","Politics"];
  else cats=["All","Global","Market","Economy","Earnings","Technology","AI","Crypto"];
  const all=window._news||null;const cat=state.newsCat||"All";const show=state.newsShow||12;
  const filtered=all?(cat==="All"?all:all.filter(x=>x.category===cat)):null;
  let body;
  if(all===null)body=Array(5).fill('<div class="card" style="margin-bottom:12px"><div style="padding:16px 18px"><div class="skel" style="height:20px;width:80%;margin-bottom:10px"></div><div class="skel" style="height:14px;width:40%"></div></div></div>').join("");
  else if(!filtered.length)body=(watch&&!getList("watchlist").length)?'<div class="empty"><div style="font-size:34px">⭐</div><div style="margin-top:8px;font-size:14px;line-height:1.6">Add stocks to your watchlist to see<br>related news here.<br><span style="font-size:12px">Top <b>My Stocks</b> Add stocks from the menu.</span></div></div>':'<div class="empty">No news to display.</div>';
  else{const idxOf=it=>all.indexOf(it);const list=filtered.slice(0,show);
    const parts=[];
    if(cat==="All"&&list.length){parts.push(newsCard(list[0],idxOf(list[0]),true));list.slice(1).forEach(it=>parts.push(newsCard(it,idxOf(it),false)))}
    else list.forEach(it=>parts.push(newsCard(it,idxOf(it),false)));
    if(filtered.length>show)parts.push(`<button class="morebtn" onclick="newsMore()">Show more (+${Math.min(12,filtered.length-show)})</button>`);
    if(!isPro())parts.push(coupangBanner());
    body=parts.join("");
  }
  document.getElementById("app").innerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><h1 style="margin:0">News</h1><span class="live"><span class="live-dot"></span>LIVE</span></div>
  <p class="lede" style="margin-bottom:12px">${watch?"News about your watchlist only. Titles, sources, and original links are shown.":world?"Live political and economic news from the selected country. Titles, sources, and original links are shown.":"US market headlines and global news. Titles, sources, and original links are shown; AI generates summaries and sentiment analysis."}</p>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
    <select class="sel" aria-label="Select a country" onchange="setNewsCountry(this.value)">${newsCountryOpts()}</select>
    <div style="display:flex;gap:6px"><button class="chip ${watch?"on":""}" style="white-space:nowrap" onclick="setNewsWatch(${watch?"false":"true"})">Watchlist</button><button class="chip" style="white-space:nowrap" onclick="aiNewsSentiment()">Sentiment Analysis</button><button class="chip ${state.newsKo?"on":""}" style="white-space:nowrap" onclick="toggleNewsKo()">${state.newsKo?"🇰🇷 Korean ✓":"🇬🇧 Original (English)"}</button></div>
  </div>
  <div class="chiprow">${cats.map(c=>`<button class="chip ${cat===c?"on":""}" onclick="setNewsCat('${c}')">${c}</button>`).join("")}</div>
  ${newsSentBanner()}${body}`;
}
window.setNewsCat=(c)=>{state.newsCat=c;state.newsShow=12;renderNews();autoTransNews()};
window.setNewsCountry=(v)=>{state.newsCountry=v;state.newsWatch=false;state.worldMap=false;state.newsCat="All";state.newsShow=12;window._news=null;window._newsSent=null;renderNews();loadNews(true)};
window.setNewsWatch=(on)=>{state.newsWatch=(on===true||on==="true");if(state.newsWatch){state.newsCountry="";state.worldMap=false}state.newsCat="All";state.newsShow=12;window._news=null;window._newsSent=null;renderNews();loadNews(true)};
function koBusyBar(on){var el=document.getElementById("koBar");if(on){if(!document.getElementById("koSpinCss")){var ks=document.createElement("style");ks.id="koSpinCss";ks.textContent="@keyframes spin{to{transform:rotate(360deg)}}";document.head.appendChild(ks);}if(!el){el=document.createElement("div");el.id="koBar";el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:76px;z-index:99999;background:#141821;color:#fff;border:1px solid #2a3040;border-radius:999px;padding:9px 18px;font-size:13px;font-weight:800;box-shadow:0 8px 28px rgba(0,0,0,.45);display:flex;align-items:center;gap:8px";document.body.appendChild(el);}el.innerHTML='<span style="width:12px;height:12px;border:2px solid #7cc;border-right-color:transparent;border-radius:50%;display:inline-block;animation:spin .7s linear infinite"></span>🇰🇷 Translating into Korean…';el.style.display="flex";}else if(el){el.style.display="none";}}
async function translateTitles(items){
  const list=(items||[]).filter(x=>x&&x.title&&!x._ko);
  if(!list.length)return false;
  try{const r=await aiApi("translate_news",{titles:list.map(x=>x.title)});
    if(r&&r.items&&r.items.length){list.forEach((x,i)=>{if(r.items[i])x._ko=r.items[i]});return true}}catch(e){}
  return false;
}
async function autoTransNews(withToast,_retry){
  if(!state.newsKo||window._koBusy)return;
  const all=window._news||[];if(!all.length){if(withToast)toast("Loading news");return}
  const cat=state.newsCat||"All";const show=state.newsShow||12;
  const list=(cat==="All"?all:all.filter(x=>x.category===cat)).slice(0,show);
  if(!list.some(x=>x&&x.title&&!x._ko)){if(withToast)toast("Already translated");return}
  koBusyBar(true);
  window._koBusy=true;let changed=false;
  try{changed=await translateTitles(list)}finally{window._koBusy=false}
  if(changed&&state.view==="news")renderNews();
  if(!changed&&!_retry){setTimeout(()=>autoTransNews(withToast,true),1200);return}
  koBusyBar(false);
  if(withToast)toast(changed?"Translation complete ✓":"Translation is taking a little longer. Please try again");
}
async function autoTransStock(withToast,_retry){
  if(!state.newsKo||window._koBusyS)return;
  const d=state.data;if(!d||!d.news||!d.news.length){if(withToast)toast("Loading news");return}
  if(!d.news.some(x=>x&&x.title&&!x._ko)){if(withToast)toast("Already translated");return}
  koBusyBar(true);
  window._koBusyS=true;let changed=false;
  try{changed=await translateTitles(d.news.slice(0,20))}finally{window._koBusyS=false}
  if(changed&&state.view==="stock"&&state.tab==="news")render();
  if(!changed&&!_retry){setTimeout(()=>autoTransStock(withToast,true),1200);return}
  koBusyBar(false);
  if(withToast)toast(changed?"Translation complete ✓":"Translation is taking a little longer. Please try again");
}
window.setNewsKo=function(on){on=!!on;state.newsKo=on;try{localStorage.setItem("en_newsKo",on?"1":"0")}catch(e){}
  if(state.view==="news"){renderNews();if(on)autoTransNews(true);else toast("View original in English")}
  else{render();if(on)autoTransStock(true);else toast("View original in English")}
};
window.toggleNewsKo=()=>setNewsKo(!state.newsKo);
window.stab=function(t){state.tab=t;render();if(t==="news")autoTransStock()};
window.newsMore=()=>{state.newsShow=(state.newsShow||12)+12;renderNews();autoTransNews()};
window.aiNewsSentiment=async()=>{const all=window._news||[];const cat=state.newsCat||"All";const show=state.newsShow||12;if(!all.length){toast("Loading news. Please try again shortly");return}const list=(cat==="All"?all:all.filter(x=>x.category===cat)).slice(0,show);toast("Analyzing NVIDIA sentiment…");try{const r=await aiApi("news_sentiment",{titles:list.map(x=>x.title)});if(r.aiUnavailable||!r.items){toast("Could not load sentiment analysis");return}list.forEach((x,i)=>{if(r.items[i]){x._sent=r.items[i].sentiment;x._impact=r.items[i].impact}});window._newsSent={overall:r.overall,sentiment:r.sentiment,score:r.score,keywords:r.keywords||[],provider:r._provider};renderNews();toast("Sentiment analysis complete ✓")}catch(e){toast("Sentiment analysis error · Please try again shortly")}};
window.aiNews=async(idx)=>{const it=(window._news||[])[idx];if(!it)return;it._ai="loading";const el=document.getElementById("nai_"+idx);if(el)el.innerHTML='<div class="skel" style="height:30px"></div>';const r=await aiApi("news_summary",{news:[it.title]});it._ai=(r.aiUnavailable||!r.summary)?{err:true}:{summary:r.summary};const el2=document.getElementById("nai_"+idx);if(el2)el2.innerHTML=newsAiArea(it,idx)};
async function loadNews(fresh){try{let d;if(state.newsWatch){const w=getList("watchlist").map(x=>x.ticker);if(!w.length){window._news=[];if(state.view==="news")renderNews();return}const ck="watch_"+w.slice().sort().join(",");d=(!fresh&&cGet(ck))||await finApi("watch_news",{query:w.join(",")});cSet(ck,d)}else if(state.newsCountry){const ck="world_"+state.newsCountry;d=(!fresh&&cGet(ck))||await finApi("worldnews",{country:state.newsCountry});cSet(ck,d)}else{d=(!fresh&&cGet("news_center"))||await finApi("market_news");cSet("news_center",d)}const fresh2=(d.news||[]);const merged=fresh2.map(nw=>{const old=(window._news||[]).find(o=>o.url===nw.url);return old?{...nw,_ai:old._ai,_sent:old._sent,_impact:old._impact}:nw});window._news=merged}catch{window._news=window._news||[]}if(state.view==="news"){renderNews();autoTransNews()}}
function startNewsPoll(){if(window._newsPoll)return;window._newsPoll=setInterval(()=>{if(state.view==="news"&&!document.hidden)loadNews(true)},90000)}
function stopNewsPoll(){if(window._newsPoll){clearInterval(window._newsPoll);window._newsPoll=null}}

// ═══ 가격 알림 · 공유 · 딥링크 ═══
function toast(msg){let el=document.getElementById("toast");if(!el){el=document.createElement("div");el.id="toast";el.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--charcoal);color:var(--bg);padding:12px 18px;border-radius:12px;font-size:13.5px;z-index:100;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:90%;text-align:center";document.body.appendChild(el)}el.textContent=msg;el.style.opacity="1";clearTimeout(window._toastT);window._toastT=setTimeout(()=>{el.style.transition="opacity .5s";el.style.opacity="0"},5000)}
window.reqNotif=()=>{if(window.Notification)Notification.requestPermission().then(()=>render())};
function alertSetter(sym,name){
  const mine=getList("alerts").filter(a=>a.ticker===sym&&!a.done);
  return `<div class="aibox" style="margin-top:16px"><div style="font-size:13px;font-weight:700;margin-bottom:10px">🔔 Price Alerts</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select id="alDir" aria-label="Price alert condition (at or above / at or below)" style="padding:9px 10px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"><option value="ge">At or above</option><option value="le">At or below</option></select><input id="alPrice" placeholder="Target price ($)" inputmode="decimal" style="width:120px;padding:9px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addAlert('${sym}','${esc(name)}')">Add</button></div>
    ${mine.length?`<div style="margin-top:10px">${mine.map(a=>`<div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;padding:6px 0;border-top:1px solid var(--line)"><span>${a.dir==="ge"?"≥":"≤"} $${fmt(a.price)}</span><button onclick="delAlert(${a.id})" style="font-size:12px;color:var(--faint);background:none;border:none">Delete</button></div>`).join("")}</div>`:'<div style="font-size:11.5px;color:var(--faint);margin-top:8px">Allow browser notifications to get an alert when your target price is reached. (Detected while the site is open · This device only)</div>'}
  </div>`;
}
window.addAlert=(sym,name)=>{const el=document.getElementById("alPrice");const price=parseFloat(el&&el.value);const dir=(document.getElementById("alDir")||{}).value||"ge";if(!price||price<=0){toast("Enter a target price.");return}const list=getList("alerts");list.push({id:Date.now(),ticker:sym,name,price,dir,done:false});setList("alerts",list);try{if(window.Notification&&Notification.permission==="default")Notification.requestPermission()}catch{}startAlertPoll();toast("Alert added: "+sym+" "+(dir==="ge"?"≥":"≤")+" $"+fmt(price));render()};
window.delAlert=(id)=>{setList("alerts",getList("alerts").filter(a=>a.id!==id));render()};
function fireAlert(a,price){const msg=a.ticker+" $"+fmt(price)+" — target "+(a.dir==="ge"?"≥":"≤")+" $"+fmt(a.price)+" reached";try{if(window.Notification&&Notification.permission==="granted"){new Notification("ASTRO IRON Price Alert",{body:msg});return}}catch{}toast("🔔 "+msg)}
async function checkAlerts(){
  const list=getList("alerts").filter(a=>!a.done);if(!list.length){stopAlertPoll();return}
  const syms=[...new Set(list.map(a=>a.ticker))];const prices={};
  for(const sym of syms){try{const q=await finApi("quote",{symbol:sym});if(q.price!=null)prices[sym]=q.price}catch{}}
  let changed=false;const all=getList("alerts");
  all.forEach(a=>{if(a.done)return;const p=prices[a.ticker];if(p==null)return;const hit=a.dir==="ge"?p>=a.price:p<=a.price;if(hit){a.done=true;a.hitPrice=p;changed=true;fireAlert(a,p)}});
  if(changed){setList("alerts",all);if(state.view==="alerts"||state.view==="home")render()}
}
function startAlertPoll(){if(window._alertPoll)return;checkAlerts();window._alertPoll=setInterval(checkAlerts,60000)}
function stopAlertPoll(){if(window._alertPoll){clearInterval(window._alertPoll);window._alertPoll=null}}
const LANDING=new Set("aapl abnb adbe amd amzn arm asml avgo ba baba coin cost cpng crm dis googl hood intc ionq jpm ko lly mcd meta msft mu nflx nke nvda nvo orcl pdd pltr pypl qcom qqq rivn rklb sbux schd shop smci sofi spy tsla tsm uber v".split(" "));
window.shareStock=async(sym)=>{
  const low=(sym||"").toLowerCase();
  // 공유 링크는 크롤러(카톡·X 등)가 종목별 미리보기를 읽도록: 랜딩 있으면 정적 랜딩, 없으면 실주소 경로
  const url=LANDING.has(low)?(location.origin+"/en/stocks/"+low+".html"):(location.origin+"/en/stock/"+sym);
  let txt=sym+" · View real-time quotes and AI analysis on ASTRO IRON";
  try{const d=state.data;if(d&&d.symbol===sym&&d.quote&&d.quote.price!=null){const nm=(d.profile&&d.profile.name)||sym;const c=d.quote.changePercent||0;txt=nm+" ("+sym+") $"+fmt(d.quote.price)+" "+(c>=0?"▲":"▼")+" "+fmt(Math.abs(c))+"% · ASTRO IRON";}}catch(e){}
  if(navigator.share){try{await navigator.share({title:"ASTRO IRON · "+sym,text:txt,url:url});try{trackEvent("share_stock",{ticker:sym})}catch(_){}return}catch(e){if(e&&e.name==="AbortError")return}}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(()=>toast("Link copied · "+url)).catch(()=>toast(url))}else toast(url);
};
function renderAlerts(){
  const list=getList("alerts");const active=list.filter(a=>!a.done);const done=list.filter(a=>a.done);
  const needPerm=window.Notification&&Notification.permission!=="granted";const denied=window.Notification&&Notification.permission==="denied";
  document.getElementById("app").innerHTML=myTabs("alerts")+`<h1>Price alerts</h1><p class="lede">We’ll notify you when your target price is reached. (Saved on this device · Detected while the site is open, every 1 minute)</p>
  ${fbEnabled()&&FCM_VAPID_KEY?`<button class="btn-sm" style="margin-bottom:14px" onclick="enablePush()">🔔 Turn on background push notifications, even when the app is closed</button>`:""}
  ${needPerm?`<div class="aiwarn" style="margin-bottom:16px">Browser notifications are off.${denied?" Change notification permissions using the lock icon in your browser’s address bar.":' <button class="btn-g" onclick="reqNotif()">Allow notifications</button>'} Alerts will still appear as banners on the site.</div>`:""}
  ${active.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:40px 20px;text-align:center;color:var(--faint);font-size:14px">No alerts set.<br/>Search for a stock and open the <b>Overview tab</b> to add a target price.</div>':`<div class="card">${active.map((a,i)=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:${i<active.length-1?"1px solid var(--line)":"none"}"><div onclick="loadStock('${a.ticker}')" style="cursor:pointer"><b style="font-family:Inter">${a.ticker}</b> <span style="color:var(--faint);font-size:13px">${esc(a.name||"")}</span><div style="font-size:12.5px;color:var(--sub);margin-top:2px">${a.dir==="ge"?"≥":"≤"} $${fmt(a.price)}</div></div><button onclick="delAlert(${a.id})" style="font-size:12px;color:var(--faint);background:none;border:none">Delete</button></div>`).join("")}</div>`}
  ${done.length?`<h2 style="margin:22px 0 10px;font-size:14.5px">Triggered alerts</h2><div class="card">${done.map((a,i)=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;border-bottom:${i<done.length-1?"1px solid var(--line)":"none"};opacity:.75"><div><b style="font-family:Inter">${a.ticker}</b> <span style="font-size:12.5px;color:var(--faint)">${a.dir==="ge"?"≥":"≤"} $${fmt(a.price)} reached ✓</span></div><button onclick="delAlert(${a.id})" style="font-size:12px;color:var(--faint);background:none;border:none">Delete</button></div>`).join("")}</div>`:""}`;
}
// 딥링크(해시 라우팅)
let _hashGuard=false;
function setDocMeta(){
  try{
    var t="ASTRO IRON · Real-Time US Stock Quotes and AI Analysis";
    var d="Fed FOMC statements, CPI and jobs reports as soon as they're released — with line-by-line changes vs. the previous release and alerts, plus free real-time US stock quotes, charts and AI analysis.";
    var canon=location.origin+"/en/";
    if(state.view==="stock"&&state.symbol){
      var nm=(state.data&&state.data.profile&&state.data.profile.name)||state.symbol;
      var p=state.data&&state.data.quote&&state.data.quote.price;
      t=nm+" ("+state.symbol+") Real-Time Stock Prices, Charts, and AI Analysis | ASTRO IRON";
      d=nm+"("+state.symbol+") Real-time stock prices"+(p!=null?" $"+fmt(p):"")+" · Charts, financials, dividends, analyst ratings, recent news, and AI analysis in Korean.";
      canon=location.origin+"/en/stock/"+state.symbol;
    } else if(state.view==="news"){ t="Live US and Global Stock Market News | ASTRO IRON"; d="US market headlines and global news in Korean. AI summaries and sentiment analysis included."; }
    else if(state.view==="map"){ t="Global News Map · Today’s News by Country | ASTRO IRON"; d="Select a country on the world map to read its economic and political news for today in Korean."; }
    else if(state.view==="cal"){ t="Global Economic Calendar · FOMC, ECB, BoJ, Bank of Korea | ASTRO IRON"; d="See rate decisions from the US, Europe, Japan, South Korea, and China, along with key indicators and earnings dates for your watchlist."; }
    else if(state.view==="board"){ t="US Stock Investor Forum | ASTRO IRON"; d="Real-time discussion and information sharing for US-stock investors. Join without signing in."; }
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
function syncHash(){_hashGuard=true;try{
  if(state.view==="stock"&&state.symbol){var p="/en/stock/"+state.symbol;if(location.pathname!==p||location.hash)history.replaceState(null,"",p);}
  else if(state.view&&state.view!=="home"){var h="#"+state.view;if(location.hash!==h||location.pathname!=="/en/")history.replaceState(null,"","/en/"+h);}
  else{if(location.pathname!=="/en/"||location.hash)history.replaceState(null,"","/en/");}
}catch(e){}setTimeout(function(){_hashGuard=false},60);}
function routeFromHash(){
  const h=decodeURIComponent((location.hash||"").replace(/^#/,"")).trim();
  if(h){if(h.toLowerCase().startsWith("stock/")){const sym=h.slice(6).toUpperCase();if(sym){loadStock(sym);return}}const vs=["home","market","watchlist","portfolio","paper","calc","alerts","board","cal","compare","news","map"];if(vs.includes(h)){switchView(h);return}loadStock(h.toUpperCase());return}
  var mp=(location.pathname||"").match(/^\/en\/stock\/([A-Za-z0-9.]{1,6})\/?$/);
  if(mp){loadStock(mp[1].toUpperCase());return}
  switchView("home")}
window.routeFromHash=routeFromHash;

// ═══ 종목 비교 ═══
function cmpTable(list){
  window._cmp=window._cmp||{};
  list.forEach(t=>{if(!window._cmp[t]){window._cmp[t]="loading";Promise.all([finApi("quote",{symbol:t}).catch(()=>null),finApi("financials",{symbol:t}).catch(()=>({metrics:{}})),finApi("sparkline",{symbol:t}).catch(()=>({spark:[]}))]).then(([q,f,sp])=>{window._cmp[t]={quote:q,fin:(f&&f.metrics)||{},spark:(sp&&sp.spark)||[]};if(state.view==="compare"){const b=document.getElementById("cmpBody");if(b)b.innerHTML=cmpTable(getList("compare"))}})}});
  if(!list.every(t=>window._cmp[t]&&window._cmp[t]!=="loading"))return '<div class="skel" style="height:240px"></div>';
  const chartRow=`<tr><td style="padding:12px 14px;color:var(--sub)">Past month</td>${list.map(t=>{const c=window._cmp[t];const up=c.quote&&c.quote.changePercent>=0;return `<td style="padding:10px 14px;text-align:right">${c.spark&&c.spark.length>1?`<div style="display:inline-block">${sparkline(c.spark,up)}</div>`:'<span style="color:var(--faint)">—</span>'}</td>`}).join("")}</tr>`;
  const rows=[
    ["Current price",t=>{const q=window._cmp[t].quote;return q&&q.price!=null?"$"+fmt(q.price):"—"}],
    ["Change (%)",t=>{const q=window._cmp[t].quote;if(!q||q.changePercent==null)return "—";const up=q.changePercent>=0;return `<span style="color:${up?"var(--up)":"var(--down)"}">${up?"+":""}${fmt(q.changePercent,2)}%</span>`}],
    ["PER",t=>fmt(window._cmp[t].fin.per,1)],
    ["PBR",t=>fmt(window._cmp[t].fin.pbr,2)],
    ["ROE",t=>window._cmp[t].fin.roe!=null?fmt(window._cmp[t].fin.roe,1)+"%":"—"],
    ["EPS",t=>fmt(window._cmp[t].fin.eps,2)],
    ["Dividend yield",t=>window._cmp[t].fin.dividendYield!=null?fmt(window._cmp[t].fin.dividendYield,2)+"%":"—"],
    ["Beta",t=>fmt(window._cmp[t].fin.beta,2)],
    ["52-week high",t=>window._cmp[t].fin.high52?"$"+fmt(window._cmp[t].fin.high52):"—"],
    ["52-week low",t=>window._cmp[t].fin.low52?"$"+fmt(window._cmp[t].fin.low52):"—"],
  ];
  return `<div class="card" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr><th style="text-align:left;padding:12px 14px;font-size:12px;color:var(--faint)">Metrics</th>${list.map(t=>`<th style="text-align:right;padding:12px 14px;font-family:Inter;cursor:pointer" onclick="loadStock('${t}')">${esc(t)} →</th>`).join("")}</tr></thead><tbody>${chartRow}${rows.map(r=>`<tr style="border-top:1px solid var(--line)"><td style="padding:11px 14px;color:var(--sub)">${r[0]}</td>${list.map(t=>`<td style="text-align:right;padding:11px 14px;font-family:Inter;font-weight:600">${r[1](t)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p style="font-size:11px;color:var(--faint);margin-top:10px">Metrics from Finnhub · Select a stock header to view detailed analysis</p>`;
}
function renderCompare(){
  const list=getList("compare");
  document.getElementById("app").innerHTML=`<h1>Compare Stocks</h1><p class="lede">Compare up to 3 stocks side by side. Add a ticker to get started.</p>
  <div class="srow" id="searchWrap" style="margin-bottom:14px"><input id="cmpIn" placeholder="Add ticker · e.g. NVDA, AAPL" ${list.length>=3?"disabled":""} autocomplete="off"/><button class="btn" onclick="addCompare()" ${list.length>=3?"disabled":""}>Add</button></div>
  ${list.length?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">${list.map(t=>`<span class="tk"><b>${esc(t)}</b><span onclick="delCompare('${t}')" style="cursor:pointer;color:var(--faint);margin-left:8px;font-weight:700">✕</span></span>`).join("")}</div>`:""}
  <div id="cmpBody">${list.length<2?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:40px 20px;text-align:center;color:var(--faint);font-size:14px">Add at least 2 stocks to see a comparison.<br/><span style="font-size:12px;color:var(--sub)">e.g. NVDA · AMD · TSM</span></div>':cmpTable(list)}</div>`;
  bindCompareSearch();
}
window.addCompare=()=>{const el=document.getElementById("cmpIn");let t=(el&&el.value||"").trim().toUpperCase().replace(/\s+/g,"");if(!/^[A-Z0-9.]{1,6}$/.test(t))return;const list=getList("compare");if(list.includes(t)||list.length>=3)return;list.push(t);setList("compare",list);renderCompare()};
window.delCompare=(t)=>{setList("compare",getList("compare").filter(x=>x!==t));renderCompare()};
window.exportPortfolioCSV=()=>{const p=getList("portfolio");if(!p.length)return;const rows=[["Ticker","Shares","Average cost (USD)","Current price (USD)","Market value (USD)","Gain or loss (USD)","Return (%)"]];p.forEach(h=>{const q=pQ[h.ticker];const val=(q?q.price:h.price)*h.qty;const pnl=q?(q.price-h.price)*h.qty:"";const pct=q?((q.price-h.price)/h.price*100).toFixed(2):"";rows.push([h.ticker,h.qty,h.price,q?q.price:"",val.toFixed(2),pnl===""?"":pnl.toFixed(2),pct])});const csv="\ufeff"+rows.map(r=>r.join(",")).join("\r\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="astroiron_portfolio.csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
window.addCompareTicker=(t)=>{t=(t||"").toUpperCase();const list=getList("compare");if(!/^[A-Z0-9.]{1,6}$/.test(t)||list.includes(t)||list.length>=3){closeAc();return}list.push(t);setList("compare",list);closeAc();renderCompare()};
function bindCompareSearch(){const inp=document.getElementById("cmpIn");if(!inp)return;inp.addEventListener("input",()=>{window._acMode="compare";clearTimeout(acTimer);const q=inp.value.trim();if(!q){closeAc();return}showLocalAc(q);acTimer=setTimeout(()=>doAutocomplete(q),180)});inp.addEventListener("focus",()=>{window._acMode="compare";const q=inp.value.trim();if(q)showLocalAc(q)});inp.addEventListener("keydown",e=>{if(e.key==="Enter"){if(acSel>=0&&acItems[acSel]){addCompareTicker(acItems[acSel].symbol)}else addCompare()}else if(e.key==="ArrowDown"){acSel=Math.min(acSel+1,acItems.length-1);paintAc()}else if(e.key==="ArrowUp"){acSel=Math.max(acSel-1,0);paintAc()}else if(e.key==="Escape")closeAc()})}

// ═══ 라우터 ═══
// ═══ 뷰: 토론방 (실시간 채팅 · 닉네임 기억 · 토스풍) ═══
function boardShared(){return fbEnabled()&&_fb.ready}
function boardNick(){return localStorage.getItem("boardNick")||""}
function _boardList(){
  if(boardShared())return (window._boardPosts||[]);
  return getList("board").slice().sort((a,b)=>a.id-b.id).map(x=>({id:x.id,uid:"local",name:x.name,text:x.text,t:x.t||x.id}));
}
function subBoard(){
  if(!boardShared()||window._boardSub)return;
  try{window._boardSub=_fb.db.collection("board").orderBy("ts","desc").limit(200).onSnapshot(function(snap){
    var arr=snap.docs.map(function(d){var x=d.data();return {id:d.id,uid:x.uid,name:x.name,text:x.text,reports:(x.reports||0),t:(x.ts&&x.ts.toDate)?x.ts.toDate().getTime():Date.now()}});
    arr.reverse();window._boardPosts=arr;
    if(state.view==="board")paintBoardMsgs(false);
  },function(err){window._boardErr=String(err&&err.code||err);try{var box=document.getElementById("chatmsgs");if(box&&state.view==="board")box.innerHTML='<div style="margin:auto;color:var(--down);font-size:12.5px;padding:20px;text-align:center;line-height:1.7">⚠ Live connection error: <b>'+esc(window._boardErr)+'</b><br>① Check that the Firestore security rules are published ② Check whether App Check is enforced.</div>'}catch(e){}});}catch(e){}
}
function _avatarColor(name){var h=0;name=String(name||"");for(var i=0;i<name.length;i++)h=(h*31+name.charCodeAt(i))>>>0;var cols=["#4EA8FF","#6C4CE0","#3B5BDB","#00B4D8","#7C5CFF","#4F46E5","#2DD4BF","#5B8DEF","#8B5CF6","#22D3EE"];return cols[h%cols.length]}
function paintBoardMsgs(stick){
  const box=document.getElementById("chatmsgs");if(!box)return;
  const hidden=getList("boardHidden");
  const list=_boardList().filter(x=>!hidden.includes(x.id) && (x.reports||0)<3 && !moderate(x.text).block && !_badNick(x.name) && !_modBlocked(x.id));
  const shared=boardShared();
  const mineUid=shared?boardCid():"local";
  const nearBottom=(box.scrollHeight-box.scrollTop-box.clientHeight)<180;
  if(!list.length){box.innerHTML='<div class="chatEmpty"><div class="em">💬</div><div>Post the first message</div></div>';return}
  const pad=n=>("0"+n).slice(-2);
  var html="",lastDay="",lastUid=null,lastT=0;
  for(var i=0;i<list.length;i++){
    var x=list[i], t=x.t||x.id||Date.now(), d=new Date(t);
    var day=d.getFullYear()+". "+(d.getMonth()+1)+". "+d.getDate()+".";
    var time=pad(d.getHours())+":"+pad(d.getMinutes());
    if(day!==lastDay){html+='<div class="chatDay"><span>'+day+'</span></div>';lastDay=day;lastUid=null;}
    var me=x.uid===mineUid;
    var cont=(x.uid===lastUid)&&((t-lastT)<300000);
    var nx=list[i+1], nt=nx?(nx.t||nx.id):0, nd=nx?new Date(nt):null;
    var lastOfGroup=!nx||nx.uid!==x.uid||(nt-t)>=300000||(nd&&nd.getDate()!==d.getDate());
    var timeHtml=lastOfGroup?('<div class="ctime">'+time+'</div>'):'';
    if(me){
      var actM=shared?'':'<button class="cact" onclick="delBoard(\''+x.id+'\')">Delete</button>';
      html+='<div class="crow me"><div class="cbrow"><div class="cbub me">'+esc(x.text)+'</div>'+timeHtml+actM+'</div></div>';
    }else{
      var isBot=x.bot||x.uid==="__ironbot__";
      var act=isBot?'':(shared?'<button class="cact" onclick="reportBoard(\''+x.id+'\')">Report</button>':'<button class="cact" onclick="delBoard(\''+x.id+'\')">Delete</button>');
      var av=cont?'<div class="cav" style="visibility:hidden"></div>':'<div class="cav" style="background:'+(isBot?'linear-gradient(135deg,#2F6BFF,#7C4CE0)':_avatarColor(x.name))+'">'+(isBot?'🤖':esc((x.name||"?").slice(0,1)))+'</div>';
      html+='<div class="crow">'+av+'<div class="ccol">'+(cont?'':'<div class="cnm">'+(isBot?'Ironbot <span style="font-size:9px;font-weight:800;color:var(--steel);border:1px solid var(--steel);border-radius:4px;padding:0 3px">AI</span>':esc(x.name||"Anonymous"))+'</div>')+'<div class="cbrow"><div class="cbub'+(isBot?' bot':'')+'">'+esc(x.text)+'</div>'+timeHtml+act+'</div></div></div>';
    }
    lastUid=x.uid;lastT=t;
  }
  box.innerHTML=html;
  if(stick||nearBottom)box.scrollTop=box.scrollHeight;
  scanBoardAI();
}
function boardAgreed(){try{return localStorage.getItem("boardAgreed")==="1"}catch(e){return false}}
window.agreeBoard=()=>{try{localStorage.setItem("boardAgreed","1")}catch(e){}render();};
function renderBoard(){
  const app=document.getElementById("app");if(!app)return;
  if(!boardAgreed()){
    app.innerHTML='<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><h1 style="margin:0;font-size:20px">Discussion</h1></div>'+'<div class="card" style="padding:20px"><div style="font-size:15px;font-weight:800;margin-bottom:10px">Forum Terms</div>'+'<ul style="margin:0 0 14px;padding-left:18px;font-size:13px;line-height:1.8;color:var(--sub)">'+'<li>This forum is a space for users to post freely and does not represent the official views of ASTRO IRON.</li>'+'<li>Authors are responsible for the content of all posts: <b>the author</b>ASTRO IRON is not responsible for user posts.</li>'+'<li>Insults, defamation, false information, explicit content, sexual solicitation, investment solicitation, advertising, and sharing other people’s personal information are prohibited. Violations may result in removal, account restrictions, and liability under applicable law.</li>'+'<li>This service is recommended for users age 14 and older. Posting harmful content for minors is prohibited. Posts with multiple reports are automatically hidden.</li>'+'</ul>'+'<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn-g" href="/en/community-policy.html" target="_blank" rel="noreferrer" style="border:1.5px solid var(--line-d);border-radius:10px;padding:9px 14px;color:var(--sub)">View Community Guidelines</a><button class="btn" onclick="agreeBoard()">Agree and get started</button></div>'+'<div style="font-size:11px;color:var(--faint);margin-top:10px">By agreeing, you accept the terms above.</div></div>';
    return;
  }
  const shared=boardShared();if(shared)subBoard();
  const nick=boardNick();
  const badge=shared?'<span class="live"><span class="live-dot"></span>Live</span>':'<span style="font-size:11px;color:var(--faint)">This device</span>';
  const nickChip=nick?'<div style="margin-left:auto;display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--sub)"><b style="color:var(--ink)">'+esc(nick)+'</b><button onclick="changeNick()" style="background:none;border:none;color:var(--steel);font-size:11.5px;cursor:pointer;font-weight:700">Change</button></div>':'';
  const composer = nick
    ? '<div class="chatbar"><input id="boardIn" maxlength="300" placeholder="Enter a message… (Include &#39;Ironbot&#39; in your question for an AI reply)" style="flex:1;min-width:0" onkeydown="if(event.key===\'Enter\')addBoard()"/><button class="btn-sm" onclick="addBoard()">Send</button></div>'
    : '<div class="chatbar"><input id="nickSet" maxlength="16" placeholder="Choose a nickname (2~16 characters)" style="flex:1;min-width:0" onkeydown="if(event.key===\'Enter\')setNick()"/><button class="btn-sm" onclick="setNick()">Get started</button></div>';
  app.innerHTML='<div style="display:flex;align-items:center;gap:10px;margin-bottom:2px"><h1 style="margin:0;font-size:20px">Discussion</h1>'+badge+nickChip+'</div>'+'<p class="lede" style="margin:0 0 12px">Live lounge for US-stock investors 🚀</p>'
    +'<div class="chatwrap"><div id="chatmsgs" class="chatmsgs"></div>'+composer+'</div>'
    +'<div style="font-size:11px;color:var(--faint);margin-top:8px;text-align:center">Not official views · Automatic filtering of inappropriate language · <a href="/en/community-policy.html" target="_blank" rel="noreferrer" style="color:var(--sub)">Community Guidelines</a></div>';
  paintBoardMsgs(true);
}
window.setNick=async()=>{const el=document.getElementById("nickSet");const v=(el&&el.value||"").trim();const r=window.validateNick(v);if(!r.ok){toast(r.msg);return}const a=await aiModerate([{n:r.nick,t:""}],6000);if(a&&a[0]&&a[0].b){toast("That nickname isn't allowed");return}localStorage.setItem("boardNick",r.nick);toast("Nickname: "+r.nick);render();setTimeout(()=>{const i2=document.getElementById("boardIn");if(i2)i2.focus()},60)};
window.changeNick=async()=>{const cur=boardNick();const v=(window.prompt("New nickname (2~16 characters)",cur)||"").trim();if(!v)return;const r=window.validateNick(v);if(!r.ok){toast(r.msg);return}const a=await aiModerate([{n:r.nick,t:""}],6000);if(a&&a[0]&&a[0].b){toast("That nickname isn't allowed");return}localStorage.setItem("boardNick",r.nick);toast("Change nickname: "+r.nick);render()};
window.addBoard=async()=>{
  const el=document.getElementById("boardIn");const v=(el&&el.value||"").trim();if(!v)return;
  const _m=moderate(v);if(_m.block){toast(_m.msg);return}
  const nick=boardNick();if(!nick){toast("Choose a nickname first");return}
  if(window._boardSending)return;window._boardSending=true;let _a=null;
  try{_a=await aiModerate([{n:nick,t:v}],6000)}finally{window._boardSending=false}
  if(_a&&_a[0]&&_a[0].b){toast(_MOD_MSG[_a[0].c]||"This message contains inappropriate content");return}
  if(boardShared()){
    if(el){el.value="";el.focus()}
    try{await _fb.db.collection("board").add({uid:boardCid(),name:nick,text:v,reports:0,ts:firebase.firestore.FieldValue.serverTimestamp()})}catch(e){toast("Send failed · Check security rules")}
  }else{
    const at=new Date().toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"});
    const list=getList("board");list.push({id:Date.now(),name:nick,text:v,at});setList("board",list);if(el){el.value="";el.focus()}paintBoardMsgs(true);
  }
  if(/아이언봇|@?ironbot/i.test(v))ironbotReply(v);
};
async function ironbotReply(q){
  try{
    toast("Analyzing…");
    const r=await aiApi("board_qa",null,q);
    const ans=(r&&!r.aiUnavailable&&r.answer)?String(r.answer).slice(0,900):"Could not generate a reply right now. Please try again shortly and include 'Ironbot' in your question.";
    if(boardShared()){
      try{await _fb.db.collection("board").add({uid:"__ironbot__",name:"Ironbot",text:ans,bot:true,reports:0,ts:firebase.firestore.FieldValue.serverTimestamp()})}catch(e){}
    }else{
      const at=new Date().toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"});
      const list=getList("board");list.push({id:Date.now(),name:"Ironbot",text:ans,bot:true,at});setList("board",list);paintBoardMsgs(true);
    }
    try{trackEvent("ironbot_ask",{})}catch(e){}
  }catch(e){}
}
window.ironbotReply=ironbotReply;
window.delBoard=async(id)=>{
  if(boardShared()){try{await _fb.db.collection("board").doc(String(id)).delete()}catch(e){toast("Delete failed")}}
  else{setList("board",getList("board").filter(x=>String(x.id)!==String(id)));paintBoardMsgs(false)}
};
window.hideBoard=(id)=>{const h=getList("boardHidden");if(!h.includes(id))setListLocal("boardHidden",[...h,id]);toast("Hidden from your view");paintBoardMsgs(false)};
window.reportBoard=async(id)=>{
  const h=getList("boardHidden");if(!h.includes(id))setListLocal("boardHidden",[...h,id]);
  toast("Report submitted · This message is hidden");paintBoardMsgs(false);
  if(!boardShared())return;
  const rep=getList("boardReported");if(rep.includes(id))return; // Prevent duplicate reports on this device
  setListLocal("boardReported",[...rep,id]);
  try{var ref=_fb.db.collection("board").doc(String(id));var snap=await ref.get();var cur=(snap.exists&&snap.data().reports)||0;await ref.update({reports:cur+1})}catch(e){}
};
// ═══ 뷰: 캘린더 (월 그리드 · 경제일정 + 개인일정) ═══
function calUpcoming(){
  var today=new Date();today.setHours(0,0,0,0);var todayStr=today.toISOString().slice(0,10);
  var items=[];
  (typeof ECON_EVENTS!=="undefined"?ECON_EVENTS:[]).forEach(function(e){if(e.d>=todayStr)items.push({d:e.d,t:e.t,kind:"econ"})});
  var em=window._earnCal||{};Object.keys(em).forEach(function(d){if(d>=todayStr)(em[d]||[]).forEach(function(tk){items.push({d:d,t:tk+" earnings",kind:"earn",tk:tk})})});
  getList("mycal").forEach(function(e){if(e.d>=todayStr)items.push({d:e.d,t:e.title,kind:"mine"})});
  items.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});items=items.slice(0,10);
  if(!items.length)return "";
  var col={econ:"#3B6FE0",earn:"var(--up)",mine:"var(--steel)"};
  var rows=items.map(function(e){var dd=econDday(e.d);var dtxt=dd===0?"Today":dd===1?"Tomorrow":"D-"+dd;var attr=e.kind==="earn"?'onclick="loadStock(\''+e.tk+'\')"':e.kind==="econ"?'onclick="evInfo(this.dataset.ev)" data-ev="'+esc(e.t)+'"':'';var cur=attr?';cursor:pointer':'';return '<div '+attr+' style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-top:1px solid var(--line)'+cur+'"><span style="width:8px;height:8px;border-radius:2px;background:'+col[e.kind]+';flex:0 0 auto"></span><span style="flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(e.t)+(e.kind==="econ"?' <span style="color:var(--steel);font-size:11px">ⓘ</span>':'')+'</span><span style="font-size:11.5px;font-weight:700;color:var(--faint);white-space:nowrap">'+dtxt+' · '+e.d.slice(5).replace("-","/")+'</span></div>';}).join("");
  return '<div class="card" style="margin-top:16px"><div style="padding:12px 16px 2px;font-size:13px;font-weight:800">Upcoming Events</div><div style="padding:0 14px 10px">'+rows+'</div></div>';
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
    (o.earn||[]).slice(0,2).forEach(t=>{lab+='<div class="calc-ev calc-earn">Earnings '+esc(t)+'</div>';shown++});
    o.mine.slice(0,2).forEach(e=>{lab+='<div class="calc-ev calc-mine">'+esc(e.title)+'</div>';shown++});
    const more=(o.econ.length+o.mine.length+(o.earn?o.earn.length:0))-shown;
    cells+='<div class="calc-cell'+(window._calSel===ds?' calc-sel':'')+'" onclick="calPick(\''+ds+'\')"><div class="calc-num" style="'+nc+'">'+(ds===todayStr?'<span class="calc-today">'+dn+'</span>':dn)+'</div>'+lab+(more>0?'<div class="calc-more">+'+more+'</div>':'')+'</div>';
  }
  let panel="";
  if(window._calSel){
    const ds=window._calSel,o=evOf(ds),dt=new Date(ds+"T00:00:00");
    panel='<div class="card" style="margin-top:16px"><div style="padding:14px 18px 4px"><h2 style="font-size:15px">'+dt.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})+'</h2></div><div style="padding:2px 18px 8px">'+
      o.econ.map(e=>'<div onclick="evInfo(this.dataset.ev)" data-ev="'+esc(e.t)+'" style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px;cursor:pointer"><span style="width:8px;height:8px;border-radius:2px;background:var(--accent);flex:0 0 auto"></span>'+esc(e.t)+'<span style="color:var(--steel);font-size:11px;margin-left:4px">ⓘ Details</span></div>').join("")+
      (o.earn||[]).map(t=>'<div style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px"><span style="width:8px;height:8px;border-radius:2px;background:var(--up);flex:0 0 auto"></span><b onclick="loadStock(\''+esc(t)+'\')" style="cursor:pointer">'+esc(t)+'</b> earnings<span style="color:var(--faint);font-size:11px;margin-left:4px">· Watchlist</span></div>').join("")+
      o.mine.map(e=>'<div style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px"><span style="width:8px;height:8px;border-radius:2px;background:var(--steel);flex:0 0 auto"></span><span style="flex:1;min-width:0">'+(e.t?'<b>'+esc(e.t)+'</b> ':'')+esc(e.title)+(e.note?'<span style="color:var(--faint);font-size:11px"> · '+esc(e.note)+'</span>':'')+'</span><button onclick="delMyCal('+e.id+')" style="font-size:11px;color:var(--faint);background:none;border:none">Delete</button></div>').join("")+
      ((o.econ.length+o.mine.length+(o.earn?o.earn.length:0))===0?'<div style="font-size:12.5px;color:var(--faint);padding:6px 0">No events added.</div>':"")+
      '</div><div style="padding:8px 18px 16px;border-top:1px solid var(--line)"><div style="display:flex;gap:8px;margin:10px 0 8px"><input id="calT" type="time" style="padding:8px 10px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="calTitle" maxlength="60" placeholder="Event title" style="flex:1;min-width:0;padding:9px 12px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/></div><input id="calNote" maxlength="200" placeholder="Note (optional)" style="width:100%;padding:9px 12px;margin-bottom:8px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addMyCal()">Add event on this date</button></div></div>';
  }
  app.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><button class="btn-g" style="font-size:20px;padding:2px 12px" onclick="calNav(-1)">‹</button><h1 style="margin:0;font-size:20px">'+y+'. '+(m+1)+'.</h1><button class="btn-g" style="font-size:20px;padding:2px 12px" onclick="calNav(1)">›</button></div><p class="lede" style="margin-bottom:12px">Blue = global economic events (🇺🇸US · 🇪🇺Europe · 🇯🇵Japan · 🇰🇷South Korea · 🇨🇳China · 🇬🇧UK), <span style="color:var(--up);font-weight:700">Green = watchlist earnings</span>, gray = your events. Select a date to add a personal event.</p><div class="calc-grid calc-head">'+["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((w,i)=>'<div class="calc-wd" style="'+(i===0?'color:var(--wk-sun)':i===6?'color:var(--wk-sat)':'')+'">'+w+'</div>').join("")+'</div><div class="calc-grid">'+cells+'</div>'+calUpcoming()+panel;var _ek=y+'|'+m+'|'+getList('watchlist').length;if(window._earnCalKey!==_ek){window._earnCalKey=_ek;setTimeout(loadEarningsCal,20)}
}
window.toggleHomeMore=()=>{state.homeMore=!state.homeMore;render()};
window.calNav=(d)=>{let y=window._calYM.y,m=window._calYM.m+d;if(m<0){m=11;y--}if(m>11){m=0;y++}window._calYM={y,m};render()};
window.calPick=(ds)=>{window._calSel=(window._calSel===ds?null:ds);render()};
window.addMyCal=()=>{const ds=window._calSel;if(!ds){toast("Select a date first");return}const t=(document.getElementById("calT")||{}).value,title=((document.getElementById("calTitle")||{}).value||"").trim(),note=((document.getElementById("calNote")||{}).value||"").trim();if(!title){toast("Enter a title");return}setList("mycal",[...getList("mycal"),{id:Date.now(),d:ds,t,title,note}]);toast("Event added");render()};
window.delMyCal=(id)=>{setList("mycal",getList("mycal").filter(e=>e.id!==id));render()};
// ═══ 경제일정 설명 팝업 (클릭 → 무엇/왜/영향/체크 + 최근 결과 AI) ═══
const EVKB=[
 {k:/FOMC|연준|연방공개시장/i,t:"FOMC · Fed Interest Rate Decision",def:"The US central bank (Fed) decides whether to raise, lower, or hold interest rates and releases its outlook for the future rate path (dot plot).",who:"8 times a year · US Federal Reserve (FOMC)",why:"US interest rates set the benchmark for global stocks, bonds, currencies, and crypto, making this a high-impact event.",impact:"A rate cut (dovish) can lift stocks, growth stocks, and Bitcoin while weakening the dollar. A rate hike or hawkish tone can weigh on stocks and strengthen the dollar.",watch:"Markets often move more on Chair Powell’s press conference and the dot plot (projected number of cuts) than on the rate decision itself."},
 {k:/CPI|소비자물가/i,t:"CPI · Consumer Price Index",def:"A key inflation measure showing how much prices changed over the past month.",who:"Monthly · US Department of Labor",why:"Inflation is a key factor in Fed rate decisions, so CPI can influence the direction of interest rates.",impact:"A higher-than-expected reading can delay rate cuts, weighing on stocks and strengthening the dollar. A lower reading can spark a relief rally and weaken the dollar.",watch:"The more volatile components are excluded from the headline figure in the 'Core CPI', reported year over year and month over month."},
 {k:/ECB/i,t:"ECB · European Central Bank Interest Rate",def:"Sets interest rates for the 20 eurozone countries.",who:"About every 6 weeks · European Central Bank",why:"Affects the euro, European stocks, and global risk appetite.",impact:"A rate cut can weaken the euro and lift European stocks. President Lagarde’s comments can set the direction.",watch:"Rate decision + statement tone, economic growth and inflation outlook."},
 {k:/BoE|영란/i,t:"BoE · Bank of England Interest Rate",def:"Sets the UK’s interest rate.",who:"8 times a year · Bank of England",why:"Directly affects the pound and UK stocks (FTSE).",impact:"A rate hike can strengthen the pound. The inflation and growth outlook in the monetary policy report also matters.",watch:"Rate + vote split, signals about future cuts."},
 {k:/BoJ|일본은행|금융정책결정/i,t:"BoJ · Bank of Japan Monetary Policy Meeting",def:"Sets Japan’s interest rate and monetary easing policies (including YCC).",who:"8 times a year · Bank of Japan",why:"Affects the yen and Nikkei, as well as global market volatility through the yen carry trade.",impact:"Tighter policy (less easing) can strengthen the yen and raise concerns about carry trade unwinds, increasing volatility in global stocks.",watch:"Policy changes + Governor Ueda’s comments and outlook report."},
 {k:/고용보고서|비농업|NFP/i,t:"US Jobs Report (Nonfarm Payrolls · NFP)",def:"A key labor market report on new jobs outside agriculture and the unemployment rate.",who:"First Friday of each month · US Department of Labor",why:"A hot labor market can fuel inflation and rate concerns; a cooling one can raise recession fears. Both can affect Fed policy.",impact:"Strong job growth → rate cuts may be delayed, weighing on stocks (sometimes 'strong economic growth'can lift stocks). Weak data → greater expectations for rate cuts.",watch:"Nonfarm payrolls (NFP), unemployment rate, and average hourly earnings (wage inflation)."},
 {k:/LPR|PBoC|인민은행/i,t:"China LPR · PBoC Loan Prime Rate",def:"China announces its benchmark lending rate (Loan Prime Rate).",who:"Monthly · People’s Bank of China (PBoC)",why:"Affects the yuan, Chinese stocks, commodities, and emerging-market assets.",impact:"A rate cut can support commodities, China-related stocks, and emerging markets on hopes for economic stimulus.",watch:"The size of the 1-year and 5-year LPR cuts and signals about economic stimulus."},
 {k:/한국은행|금통위|BOK/i,t:"Bank of Korea Interest Rate Decision",def:"The Monetary Policy Board sets South Korea’s interest rate.",who:"8 times a year · Bank of Korea",why:"Directly affects the won, KOSPI, and borrowing rates.",impact:"A rate cut can weaken the won and improve stock market liquidity. The rate gap with the US also affects the USD/KRW exchange rate.",watch:"Rate + Governor’s press conference, growth and inflation outlook, and the rate gap with the US."},
 {k:/PCE|개인소비지출/i,t:"PCE · Personal Consumption Expenditures Price Index",def:"The Fed’s most closely watched inflation measure.",who:"Monthly · US Department of Commerce",why:"The Fed’s 2% inflation target is based on core PCE, not CPI.",impact:"High core PCE can delay rate cuts. Low core PCE can raise expectations for cuts.",watch:"Core PCE, year over year."},
 {k:/실업수당|신규 실업/i,t:"Weekly Initial Jobless Claims",def:"A weekly snapshot of short-term labor market conditions.",who:"Every Thursday · US Department of Labor",why:"One of the fastest ways to gauge employment trends.",impact:"A sharp increase can raise recession fears. Low claims can signal a solid labor market.",watch:"4-week moving average trend."}
];
window.evInfo=function(name){
 var e=EVKB.find(function(x){return x.k.test(name||"")});
 var t=(name||"").replace(/^[^\uAC00-\uD7A3A-Za-z]+/,"").trim();
 var old=document.getElementById("evInfoBg"); if(old) old.remove();
 var bg=document.createElement("div"); bg.id="evInfoBg";
 bg.style.cssText="position:fixed;inset:0;z-index:120;background:rgba(6,12,24,.6);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;padding:0";
 bg.onclick=function(ev){if(ev.target===bg)bg.remove()};
 var row=function(ic,lab,val){return val?'<div style="display:flex;gap:9px;padding:9px 0;border-top:1px solid var(--line)"><span style="flex:0 0 auto">'+ic+'</span><div><div style="font-size:11.5px;color:var(--faint);font-weight:700;margin-bottom:2px">'+lab+'</div><div style="font-size:13.5px;line-height:1.6;color:var(--ink)">'+val+'</div></div></div>':''};
 var body=e?(row('📌','What is it',esc(e.def))+row('🏛️','Release',esc(e.who))+row('❓','Why it matters',esc(e.why))+row('📈','Market impact',esc(e.impact))+row('👀','What to watch',esc(e.watch))):'<div style="font-size:13.5px;color:var(--sub);padding:10px 0;line-height:1.6">The summary for this event is not ready yet. Select the AI explanation below.</div>';
 bg.innerHTML='<div style="width:100%;max-width:560px;background:var(--bg);border-radius:20px 20px 0 0;padding:18px 20px 26px;max-height:86vh;overflow:auto">'
  +'<div style="width:40px;height:4px;border-radius:3px;background:var(--line-d);margin:0 auto 14px"></div>'
  +'<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><h2 style="font-size:17px;margin:0;flex:1">'+esc(e?e.t:t)+'</h2><button onclick="var b=document.getElementById(\'evInfoBg\');if(b)b.remove()" style="background:none;border:none;font-size:20px;color:var(--faint);cursor:pointer">✕</button></div>'
  +body
  +'<button id="evAiBtn" style="margin-top:16px;width:100%;padding:12px;border-radius:12px;border:1px solid var(--steel);background:var(--soft);color:var(--steel);font-weight:800;font-size:13.5px;cursor:pointer">AI explanation of latest release and upcoming outlook</button>'
  +'<div id="evAi" style="margin-top:12px;font-size:13.5px;line-height:1.7;color:var(--ink)"></div>'
  +'</div>';
 document.body.appendChild(bg);
 document.getElementById("evAiBtn").onclick=async function(){
   var b=this,boxx=document.getElementById("evAi");b.disabled=true;b.textContent="Loading AI explanation…";
   try{var r=await aiApi("chat",{event:(e?e.t:t)},(e?e.t:t)+" — Explain in 4–5 sentences in Korean for beginner investors what this economic event is, what the latest release generally showed, and what the market will watch this time. Do not invent specific figures if uncertain.");
     boxx.textContent=(r&&(r.answer||r.text))||"Could not load the explanation.";b.style.display="none";
   }catch(err){boxx.textContent="Could not load the AI explanation. Please try again shortly.";b.disabled=false;b.textContent="Try again";}
 };
};
async function loadEarningsCal(){
  if(!window._calYM)return;
  var w=getList("watchlist").map(x=>x.ticker);
  if(!w.length){window._earnCal={};if(state.view==="cal")render();return}
  var y=window._calYM.y,m=window._calYM.m,pad=function(n){return String(n).padStart(2,"0")};
  var from=y+"-"+pad(m+1)+"-01",to=y+"-"+pad(m+1)+"-"+pad(new Date(y,m+1,0).getDate());
  var ck="earn_"+from+"_"+w.slice().sort().join(",");
  var d=cGet(ck);
  if(!d){try{d=await finApi("earnings_cal",{query:w.join(","),from:from,to:to});cSet(ck,d)}catch(e){d={earnings:[]}}}
  var map={};(d.earnings||[]).forEach(function(e){(map[e.date]=map[e.date]||[]).push(e.ticker)});
  window._earnCal=map;if(state.view==="cal")render();
}
// ═══ 모의투자 (Paper Trading · 교육용 가상거래) — MTS 개편판 ═══
const PAPER_START=100000;
const FEE_RATE_SELL=0.0000278;
let paperQ={};
let PP={side:"buy",otype:"market",tab:"hold",ticker:"",qty:"",amt:"",limit:"",stop:"",quote:null,loadingQ:false,mini:null};
let _ppPoll=null;let ppAC=null;
function paperStartAmt(){var v=parseFloat(localStorage.getItem("paperStart"));return (isNaN(v)||v<=0)?PAPER_START:v}
function paperCash(){var v=parseFloat(localStorage.getItem("paperCash"));return isNaN(v)?paperStartAmt():v}
function paperSetCash(v){try{localStorage.setItem("paperCash",String(v))}catch(e){}}
function paperGetNum(k,d){var v=parseFloat(localStorage.getItem(k));return isNaN(v)?d:v}
function paperSetNum(k,v){try{localStorage.setItem(k,String(v))}catch(e){}}
function ppPos(){return getList("paperPos")}
function ppPending(){return getList("paperPending")}
function ppClosed(){return getList("paperClosed")}
function estFee(side,notional){return side==="sell"?Math.max(0,notional*FEE_RATE_SELL):0}
function ppSession(){var now=new Date();var et=new Date(now.getTime()+now.getTimezoneOffset()*60000-4*3600000);var d=et.getDay(),m=et.getHours()*60+et.getMinutes();if(d===0||d===6)return{k:"closed",t:"Market closed (weekend)"};if(m>=240&&m<570)return{k:"pre",t:"Pre-market"};if(m>=570&&m<960)return{k:"reg",t:"Regular session"};if(m>=960&&m<1200)return{k:"post",t:"After-hours"};return{k:"closed",t:"Market closed"}}
function ppTick(px){if(px<1)return 0.001;if(px<10)return 0.01;if(px<100)return 0.05;if(px<1000)return 0.1;return 0.5}
function ppOrderBook(px){var tick=ppTick(px),asks=[],bids=[];function vol(i){return Math.round(120+Math.abs(Math.sin((px*7.3)+i*1.7))*860)}for(var i=3;i>=1;i--)asks.push({p:+(px+tick*i).toFixed(3),v:vol(i)});for(var i=1;i<=3;i++)bids.push({p:+(px-tick*i).toFixed(3),v:vol(i+7)});return{asks:asks,bids:bids}}
function ppBookHTML(px){var ob=ppOrderBook(px);var mxv=Math.max.apply(null,ob.asks.concat(ob.bids).map(x=>x.v))||1;var row=(x,side)=>'<div class="obRow '+side+'" onclick="ppBook('+x.p+')"><div class="obBar" style="width:'+(x.v/mxv*100).toFixed(0)+'%"></div><span class="obP">'+fmt(x.p)+'</span><span class="obV">'+fmt(x.v,0)+'</span></div>';return '<div class="obBox"><div class="obHd">Bid/Ask <span style="color:var(--faint);font-weight:500">· Paper trading (based on current price)</span></div>'+ob.asks.map(a=>row(a,"ask")).join("")+'<div class="obCur">Current is <b>$'+fmt(px)+'</b></div>'+ob.bids.map(b=>row(b,"bid")).join("")+'</div>'}
window.ppBook=(pr)=>{if(PP.otype==="market")PP.otype="limit";PP.limit=String(pr);paintSheet()};
window.ppField=(k,v)=>{PP[k]=v};
function ppAIScore(q){if(!q||q.price==null)return null;var chg=q.changePercent||0;var rng=(q.high!=null&&q.low!=null&&q.price)?(q.high-q.low)/q.price*100:null;var pos=(q.high!=null&&q.low!=null&&q.high>q.low)?(q.price-q.low)/(q.high-q.low):null;var score=50+Math.max(-22,Math.min(22,chg*4));if(pos!=null)score+=(pos-0.5)*16;score=Math.round(Math.max(1,Math.min(99,score)));var risk=rng==null?"—":(rng>6?"High":rng>3?"Medium":"Low");return{score:score,risk:risk,rng:rng,pos:pos,chg:chg}}
function ppAIHTML(){var a=ppAIScore(PP.quote);if(!a)return "";var col=a.score>=66?"var(--up)":a.score>=40?"var(--steel)":"var(--down)";return '<div class="aiPanel"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:12px;font-weight:800;color:var(--steel)">AI reference indicators</div><span style="font-size:9.5px;color:var(--faint)">Real data · Not investment advice</span></div><div class="aiG"><div><span>AI score</span><b style="color:'+col+'">'+a.score+'</b></div><div><span>Risk</span><b>'+a.risk+'</b></div><div><span>Intraday range</span><b>'+(a.pos!=null?fmt(a.pos*100,0)+"%":"—")+'</b></div><div><span>vs. previous close</span><b style="color:'+(a.chg>=0?"var(--up)":"var(--down)")+'">'+(a.chg>=0?"+":"")+fmt(a.chg,2)+'%</b></div></div><div id="ppAIComment" style="font-size:12px;color:var(--faint);margin-top:8px">'+(PP.aiComment?esc(PP.aiComment)+' · For reference only':'<button class="aiBtn" onclick="ppAIComment()">AI order analysis</button>')+'</div></div>'}
window.ppAIComment=async()=>{var el=document.getElementById("ppAIComment");if(el)el.innerHTML='<span style="color:var(--faint)">Analyzing NVIDIA with AI…</span>';var q=PP.quote;var ctx={ticker:PP.ticker,price:q&&q.price,changePercent:q&&q.changePercent,high:q&&q.high,low:q&&q.low,open:q&&q.open,prevClose:q&&q.prevClose};var r=await aiApi("order_assist",ctx);var e2=document.getElementById("ppAIComment");if(!e2)return;if(r.aiUnavailable){e2.innerHTML='<span style="color:var(--faint)">AI order analysis is unavailable right now.</span>';return}var rk=r.risk||"—";var rc=rk==="High"?"var(--down)":rk==="Low"?"var(--up)":"var(--steel)";var prov=r._provider?(" · "+String(r._provider).toUpperCase()):"";e2.innerHTML='<div style="display:flex;flex-direction:column;gap:5px;margin-top:2px">'+'<div class="oaRow"><span>Valuation</span><b>'+esc(r.valuation||"—")+'</b></div>'+'<div class="oaRow"><span>Estimated volatility</span><b>'+esc(r.volatility||"—")+'</b></div>'+'<div class="oaRow"><span>Stop-loss reference</span><b>'+esc(r.suggestStop||"—")+'</b></div>'+'<div class="oaRow"><span>Take-profit reference</span><b>'+esc(r.suggestTake||"—")+'</b></div>'+'<div class="oaRow"><span>Risk level</span><b style="color:'+rc+'">'+esc(rk)+'</b></div>'+(r.opinion?'<div style="font-size:11.5px;color:var(--faint);margin-top:2px">'+esc(r.opinion)+'</div>':"")+'<div style="font-size:10px;color:var(--faint)">For reference only · Not investment advice'+prov+' analysis</div></div>'};
function ppSLTPHTML(){return '<div style="display:flex;gap:8px;margin-bottom:12px"><div style="flex:1"><label class="ppL">Stop loss (-%) · Optional</label><input class="ppNum" inputmode="decimal" value="'+(PP.sl||"")+'" oninput="ppField(\'sl\',this.value)" placeholder="Example: 5"></div><div style="flex:1"><label class="ppL">Take profit (+%) · Optional</label><input class="ppNum" inputmode="decimal" value="'+(PP.tp||"")+'" oninput="ppField(\'tp\',this.value)" placeholder="Example: 10"></div></div>'}
function ppClickSound(){try{if(localStorage.getItem("ppMute")==="1")return;var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ppAC=ppAC||new A();var t=ppAC.currentTime;var o=ppAC.createOscillator(),g=ppAC.createGain();o.type="triangle";o.frequency.setValueAtTime(880,t);o.frequency.exponentialRampToValueAtTime(320,t+0.09);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+0.14);o.connect(g);g.connect(ppAC.destination);o.start(t);o.stop(t+0.15)}catch(e){}}
window.ppMute=()=>{try{localStorage.setItem("ppMute",localStorage.getItem("ppMute")==="1"?"0":"1")}catch(e){}render()};
function ppEvalOCO(){var pos=ppPos();var acts=[];pos.slice().forEach(p=>{var q=paperQ[p.ticker];var px=(q&&q.price!=null)?q.price:null;if(px==null)return;if(p.tp&&px>=p.avg*(1+p.tp/100)){var r=ppFill("sell",p.ticker,p.qty,px,"market");if(r.ok)acts.push(p.ticker+" Take profit +"+p.tp+"%")}else if(p.sl&&px<=p.avg*(1-p.sl/100)){var r2=ppFill("sell",p.ticker,p.qty,px,"market");if(r2.ok)acts.push(p.ticker+" Stop loss -"+p.sl+"%")}});return acts}
function ppFillSequence(done){var steps=["Order received","Order pending","Order filled"];var i=0;var o=document.createElement("div");o.className="ppOk show";o.id="ppSeq";o.innerHTML='<div class="ppOkC"><div class="ppSpin" id="ppSeqIcon"></div><div id="ppSeqTxt" style="margin-top:12px;font-weight:800;font-size:15px">'+steps[0]+'</div></div>';document.body.appendChild(o);var iv=setInterval(()=>{i++;var t=document.getElementById("ppSeqTxt");if(i<steps.length&&t)t.textContent=steps[i];if(i>=2){clearInterval(iv);var ic=document.getElementById("ppSeqIcon");if(ic)ic.outerHTML='<svg viewBox="0 0 52 52" width="52" height="52"><circle cx="26" cy="26" r="24" fill="none" stroke="var(--up)" stroke-width="3"/><path d="M15 27 l7 7 l15-16" fill="none" stroke="var(--up)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';try{done()}catch(e){}setTimeout(()=>{o.classList.remove("show");setTimeout(()=>o.remove(),300)},650)}},450)}
function ppTradeToast(side,ticker,qty,px){toast(ticker+" "+fmt(qty,0)+"shares · $"+fmt(px)+" · "+(side==="buy"?"Buy":"Sell")+" Order filled ✓")}
function ppDonut(pos,eq){var segs=pos.map(p=>{var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:p.avg;return{label:p.ticker,val:cur*p.qty}});segs.push({label:"Cash",val:eq.cash});segs.sort((a,b)=>b.val-a.val);var total=segs.reduce((a,b)=>a+b.val,0)||1;var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#5B8DEF","#F59E0B","#8B5CF6"];var r=54,c=2*Math.PI*r,off=0,arcs="",leg="";segs.forEach((seg,i)=>{var frac=seg.val/total;var col=seg.label==="Cash"?"#94A3B8":pal[i%pal.length];var len=frac*c;arcs+='<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="18" stroke-dasharray="'+len.toFixed(2)+' '+(c-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)"/>';off+=len;leg+='<div class="lgItem"><span class="lgDot" style="background:'+col+'"></span>'+esc(seg.label)+' <b>'+fmt(frac*100,0)+'%</b></div>'});return '<div class="donutBox"><svg viewBox="0 0 140 140" width="140" height="140">'+arcs+'<text x="70" y="66" text-anchor="middle" font-size="10" fill="var(--faint)">Total assets</text><text x="70" y="82" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">$'+fmt(eq.equity,0)+'</text></svg><div class="lg">'+leg+'</div></div>'}
function ppRangeBtns(){var opts=[["1d","Today"],["1w","1 share"],["1m","1 month"],["3m","3 months"],["1y","1 year"],["all","All"]];var r=PP.range||"all";return '<div class="rangeBtns">'+opts.map(o=>'<button class="'+(r===o[0]?"on":"")+'" onclick="ppSetRange(\''+o[0]+'\')">'+o[1]+'</button>').join("")+'</div>'}
window.ppSetRange=(r)=>{PP.range=r;render()};

function ppRefPrice(){
  if(PP.otype==="limit"||PP.otype==="stoplimit"){var l=parseFloat(PP.limit);if(l>0)return l}
  if(PP.otype==="stop"){var s=parseFloat(PP.stop);if(s>0)return s}
  return (PP.quote&&PP.quote.price!=null)?PP.quote.price:0;
}
function ppMaxQty(){
  var px=ppRefPrice();
  if(PP.side==="buy"){if(!px)return 0;return Math.floor(paperCash()/px)}
  var p=ppPos().find(x=>x.ticker===PP.ticker);return p?Math.floor(p.qty):0;
}
function paperEquity(){
  var cash=paperCash(),val=0;
  ppPos().forEach(p=>{var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:p.avg;val+=cur*p.qty});
  return {cash:cash,posVal:val,equity:cash+val};
}
function paperTodayPL(equity){
  var today=new Date().toISOString().slice(0,10);
  var base=null;try{base=JSON.parse(localStorage.getItem("paperDayBase")||"null")}catch(e){}
  if(!base||base.date!==today){base={date:today,eq:equity};try{localStorage.setItem("paperDayBase",JSON.stringify(base))}catch(e){}}
  return equity-base.eq;
}
function paperSnapEquity(equity){
  var h=getList("paperEquityHist");var now=Date.now();var last=h[h.length-1];
  if(!last||now-last.t>1800000||Math.abs(equity-last.eq)>Math.max(1,last.eq*0.002)){
    h.push({t:now,eq:Math.round(equity)});if(h.length>240)h=h.slice(h.length-240);setListLocal("paperEquityHist",h);
  }
}
function ppFill(side,ticker,qty,px,otype){
  var pos=ppPos();var idx=pos.findIndex(x=>x.ticker===ticker);var fee=estFee(side,px*qty);
  if(side==="buy"){
    var cost=px*qty+fee,cash=paperCash();
    if(cost>cash+1e-6)return {ok:false,msg:"Insufficient cash · Holdings $"+fmt(cash,0)};
    paperSetCash(cash-cost);
    if(idx<0)pos.push({ticker:ticker,qty:qty,avg:px});
    else{var tot=pos[idx].qty+qty;pos[idx].avg=(pos[idx].avg*pos[idx].qty+px*qty)/tot;pos[idx].qty=tot}
  }else{
    if(idx<0||pos[idx].qty<qty-1e-9)return {ok:false,msg:"Insufficient shares"};
    var avg=pos[idx].avg;var realized=(px-avg)*qty-fee;
    paperSetCash(paperCash()+px*qty-fee);
    pos[idx].qty-=qty;if(pos[idx].qty<=1e-9)pos.splice(idx,1);
    paperSetNum("paperRealized",paperGetNum("paperRealized",0)+realized);
    var cl=ppClosed();cl.unshift({ts:Date.now(),ticker:ticker,qty:qty,pnl:realized,ret:avg?(px-avg)/avg:0});setList("paperClosed",cl.slice(0,300));
  }
  setList("paperPos",pos);
  var ords=getList("paperOrders");ords.unshift({ts:Date.now(),side:side,ticker:ticker,qty:qty,price:px,fee:fee,type:otype||"market",status:"filled"});setList("paperOrders",ords.slice(0,80));
  return {ok:true};
}
function ppTriggers(o,px){
  if(o.side==="buy"){
    if(o.otype==="limit")return px<=o.limit;
    if(o.otype==="stop")return px>=o.stop;
    if(o.otype==="stoplimit")return px>=o.stop&&px<=o.limit;
  }else{
    if(o.otype==="limit")return px>=o.limit;
    if(o.otype==="stop")return px<=o.stop;
    if(o.otype==="stoplimit")return px<=o.stop&&px>=o.limit;
  }
  return false;
}
function ppExec(o,px){if(o.otype==="limit"||o.otype==="stoplimit")return o.limit;return px}
function ppEvalPending(){
  var pend=ppPending();if(!pend.length)return 0;var filled=0,keep=[];
  pend.forEach(o=>{
    var q=paperQ[o.ticker];var px=(q&&q.price!=null)?q.price:null;
    if(px!=null&&ppTriggers(o,px)){var r=ppFill(o.side,o.ticker,o.qty,ppExec(o,px),o.otype);if(r.ok){filled++;return}}
    keep.push(o);
  });
  if(filled)setList("paperPending",keep);
  return filled;
}
window.refreshPaper=async()=>{
  var b=document.getElementById("ppRefresh");if(b){b.disabled=true;b.textContent="Updating…"}
  var syms={};ppPos().forEach(p=>syms[p.ticker]=1);ppPending().forEach(o=>syms[o.ticker]=1);
  for(var t of Object.keys(syms)){try{paperQ[t]=await finApi("quote",{symbol:t})}catch(e){}}
  var n=ppEvalPending();var oco=ppEvalOCO();if(n)toast("Scheduled order "+n+"items filled ✓");if(oco.length)toast("Auto-filled · "+oco.join(", "));
  if(state.view==="paper")render();
};
function ppStartPoll(){ppStopPoll();_ppPoll=setInterval(()=>{if(state.view==="paper"){var s={};ppPos().forEach(p=>s[p.ticker]=1);ppPending().forEach(o=>s[o.ticker]=1);var ks=Object.keys(s);if(!ks.length)return;Promise.all(ks.map(t=>finApi("quote",{symbol:t}).then(q=>{paperQ[t]=q}).catch(()=>{}))).then(()=>{var n=ppEvalPending();var oco=ppEvalOCO();if(state.view==="paper")render();if(n)toast("Scheduled order "+n+"items filled ✓");if(oco.length)toast("Auto-filled · "+oco.join(", "))})}},20000)}
function ppStopPoll(){if(_ppPoll){clearInterval(_ppPoll);_ppPoll=null}}
window.paperReset=()=>{
  var cur=paperStartAmt();var v=window.prompt("Enter starting capital (virtual dollars).\nExample: 100000, 1000000, 100000000",String(cur));if(v==null)return;
  var n=parseFloat(String(v).replace(/[,$\s]/g,""));if(!n||n<=0){toast("Enter a valid amount");return}
  paperSetNum("paperStart",n);paperSetCash(n);
  setList("paperPos",[]);setList("paperOrders",[]);setList("paperPending",[]);setList("paperClosed",[]);
  setListLocal("paperEquityHist",[]);try{localStorage.removeItem("paperDayBase")}catch(e){}paperSetNum("paperRealized",0);
  paperQ={};toast("Starting capital $"+fmt(n,0)+" reset");render();
};
window.paperShare=async()=>{
  try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}
  try{if(document.fonts&&document.fonts.load){await Promise.all(["700 40px 'Noto Sans KR'","500 30px 'Noto Sans KR'","800 60px Inter"].map(function(fp){return document.fonts.load(fp).catch(function(){})}));await document.fonts.ready}}catch(e){}
  var eq=paperEquity();var start=paperStartAmt();var pnl=eq.equity-start;var pct=start?pnl/start*100:0;var up=pnl>=0;
  var pos=ppPos().slice().sort(function(a,b){var qa=paperQ[a.ticker],qb=paperQ[b.ticker];return ((qb&&qb.price||b.avg)*b.qty)-((qa&&qa.price||a.avg)*a.qty)});
  var top=pos[0]?pos[0].ticker:null;
  var closed=ppClosed().length;
  var C=document.createElement("canvas");C.width=1080;C.height=1080;var g=C.getContext("2d");
  var grd=g.createLinearGradient(0,0,1080,1080);grd.addColorStop(0,"#141A33");grd.addColorStop(.55,"#2A3B7A");grd.addColorStop(1,"#4B2E8A");g.fillStyle=grd;g.fillRect(0,0,1080,1080);
  g.fillStyle="rgba(255,255,255,0.10)";for(var i=0;i<70;i++){g.beginPath();g.arc(Math.random()*1080,Math.random()*1080,Math.random()*2+0.4,0,7);g.fill()}
  g.textAlign="center";
  g.fillStyle="#fff";g.font="800 50px 'Noto Sans KR',Inter,sans-serif";g.fillText("ASTRO IRON",540,155);
  g.font="600 30px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.78)";g.fillText("Paper trading performance",540,210);
  g.fillStyle=up?"#34D399":"#F87171";g.font="800 185px Inter,'Noto Sans KR',sans-serif";g.fillText((pct>=0?"+":"")+pct.toFixed(2)+"%",540,575);
  g.fillStyle="#fff";g.font="800 62px Inter,'Noto Sans KR',sans-serif";g.fillText("$"+Math.round(eq.equity).toLocaleString(),540,675);
  g.font="500 32px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.72)";g.fillText("Total portfolio value · Starting $"+Math.round(start).toLocaleString(),540,730);
  var line2=[];if(top)line2.push("Max holdings "+top);if(closed)line2.push("Liquidated "+closed+" items");
  if(line2.length){g.font="500 34px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.9)";g.fillText(line2.join("  ·  "),540,815)}
  g.fillStyle="rgba(255,255,255,.97)";g.font="800 44px Inter,'Noto Sans KR',sans-serif";g.fillText("astroiron.com",540,975);
  g.font="500 28px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.62)";g.fillText("Free US stock paper trading · AI analysis",540,1022);
  var text="ASTRO IRON paper trading return "+(pct>=0?"+":"")+pct.toFixed(2)+"% (portfolio value $"+Math.round(eq.equity).toLocaleString()+")\nFree US stock paper trading · AI analysis → https://astroiron.com";
  var url="https://astroiron.com/en/";
  C.toBlob(async function(blob){
    var file=null;try{file=new File([blob],"astroiron-return.png",{type:"image/png"})}catch(e){}
    try{if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:text,url:url});return}}catch(e){}
    try{if(navigator.share){await navigator.share({text:text,url:url});return}}catch(e){}
    try{await navigator.clipboard.writeText(text)}catch(e){}
    try{var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="astroiron-return.png";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500)}catch(e){}
    toast("Performance card saved · Share text copied. Show it off to the community!");
  },"image/png");
};
window.paperTradeFrom=(t)=>{switchView("paper");setTimeout(()=>openSheet("buy",t),90)};
window.openSheet=(side,t)=>{
  PP.side=side||"buy";PP.otype="market";PP.qty="";PP.amt="";PP.limit="";PP.stop="";PP.quote=null;PP.mini=null;PP.sl="";PP.tp="";PP.aiComment=null;PP.ticker=(t||"").toUpperCase();
  var sh=document.getElementById("ppSheet");if(!sh){sh=document.createElement("div");sh.id="ppSheet";document.body.appendChild(sh)}
  paintSheet();
  if(PP.ticker)ppLoadQuote(PP.ticker);
  else setTimeout(()=>{var el=document.getElementById("ppTk");if(el)el.focus()},120);
};
window.closeSheet=()=>{var c=document.getElementById("ppSheetCard");if(c){c.classList.remove("up")}var bg=document.getElementById("ppSheet");if(bg){bg.classList.remove("show");setTimeout(()=>{if(bg&&bg.parentNode)bg.parentNode.removeChild(bg)},260)}};
window.ppSetSide=(s)=>{PP.side=s;paintSheet()};
window.ppSetType=(o)=>{PP.otype=o;paintSheet()};
window.ppTkChange=(v)=>{var t=(v||"").trim().toUpperCase();PP.ticker=t;if(/^[A-Z0-9.]{1,6}$/.test(t))ppLoadQuote(t);else{PP.quote=null;PP.mini=null;paintSheet()}};
async function ppLoadQuote(t){
  PP.loadingQ=true;var h=document.getElementById("ppQuoteLine");if(h)h.innerHTML='<span style="color:var(--faint)">Loading current price…</span>';
  try{var q=await finApi("quote",{symbol:t});paperQ[t]=q;PP.quote=q}catch(e){PP.quote=null}
  PP.loadingQ=false;paintSheet();
  try{var r=await finApi("candle",{symbol:t,resolution:"1d"});PP.mini=(r.candles||[]).slice(-40);if(document.getElementById("ppMini"))paintMini()}catch(e){}
}
window.ppQty=(v)=>{PP.qty=v;var px=ppRefPrice();if(px&&v!==""){PP.amt=(parseFloat(v)*px).toFixed(2);var a=document.getElementById("ppAmt");if(a)a.value=PP.amt}else{PP.amt="";var a2=document.getElementById("ppAmt");if(a2)a2.value=""}ppRecalc()};
window.ppAmt=(v)=>{PP.amt=v;var px=ppRefPrice();if(px&&v!==""){PP.qty=String(Math.max(0,Math.floor(parseFloat(v)/px)));var q=document.getElementById("ppQtyIn");if(q)q.value=PP.qty}ppRecalc()};
window.ppSlide=(pct)=>{var mx=ppMaxQty();var q=Math.floor(mx*pct/100);PP.qty=String(q);var qi=document.getElementById("ppQtyIn");if(qi)qi.value=PP.qty;var px=ppRefPrice();PP.amt=px?(q*px).toFixed(2):"";var a=document.getElementById("ppAmt");if(a)a.value=PP.amt;ppRecalc()};
window.ppPrice=(which,v)=>{PP[which]=v;var px=ppRefPrice();if(px&&PP.qty!==""){PP.amt=(parseFloat(PP.qty)*px).toFixed(2);var a=document.getElementById("ppAmt");if(a)a.value=PP.amt}ppRecalc();paintMini()};
function ppRecalc(){
  var px=ppRefPrice();var q=parseFloat(PP.qty)||0;var fill=q*px;var fee=estFee(PP.side,fill);
  var set=(id,html)=>{var e=document.getElementById(id);if(e)e.innerHTML=html};
  set("pp_fill","$"+fmt(fill,2));set("pp_fee","$"+fmt(fee,2)+' <span style="color:var(--faint)">'+(PP.side==="buy"?"(Free)":"(Regulatory fee)")+'</span>');
  set("pp_bp","$"+fmt(paperCash(),0));set("pp_max",fmt(ppMaxQty(),0)+"Week");
  var mx=ppMaxQty();var pct=mx?Math.min(100,Math.round(q/mx*100)):0;var sf=document.getElementById("ppSlideFill");if(sf)sf.style.width=pct+"%";var sr=document.getElementById("ppRange");if(sr&&document.activeElement!==sr)sr.value=pct;
  var btn=document.getElementById("ppSubmit");if(btn){
    var ok=q>0&&px>0;if(PP.side==="buy"&&fill+fee>paperCash()+1e-6)ok=false;
    if((PP.otype==="limit"||PP.otype==="stoplimit")&&!(parseFloat(PP.limit)>0))ok=false;
    if((PP.otype==="stop"||PP.otype==="stoplimit")&&!(parseFloat(PP.stop)>0))ok=false;
    btn.disabled=!ok;btn.style.opacity=ok?"1":".5";
  }
}
function paintMini(){
  var box=document.getElementById("ppMini");if(!box)return;var d=PP.mini;
  if(!d||d.length<2){box.innerHTML='<div style="height:96px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">Preparing chart…</div>';return}
  var cs=d.map(x=>x.c);var mn=Math.min.apply(null,cs),mx=Math.max.apply(null,cs);var pad=(mx-mn)*0.12||1;mn-=pad;mx+=pad;
  var W=520,H=96,n=d.length;var X=i=>i/(n-1)*W;var Y=v=>H-(v-mn)/(mx-mn)*H;
  var up=cs[n-1]>=cs[0];var col=up?"var(--up)":"var(--down)";
  var pts=d.map((x,i)=>X(i).toFixed(1)+","+Y(x.c).toFixed(1)).join(" ");
  var lines="";var pos=ppPos().find(x=>x.ticker===PP.ticker);
  if(pos){var ya=Y(pos.avg);if(ya>=0&&ya<=H)lines+='<line x1="0" y1="'+ya.toFixed(1)+'" x2="'+W+'" y2="'+ya.toFixed(1)+'" stroke="var(--steel)" stroke-width="1" stroke-dasharray="4 3"/><text x="4" y="'+Math.max(10,ya-3).toFixed(1)+'" font-size="9" fill="var(--steel)">Avg. cost $'+fmt(pos.avg)+'</text>'}
  var op=ppRefPrice();if((PP.otype!=="market")&&op){var yo=Y(op);if(yo>=0&&yo<=H)lines+='<line x1="0" y1="'+yo.toFixed(1)+'" x2="'+W+'" y2="'+yo.toFixed(1)+'" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2 2"/><text x="4" y="'+Math.min(H-2,yo+10).toFixed(1)+'" font-size="9" fill="#F59E0B">Order $'+fmt(op)+'</text>'}
  box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="96" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.8"/>'+lines+'</svg>';
}
function paintSheet(){
  var sh=document.getElementById("ppSheet");if(!sh)return;
  var q=PP.quote;var nm=(q&&q.name)?q.name:PP.ticker;var px=(q&&q.price!=null)?q.price:null;var chg=(q&&q.changePercent!=null)?q.changePercent:null;
  var buy=PP.side==="buy";var accent=buy?"var(--up)":"var(--down)";var ss=ppSession();
  var types=[["market","Market"],["limit","Limit"],["stop","Stop"],["stoplimit","Stop-limit"]];
  var needLimit=(PP.otype==="limit"||PP.otype==="stoplimit"),needStop=(PP.otype==="stop"||PP.otype==="stoplimit");
  var quoteLine=px!=null?('<b style="font-family:Inter;font-size:19px">$'+fmt(px)+'</b> <span style="color:'+(chg>=0?"var(--up)":"var(--down)")+';font-size:13px;font-weight:700">'+(chg>=0?"▲":"▼")+" "+fmt(Math.abs(chg||0),2)+'%</span>'):(PP.loadingQ?'<span style="color:var(--faint)">Loading current price…</span>':'<span style="color:var(--faint)">Enter a ticker</span>');
  var priceInputs="";
  if(needLimit)priceInputs+='<div style="flex:1"><label class="ppL">Limit price ($)</label><input class="ppNum" inputmode="decimal" value="'+(PP.limit||"")+'" oninput="ppPrice(\'limit\',this.value)" placeholder="'+(px!=null?fmt(px):"0")+'"></div>';
  if(needStop)priceInputs+='<div style="flex:1"><label class="ppL">Stop price ($)</label><input class="ppNum" inputmode="decimal" value="'+(PP.stop||"")+'" oninput="ppPrice(\'stop\',this.value)" placeholder="'+(px!=null?fmt(px):"0")+'"></div>';
  sh.className="ppSheetBg show";sh.setAttribute("onclick","if(event.target===this)closeSheet()");
  sh.innerHTML='<div id="ppSheetCard" class="ppCard">'
   +'<div class="ppGrab"></div>'
   +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px"><div><div style="font-size:16px;font-weight:800">'+esc(nm||"Order")+(PP.ticker?' <span style="font-family:Inter;color:var(--faint);font-size:13px">'+esc(PP.ticker)+'</span>':"")+'</div><div id="ppQuoteLine" style="margin-top:2px">'+quoteLine+'</div></div><div style="text-align:right;white-space:nowrap"><span class="sessBadge '+ss.k+'">'+ss.t+'</span> <button onclick="closeSheet()" aria-label="Close order panel" style="background:none;border:none;font-size:20px;color:var(--faint);cursor:pointer;line-height:1">×</button></div></div>'
   +(PP.ticker&&PP.quote?"":'<div style="margin-bottom:12px"><input id="ppTk" class="ppNum" style="text-transform:uppercase" value="'+esc(PP.ticker)+'" placeholder="Ticker (e.g., NVDA)" autocomplete="off" onchange="ppTkChange(this.value)" onkeydown="if(event.key===\'Enter\')ppTkChange(this.value)"></div>')
   +'<div class="ppSeg2" style="margin-bottom:12px"><button class="'+(buy?"on buy":"")+'" onclick="ppSetSide(\'buy\')">Buy</button><button class="'+(!buy?"on sell":"")+'" onclick="ppSetSide(\'sell\')">Sell</button></div>'
   +'<div class="ppSeg" style="margin-bottom:12px">'+types.map(t=>'<button class="'+(PP.otype===t[0]?"on":"")+'" onclick="ppSetType(\''+t[0]+'\')">'+t[1]+'</button>').join("")+'</div>'
   +(px!=null?ppBookHTML(px):"")
   +(priceInputs?'<div style="display:flex;gap:8px;margin-bottom:12px">'+priceInputs+'</div>':"")
   +(buy?ppSLTPHTML():"")
   +'<div style="display:flex;gap:8px;margin-bottom:10px"><div style="flex:1"><label class="ppL">Quantity (shares)</label><input id="ppQtyIn" class="ppNum" inputmode="numeric" value="'+esc(PP.qty)+'" oninput="ppQty(this.value)" placeholder="0"></div><div style="flex:1"><label class="ppL">Amount ($)</label><input id="ppAmt" class="ppNum" inputmode="decimal" value="'+esc(PP.amt)+'" oninput="ppAmt(this.value)" placeholder="0"></div></div>'
   +'<div class="ppSlideWrap"><div class="ppSlideTrack"><div id="ppSlideFill" class="ppSlideFill" style="width:0%"></div></div><input id="ppRange" type="range" min="0" max="100" value="0" oninput="ppSlide(this.value)"></div>'
   +'<div class="ppChips">'+[10,25,50,100].map(p=>'<button onclick="ppSlide('+p+')">'+(p===100?"Max":p+"%")+'</button>').join("")+'</div>'
   +'<div id="ppMini" class="ppMiniBox"></div>'
   +ppAIHTML()
   +'<div class="ppRows"><div><span>Buying power</span><b id="pp_bp">$'+fmt(paperCash(),0)+'</b></div><div><span>'+(buy?"Shares available to buy":"Shares held")+'</span><b id="pp_max">'+fmt(ppMaxQty(),0)+'Week</b></div><div><span>Estimated fill amount</span><b id="pp_fill">$0</b></div><div><span>Estimated fee</span><b id="pp_fee">$0</b></div></div>'
   +'<button id="ppSubmit" class="ppBig" style="background:'+accent+'" disabled onclick="ppConfirm()">'+(buy?"Buy order":"Sell order")+'</button>'
   +'<div style="font-size:11px;color:var(--faint);text-align:center;margin-top:8px">'+(PP.otype==="market"?"Fill immediately at the current quote (simulation)":"Automatically fill when conditions are met · Add as a scheduled order")+' · Paper trading</div>'
   +'</div>';
  requestAnimationFrame(()=>{var c=document.getElementById("ppSheetCard");if(c)c.classList.add("up")});
  paintMini();ppRecalc();
}
window.ppConfirm=()=>{
  var px=ppRefPrice();var q=parseFloat(PP.qty)||0;if(q<=0||!px)return;
  var fill=q*px,fee=estFee(PP.side,fill);var buy=PP.side==="buy";
  var tl={market:"Market",limit:"Limit",stop:"Stop",stoplimit:"Stop-limit"}[PP.otype];
  var m=document.getElementById("ppConfirmBg");if(!m){m=document.createElement("div");m.id="ppConfirmBg";document.body.appendChild(m)}
  m.className="ppSheetBg show";m.style.zIndex="70";m.style.alignItems="center";m.setAttribute("onclick","if(event.target===this)this.classList.remove('show')");
  m.innerHTML='<div class="modal" style="max-width:360px" onclick="event.stopPropagation()"><div style="font-size:15px;font-weight:800;margin-bottom:14px">Review order</div>'
   +'<div class="ppRows" style="margin:0 0 16px"><div><span>Side</span><b style="color:'+(buy?"var(--up)":"var(--down)")+'">'+PP.ticker+' '+(buy?"Buy":"Sell")+'</b></div><div><span>Order type</span><b>'+tl+'</b></div><div><span>Shares</span><b>'+fmt(q,0)+'Week</b></div><div><span>'+(PP.otype==="market"?"Estimated price per share":"Order price")+'</span><b>$'+fmt(px)+'</b></div><div><span>Estimated '+(buy?"Buy amount":"Sell amount")+'</span><b>$'+fmt(fill,2)+'</b></div><div><span>Estimated fee</span><b>$'+fmt(fee,2)+'</b></div></div>'
   +'<div style="display:flex;gap:8px"><button onclick="document.getElementById(\'ppConfirmBg\').classList.remove(\'show\')" style="flex:1;padding:12px;border-radius:11px;border:1px solid var(--line-d);background:var(--card);color:var(--ink);font-weight:700">Cancel</button><button onclick="ppSubmit()" style="flex:1.4;padding:12px;border-radius:11px;border:none;background:'+(buy?"var(--up)":"var(--down)")+';color:#fff;font-weight:800">'+(buy?"Confirm buy":"Confirm sell")+'</button></div></div>';
};
window.ppSubmit=()=>{
  try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}
  ppClickSound();
  var cb=document.getElementById("ppConfirmBg");if(cb)cb.classList.remove("show");
  var px=ppRefPrice();var q=parseFloat(PP.qty)||0;if(q<=0||!px)return;
  var side=PP.side,ticker=PP.ticker,otype=PP.otype,sl=parseFloat(PP.sl)||0,tp=parseFloat(PP.tp)||0,lim=parseFloat(PP.limit)||null,stp=parseFloat(PP.stop)||null;
  closeSheet();
  ppFillSequence(()=>{
    if(otype==="market"){
      var r=ppFill(side,ticker,q,px,"market");
      if(!r.ok){toast(r.msg);return}
      if(side==="buy"&&(sl||tp)){var pos=ppPos();var pi=pos.findIndex(x=>x.ticker===ticker);if(pi>=0){if(sl)pos[pi].sl=sl;if(tp)pos[pi].tp=tp;setList("paperPos",pos)}}
      ppClickSound();ppTradeToast(side,ticker,q,px);
    }else{
      var pend=ppPending();pend.unshift({id:Date.now(),ts:Date.now(),side:side,ticker:ticker,qty:q,otype:otype,limit:lim,stop:stp,sl:sl||null,tp:tp||null,status:"pending"});
      setList("paperPending",pend.slice(0,60));
      toast("Scheduled order placed · "+ticker+" "+fmt(q,0)+"shares ✓");setTimeout(refreshPaper,300);
    }
    render();
  });
};
function ppSuccess(msg){
  var o=document.createElement("div");o.className="ppOk";o.innerHTML='<div class="ppOkC"><svg viewBox="0 0 52 52" width="56" height="56"><circle cx="26" cy="26" r="24" fill="none" stroke="var(--up)" stroke-width="3"/><path d="M15 27 l7 7 l15-16" fill="none" stroke="var(--up)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><div style="margin-top:8px;font-weight:800;font-size:14px">'+esc(msg)+'</div></div>';
  document.body.appendChild(o);requestAnimationFrame(()=>o.classList.add("show"));setTimeout(()=>{o.classList.remove("show");setTimeout(()=>o.remove(),300)},1050);
}
window.ppCancel=(id)=>{setList("paperPending",ppPending().filter(o=>o.id!==id));toast("Scheduled order canceled");render()};
window.ppEdit=(id)=>{var o=ppPending().find(x=>x.id===id);if(!o)return;setList("paperPending",ppPending().filter(x=>x.id!==id));openSheet(o.side,o.ticker);setTimeout(()=>{PP.otype=o.otype;PP.qty=String(o.qty);if(o.limit)PP.limit=String(o.limit);if(o.stop)PP.stop=String(o.stop);paintSheet()},140)};
window.ppTab=(t)=>{PP.tab=t;render()};
function ppEquitySpark(range){
  var h=getList("paperEquityHist");
  if(range&&range!=="all"){var _ms={"1d":864e5,"1w":6048e5,"1m":2592e6,"3m":7776e6,"1y":31536e6}[range];if(_ms){var _cut=Date.now()-_ms;var _f=h.filter(x=>x.t>=_cut);if(_f.length>=2)h=_f}}
  if(h.length<2)return '<div style="height:110px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">Your portfolio chart will appear when you start trading</div>';
  var vs=h.map(x=>x.eq);var mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs);var pad=(mx-mn)*0.1||1;mn-=pad;mx+=pad;
  var W=520,H=110,n=h.length;var X=i=>i/(n-1)*W,Y=v=>H-(v-mn)/(mx-mn)*H;var up=vs[n-1]>=vs[0];var col=up?"var(--up)":"var(--down)";
  var pts=h.map((x,i)=>X(i).toFixed(1)+","+Y(x.eq).toFixed(1)).join(" ");
  var start=paperStartAmt();var ys=Y(start);var base=(ys>=0&&ys<=H)?'<line x1="0" y1="'+ys.toFixed(1)+'" x2="'+W+'" y2="'+ys.toFixed(1)+'" stroke="var(--faint)" stroke-width="1" stroke-dasharray="3 3"/>':"";
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="110" preserveAspectRatio="none"><polygon points="0,'+H+' '+pts+' '+W+','+H+'" fill="'+col+'" opacity="0.08"/>'+base+'<polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="2"/></svg>';
}
function renderPaper(){
  ppInjectCSS();
  var eq=paperEquity();var start=paperStartAmt();var pnl=eq.equity-start,pct=start?pnl/start*100:0;
  var invested=0;ppPos().forEach(p=>invested+=p.avg*p.qty);
  var todayPL=paperTodayPL(eq.equity);paperSnapEquity(eq.equity);
  var pos=ppPos();var pend=ppPending();var ords=getList("paperOrders");
  var upPos=pnl>=0;var heroCol=todayPL>=0?"var(--up)":"var(--down)";var tab=PP.tab||"hold";
  var app=myTabs("paper")+`
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><div style="display:flex;align-items:center;gap:8px"><h1 style="margin:0">Paper trading</h1><span class="pill" style="background:color-mix(in srgb,var(--steel) 16%,transparent);color:var(--steel);font-size:10px;font-weight:800">Virtual · Paper trading</span></div><div style="display:flex;gap:6px"><button class="btn-g" onclick="paperShare()" style="color:var(--steel);font-size:12px;font-weight:700">Share performance</button><button class="btn-g" onclick="ppMute()" aria-label="Toggle fill sounds" style="color:var(--faint);font-size:12px">${localStorage.getItem("ppMute")==="1"?"🔇":"🔊"}</button><button class="btn-g" onclick="paperReset()" style="color:var(--faint);font-size:12px">Starting capital · Reset</button></div></div>
  <div class="ppHero">
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      <div><span class="sessBadge ${ppSession().k}" style="margin-bottom:4px;display:inline-block">${ppSession().t}</span><div style="font-size:12.5px;opacity:.7">Total portfolio value</div><div style="font-size:30px;font-weight:800;font-family:Inter;letter-spacing:-.5px">$${fmt(eq.equity,0)}</div>
        <div style="font-size:13px;font-weight:700;margin-top:2px;color:${upPos?"var(--up)":"var(--down)"}">${pnl>=0?"+":""}$${fmt(pnl,0)} · ${pct>=0?"+":""}${fmt(pct,2)}% <span style="opacity:.6;font-weight:500">All</span></div></div>
      <div style="text-align:right"><div style="font-size:11.5px;opacity:.7">Today’s P&L</div><div style="font-size:16px;font-weight:800;color:${heroCol};font-family:Inter">${todayPL>=0?"+":""}$${fmt(todayPL,0)}</div>
        ${pos.length?'<button class="ppRefBtn" id="ppRefresh" onclick="refreshPaper()">↻ Current price</button>':""}</div>
    </div>
    <div class="ppHeroGrid">
      <div><span>Cash held</span><b>$${fmt(eq.cash,0)}</b></div>
      <div><span>Invested amount (cost basis)</span><b>$${fmt(invested,0)}</b></div>
      <div><span>Unrealized gain/loss</span><b style="color:${upPos?"var(--up)":"var(--down)"}">${pnl>=0?"+":""}$${fmt(pnl,0)}</b></div>
    </div>
  </div>
  <div class="ppSeg ppMainSeg">
    <button class="${tab==="hold"?"on":""}" onclick="ppTab('hold')">Holdings ${pos.length?`<i>${pos.length}</i>`:""}</button>
    <button class="${tab==="orders"?"on":""}" onclick="ppTab('orders')">Order history ${pend.length?`<i class="pend">${pend.length}</i>`:""}</button>
    <button class="${tab==="stats"?"on":""}" onclick="ppTab('stats')">Stats</button>
  </div>`;
  if(tab==="hold"){
    if(!pos.length){
      app+=`<div style="border:1px dashed var(--line-d);border-radius:16px;padding:38px 20px;text-align:center;color:var(--faint)"><div style="font-size:40px;line-height:1">📈</div><div style="margin-top:8px;font-size:14px">You do not have any holdings yet.<br/>Use the <b>Place an order</b> below to make your first paper trade.</div></div>`;
    }else{
      app+=`<div class="card" style="padding:14px 16px;margin-bottom:12px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">Portfolio allocation</div>`+ppDonut(pos,eq)+`</div>`;
      app+=`<div class="ppList">`+pos.map(p=>{
        var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:null;var val=(cur||p.avg)*p.qty;
        var pl=cur!=null?(cur-p.avg)*p.qty:null;var plp=cur!=null?(cur-p.avg)/p.avg*100:null;
        var wt=eq.equity?val/eq.equity*100:0;var col=pl>=0?"var(--up)":"var(--down)";
        return `<div class="ppRow">
          <div style="flex:1;min-width:0;cursor:pointer" onclick="loadStock('${p.ticker}')"><div style="font-weight:800;font-family:Inter;font-size:15px">${p.ticker} <span style="font-size:10.5px;color:var(--faint);font-weight:600">Allocation ${fmt(wt,0)}%</span></div><div style="font-size:12px;color:var(--faint)">${fmt(p.qty,0)} shares · Avg. cost $${fmt(p.avg)}${cur!=null?" · Current $"+fmt(cur):""}</div></div>
          <div style="text-align:right;min-width:0">${cur!=null?`<div style="font-weight:800;color:${col};font-family:Inter;font-size:14px">${pl>=0?"+":""}$${fmt(pl,0)}</div><div style="font-size:11.5px;font-weight:700;color:${col}">${plp>=0?"+":""}${fmt(plp,2)}%</div>`:`<div style="font-weight:800;font-family:Inter">$${fmt(val,0)}</div><div style="font-size:11px;color:var(--faint)">Current price needs updating</div>`}</div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-left:10px"><button class="ppMini2 buy" onclick="openSheet('buy','${p.ticker}')">Buy</button><button class="ppMini2 sell" onclick="openSheet('sell','${p.ticker}')">Sell</button></div>
        </div>`;
      }).join("")+`</div>`;
    }
  }else if(tab==="orders"){
    if(pend.length){
      app+=`<div style="font-size:12.5px;font-weight:800;color:var(--faint);margin:4px 2px 8px">Unfilled · Scheduled (${pend.length})</div><div class="ppList">`+pend.map(o=>{
        var tl={limit:"Limit",stop:"Stop",stoplimit:"Stop-limit"}[o.otype];var pr=o.limit||o.stop;
        return `<div class="ppRow"><div style="flex:1"><div style="font-weight:800;font-family:Inter;font-size:14px"><span style="color:${o.side==="buy"?"var(--up)":"var(--down)"}">${o.side==="buy"?"Buy":"Sell"}</span> ${o.ticker} <span class="pillTiny">${tl}</span></div><div style="font-size:12px;color:var(--faint)">${fmt(o.qty,0)} shares · Limit price $${fmt(pr)} · ${new Date(o.ts).toLocaleString("en-US",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div><div style="display:flex;gap:6px"><button class="ppMini2" onclick="ppEdit(${o.id})">Edit</button><button class="ppMini2 sell" onclick="ppCancel(${o.id})">Cancel</button></div></div>`;
      }).join("")+`</div>`;
    }
    app+=`<div style="font-size:12.5px;font-weight:800;color:var(--faint);margin:${pend.length?"18px":"4px"} 2px 8px">Order history</div>`;
    if(!ords.length){app+=`<div style="color:var(--faint);font-size:13px;padding:20px 2px">You do not have any filled orders yet.</div>`;}
    else{app+=`<div class="ppList">`+ords.slice(0,40).map(o=>`<div class="ppRow"><div style="flex:1"><div style="font-weight:700;font-size:13.5px"><span style="color:${o.side==="buy"?"var(--up)":"var(--down)"};font-weight:800">${o.side==="buy"?"Buy":"Sell"}</span> ${o.ticker} ${fmt(o.qty,0)} shares <span class="pillTiny">${({market:"Market",limit:"Limit",stop:"Stop",stoplimit:"Stop-limit"}[o.type])||"Market"}</span></div><div style="font-size:11.5px;color:var(--faint)">${new Date(o.ts).toLocaleString("en-US",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div><div style="text-align:right"><div style="font-weight:700;font-family:Inter;font-size:13px">@ $${fmt(o.price)}</div><div style="font-size:11px;color:var(--faint)">Filled ✓</div></div></div>`).join("")+`</div>`;}
  }else{
    var closed=ppClosed();var n=closed.length;var wins=closed.filter(c=>c.pnl>0).length;
    var winrate=n?wins/n*100:0;var realized=paperGetNum("paperRealized",0);
    var best=n?Math.max.apply(null,closed.map(c=>c.pnl)):0;var worst=n?Math.min.apply(null,closed.map(c=>c.pnl)):0;
    var mon={};closed.forEach(c=>{var k=new Date(c.ts).toISOString().slice(0,7);mon[k]=(mon[k]||0)+c.pnl});
    var mk=Object.keys(mon).sort().slice(-6);
    app+=`<div class="ppStatG">
      <div class="ppStat"><span>Cumulative return</span><b style="color:${pct>=0?"var(--up)":"var(--down)"}">${pct>=0?"+":""}${fmt(pct,2)}%</b></div>
      <div class="ppStat"><span>Realized P&L</span><b style="color:${realized>=0?"var(--up)":"var(--down)"}">${realized>=0?"+":""}$${fmt(realized,0)}</b></div>
      <div class="ppStat"><span>Total liquidation trades</span><b>${n} items</b></div>
      <div class="ppStat"><span>Win rate</span><b>${fmt(winrate,0)}%</b></div>
      <div class="ppStat"><span>Largest gain</span><b style="color:var(--up)">+$${fmt(best,0)}</b></div>
      <div class="ppStat"><span>Largest loss</span><b style="color:var(--down)">$${fmt(worst,0)}</b></div>
    </div>
    <div class="card" style="padding:14px 16px;margin-top:14px"><div style="font-size:13px;font-weight:800;margin-bottom:8px">Portfolio performance</div>${ppRangeBtns()}${ppEquitySpark(PP.range||'all')}</div>`;
    if(mk.length){
      var mmax=Math.max.apply(null,mk.map(k=>Math.abs(mon[k])))||1;
      app+=`<div class="card" style="padding:14px 16px;margin-top:14px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">Monthly realized P&L</div><div style="display:flex;align-items:flex-end;gap:10px;height:96px">`+mk.map(k=>{var v=mon[k];var h=Math.round(Math.abs(v)/mmax*72)+2;var up=v>=0;return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><div style="font-size:10px;font-weight:700;color:${up?"var(--up)":"var(--down)"}">${v>=0?"+":""}${fmt(v,0)}</div><div style="width:70%;height:${h}px;background:${up?"var(--up)":"var(--down)"};border-radius:5px;opacity:.85"></div><div style="font-size:10px;color:var(--faint);margin-top:5px">${k.slice(5)} month</div></div>`}).join("")+`</div></div>`;
    }
    app+=`<div style="font-size:11.5px;color:var(--faint);margin-top:12px;padding:0 2px">Global return rankings are in the works. Showing individual performance for now.</div>`;
  }
  app+=`<p style="font-size:11px;color:var(--faint);margin:16px 2px 2px;line-height:1.6">⚠ Paper trading is for education and practice only. No real cash deposits or withdrawals or actual stock trades take place. Quotes may be delayed or inaccurate. Not investment advice under the 「Capital Markets Act」.</p>
  <div style="height:78px"></div>
  <button class="ppFab" onclick="openSheet('buy','')">＋ Place an order</button>`;
  document.getElementById("app").innerHTML=app;
  if(pos.length&&!Object.keys(paperQ).length)setTimeout(()=>{if(state.view==="paper")refreshPaper()},60);
  ppStartPoll();
}
function ppInjectCSS(){
  if(document.getElementById("ppCSS"))return;
  var s=document.createElement("style");s.id="ppCSS";s.textContent=`
  .ppHero{position:relative;border-radius:18px;padding:18px 20px 16px;margin-bottom:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--steel) 14%,var(--card)),var(--card));border:1px solid var(--line);box-shadow:0 8px 30px rgba(20,30,60,.10),inset 0 1px 0 rgba(255,255,255,.4);overflow:hidden}
  [data-theme="dark"] .ppHero{background:linear-gradient(135deg,rgba(78,168,255,.14),rgba(124,92,255,.10)),rgba(22,26,38,.7);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-color:rgba(255,255,255,.09);box-shadow:0 10px 34px rgba(0,0,0,.4)}
  .ppHero::after{content:"";position:absolute;top:-40px;right:-30px;width:150px;height:150px;background:radial-gradient(circle,color-mix(in srgb,var(--steel) 30%,transparent),transparent 70%);opacity:.5;pointer-events:none}
  .ppHeroGrid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:14px;position:relative}
  .ppHeroGrid>div{background:color-mix(in srgb,var(--card) 60%,transparent);border-radius:11px;padding:9px 11px}
  .ppHeroGrid span{display:block;font-size:11px;color:var(--faint)}.ppHeroGrid b{font-size:14.5px;font-family:Inter;font-weight:800}
  .ppRefBtn{margin-top:6px;font-size:11px;font-weight:700;border:1px solid var(--line-d);background:var(--card);color:var(--faint);padding:4px 9px;border-radius:8px;cursor:pointer}
  .ppMainSeg{margin-bottom:14px}
  .ppSeg{display:flex;gap:4px;background:var(--soft);border-radius:11px;padding:4px}
  .ppSeg>button{flex:1;border:none;background:transparent;color:var(--faint);font-weight:700;font-size:13px;padding:8px 6px;border-radius:8px;cursor:pointer;transition:.18s;display:flex;align-items:center;justify-content:center;gap:5px}
  .ppSeg>button.on{background:var(--card);color:var(--ink);box-shadow:0 2px 8px rgba(0,0,0,.08)}
  .ppSeg>button i{font-style:normal;background:var(--steel);color:#fff;font-size:10px;font-weight:800;padding:0 6px;border-radius:9px;line-height:16px}
  .ppSeg>button i.pend{background:#F59E0B}
  .ppSeg2{display:flex;gap:6px}
  .ppSeg2>button{flex:1;border:1.5px solid var(--line-d);background:var(--card);color:var(--faint);font-weight:800;font-size:15px;padding:11px;border-radius:12px;cursor:pointer;transition:.15s}
  .ppSeg2>button.on.buy{background:var(--up);border-color:var(--up);color:#fff}
  .ppSeg2>button.on.sell{background:var(--down);border-color:var(--down);color:#fff}
  .ppList{display:flex;flex-direction:column;gap:8px}
  .ppRow{display:flex;align-items:center;gap:10px;padding:13px 15px;background:var(--card);border:1px solid var(--line);border-radius:13px;box-shadow:0 2px 10px rgba(20,30,60,.04)}
  .ppMini2{border:1px solid var(--line-d);background:var(--card);color:var(--ink);font-size:11.5px;font-weight:800;padding:5px 11px;border-radius:8px;cursor:pointer;transition:.12s}
  .ppMini2:active{transform:scale(.94)}
  .ppMini2.buy{border-color:color-mix(in srgb,var(--up) 55%,transparent);color:var(--up)}
  .ppMini2.sell{border-color:color-mix(in srgb,var(--down) 55%,transparent);color:var(--down)}
  .pillTiny{font-size:9.5px;font-weight:800;color:var(--faint);border:1px solid var(--line-d);padding:1px 6px;border-radius:20px;vertical-align:middle}
  .ppStatG{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
  @media(max-width:420px){.ppStatG{grid-template-columns:1fr 1fr}}
  .ppStat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 13px}
  .ppStat span{display:block;font-size:11px;color:var(--faint)}.ppStat b{font-size:17px;font-family:Inter;font-weight:800}
  .ppFab{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:40;background:linear-gradient(135deg,var(--steel),color-mix(in srgb,var(--steel) 60%,#6C4CE0));color:#fff;border:none;font-size:15px;font-weight:800;padding:14px 40px;border-radius:30px;box-shadow:0 10px 30px rgba(59,91,219,.4);cursor:pointer;transition:.15s}
  .ppFab:active{transform:translateX(-50%) scale(.96)}
  .ppSheetBg{position:fixed;inset:0;z-index:60;background:rgba(15,20,32,.5);display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .22s;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
  .ppSheetBg.show{opacity:1}
  .ppCard{width:100%;max-width:480px;background:var(--bg);border-radius:22px 22px 0 0;padding:10px 20px 22px;box-shadow:0 -12px 40px rgba(0,0,0,.28);transform:translateY(100%);transition:transform .28s cubic-bezier(.2,.8,.25,1);max-height:92vh;overflow-y:auto}
  .ppCard.up{transform:translateY(0)}
  [data-theme="dark"] .ppCard{background:rgba(20,24,34,.98);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-top:1px solid rgba(255,255,255,.08)}
  .ppGrab{width:38px;height:4px;border-radius:3px;background:var(--line-d);margin:2px auto 12px}
  .ppL{display:block;font-size:11px;color:var(--faint);margin-bottom:4px;font-weight:600}
  .ppNum{width:100%;padding:11px 13px;font-size:15px;border-radius:11px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink);font-family:Inter;font-weight:700}
  .ppNum:focus{outline:none;border-color:var(--steel)}
  .ppSlideWrap{position:relative;height:26px;margin:2px 0 6px;display:flex;align-items:center}
  .ppSlideTrack{position:absolute;left:0;right:0;height:6px;background:var(--soft);border-radius:4px;overflow:hidden}
  .ppSlideFill{height:100%;background:var(--steel);border-radius:4px}
  .ppSlideWrap input[type=range]{position:relative;width:100%;-webkit-appearance:none;background:transparent;margin:0}
  .ppSlideWrap input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid var(--steel);box-shadow:0 2px 6px rgba(0,0,0,.25);cursor:pointer}
  .ppSlideWrap input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid var(--steel);cursor:pointer}
  .ppChips{display:flex;gap:6px;margin-bottom:12px}
  .ppChips>button{flex:1;border:1px solid var(--line-d);background:var(--card);color:var(--faint);font-size:12px;font-weight:700;padding:7px;border-radius:9px;cursor:pointer}
  .ppChips>button:active{background:var(--soft)}
  .ppMiniBox{background:var(--soft);border-radius:11px;padding:8px;margin-bottom:12px;min-height:96px}
  .ppRows{display:flex;flex-direction:column;gap:1px;background:var(--soft);border-radius:12px;padding:6px 0;margin-bottom:14px}
  .ppRows>div{display:flex;justify-content:space-between;padding:7px 14px;font-size:12.5px}
  .ppRows>div span{color:var(--faint)}.ppRows>div b{font-family:Inter}
  .ppBig{width:100%;padding:15px;border:none;border-radius:14px;color:#fff;font-size:16px;font-weight:800;cursor:pointer;transition:.15s;box-shadow:0 6px 18px rgba(0,0,0,.15)}
  .ppBig:active{transform:scale(.98)}
  .ppOk{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(15,20,32,.32);opacity:0;transition:opacity .22s;pointer-events:none}
  .ppOk.show{opacity:1}
  .ppOkC{background:var(--bg);border-radius:20px;padding:26px 34px;text-align:center;box-shadow:0 16px 50px rgba(0,0,0,.3);transform:scale(.8);transition:transform .3s cubic-bezier(.2,1.3,.4,1)}
  .ppOk.show .ppOkC{transform:scale(1)}
  .ppOkC svg path{stroke-dasharray:40;stroke-dashoffset:40;animation:ppCheck .5s .1s forwards}
  .sessBadge{font-size:9.5px;font-weight:800;padding:2px 8px;border-radius:20px;display:inline-block}
  .sessBadge.reg{background:color-mix(in srgb,var(--up) 18%,transparent);color:var(--up)}
  .sessBadge.pre,.sessBadge.post{background:color-mix(in srgb,#F59E0B 22%,transparent);color:#B45309}
  [data-theme="dark"] .sessBadge.pre,[data-theme="dark"] .sessBadge.post{color:#FBBF24}
  .sessBadge.closed{background:var(--soft);color:var(--faint)}
  .obBox{background:var(--soft);border-radius:12px;padding:8px 10px;margin-bottom:12px}
  .obHd{font-size:11px;font-weight:800;color:var(--faint);margin-bottom:4px}
  .obRow{position:relative;display:flex;justify-content:space-between;align-items:center;padding:4px 8px;font-family:Inter;font-size:12px;cursor:pointer;border-radius:6px;overflow:hidden}
  .obRow:active{background:color-mix(in srgb,var(--ink) 8%,transparent)}
  .obBar{position:absolute;top:0;bottom:0;right:0;opacity:.14}
  .obRow.ask .obBar{background:var(--down)}.obRow.bid .obBar{background:var(--up)}
  .obRow .obP{position:relative;font-weight:700}.obRow.ask .obP{color:var(--down)}.obRow.bid .obP{color:var(--up)}
  .obRow .obV{position:relative;color:var(--faint)}
  .obCur{text-align:center;font-size:12px;font-weight:800;padding:4px 0;border-top:1px dashed var(--line-d);border-bottom:1px dashed var(--line-d);margin:3px 0}
  .aiPanel{background:linear-gradient(135deg,color-mix(in srgb,var(--steel) 10%,var(--card)),var(--card));border:1px solid color-mix(in srgb,var(--steel) 30%,var(--line));border-radius:12px;padding:11px 13px;margin-bottom:12px}
  .aiG{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-top:8px}
  .aiG>div{background:color-mix(in srgb,var(--card) 70%,transparent);border-radius:8px;padding:6px 5px;text-align:center}
  .aiG span{display:block;font-size:9px;color:var(--faint)}.aiG b{font-size:14px;font-family:Inter}
  .aiBtn{border:1px solid var(--steel);background:transparent;color:var(--steel);font-size:11.5px;font-weight:700;padding:5px 10px;border-radius:8px;cursor:pointer}
  .oaRow{display:flex;justify-content:space-between;gap:10px;font-size:11.5px}
  .oaRow>span{color:var(--faint);white-space:nowrap}
  .oaRow>b{text-align:right;font-weight:600}
  .donutBox{display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:center}
  .lg{display:flex;flex-direction:column;gap:5px;flex:1;min-width:120px}
  .lgItem{font-size:12px;color:var(--ink)}.lgItem b{font-family:Inter}
  .lgDot{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:middle}
  .ppSpin{width:44px;height:44px;border:4px solid var(--line-d);border-top-color:var(--steel);border-radius:50%;margin:0 auto;animation:ppSpin .7s linear infinite}
  @keyframes ppSpin{to{transform:rotate(360deg)}}
  .rangeBtns{display:flex;gap:5px;margin-bottom:10px;flex-wrap:wrap}
  .rangeBtns>button{border:1px solid var(--line-d);background:var(--card);color:var(--faint);font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:16px;cursor:pointer}
  .rangeBtns>button.on{background:var(--steel);color:#fff;border-color:var(--steel)}
  @keyframes ppCheck{to{stroke-dashoffset:0}}
  `;
  document.head.appendChild(s);
}
function render(){
  if(state.view!=="home")stopHomePoll();
  if(state.view!=="news")stopNewsPoll();
  const views=[["home","Home"],["news","News"],["map","Map"],["cal","Calendar"],["board","Discussion"]];
  document.getElementById("viewnav").innerHTML=views.map(v=>{let c="";if(v[0]==="watchlist"&&getList("watchlist").length)c=` (${getList("watchlist").length})`;if(v[0]==="alerts"){const n=getList("alerts").filter(a=>!a.done).length;if(n)c=` (${n})`}return `<button class="vitem ${state.view===v[0]?"on":""}" role="tab" aria-selected="${state.view===v[0]?"true":"false"}" onclick="switchView('${v[0]}')">${v[1]}${c}</button>`}).join("");
  try{document.querySelectorAll("#bnav button").forEach(function(b){var on=b.getAttribute("data-view")===state.view;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false")})}catch(e){}
  {const bd=document.getElementById("bellDot");if(bd){const n=getList("alerts").filter(a=>!a.done).length;if(n){bd.textContent=n>9?"9+":String(n);bd.style.display="block"}else bd.style.display="none"}}
  const q=document.getElementById("quotaBtn");if(isPro()){q.textContent="PRO";q.className="pro"}else{var _n=Math.max(0,FREE-getUsage());q.textContent=(window.innerWidth<=640?(_n+" uses · PRO"):("Today "+_n+" uses · Premium"));q.className=""}
  if(state.view==="home")renderHome();
  else if(state.view==="stock")renderStock();
  else if(state.view==="market")renderMarket();
  else if(state.view==="watchlist")renderWatchlist();
  else if(state.view==="portfolio")renderPortfolio();
  else if(state.view==="paper")renderPaper();
  else if(state.view==="calc")renderCalc();
  else if(state.view==="board"){renderBoard();try{if(!_fb.ready)initFirebase()}catch(e){}}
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
window.goHome=()=>{state.symbol="";state.error=null;state.data=null;state.tab="overview";closeAc();switchView("home")};

// ═══ 다크모드 ═══
function applyTheme(t){document.documentElement.setAttribute("data-theme",t);localStorage.setItem("theme",t);paintStars();paintParticles()}
document.getElementById("themeBtn").addEventListener("click",()=>{const cur=document.documentElement.getAttribute("data-theme");applyTheme(cur==="dark"?"light":"dark")});
(function(){const saved=localStorage.getItem("theme");if(saved)document.documentElement.setAttribute("data-theme",saved);else if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.setAttribute("data-theme","dark")})();

// 별밭
function paintStars(){const dark=document.documentElement.getAttribute("data-theme")==="dark";const col=dark?"#8FA5D0":"#2B3A55";let s="";for(let i=0;i<80;i++){const x=Math.random()*100,y=Math.random()*100,r=(Math.random()*1.3+.4)*.12,o=(Math.random()*.5+.15)*(1-y/110)*(dark?1.5:1);s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${Math.max(0,o)}"/>`}document.getElementById("stars").innerHTML=s}
const PARTICLE_COUNT=40; // Adjust density: change this value only
function paintParticles(){
  const box=document.getElementById("particles");if(!box)return;
  const dark=document.documentElement.getAttribute("data-theme")==="dark";
  if(!dark){box.innerHTML="";return}
  const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let n=window.innerWidth<640?Math.round(PARTICLE_COUNT*0.6):PARTICLE_COUNT;
  if(reduce)n=Math.min(n,14); // Accessibility: reduce motion and DOM load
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
function inviteLink(){return location.origin+"/en/?ref="+encodeURIComponent(myRefCode())}
function grantPro(days,msg){try{var cur=+localStorage.getItem("proExp")||0;var base=Math.max(cur,Date.now());localStorage.setItem("proExp",String(base+days*86400000));if(msg)toast(msg);try{render()}catch(e){}}catch(e){}}
function flushInviteCredit(){try{var ref=localStorage.getItem("pendingInvite");if(!ref)return;if(!(_fb&&_fb.ready&&_fb.db&&firebase&&firebase.firestore))return;_fb.db.collection("invites").doc(String(ref).slice(0,40)).set({count:firebase.firestore.FieldValue.increment(1),updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}).then(function(){localStorage.removeItem("pendingInvite")}).catch(function(){})}catch(e){}}
function handleRef(){try{
  var u=new URL(location.href);var ref=u.searchParams.get("ref");if(!ref)return;
  u.searchParams.delete("ref");history.replaceState(null,"",u.pathname+(u.search||"")+(u.hash||""));
  if(ref===myRefCode()||localStorage.getItem("refWelcomed"))return;
  localStorage.setItem("refWelcomed","1");localStorage.setItem("referredBy",ref);localStorage.setItem("pendingInvite",ref);
  if(!isPro())grantPro(3,"Invite link welcome! You received 3 days of PRO");
  flushInviteCredit();
}catch(e){}}
window.openInvite=async function(){
  var link=inviteLink();var loggedIn=!!(_fb&&_fb.user);
  var ov=document.getElementById("inviteModal");
  if(!ov){ov=document.createElement("div");ov.id="inviteModal";ov.className="nrov";ov.addEventListener("click",function(e){if(e.target===ov)closeInvite()});document.body.appendChild(ov)}
  ov.innerHTML='<div class="nrcard"><button class="nrx" onclick="closeInvite()" aria-label="Close">✕</button>'+
   '<h2 style="font-size:19px;margin:0 0 6px">Invite friends and get PRO</h2>'+
   '<p style="font-size:13.5px;color:var(--sub);line-height:1.7;margin:0 0 12px">When a friend joins through your link, <b>your friend gets 3 days of PRO</b>and you get <b>7 days for 3 invites · 30 days for 10 invites</b> too.</p>'+
   '<div style="display:flex;gap:8px;margin-bottom:10px"><input id="invLink" readonly value="'+esc(link)+'" style="flex:1;min-width:0;padding:11px 12px;font-size:12.5px;border-radius:10px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="copyInvite()">Copy</button></div>'+
   '<button class="btn" style="width:100%;padding:13px" onclick="shareInvite()">Share with friends</button>'+
   '<div id="invCount" style="font-size:13px;color:var(--sub);margin-top:14px;text-align:center">'+(loggedIn?"Loading invite count…":'<span style="color:var(--faint)">Sign in with Google to accurately track invites across devices.</span>')+'</div>'+
   '<div style="font-size:10.5px;color:var(--faint);margin-top:12px;line-height:1.5">PRO unlocks in-depth AI analysis. Sign in for the most accurate invite count.</div></div>';
  ov.classList.add("show");try{document.body.style.overflow="hidden"}catch(e){}
  if(loggedIn)loadInviteCount();
};
window.closeInvite=function(){var ov=document.getElementById("inviteModal");if(ov)ov.classList.remove("show");try{document.body.style.overflow=""}catch(e){}};
window.copyInvite=function(){var l=inviteLink();if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(l).then(function(){toast("Invite link copied 📋")},function(){toast(l)})}else toast(l)};
window.shareInvite=async function(){try{trackEvent("invite_share",{})}catch(e){}var l=inviteLink();var t="Free app for real-time US stocks and AI analysis: ASTRO IRON! Join with this link and get 3 days of PRO free 🎁";if(navigator.share){try{await navigator.share({title:"ASTRO IRON invite",text:t,url:l});return}catch(e){if(e&&e.name==="AbortError")return}}copyInvite()};
async function loadInviteCount(){try{if(!(_fb&&_fb.ready&&_fb.db&&_fb.user))return;var doc=await _fb.db.collection("invites").doc(_fb.user.uid.slice(0,12)).get();var n=(doc.exists&&doc.data().count)||0;var claimed=+localStorage.getItem("refClaimed")||0;
  if(n>=10&&claimed<10){grantPro(30,"10 invites reached! 30 days of PRO awarded");localStorage.setItem("refClaimed","10")}
  else if(n>=3&&claimed<3){grantPro(7,"🎉 3 invites reached! 7 days of PRO awarded");localStorage.setItem("refClaimed","3")}
  var el=document.getElementById("invCount");if(el)el.innerHTML='Friends invited <b style="color:var(--steel);font-size:16px">'+n+'</b>friends'+(n<3?' · Get 7 days of PRO with 3 invites!':n<10?' · Get 30 days of PRO with 10 invites!':' · Highest tier 🏆');
}catch(e){}}
// ═══ 오늘의 브리핑 공유(카톡 붙여넣기) ═══
async function buildBriefText(){
  var d=new Date();var ds=(d.getMonth()+1)+"Mon "+d.getDate()+"Day";
  var codes=[["US","🇺🇸"],["KR","🇰🇷"],["JP","🇯🇵"],["CN","🇨🇳"]];var picks=[];
  for(var i=0;i<codes.length;i++){var c=codes[i];try{var ck="world_"+c[0];var wd=cGet(ck);if(!wd){wd=await finApi("worldnews",{country:c[0]});cSet(ck,wd)}var it=(wd.news||[])[0];if(it)picks.push({flag:c[1],it:it})}catch(e){}}
  try{if(state.newsKo!==false)await translateTitles(picks.map(function(p){return p.it}))}catch(e){}
  var lines=["📊 "+ds+" US and global market briefing (ASTRO IRON)",""];
  var mkt=aiCache("mkt",720);if(mkt)lines.push("🇺🇸 Market: "+String(mkt).replace(/\s+/g," ").trim(),"");
  lines.push("Top global news today");
  picks.forEach(function(p){lines.push(p.flag+" "+(p.it._ko||p.it.title))});
  lines.push("","Real-time quotes · charts · AI analysis free astroiron.com");
  return lines.join("\n");
}
window.openBrief=async function(){
  try{trackEvent("brief_open",{})}catch(e){}
  var ov=document.getElementById("briefModal");
  if(!ov){ov=document.createElement("div");ov.id="briefModal";ov.className="nrov";ov.addEventListener("click",function(e){if(e.target===ov)closeBrief()});document.body.appendChild(ov)}
  ov.innerHTML='<div class="nrcard"><button class="nrx" onclick="closeBrief()" aria-label="Close">✕</button><h2 style="font-size:18px;margin:0 0 6px">Share today’s briefing</h2><div style="font-size:12px;color:var(--faint);margin-bottom:8px">A handy summary to paste into KakaoTalk or an open chat.</div><textarea id="briefText" readonly style="width:100%;height:210px;padding:12px;font-size:12.5px;line-height:1.6;border-radius:12px;border:1.5px solid var(--line-d);background:var(--soft);color:var(--ink);resize:none">Loading…</textarea><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="flex:1;padding:12px" onclick="copyBrief()">Copy</button><button class="btn-g" style="padding:12px 16px" onclick="shareBrief()">Share</button></div></div>';
  ov.classList.add("show");try{document.body.style.overflow="hidden"}catch(e){}
  var txt=await buildBriefText();window._briefText=txt;var ta=document.getElementById("briefText");if(ta)ta.value=txt;
};
window.closeBrief=function(){var ov=document.getElementById("briefModal");if(ov)ov.classList.remove("show");try{document.body.style.overflow=""}catch(e){}};
window.copyBrief=function(){var t=window._briefText||"";if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){toast("Copied · Paste into KakaoTalk 📋")},function(){toast("Copy failed")})}else toast("Press and hold to copy")};
window.shareBrief=async function(){var t=window._briefText||"";if(navigator.share){try{await navigator.share({text:t});return}catch(e){if(e&&e.name==="AbortError")return}}copyBrief()};
document.getElementById("quotaBtn").addEventListener("click",()=>{if(!isPro())showPro()});
try{document.getElementById("authBtn").addEventListener("click",function(){if(_fb&&_fb.user){try{openAcct()}catch(e){if(window.confirm("Log out?"))fbLogout();}}else{fbLogin();}})}catch(e){}
document.getElementById("proModal").addEventListener("click",hidePro);
document.getElementById("closeModal").addEventListener("click",hidePro);
document.getElementById("unlockBtn").addEventListener("click",async()=>{var raw=document.getElementById("proCode").value.trim();var err=document.getElementById("codeErr");if(!raw){if(err)err.style.display="block";return}try{var r=await fetch("/api/redeem",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:raw})});var d=await r.json().catch(()=>({}));if(d&&d.ok&&d.token){try{localStorage.setItem("proToken",d.token);localStorage.setItem("proExp",String(d.exp||0))}catch(_){}try{trackEvent&&trackEvent("premium_unlock",{via:"server"})}catch(_){}hidePro();render();return}if(d&&!d.unconfigured){if(err)err.style.display="block";return}}catch(e){}if(await sha256(raw.toUpperCase())===PRO_HASH){try{localStorage.setItem("pro",PRO_HASH)}catch(_){}hidePro();render()}else if(err)err.style.display="block"});
document.getElementById("proCode").addEventListener("input",()=>document.getElementById("codeErr").style.display="none");
document.addEventListener("click",e=>{if(!e.target.closest("#searchWrap"))closeAc()});
document.addEventListener("keydown",e=>{if(state.view!=="stock"||!state.data||state.data.private)return;const tag=(e.target&&e.target.tagName||"").toLowerCase();if(tag==="input"||tag==="textarea"||tag==="select")return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){const idx=TABS.findIndex(x=>x[0]===state.tab);if(idx<0)return;const ni=(idx+(e.key==="ArrowRight"?1:-1)+TABS.length)%TABS.length;state.tab=TABS[ni][0];render()}});

// ═══ Firebase 클라우드 동기화 (선택 · config 입력 시 활성화) ═══
// ↓↓↓ Firebase 콘솔 > Project settings >Paste your web app config into this object to enable sign-in and sync.
//     (이 값들은 공개돼도 되는 클라이언트 식별용입니다. 서버 비밀키는 절대 여기 넣지 마세요.)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyD1sOh487RQRmvxOVA6PX2B_JhExbhDMn0",
  authDomain: "astroiron-46437.firebaseapp.com",
  projectId: "astroiron-46437",
  storageBucket: "astroiron-46437.firebasestorage.app",
  messagingSenderId: "1053533695091",
  appId: "1:1053533695091:web:5d69e522e720ce10c1ce06",
  measurementId: "G-RN2MWLZ8D3"
};
const FCM_VAPID_KEY = "BH2MqAi3T0vHDy-6hLwa-vsXO2UU2nG3O1pjVFWdE4iKscSfkkGhMCNVeT1wQ91z2TTvjFDXt8ng8OFpREoZ-PM";
const APPCHECK_KEY = "6Lex8E0tAAAAAD8YcJ3FFjYLWon4E9mwXsy-DoD6"; // Firebase console > App Check > app registration (reCAPTCHA v3) "site key" goes here (public value). Adding it blocks external scripts. // Firebase console > Cloud Messaging > Paste the key pair from Web Push certificates here // Example: {apiKey:"...",authDomain:"xxx.firebaseapp.com",projectId:"xxx",appId:"..."}
let _fb={ready:false,user:null,db:null,auth:null};
function fbEnabled(){return !!(FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey)}
function loadFirebase(){return new Promise((resolve,reject)=>{
  if(window.firebase&&window.firebase.apps)return resolve();
  const urls=["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js"];
  let i=0;const next=()=>{if(i>=urls.length)return resolve();const sc=document.createElement("script");sc.src=urls[i++];sc.onload=next;sc.onerror=()=>reject(new Error("firebase load fail"));document.head.appendChild(sc)};next();
})}
function boardCid(){var c=null;try{c=localStorage.getItem("clientId")}catch(e){}if(!c){c="c"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{localStorage.setItem("clientId",c)}catch(e){}}return c}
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
      _fb.auth.onAuthStateChanged(function(u){_fb.user=u||null;try{updateAuthUI()}catch(e){}try{syncPremiumFromServer()}catch(e){}if(u){try{cloudPull().then(function(){try{if(state.view!=="board")render()}catch(e){}})}catch(e){}}});
    }catch(e){}
    try{await _fb.db.enablePersistence({synchronizeTabs:true})}catch(e){}
    try{if(state.view==="board")render()}catch(e){}
  }catch(e){}
}
window.fbLogin=async()=>{
  if(!fbEnabled()){toast("Sign-in is not configured yet");return}
  if(!_fb.ready){await initFirebase()}
  if(!_fb.auth){toast("Could not initialize sign-in");return}
  try{
    var provider=new firebase.auth.GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});
    await _fb.auth.signInWithPopup(provider);
    toast("Signed in · Sync across devices is on");
  }catch(e){
    var c=(e&&e.code)||"";
    if(c==="auth/operation-not-allowed")toast("Admin setup required: Firebase console >Enable Google sign-in under Authentication");
    else if(c==="auth/unauthorized-domain")toast("Admin setup required: Add astroiron.com to Firebase authorized domains");
    else if(c==="auth/popup-closed-by-user"||c==="auth/cancelled-popup-request"){}
    else if(c==="auth/popup-blocked"){try{await _fb.auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider())}catch(_){toast("Popup blocked. Allow popups, then try again")}}
    else toast("Sign-in failed · Try again in a moment");
  }
};
window.fbLogout=async()=>{try{if(_fb.auth)await _fb.auth.signOut();_fb.user=null;try{updateAuthUI()}catch(e){}toast("Signed out")}catch(e){}};
window.enablePush=async()=>{
  if(!fbEnabled()||!FCM_VAPID_KEY){toast("Push setup is not ready yet (admin VAPID key required)");return}
  if(!_fb.ready){await initFirebase()}
  if(!_fb.user){toast("Please sign in first");try{await window.fbLogin()}catch(e){}if(!_fb.user)return}
  try{
    const perm=await Notification.requestPermission();if(perm!=="granted"){toast("Notification permission required");return}
    if(!_fb.messaging){try{_fb.messaging=firebase.messaging()}catch(e){toast("This browser does not support web push");return}}
    let reg;try{reg=await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js")||await navigator.serviceWorker.register("/firebase-messaging-sw.js")}catch(e){}
    const token=await _fb.messaging.getToken({vapidKey:FCM_VAPID_KEY,serviceWorkerRegistration:reg});
    if(!token){toast("Failed to issue push token");return}
    await _fb.db.collection("users").doc(_fb.user.uid).collection("devices").doc(token).set({platform:String(navigator.userAgent).slice(0,120),createdAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
    toast("Background notifications are on 🔔");render();
  }catch(e){toast("Push setup failed · Check the console (F12) message")}
};

function mergeLists(k,inc){
  if(k==="econRemind"){setListLocal(k,Array.from(new Set([...getList(k),...(Array.isArray(inc)?inc:[])])));return}
  const key=(k==="alerts"||k==="mycal")?"id":"ticker";const m={};[...getList(k),...(Array.isArray(inc)?inc:[])].forEach(it=>{const kk=(it&&it[key]!=null)?String(it[key]):JSON.stringify(it);m[kk]=it});setListLocal(k,Object.values(m));
}
async function cloudPull(){try{const doc=await _fb.db.collection("users").doc(_fb.user.uid).get();const d=(doc.exists&&doc.data().data)||{};["watchlist","portfolio","alerts","econRemind","mycal"].forEach(k=>mergeLists(k,d[k]));await cloudPush()}catch(e){}}
let _cloudT;function cloudPushDebounced(){if(!_fb.ready||!_fb.user)return;clearTimeout(_cloudT);_cloudT=setTimeout(cloudPush,1500)}
async function cloudPush(){if(!_fb.ready||!_fb.user)return;try{await _fb.db.collection("users").doc(_fb.user.uid).set({data:{watchlist:getList("watchlist"),portfolio:getList("portfolio"),alerts:getList("alerts"),econRemind:getList("econRemind"),mycal:getList("mycal"),updatedAt:firebase.firestore.FieldValue.serverTimestamp()}},{merge:true})}catch(e){}}
function updateAuthUI(){var el=document.getElementById("authBtn");if(!el)return;if(_fb&&_fb.user){var nm=_fb.user.displayName||_fb.user.email||"My account";el.textContent="☁ "+String(nm).split(" ")[0].slice(0,10);el.title="Click to log out";}else{el.textContent="Sign in";el.title="Sign in with Google · Sync across devices";}el.style.display=""}
// ═══ 시작(부트) · 방탄 ═══
try{window.addEventListener("hashchange",()=>{if(_hashGuard)return;routeFromHash()})}catch(e){}
try{window.addEventListener("popstate",()=>{if(_hashGuard)return;routeFromHash()})}catch(e){}
window._deferredPrompt=null;
try{window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window._deferredPrompt=e;var b=document.getElementById("installBtn");if(b)b.style.display=""})}catch(e){}
window.pwaInstall=async function(){var e=window._deferredPrompt;if(!e){toast("Use “Add to Home Screen/Install app” in your browser menu");return}try{e.prompt();await e.userChoice}catch(_){}window._deferredPrompt=null;var b=document.getElementById("installBtn");if(b)b.style.display="none"};
try{window.addEventListener("appinstalled",function(){try{trackEvent&&trackEvent("pwa_installed",{})}catch(e){}var b=document.getElementById("installBtn");if(b)b.style.display="none";toast("App installed")})}catch(e){}
function _boot(){
  window._bootT=Date.now();
  // 1) 무조건 화면부터 그린다 (다른 무엇도 이걸 막지 못하게)
  try{handleRef()}catch(e){}
  try{applyThemeIcon()}catch(e){}
  try{ if((location.pathname&&location.pathname!=="/en/"&&location.pathname!=="/en/index.html")||(location.hash&&location.hash.length>1)){routeFromHash()}else{render()} }
  catch(e){ try{state.view="home";render()}catch(_){ try{document.getElementById("app").innerHTML='<div style="padding:40px;text-align:center;color:#888">Could not load the page. Refresh and try again.</div>'}catch(__){} } }
  // 2) 부가기능은 렌더 이후, 각각 격리 (하나가 실패해도 앱은 뜬다)
  try{ if(getList("alerts").filter(a=>!a.done).length)startAlertPoll() }catch(e){}
  try{ checkEconReminders() }catch(e){}
  try{ initGA() }catch(e){}
  try{ if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})} }catch(e){}
  try{ updateAuthUI() }catch(e){}
  try{ _deferHeavy() }catch(e){}
}
function _idle(fn,timeout){try{if(window.requestIdleCallback){requestIdleCallback(function(){try{fn()}catch(e){}},{timeout:timeout})}else{setTimeout(function(){try{fn()}catch(e){}},Math.min(timeout,1200))}}catch(e){try{setTimeout(fn,800)}catch(_){}}}
function _deferHeavy(){
  var fired=false;
  function go(){if(fired)return;fired=true;try{initAds()}catch(e){}try{initFirebase()}catch(e){}}
  ["pointerdown","keydown","scroll","touchstart"].forEach(function(t){try{window.addEventListener(t,go,{passive:true,once:true})}catch(e){}});
  _idle(go,3500);
}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",_boot)}else{_boot()}
