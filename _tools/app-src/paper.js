// ═══ 모의투자 (Paper Trading · 교육용 가상거래) — MTS 개편판 ═══
// 배포 전에 열어 둔 탭(예전 앱)이 이 새 파일을 받으면 서로 맞지 않으므로, 이 화면을 그릴 때 한 번 새로고침해 새 앱으로 엶(주소가 이 화면으로 바뀐 뒤에. 그사이 옮겨 간 다른 화면에서 쓰던 글은 지우지 않음)
function ppOldApp(){try{if(window.APPV==="__APPV__"){sessionStorage.removeItem("ppNew");return false}if(sessionStorage.getItem("ppNew"))return false;sessionStorage.setItem("ppNew","1");window._ppLoad=1;setTimeout(()=>location.reload(),120);return true}catch(e){return false}} // 120: 종목 화면에서 누른 '모의 매수'가 90 뒤에 여는 주문 창을 적어 둘 시간
function ppReopen(){try{const v=JSON.parse(sessionStorage.getItem("ppOpen")||"null");sessionStorage.removeItem("ppOpen");if(v&&Date.now()-v[2]<6e4)setTimeout(()=>openSheet(v[0],v[1]),90)}catch(e){}}
const PAPER_START=100000;
const FEE_RATE_SELL=0.0000206; // SEC 매도 수수료 100만 달러당 $20.60(2026-04-04부터). 요율: sec.gov/rules-regulations/fee-rate-advisories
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
const ppF=v=>{const n=parseFloat(String(v??"").replace(/[,\s$]/g,""));return isFinite(n)?n:0}; // '1,000'을 1로 읽지 않게
const ppN=q=>fmt(q,4),ppS=(v,d=0)=>v==null||isNaN(v)?"—":(+Math.abs(v).toFixed(d)===0?"":v<0?"-":"+")+"$"+fmt2(Math.abs(v),d);
// 예약 주문에 묶인 현금·수량(고치는 중인 주문은 뺌)
function ppHeldBack(side,t){return ppPending().filter(o=>o.side===side&&o.id!==PP.editId&&(side==="buy"||o.ticker===t)).reduce((s,o)=>s+(side==="buy"?o.qty*(o.limit||o.stop||0):o.qty),0)}
function paperFree(){return Math.max(0,paperCash()-ppHeldBack("buy"))}
// 가장 최근 정규장이 열린 시각(뉴욕 9:30). 시세의 '전일 대비'가 이 거래일 기준이므로 오늘 손익도 여기서부터 셈
function ppET(ts){const p={};new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(new Date(ts)).forEach(x=>{p[x.type]=+x.value});return p}
const ppSessStart=(now)=>nyClock.lastOpen(now);
function ppIsToday(){const a=ppET(Date.now()),b=ppET(ppSessStart());return a.day===b.day&&a.month===b.month}
function ppMissing(){return ppPos().filter(p=>!(paperQ[p.ticker]&&paperQ[p.ticker].price>0)).map(p=>p.ticker)}
// 지정가 빠른 선택: 현재가에서 몇 % 떨어진 가격인지만 보여 줌. 실제 호가·잔량 자료가 없으므로 호가창처럼 꾸미지 않음
function ppBookHTML(px){var tick=px<1?0.0001:0.01,r=v=>Math.max(tick,+(Math.round(v/tick)*tick).toFixed(4));return '<div class="obBox"><div class="obHd">⟦지정가 빠른 선택¦Quick limit price⟧ <span style="color:var(--faint);font-weight:500">⟦· 현재가 기준, 실제 호가 아님¦· from the current price, not live bids or asks⟧</span></div><div class="obPick">'+[-3,-1,-0.5,0.5,1,3].map(p=>'<button type="button" class="'+(p<0?"dn":"up")+'" onclick="ppBook('+r(px*(1+p/100))+')"><b>$'+fmtP(r(px*(1+p/100)))+'</b><span>'+(p>0?"+":"")+p+'%</span></button>').join("")+'</div></div>'}
window.ppBook=(pr)=>{if(PP.otype==="market")PP.otype="limit";PP.limit=String(pr);paintSheet()};
window.ppField=(k,v)=>{PP[k]=v};
function ppAIScore(q){if(!q||q.price==null)return null;var chg=q.changePercent;var rng=(q.high!=null&&q.low!=null&&q.price)?(q.high-q.low)/q.price*100:null;var pos=(q.high!=null&&q.low!=null&&q.high>q.low)?(q.price-q.low)/(q.high-q.low):null;var score=50+Math.max(-22,Math.min(22,(chg||0)*4));if(pos!=null)score+=(pos-0.5)*16;score=Math.round(Math.max(1,Math.min(99,score)));var risk=rng==null?"—":(rng>6?"⟦높음¦High⟧":rng>3?"⟦중간¦Medium⟧":"⟦낮음¦Low⟧");return{score:score,risk:risk,rng:rng,pos:pos,chg:chg}}
function ppAIHTML(){var a=ppAIScore(PP.quote);if(!a)return "";var col=a.score>=66?"var(--up)":a.score>=40?"var(--steel)":"var(--down)";return '<div class="aiPanel"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:12px;font-weight:800;color:var(--steel)">⟦참고 지표 · 규칙 계산¦Reference indicators · rule-based⟧</div><span style="font-size:9.5px;color:var(--faint)">⟦실데이터·투자권유 아님¦Real data · Not investment advice⟧</span></div><div class="aiG"><div><span>⟦모멘텀 점수¦Momentum score⟧</span><b style="color:'+col+'">'+a.score+'</b></div><div><span>⟦리스크¦Risk⟧</span><b>'+a.risk+'</b></div><div><span>⟦일중 위치¦Intraday range⟧</span><b>'+(a.pos!=null?fmt(a.pos*100,0)+"%":"—")+'</b></div><div><span>⟦전일대비¦vs. previous close⟧</span><b style="color:'+chgCol(a.chg)+'">'+chgS(a.chg)+'</b></div></div><div id="ppAIComment" style="font-size:12px;color:var(--faint);margin-top:8px">'+(PP.aiComment?esc(PP.aiComment)+' ⟦· 참고용¦· For reference only⟧':'<button class="aiBtn" onclick="ppAIComment()">⟦AI 주문 분석¦AI order analysis⟧</button>')+'</div></div>'}
window.ppAIComment=async()=>{var el=document.getElementById("ppAIComment");if(el)el.innerHTML='<span style="color:var(--faint)">⟦AI 분석 중…¦AI is analyzing…⟧</span>';var q=PP.quote;var ctx={ticker:PP.ticker,price:q&&q.price,changePercent:q&&q.changePercent,high:q&&q.high,low:q&&q.low,open:q&&q.open,prevClose:q&&q.prevClose};var r=await aiApi("order_assist",ctx);var e2=document.getElementById("ppAIComment");if(!e2)return;if(r.aiUnavailable){e2.innerHTML='<span style="color:var(--faint)">⟦지금은 AI 주문 분석을 불러올 수 없어요.¦AI order analysis is unavailable right now.⟧</span>';return}var rk=r.risk||"—";var rc=rk==="⟦높음¦High⟧"?"var(--down)":rk==="⟦낮음¦Low⟧"?"var(--up)":"var(--steel)";var prov=r._provider?(" · "+String(r._provider).toUpperCase()):"";e2.innerHTML='<div style="display:flex;flex-direction:column;gap:5px;margin-top:2px">'+'<div class="oaRow"><span>⟦밸류에이션¦Valuation⟧</span><b>'+esc(r.valuation||"—")+'</b></div>'+'<div class="oaRow"><span>⟦예상 변동성¦Estimated volatility⟧</span><b>'+esc(r.volatility||"—")+'</b></div>'+'<div class="oaRow"><span>⟦손절 참고¦Stop-loss reference⟧</span><b>'+esc(r.suggestStop||"—")+'</b></div>'+'<div class="oaRow"><span>⟦익절 참고¦Take-profit reference⟧</span><b>'+esc(r.suggestTake||"—")+'</b></div>'+'<div class="oaRow"><span>⟦위험도¦Risk level⟧</span><b style="color:'+rc+'">'+esc(rk)+'</b></div>'+(r.opinion?'<div style="font-size:11.5px;color:var(--faint);margin-top:2px">'+esc(r.opinion)+'</div>':"")+'<div style="font-size:10px;color:var(--faint)">⟦참고용·투자권유 아님¦For reference only · Not investment advice⟧'+prov+' ⟦분석¦analysis⟧</div></div>'};
function ppSLTPHTML(){return '<div style="display:flex;gap:8px;margin-bottom:12px"><div style="flex:1"><label class="ppL">⟦손절(-%) · 선택¦Stop loss (-%) · Optional⟧</label><input class="ppNum" inputmode="decimal" value="'+(PP.sl||"")+'" oninput="ppField(\'sl\',this.value)" placeholder="⟦예: 5¦Example: 5⟧"></div><div style="flex:1"><label class="ppL">⟦익절(+%) · 선택¦Take profit (+%) · Optional⟧</label><input class="ppNum" inputmode="decimal" value="'+(PP.tp||"")+'" oninput="ppField(\'tp\',this.value)" placeholder="⟦예: 10¦Example: 10⟧"></div></div>'}
function ppClickSound(){try{if(localStorage.getItem("ppMute")==="1")return;var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ppAC=ppAC||new A();var t=ppAC.currentTime;var o=ppAC.createOscillator(),g=ppAC.createGain();o.type="triangle";o.frequency.setValueAtTime(880,t);o.frequency.exponentialRampToValueAtTime(320,t+0.09);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+0.14);o.connect(g);g.connect(ppAC.destination);o.start(t);o.stop(t+0.15)}catch(e){}}
window.ppMute=()=>{try{localStorage.setItem("ppMute",localStorage.getItem("ppMute")==="1"?"0":"1")}catch(e){}render()};
function ppEvalOCO(){var acts=[];ppPos().slice().forEach(p=>{if(ppOff(p.ticker))return;var q=paperQ[p.ticker];var px=(q&&q.price>0)?q.price:null;if(px==null)return;var k=p.tp>0&&px>=p.avg*(1+p.tp/100)?"tp":p.sl>0&&px<=p.avg*(1-p.sl/100)?"sl":"";if(!k)return;if(ppFill("sell",p.ticker,p.qty,px,k).ok)acts.push(p.ticker+(k==="tp"?" ⟦익절 +¦Take profit +⟧"+p.tp:" ⟦손절 -¦Stop loss -⟧"+p.sl)+"%")});return acts}
function ppDonut(pos,eq){var segs=pos.map(p=>{var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:p.avg;return{label:p.ticker,val:cur*p.qty}});segs.push({label:"⟦현금¦Cash⟧",val:eq.cash});segs.sort((a,b)=>b.val-a.val);var total=segs.reduce((a,b)=>a+b.val,0)||1;var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#5B8DEF","#F59E0B","#8B5CF6"];var r=54,c=2*Math.PI*r,off=0,arcs="",leg="";segs.forEach((seg,i)=>{var frac=seg.val/total;var col=seg.label==="⟦현금¦Cash⟧"?"#94A3B8":pal[i%pal.length];var len=frac*c;arcs+='<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="18" stroke-dasharray="'+len.toFixed(2)+' '+(c-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)"/>';off+=len;leg+='<div class="lgItem"><span class="lgDot" style="background:'+col+'"></span>'+esc(seg.label)+' <b>'+fmt(frac*100,0)+'%</b></div>'});return '<div class="donutBox"><svg viewBox="0 0 140 140" width="140" height="140">'+arcs+'<text x="70" y="66" text-anchor="middle" font-size="10" fill="var(--faint)">⟦총자산¦Total assets⟧</text><text x="70" y="82" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">$'+fmt(eq.equity,0)+'</text></svg><div class="ppLg">'+leg+'</div></div>'}
function ppRangeBtns(){var opts=[["1d","⟦오늘¦Today⟧"],["1w","⟦1주¦1 week⟧"],["1m","⟦1개월¦1 month⟧"],["3m","⟦3개월¦3 months⟧"],["1y","⟦1년¦1 year⟧"],["all","⟦전체¦All⟧"]];var r=PP.range||"all";return '<div class="rangeBtns">'+opts.map(o=>'<button class="'+(r===o[0]?"on":"")+'" onclick="ppSetRange(\''+o[0]+'\')">'+o[1]+'</button>').join("")+'</div>'}
window.ppSetRange=(r)=>{PP.range=r;render()};

function ppRefPrice(){
  if(PP.otype==="limit"||PP.otype==="stoplimit"){var l=ppF(PP.limit);if(l>0)return l}
  if(PP.otype==="stop"){var s=ppF(PP.stop);if(s>0)return s}
  return (PP.quote&&PP.quote.price!=null)?PP.quote.price:0;
}
function ppMaxQty(){
  var px=ppRefPrice();
  if(PP.side==="buy"){if(!px)return 0;return Math.floor(paperFree()/px+1e-9)}
  var p=ppPos().find(x=>x.ticker===PP.ticker);return p?Math.max(0,p.qty-ppHeldBack("sell",PP.ticker)):0;
}
function paperEquity(){
  var cash=paperCash(),val=0;
  ppPos().forEach(p=>{var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:p.avg;val+=cur*p.qty});
  return {cash:cash,posVal:val,equity:cash+val};
}
// 오늘 손익 = 지금 평가액 + 오늘 판 금액 − 오늘 산 금액 − 장 시작 때 갖고 있던 주식의 전일 종가 평가액
function paperTodayPL(){
  var from=ppSessStart(),m={};ppPos().forEach(p=>{m[p.ticker]={q:p.qty,c:0,n:0}});
  getList("paperOrders").forEach(o=>{if(!(o.ts>=from))return;var x=m[o.ticker]||(m[o.ticker]={q:0,c:0,n:0}),s=o.side==="buy"?1:-1;x.n+=s*o.qty;x.c-=s*o.price*o.qty+(o.fee||0)});
  var sum=0;for(var t in m){var x=m[t],q=paperQ[t],held=x.q-x.n;if(x.q>0&&!(q&&q.price>0))return null;if(Math.abs(held)>1e-9&&!(q&&q.prevClose>0))return null;sum+=(x.q>0?x.q*q.price:0)+x.c-(Math.abs(held)>1e-9?held*q.prevClose:0)}
  return sum;
}
function paperSnapEquity(equity){
  var h=getList("paperEquityHist");var now=Date.now();var last=h[h.length-1];
  if(!last||now-last.t>1800000||Math.abs(equity-last.eq)>Math.max(1,last.eq*0.002)){
    h.push({t:now,eq:Math.round(equity)});if(h.length>240)h=h.slice(h.length-240);setListLocal("paperEquityHist",h);
  }
}
function ppFill(side,ticker,qty,px,otype,at){
  var pos=ppPos();var idx=pos.findIndex(x=>x.ticker===ticker);var fee=estFee(side,px*qty);
  if(side==="buy"){
    var cost=px*qty+fee,cash=paperCash();
    if(cost>cash+1e-6)return {ok:false,msg:"⟦현금이 부족해요 · 보유 현금¦Not enough cash · You have⟧ $"+fmt(cash,0)};
    paperSetCash(cash-cost);
    if(idx<0)pos.push({ticker:ticker,qty:qty,avg:px});
    else{var tot=pos[idx].qty+qty;pos[idx].avg=(pos[idx].avg*pos[idx].qty+px*qty)/tot;pos[idx].qty=tot}
  }else{
    if(idx<0||pos[idx].qty<qty-1e-9)return {ok:false,msg:"⟦보유 수량 부족¦Insufficient shares⟧"};
    var avg=pos[idx].avg;var realized=(px-avg)*qty-fee;
    paperSetCash(paperCash()+px*qty-fee);
    pos[idx].qty-=qty;if(pos[idx].qty<=1e-9)pos.splice(idx,1);
    paperSetNum("paperRealized",paperGetNum("paperRealized",0)+realized);
    var cl=ppClosed();cl.unshift({ts:at||Date.now(),ticker:ticker,qty:qty,pnl:realized,ret:avg?(px-avg)/avg:0});setList("paperClosed",cl.slice(0,300));
  }
  setList("paperPos",pos);
  var ords=getList("paperOrders");ords.unshift({ts:at||Date.now(),side:side,ticker:ticker,qty:qty,price:px,fee:fee,type:otype||"market",status:"filled"});setList("paperOrders",ords.slice(0,200));
  return {ok:true};
}
// 스탑리밋은 스탑가에 한 번 닿으면(armed) 그 뒤로는 지정가 주문처럼 기다림
function ppTriggers(o,px){
  var buy=o.side==="buy",lim=buy?px<=o.limit:px>=o.limit,stp=buy?px>=o.stop:px<=o.stop;
  if(o.otype==="limit")return lim;if(o.otype==="stop")return stp;
  if(o.otype==="stoplimit"){if(stp)o.armed=true;return !!o.armed&&lim}
  return false;
}
// 조건에 닿은 예약 주문을 현재가로 체결(지정가보다 유리하면 유리한 값으로). 현금·수량이 모자라면 취소하고 알림
function ppEvalPending(){
  var pend=ppPending();if(!pend.length)return {n:0,drop:[]};var n=0,drop=[],keep=[],was=JSON.stringify(pend);
  pend.slice().reverse().forEach(o=>{
    var q=paperQ[o.ticker];var px=(q&&q.price>0)?q.price:null;
    if(px==null||ppOff(o.ticker)||!ppTriggers(o,px)){keep.unshift(o);return}
    var r=ppFill(o.side,o.ticker,o.qty,px,o.otype);
    if(!r.ok){drop.push(o.ticker+" · "+r.msg);return}
    n++;if(o.side==="buy")ppSetCond(o.ticker,o.sl,o.tp);
  });
  if(JSON.stringify(keep)!==was)setList("paperPending",keep);
  return {n:n,drop:drop};
}
function ppSetCond(t,sl,tp){if(!sl&&!tp)return;var pos=ppPos(),p=pos.find(x=>x.ticker===t);if(!p)return;if(sl)p.sl=sl;if(tp)p.tp=tp;setList("paperPos",pos)}
// ── 화면을 닫은 동안: 마지막으로 확인한 뒤의 정규장 봉을 시간순으로 되짚어, 조건에 닿은 주문을 그때의 가격과 시각으로 체결 ──
// paperSeen(이 기기에만) = {종목: [마지막으로 확인한 시각, 그때 가격, 그때의 보유 모양]}. 기록이 없는 종목은 지금부터 셈.
// 보유 모양(수량·평단·손절·익절)이 기록과 다르면 그사이 사거나 고친 것이므로, 그 앞의 봉으로 손절·익절하지 않음
let _ppHold={},_ppWait=new Set(),_ppTry={},_ppBusy=null; // _ppHold: 액면분할로 보여 멈춘 종목 {종목: {k: 1주가 몇 주로(모르면 0), s: 그때의 기록}}, _ppWait: 값이 크게 달라 봉으로 확인하는 중
const ppOff=t=>t in _ppHold||_ppWait.has(t),ppFar=(a,b)=>a>0&&b>0&&(a/b>1.2||b/a>1.2);
function ppSeen(){try{return JSON.parse(localStorage.getItem("paperSeen")||"{}")||{}}catch(e){return {}}}
const ppSig=t=>{var p=ppPos().find(x=>x.ticker===t);return p?[p.qty,p.avg,p.sl||0,p.tp||0].join("|"):""};
function ppMark(ts,px){var s=ppSeen(),n={},live=new Set(ppPos().concat(ppPending()).map(x=>x.ticker)),now=Date.now();live.forEach(t=>{var q=paperQ[t];if(ts.includes(t)&&!(t in _ppHold))n[t]=[now,(px||{})[t]||(q&&q.price>0?q.price:(s[t]||[])[1]||null),ppSig(t)];else if(s[t])n[t]=s[t]});try{localStorage.setItem("paperSeen",JSON.stringify(n))}catch(e){}}
// 사거나 고치기 전에: 되짚지 않은 구간이 있으면 되짚기부터 끝내고, 분할로 멈춘 종목은 반영할지 먼저 고르게 함
const ppStale=t=>{var s=ppSeen()[t];return !!s&&(Date.now()-s[0]>9e4||_ppWait.has(t))&&ppPos().concat(ppPending()).some(x=>x.ticker===t)};
const ppReady=async t=>{if(ppStale(t))await refreshPaper();if(!(t in _ppHold))return true;toast("⟦액면분할을 반영할지 모의투자 화면에서 먼저 골라 주세요¦Please choose whether to apply the stock split on the paper trading screen first⟧");return false};
// 한 봉 안에서 체결되는 가격. 시가가 이미 조건을 넘었으면 시가, 아니면 정한 가격. 한 봉 안의 앞뒤는 알 수 없으므로 확실한 것만
function ppBarPx(o,b){
  var buy=o.side==="buy",lim=p=>buy?p<=o.limit:p>=o.limit,stp=p=>buy?p>=o.stop:p<=o.stop,good=buy?b.l:b.h,far=buy?b.h:b.l,L=()=>lim(b.o)?b.o:lim(good)?o.limit:null;
  if(o.otype==="limit")return L();if(o.otype==="stop")return stp(b.o)?b.o:stp(far)?o.stop:null;
  if(o.armed||stp(b.o)){o.armed=true;return L()}if(!stp(far))return null;o.armed=true;return lim(o.stop)?o.stop:null; // 봉 중간에 스탑에 닿음: 그 가격이 지정가 안이면 체결, 아니면 다음 봉부터 기다림
}
// 손절·익절. 한 봉에서 둘 다 닿았으면 어느 쪽이 먼저인지 알 수 없어 손절로 봄
function ppBarCond(p,b){var s=p.sl>0?+(p.avg*(1-p.sl/100)).toFixed(4):0,t=p.tp>0?+(p.avg*(1+p.tp/100)).toFixed(4):0;return s&&b.o<=s?[b.o,"sl"]:t&&b.o>=t?[b.o,"tp"]:s&&b.l<=s?[s,"sl"]:t&&b.h>=t?[t,"tp"]:null}
// bars = {종목: [{t(초),o,h,l,c}]}: 종목이 여럿이어도 현금은 하나이므로 모두 시간순으로. ok[종목]=0이면 지금의 손절·익절은 이 봉들보다 나중에 건 것
function ppReplay(bars,ok){
  var out={rows:[],drop:[]},pend=ppPending(),was=JSON.stringify(pend),ev=[];ok=ok||{};
  Object.keys(bars).forEach(t=>bars[t].forEach(b=>ev.push([b.t*1000,t,b])));ev.sort((a,b)=>a[0]-b[0]);
  ev.forEach(([at,t,b])=>{
    var hit=[],p=ppPos().find(x=>x.ticker===t),c=p&&(p.sl||p.tp)&&ok[t]!==0?ppBarCond(p,b):null;
    pend.slice().reverse().forEach(o=>{if(o.ticker===t&&at>=o.ts){var px=ppBarPx(o,b);if(px!=null)hit.push([o,px])}});
    var go=L=>L.forEach(([o,px])=>{
      pend.splice(pend.indexOf(o),1);var had=ppPos().some(x=>x.ticker===t),r=ppFill(o.side,t,o.qty,px,o.otype,at);
      if(!r.ok){out.drop.push(t+" · "+r.msg);return}
      if(o.side==="buy"){ppSetCond(t,o.sl,o.tp);if(!had)ok[t]=1;c=null}out.rows.push([at,o.side,t,o.qty,px]); // 이 봉에서 샀으면 손절·익절은 다음 봉부터
    }),cond=()=>{var n=c&&(ppPos().find(x=>x.ticker===t)||{}).qty;if(n&&ppFill("sell",t,n,c[0],c[1],at).ok)out.rows.push([at,"sell",t,n,c[0]]);c=null};
    go(hit.filter(h=>h[1]===b.o));if(c&&c[1]==="sl")cond();go(hit.filter(h=>h[1]!==b.o));cond(); // 시가에 이미 닿은 주문 → 손절 → 나머지 → 익절
  });
  if(JSON.stringify(pend)!==was)setList("paperPending",pend);return out;
}
// 분할 비율: 흔한 비율 가운데 가장 가까운 것이 4% 안일 때만
function ppSplitK(r){var k=[1.25,4/3,1.5,2,2.5,3,4,5,6,7,8,9,10,12,15,16,18,20,25,30,35,40,50,60,75,80,100,150,200,250].map(k=>[Math.abs((r>1?r:1/r)/k-1),k]).sort((a,b)=>a[0]-b[0])[0];return k[0]<.04?(r>1?k[1]:1/k[1]):0}
async function ppCatchUp(){
  var now=Date.now(),open=ppSessStart(now),seen=ppSeen(),cond=new Set(ppPending().concat(ppPos().filter(p=>p.sl||p.tp)).map(x=>x.ticker)),held=[...new Set(ppPos().concat(ppPending()).map(x=>x.ticker))],bars={},last={},miss=[];
  Object.keys(_ppHold).forEach(t=>{if(!held.includes(t)||_ppHold[t].s!==JSON.stringify([seen[t],ppSig(t)]))delete _ppHold[t]}); // 다 팔았거나 다른 탭에서 이미 고름
  var far=t=>ppFar((paperQ[t]||{}).price,seen[t][1]),need=held.filter(t=>seen[t]&&!(t in _ppHold)&&((cond.has(t)&&now-seen[t][0]>9e4)||far(t)));_ppWait=new Set(need.filter(far)); // 값이 20% 넘게 달라졌으면 방금 확인했어도 봉과 대조
  var one=async t=>{
    if(now-(_ppTry[t]||0)<6e4){miss.push(t);return} // 못 받은 종목은 1분에 한 번만 다시 물음
    var from=seen[t][0],px=seen[t][1],gap=now-from,i=from>=open?0:gap<5184e5?1:gap<2e9?2:gap<72576e5?3:4,c=[],old,
      odd=()=>{var L=c.filter(b=>b.t*1000<=from&&b.t*1000>from-4e8);return px&&L.length&&L.every(b=>px>b.h*1.2||px<b.l/1.2)}; // 되짚을 기간을 덮는 가장 촘촘한 봉
    try{
      for(;i<5;i++){c=((await finApi("candle",{symbol:t,resolution:["1m","5m","15m","1h","1d"][i]})).candles||[]).filter(b=>b.t>0&&b.o>0&&b.l>0&&b.h>0);if(!c.length||(c[0].t*1000<=from&&!(i===0&&odd())))break}
      if(!c.length||(c[c.length-1].t*1000<open&&now-open>9e5))throw 0; // 빈 답이나 멈춘 자료: 확인한 것으로 치지 않음
      old=c.filter(b=>b.t*1000<=from).pop();
      if(old&&odd()){_ppWait.delete(t);_ppHold[t]={k:ppSplitK(px/old.c),s:JSON.stringify([seen[t],ppSig(t)])};return} // 그 앞 며칠의 봉이 모두 그때 본 값과 크게 다름: 그사이 분할·병합으로 과거 값이 바뀐 것(실제 급변이면 앞의 봉은 그때 값과 같음)
      _ppWait.delete(t);bars[t]=c.filter(b=>b.t*1000>=from);last[t]=c[c.length-1].c;
    }catch(e){_ppTry[t]=now;miss.push(t)}
  };
  for(var i=0;i<need.length;i+=4)await Promise.all(need.slice(i,i+4).map(one));
  var s2=ppSeen(),ok={};Object.keys(bars).forEach(t=>{if(!s2[t]||s2[t][0]!==seen[t][0])delete bars[t];else ok[t]=s2[t][2]===ppSig(t)?1:0}); // 그사이 다른 탭이 되짚었으면 그만둠
  var r=ppReplay(bars,ok);ppMark(Object.keys(bars),last);if(r.rows.length)PP.late=r.rows;
  if(r.rows.length)toast("⟦화면을 닫은 동안 ¦⟧"+r.rows.length+"⟦건이 체결됐어요¦ order(s) filled while this screen was closed⟧");
  if(r.drop.length)toast("⟦예약 주문 취소 · ¦Scheduled order canceled · ⟧"+r.drop.join(" / "));
  return miss;
}
// 분할·병합 반영: 수량 ×k, 평단과 주문 가격 ÷k, 닫은 동안은 바뀐 값으로 다시 되짚음. yes=0이면 그대로 두고 자동 체결만 다시 켬
window.ppSplit=(t,yes)=>{var H=_ppHold[t],s=ppSeen(),k=H&&H.k,n=v=>v?+(v/k).toFixed(4):v;delete _ppHold[t];if(!H||H.s!==JSON.stringify([s[t],ppSig(t)])){render();refreshPaper();return} // 다른 탭에서 이미 고름
  if(yes&&k){setList("paperPos",ppPos().map(p=>p.ticker===t?Object.assign(p,{qty:+(p.qty*k).toFixed(6),avg:p.avg/k}):p));setList("paperPending",ppPending().map(o=>o.ticker===t?Object.assign(o,{qty:+(o.qty*k).toFixed(6),limit:n(o.limit),stop:n(o.stop)}):o));s=ppSeen();s[t]=[s[t][0],s[t][1]/k,ppSig(t)];try{localStorage.setItem("paperSeen",JSON.stringify(s))}catch(e){}}else ppMark([t]);render();refreshPaper()};
function ppLateHTML(){
  var h=Object.keys(_ppHold),L=PP.late||[],w=t=>new Intl.DateTimeFormat("⟦ko-KR¦en-US⟧",{⟦timeZone:"Asia/Seoul",¦timeZone:"America/New_York",⟧month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(t);
  return (L.length?'<div class="ppLate" role="status"><b>⟦화면을 닫은 동안 체결된 주문¦Filled while this screen was closed⟧</b>'+L.slice(-5).reverse().map(r=>"<span>"+w(r[0])+"⟦¦ ET⟧ · "+esc(r[2])+" "+(r[1]==="buy"?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧")+" "+ppN(r[3])+"⟦주¦ sh⟧ · $"+fmtP(r[4])+"</span>").join("")+(L.length>5?"<span>⟦외 ¦+⟧"+(L.length-5)+"⟦건¦ more⟧</span>":"")+"</div>":"")+
    (_ppWait.size?'<div class="ppLate" role="status"><b>'+[..._ppWait].map(esc).join(", ")+" · ⟦값이 크게 달라 확인하고 있어요¦checking a large price change⟧</b><span>⟦차트로 확인될 때까지 이 종목의 자동 체결을 잠시 멈췄어요. 1분마다 다시 확인해요.¦Automatic fills for this stock are paused until the chart confirms it. We check again every minute.⟧</span></div>":"")+
    h.map(t=>{var k=_ppHold[t].k,x=k>=1?ppN(k)+":1":"1:"+ppN(1/k),B=(y,s)=>'<button type="button" class="ppRefBtn" onclick="ppSplit(\''+esc(t)+"',"+y+')">'+s+"</button>";return '<div class="ppLate" role="status"><b>'+esc(t)+" · ⟦자동 체결을 멈췄어요¦automatic fills paused⟧</b><span>"+(k?"⟦그사이 "+x+" 액면분할(병합)이 있었던 것으로 보여요. 반영하면 수량은 "+ppN(k)+"배, 평단과 주문 가격은 그만큼 나눠져요.¦It looks like there was a "+x+" stock split. Applying it multiplies shares by "+ppN(k)+" and divides cost and order prices by the same.⟧":"⟦그사이 분할이나 병합이 있었던 것 같지만 비율을 확인하지 못했어요.¦There may have been a stock split, but the ratio couldn’t be confirmed.⟧")+"⟦ 그대로 두면 지금 평단을 기준으로 손절·익절이 바로 체결될 수 있어요.¦ If you keep it as is, stops and targets may fill right away based on your current average cost.⟧"+'</span><span style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">'+(k?B(1,"⟦분할 반영¦Apply split⟧"):"")+B(0,"⟦그대로 두기¦Keep as is⟧")+"</span></div>"}).join("");
}
// 보유·예약·오늘 거래한 종목의 시세를 한 번에. 묶음에서 빠진 종목만 하나씩 다시 받음
async function ppLoadAll(){
  var from=ppSessStart(),s=new Set(ppPos().concat(ppPending(),getList("paperOrders").filter(o=>o.ts>=from)).map(x=>x.ticker)),ks=[...s],got=new Set();if(!ks.length)return got;
  for(var i=0;i<ks.length;i+=30){try{var b=(await finApi("quotes",{symbols:ks.slice(i,i+30).join(",")})).quotes||{};for(var t in b){var v=b[t];if(v.price>0&&v.changePercent!=null){paperQ[t]={price:v.price,changePercent:v.changePercent,prevClose:v.price/(1+v.changePercent/100)};s.delete(t);got.add(t)}}}catch(e){}}
  await Promise.all([...s].slice(0,10).map(t=>finApi("quote",{symbol:t}).then(q=>{if(q&&q.price>0){paperQ[t]=q;got.add(t)}}).catch(()=>{})));
  PP.tried=true;return got;
}
function ppSettle(){
  var r=ppEvalPending(),oco=ppEvalOCO();
  if(r.n)toast("⟦예약 주문 ¦Scheduled orders filled: ⟧"+r.n+"⟦건이 체결됐어요¦⟧");if(oco.length)toast("⟦자동 체결 · ¦Auto-filled · ⟧"+oco.join(", "));if(r.drop.length)toast("⟦예약 주문 취소 · ¦Scheduled order canceled · ⟧"+r.drop.join(" / "));
}
window.refreshPaper=()=>_ppBusy||(_ppBusy=ppRefreshNow().finally(()=>{_ppBusy=null}));
async function ppRefreshNow(){
  var b=document.getElementById("ppRefresh");if(b){b.disabled=true;b.textContent="⟦갱신 중…¦Updating…⟧"}
  const got=await ppLoadAll(),miss=await ppCatchUp();ppSettle();ppMark([...got].filter(t=>!miss.includes(t)));if(state.view==="paper")render();
}
function ppStartPoll(){ppStopPoll();_ppPoll=setInterval(()=>{if(state.view!=="paper"||document.hidden||(!ppPos().length&&!ppPending().length))return;refreshPaper()},20000)}
function ppStopPoll(){if(_ppPoll){clearInterval(_ppPoll);_ppPoll=null}}
window.paperReset=()=>{
  var cur=paperStartAmt();var v=window.prompt("⟦시작 자금(가상 달러)을 입력하세요.\n확인을 누르면 지금까지의 보유·주문·통계가 모두 지워집니다.¦Enter starting capital (virtual dollars).\nPressing OK erases all current holdings, orders and stats.⟧",String(cur));if(v==null)return;
  var n=parseFloat(String(v).replace(/[,$\s]/g,""));if(!n||n<=0){toast("⟦올바른 금액을 입력해 주세요¦Enter a valid amount⟧");return}
  paperSetNum("paperStart",n);paperSetCash(n);
  setList("paperPos",[]);setList("paperOrders",[]);setList("paperPending",[]);setList("paperClosed",[]);
  setListLocal("paperEquityHist",[]);try{localStorage.removeItem("paperDayBase");localStorage.removeItem("paperSeen")}catch(e){}paperSetNum("paperRealized",0);
  paperQ={};PP.late=null;_ppHold={};toast("⟦시작 자금¦Starting capital⟧ $"+fmt(n,0)+"⟦로 초기화했어요¦ reset⟧");render();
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
  g.font="600 30px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.78)";g.fillText("⟦모의투자 성과¦Paper trading performance⟧",540,210);
  g.fillStyle=up?"#34D399":"#F87171";g.font="800 185px Inter,'Noto Sans KR',sans-serif";g.fillText((pct>=0?"+":"")+pct.toFixed(2)+"%",540,575);
  g.fillStyle="#fff";g.font="800 62px Inter,'Noto Sans KR',sans-serif";g.fillText("$"+Math.round(eq.equity).toLocaleString(),540,675);
  g.font="500 32px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.72)";g.fillText("⟦총 평가자산 · 시작¦Total portfolio value · Starting⟧ $"+Math.round(start).toLocaleString(),540,730);
  var line2=[];if(top)line2.push("⟦최대 보유¦Max holdings⟧ "+top);if(closed)line2.push("⟦청산¦Liquidated⟧ "+closed+"⟦건¦ items⟧");
  if(line2.length){g.font="500 34px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.9)";g.fillText(line2.join("  ·  "),540,815)}
  g.fillStyle="rgba(255,255,255,.97)";g.font="800 44px Inter,'Noto Sans KR',sans-serif";g.fillText("astroiron.com",540,975);
  g.font="500 28px 'Noto Sans KR',sans-serif";g.fillStyle="rgba(255,255,255,.62)";g.fillText("⟦무료 미국주식 모의투자 · AI 분석¦Free US stock paper trading · AI analysis⟧",540,1022);
  var text="⟦ASTRO IRON 모의투자 수익률¦ASTRO IRON paper trading return⟧ "+(pct>=0?"+":"")+pct.toFixed(2)+"⟦% (평가자산¦% (portfolio value⟧ $"+Math.round(eq.equity).toLocaleString()+"⟦)\n무료 미국주식 모의투자·AI 분석 → https://astroiron.com¦)\nFree US stock paper trading · AI analysis → https://astroiron.com⟧";
  var url="⟦https://astroiron.com/¦https://astroiron.com/en/⟧";
  C.toBlob(async function(blob){
    var file=null;try{file=new File([blob],"⟦astroiron-수익률.png¦astroiron-return.png⟧",{type:"image/png"})}catch(e){}
    try{if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:text,url:url});return}}catch(e){}
    try{if(navigator.share){await navigator.share({text:text,url:url});return}}catch(e){}
    try{await navigator.clipboard.writeText(text)}catch(e){}
    try{var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="⟦astroiron-수익률.png¦astroiron-return.png⟧";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500)}catch(e){}
    toast("⟦성과 카드 저장 · 공유 문구 복사됨 커뮤니티에 자랑해 보세요!¦Performance card saved · Share text copied. Show it off to the community!⟧");
  },"image/png");
};
window.paperTradeFrom=(t)=>{switchView("paper");setTimeout(()=>openSheet("buy",t),90)};
window.openSheet=(side,t)=>{
  if(window._ppLoad){try{sessionStorage.setItem("ppOpen",JSON.stringify([side||"buy",t||"",Date.now()]))}catch(e){}return} // 새로고침하는 중 → 끝난 뒤에 엶(ppReopen)
  PP.side=side||"buy";PP.otype="market";PP.qty="";PP.amt="";PP.limit="";PP.stop="";PP.quote=null;PP.mini=null;PP.sl="";PP.tp="";PP.editId=null;PP.qErr=PP.loadingQ=false;PP.aiComment=null;PP.ticker=(t||"").toUpperCase();
  var sh=document.getElementById("ppSheet");if(!sh){sh=document.createElement("div");sh.id="ppSheet";document.body.appendChild(sh)}
  paintSheet();
  if(PP.ticker)ppLoadQuote(PP.ticker);
  else setTimeout(()=>{var el=document.getElementById("ppTk");if(el)el.focus()},120);
};
window.closeSheet=()=>{var c=document.getElementById("ppSheetCard");if(c){c.classList.remove("up")}var bg=document.getElementById("ppSheet");if(bg){bg.classList.remove("show");setTimeout(()=>{if(bg&&!bg.classList.contains("show")&&bg.parentNode)bg.parentNode.removeChild(bg)},260)}};
// 열린 창을 다시 그림. 쓰던 글과 초점은 그대로
function ppPaint(){keepTyping("ppSheet",()=>{var s=document.getElementById("ppSheet");if(s&&s.classList.contains("show"))paintSheet()});ppRecalc()}
window.ppSetSide=(s)=>{PP.side=s;ppPaint()};
window.ppSetType=(o)=>{PP.otype=o;ppPaint()};
// 종목을 정함. 종목 칸에도 그대로 적어 두어, 그 뒤에 고친 글만 '쓰던 글'로 봄
window.ppTkChange=(v)=>{var t=(v||"").trim().toUpperCase(),i=document.getElementById("ppTk");PP.ticker=t;if(i)i.value=i.defaultValue=t;if(/^[A-Z0-9.\-]{1,6}$/.test(t))ppLoadQuote(t);else{PP.loadingQ=false;PP.quote=null;PP.mini=null;PP.qErr=!!t;ppPaint()}};
async function ppLoadQuote(t){
  var no=PP.qNo=(PP.qNo||0)+1;PP.loadingQ=true;PP.qErr=false;PP.quote=null;PP.mini=null;var h=document.getElementById("ppQuoteLine");if(h)h.innerHTML='<span style="color:var(--faint)">⟦현재가 불러오는 중…¦Loading current price…⟧</span>';
  var q=null;try{q=await finApi("quote",{symbol:t})}catch(e){}
  if(PP.qNo!==no||PP.ticker!==t)return; // 그사이 다른 종목으로 바꿨거나 창을 다시 열었으면 늦게 온 시세는 버림
  PP.loadingQ=false;var sh=document.getElementById("ppSheet");if(!sh||!sh.classList.contains("show"))return; // 창을 닫았으면 다시 열지 않음
  var tk=document.getElementById("ppTk"),typing=!!tk&&tk.value!==tk.defaultValue; // 기다리는 동안 종목 칸을 고치기 시작했으면, 앞 종목의 시세는 쓰지 않고 쓰던 글을 남김
  if(typing)PP.ticker=tk.defaultValue="";
  if(!q||!(q.price>0))PP.qErr=true;
  else if(!typing){paperQ[t]=q;PP.quote=q;PP.quoteAt=Date.now();
    var px=ppRefPrice();if(px&&PP.qty!=="")PP.amt=(ppF(PP.qty)*px).toFixed(2);else if(px&&PP.amt!=="")PP.qty=String(Math.max(0,Math.floor(ppF(PP.amt)/px+1e-9)));
  }
  ppPaint();if(typing)ppFind(document.getElementById("ppTk").value);if(PP.qErr||typing)return;
  var d=[];try{d=((await finApi("candle",{symbol:t,resolution:"1d"})).candles||[]).slice(-40)}catch(e){}
  if(PP.qNo===no&&PP.ticker===t){PP.mini=d;paintMini()}
}
// 주문창 종목 찾기: 이름·초성·티커. 비어 있으면 보유·관심종목
window.ppFind=v=>{var b=document.getElementById("ppSug");if(!b)return;v=(v||"").trim();
  var l=v?acLocalItems(v).filter(x=>x.symbol!=="SPACEX").slice(0,6):[...new Map(ppPos().concat(getList("watchlist"),getList("recent")).map(x=>[x.ticker,{symbol:x.ticker,name:showName(x.ticker,x.name||x.ticker)}])).values()].slice(0,8);
  b.innerHTML=l.map(x=>'<button type="button" onclick="ppTkChange(\''+jsq(x.symbol)+'\')"><b>'+esc(x.symbol)+'</b> '+esc(x.name===x.symbol?"":x.name)+'</button>').join("")};
window.ppEnter=v=>{v=(v||"").trim();ppTkChange(resolveExact(v)||(/^[A-Za-z0-9.\-]{1,6}$/.test(v)?v:resolveQuery(v)||v))};
window.ppQty=(v)=>{PP.qty=v;var px=ppRefPrice();if(px&&v!==""){PP.amt=(ppF(v)*px).toFixed(2);var a=document.getElementById("ppAmt");if(a)a.value=PP.amt}else{PP.amt="";var a2=document.getElementById("ppAmt");if(a2)a2.value=""}ppRecalc()};
window.ppAmt=(v)=>{PP.amt=v;var px=ppRefPrice();if(px&&v!==""){PP.qty=String(Math.max(0,Math.floor(ppF(v)/px+1e-9)));var q=document.getElementById("ppQtyIn");if(q)q.value=PP.qty}ppRecalc()};
window.ppSlide=(pct)=>{if(PP.side==="buy"&&!ppRefPrice())return ppRecalc();var mx=ppMaxQty();var q=+pct===100?mx:Math.floor(mx*pct/100);PP.qty=String(q);var qi=document.getElementById("ppQtyIn");if(qi)qi.value=PP.qty;var px=ppRefPrice();PP.amt=px?(q*px).toFixed(2):"";var a=document.getElementById("ppAmt");if(a)a.value=PP.amt;ppRecalc()};
window.ppPrice=(which,v)=>{PP[which]=v;var px=ppRefPrice();if(px&&PP.qty!==""){PP.amt=(ppF(PP.qty)*px).toFixed(2);var a=document.getElementById("ppAmt");if(a)a.value=PP.amt}ppRecalc();paintMini()};
function ppRecalc(){
  var px=ppRefPrice();var q=ppF(PP.qty);var fill=q*px;var fee=estFee(PP.side,fill);
  var set=(id,html)=>{var e=document.getElementById(id);if(e)e.innerHTML=html};
  set("pp_fill","$"+fmtP(fill));set("pp_fee","$"+fmtP(fee)+' <span style="color:var(--faint)">'+(PP.side==="buy"?"⟦(무료)¦(Free)⟧":"⟦(SEC 수수료)¦(SEC fee)⟧")+'</span>');
  set("pp_bp","$"+fmt(paperFree(),0));set("pp_max",ppN(ppMaxQty())+"⟦주¦ shares⟧");
  var mx=ppMaxQty();var pct=mx?Math.min(100,Math.round(q/mx*100)):0;var sf=document.getElementById("ppSlideFill");if(sf)sf.style.width=pct+"%";var sr=document.getElementById("ppRange");if(sr&&document.activeElement!==sr)sr.value=pct;
  var btn=document.getElementById("ppSubmit");if(btn){
    var ok=q>0&&px>0&&!!PP.quote,why="",cur=PP.quote&&PP.quote.price;
    if((PP.otype==="limit"||PP.otype==="stoplimit")&&!(ppF(PP.limit)>0))ok=false;
    if((PP.otype==="stop"||PP.otype==="stoplimit")&&!(ppF(PP.stop)>0))ok=false;
    if(PP.side==="buy"&&fill+fee>paperFree()+1e-6){ok=false;why="⟦주문가능금액을 넘었어요¦This is more than your buying power⟧"}
    if(PP.side==="sell"&&q>mx+1e-9){ok=false;why=mx>0?"⟦팔 수 있는 수량을 넘었어요¦This is more than you can sell⟧":"⟦팔 수 있는 주식이 없어요¦You have no shares to sell⟧"}
    if(ok&&PP.otype!=="market"&&ppTriggers({side:PP.side,otype:PP.otype,limit:ppF(PP.limit),stop:ppF(PP.stop)},cur))why="⟦이미 조건에 닿아 있어 바로 현재가로 체결돼요¦The condition is already met, so this fills right away at the current price⟧";
    btn.disabled=!ok;btn.style.opacity=ok?"1":".5";set("ppWhy",why);
  }
}
function paintMini(){
  var box=document.getElementById("ppMini");if(!box)return;var d=PP.mini;
  if(!d||d.length<2){box.innerHTML=d||PP.qErr?'<div style="height:96px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">⟦차트를 불러오지 못했어요¦Couldn’t load the chart⟧</div>':'<div style="height:96px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">'+(PP.ticker?"⟦차트 준비 중…¦Preparing chart…⟧":"⟦종목을 고르면 차트가 나와요¦Choose a stock to see its chart⟧")+'</div>';return}
  var cs=d.map(x=>x.c);var mn=Math.min.apply(null,cs),mx=Math.max.apply(null,cs);var pad=(mx-mn)*0.12||1;mn-=pad;mx+=pad;
  var W=520,H=96,n=d.length;var X=i=>i/(n-1)*W;var Y=v=>H-(v-mn)/(mx-mn)*H;
  var up=cs[n-1]>=cs[0];var col=up?"var(--up)":"var(--down)";
  var pts=d.map((x,i)=>X(i).toFixed(1)+","+Y(x.c).toFixed(1)).join(" ");
  var lines="";var pos=ppPos().find(x=>x.ticker===PP.ticker);
  if(pos){var ya=Y(pos.avg);if(ya>=0&&ya<=H)lines+='<line x1="0" y1="'+ya.toFixed(1)+'" x2="'+W+'" y2="'+ya.toFixed(1)+'" stroke="var(--steel)" stroke-width="1" stroke-dasharray="4 3"/><text x="4" y="'+Math.max(10,ya-3).toFixed(1)+'" font-size="9" fill="var(--steel)">⟦평단¦Avg. cost⟧ $'+fmtP(pos.avg)+'</text>'}
  var op=ppRefPrice();if((PP.otype!=="market")&&op){var yo=Y(op);if(yo>=0&&yo<=H)lines+='<line x1="0" y1="'+yo.toFixed(1)+'" x2="'+W+'" y2="'+yo.toFixed(1)+'" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2 2"/><text x="4" y="'+Math.min(H-2,yo+10).toFixed(1)+'" font-size="9" fill="#F59E0B">⟦주문¦Order⟧ $'+fmtP(op)+'</text>'}
  box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="96" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.8"/>'+lines+'</svg>';
}
function paintSheet(){
  var sh=document.getElementById("ppSheet");if(!sh)return;
  // 열려 있던 창은 그 자리에서 바꿈: 맨 위로 튀지 않고, 쓰던 칸이 화면에서 움직이지 않게
  var was=sh.classList.contains("show")&&document.getElementById("ppSheetCard"),at=was?was.scrollTop:0,on=was&&was.contains(document.activeElement)&&document.activeElement.id?document.activeElement:null,y=on?on.getBoundingClientRect().top:0;
  var q=PP.quote;var nm=PP.ticker?showName(PP.ticker,q&&q.name):"";var px=(q&&q.price!=null)?q.price:null;var chg=(q&&q.changePercent!=null)?q.changePercent:null;
  var buy=PP.side==="buy";var accent=buy?"var(--up)":"var(--down)";var ss=ppSession();
  var types=[["market","⟦시장가¦Market⟧"],["limit","⟦지정가¦Limit⟧"],["stop","⟦스탑¦Stop⟧"],["stoplimit","⟦스탑리밋¦Stop-limit⟧"]];
  var needLimit=(PP.otype==="limit"||PP.otype==="stoplimit"),needStop=(PP.otype==="stop"||PP.otype==="stoplimit");
  var quoteLine=px!=null?('<b style="font-family:Inter;font-size:19px">$'+fmtP(px)+'</b> <span style="color:'+chgCol(chg)+';font-size:13px;font-weight:700">'+chgTxt(chg)+'</span>'):(PP.loadingQ?'<span style="color:var(--faint)">⟦현재가 불러오는 중…¦Loading current price…⟧</span>':PP.qErr?'<span role="alert" style="color:var(--down)">⟦시세를 찾지 못했어요. 종목을 다시 확인해 주세요.¦No quote found. Check the ticker and try again.⟧</span>':'<span style="color:var(--faint)">⟦종목을 고르세요¦Choose a stock⟧</span>');
  var priceInputs="";
  if(needLimit)priceInputs+='<div style="flex:1"><label class="ppL">⟦지정가(¦Limit price (⟧$)</label><input class="ppNum" inputmode="decimal" value="'+(PP.limit||"")+'" oninput="ppPrice(\'limit\',this.value)" placeholder="'+(px!=null?fmtP(px):"0")+'"></div>';
  if(needStop)priceInputs+='<div style="flex:1"><label class="ppL">⟦스탑가(¦Stop price (⟧$)</label><input class="ppNum" inputmode="decimal" value="'+(PP.stop||"")+'" oninput="ppPrice(\'stop\',this.value)" placeholder="'+(px!=null?fmtP(px):"0")+'"></div>';
  sh.className="ppSheetBg show";sh.setAttribute("onclick","if(event.target===this)closeSheet()");
  sh.innerHTML='<div id="ppSheetCard" class="ppCard up" role="dialog" aria-modal="true" aria-label="⟦모의 주문¦Paper order⟧">'
   +'<div class="ppGrab"></div>'
   +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px"><div><div style="font-size:16px;font-weight:800">'+esc(nm||"⟦주문¦Order⟧")+(PP.ticker&&nm!==PP.ticker?' <span style="font-family:Inter;color:var(--faint);font-size:13px">'+esc(PP.ticker)+'</span>':"")+'</div><div id="ppQuoteLine" style="margin-top:2px">'+quoteLine+'</div></div><div style="text-align:right;white-space:nowrap"><span class="sessBadge '+ss.k+'">'+ss.t+'</span> <button onclick="closeSheet()" aria-label="⟦주문창 닫기¦Close order panel⟧" style="background:none;border:none;font-size:20px;color:var(--faint);cursor:pointer;line-height:1">×</button></div></div>'
   +(PP.ticker&&PP.quote?"":'<div style="margin-bottom:12px"><input id="ppTk" class="ppNum" style="text-transform:uppercase" value="'+esc(PP.ticker)+'" placeholder="⟦종목 이름이나 티커 (예: 엔비디아)¦Stock name or ticker (e.g., NVDA)⟧" aria-label="⟦종목 찾기¦Find a stock⟧" autocomplete="off" oninput="ppFind(this.value)" onkeydown="if(event.key===\'Enter\'&&!event.isComposing)ppEnter(this.value)"><div id="ppSug" class="ppSug"></div></div>')
   +'<div class="ppSeg2" style="margin-bottom:12px"><button class="'+(buy?"on buy":"")+'" onclick="ppSetSide(\'buy\')">⟦매수¦Buy⟧</button><button class="'+(!buy?"on sell":"")+'" onclick="ppSetSide(\'sell\')">⟦매도¦Sell⟧</button></div>'
   +'<div class="ppSeg" style="margin-bottom:12px">'+types.map(t=>'<button class="'+(PP.otype===t[0]?"on":"")+'" onclick="ppSetType(\''+t[0]+'\')">'+t[1]+'</button>').join("")+'</div>'
   +(px!=null?ppBookHTML(px):"")
   +(priceInputs?'<div style="display:flex;gap:8px;margin-bottom:12px">'+priceInputs+'</div>':"")
   +(buy?ppSLTPHTML():"")
   +'<div style="display:flex;gap:8px;margin-bottom:10px"><div style="flex:1"><label class="ppL">⟦수량(주)¦Quantity (shares)⟧</label><input id="ppQtyIn" class="ppNum" inputmode="numeric" value="'+esc(PP.qty)+'" oninput="ppQty(this.value)" placeholder="0"></div><div style="flex:1"><label class="ppL">⟦금액(¦Amount (⟧$)</label><input id="ppAmt" class="ppNum" inputmode="decimal" value="'+esc(PP.amt)+'" oninput="ppAmt(this.value)" placeholder="0"></div></div>'
   +'<div class="ppSlideWrap"><div class="ppSlideTrack"><div id="ppSlideFill" class="ppSlideFill" style="width:0%"></div></div><input id="ppRange" type="range" min="0" max="100" value="0" oninput="ppSlide(this.value)"></div>'
   +'<div class="ppChips">'+[10,25,50,100].map(p=>'<button onclick="ppSlide('+p+')">'+(p===100?"⟦최대¦Max⟧":p+"%")+'</button>').join("")+'</div>'
   +'<div id="ppMini" class="ppMiniBox"></div>'
   +ppAIHTML()
   +'<div class="ppRows"><div><span>⟦주문가능금액¦Buying power⟧</span><b id="pp_bp">$'+fmt(paperFree(),0)+'</b></div><div><span>'+(buy?"⟦구매가능수량¦Shares available to buy⟧":"⟦매도가능수량¦Shares available to sell⟧")+'</span><b id="pp_max">'+ppN(ppMaxQty())+'⟦주¦ shares⟧</b></div><div><span>⟦예상 체결금액¦Estimated fill amount⟧</span><b id="pp_fill">$0</b></div><div><span>⟦예상 수수료¦Estimated fee⟧</span><b id="pp_fee">$0</b></div></div>'
   +'<div id="ppWhy" class="ppWhy" role="status"></div>'
   +'<button id="ppSubmit" class="ppBig" style="background:color-mix(in srgb,'+accent+' 66%,#000)" disabled onclick="ppConfirm()">'+(buy?"⟦매수 주문¦Buy order⟧":"⟦매도 주문¦Sell order⟧")+'</button>'
   +'<div style="font-size:11px;color:var(--faint);text-align:center;margin-top:8px">'+(PP.otype==="market"?(ss.k==="reg"?"⟦현재 시세로 바로 체결(시뮬레이션)¦Fills right away at the current quote (simulation)⟧":"⟦정규장이 아니어서 마지막 시세로 바로 체결해요¦Outside regular hours, this fills at the last quote⟧"):"⟦정규장에서 조건에 닿으면 체결 · 닫아 둔 동안 닿은 것은 다시 열 때 체결해요¦Fills when the condition is met in regular hours · fills reached while closed are applied when you return⟧")+' ⟦· 가상거래¦· Paper trading⟧</div>'
   +'</div>';
  if(was){var card=document.getElementById("ppSheetCard"),same=on&&document.getElementById(on.id);card.scrollTop=at;if(same)card.scrollTop+=same.getBoundingClientRect().top-y}
  paintMini();ppRecalc();if(document.getElementById("ppSug"))ppFind(document.getElementById("ppTk").value);
}
window.ppConfirm=()=>{
  var px=ppRefPrice();var q=ppF(PP.qty);if(q<=0||!px)return;
  var fill=q*px,fee=estFee(PP.side,fill);var buy=PP.side==="buy";
  var tl={market:"⟦시장가¦Market⟧",limit:"⟦지정가¦Limit⟧",stop:"⟦스탑¦Stop⟧",stoplimit:"⟦스탑리밋¦Stop-limit⟧"}[PP.otype];
  var m=document.getElementById("ppConfirmBg");if(!m){m=document.createElement("div");m.id="ppConfirmBg";document.body.appendChild(m)}
  m.className="ppSheetBg show";m.style.zIndex="70";m.style.alignItems="center";m.setAttribute("onclick","if(event.target===this)this.classList.remove('show')");
  m.innerHTML='<div class="modal" style="max-width:360px" onclick="event.stopPropagation()"><div style="font-size:15px;font-weight:800;margin-bottom:14px">⟦주문 확인¦Review order⟧</div>'
   +'<div class="ppRows" style="margin:0 0 16px"><div><span>⟦구분¦Side⟧</span><b style="color:'+(buy?"var(--up)":"var(--down)")+'">'+PP.ticker+' '+(buy?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧")+'</b></div><div><span>⟦주문유형¦Order type⟧</span><b>'+tl+'</b></div><div><span>⟦수량¦Shares⟧</span><b>'+ppN(q)+'⟦주¦ shares⟧</b></div><div><span>'+(PP.otype==="market"?"⟦예상 단가¦Estimated price per share⟧":"⟦주문가¦Order price⟧")+'</span><b>$'+fmtP(px)+'</b></div><div><span>⟦예상¦Estimated⟧ '+(buy?"⟦매수금액¦Buy amount⟧":"⟦매도금액¦Sell amount⟧")+'</span><b>$'+fmtP(fill)+'</b></div><div><span>⟦예상 수수료¦Estimated fee⟧</span><b>$'+fmtP(fee)+'</b></div></div>'
   +'<div style="display:flex;gap:8px"><button onclick="document.getElementById(\'ppConfirmBg\').classList.remove(\'show\')" style="flex:1;padding:12px;border-radius:11px;border:1px solid var(--line-d);background:var(--card);color:var(--ink);font-weight:700">⟦취소¦Cancel⟧</button><button onclick="ppSubmit()" style="flex:1.4;padding:12px;border-radius:11px;border:none;background:color-mix(in srgb,'+(buy?"var(--up)":"var(--down)")+' 66%,#000);color:#fff;font-weight:800">'+(buy?"⟦매수 확정¦Confirm buy⟧":"⟦매도 확정¦Confirm sell⟧")+'</button></div></div>';
};
window.ppSubmit=async()=>{
  var cb=document.getElementById("ppConfirmBg");if(PP.busy||!cb||!cb.classList.contains("show"))return;PP.busy=true; // 확인 창이 열려 있을 때만 체결
  try{
    cb.classList.remove("show");
    var q=ppF(PP.qty),side=PP.side,ticker=PP.ticker,otype=PP.otype,edit=PP.editId,lim=ppF(PP.limit)||null,stp=ppF(PP.stop)||null;
    var pc=v=>{var n=Math.abs(ppF(v));return n>0?n:null},sl=side==="buy"?pc(PP.sl):null,tp=side==="buy"?pc(PP.tp):null;if(sl>=100)sl=null; // '-5'로 적어도 5% 손절
    if(!(q>0)||!ppRefPrice())return;if(!(await ppReady(ticker)))return;const old=ppStale(ticker); // 되짚지 못한 구간이 남았으면 확인한 것으로 적지 않음
    if(edit&&!ppPending().some(o=>o.id===edit)){toast("⟦이미 체결됐거나 취소된 주문이에요¦That order was already filled or canceled⟧");closeSheet();render();return}
    if(otype==="market"){
      // 주문창을 오래 열어 뒀을 수 있어 누른 순간의 시세를 다시 받음
      var fresh=null;try{fresh=await finApi("quote",{symbol:ticker})}catch(e){}
      if(fresh&&fresh.price>0){paperQ[ticker]=fresh}else if(Date.now()-PP.quoteAt>60000){toast("⟦지금 시세를 받지 못해 주문하지 않았어요. 잠시 후 다시 눌러 주세요.¦Couldn’t get a current quote, so nothing was ordered. Please try again shortly.⟧");return}
      var px=fresh&&fresh.price>0?fresh.price:PP.quote.price;
      if(side==="buy"&&px*q>paperFree()&&px*q<paperFree()*1.03)q=Math.floor(paperFree()/px); // '최대'로 담은 뒤 값이 조금 오른 경우
      var r=q>0?ppFill(side,ticker,q,px,"market"):{ok:false,msg:"⟦현금이 부족해요¦Not enough cash⟧"};if(!r.ok){toast(r.msg);return}
      if(edit)setList("paperPending",ppPending().filter(o=>o.id!==edit));
      ppSetCond(ticker,sl,tp);if(!old)ppMark([ticker]);PP.tab="hold";
      ppSuccess(ticker+" "+ppN(q)+"⟦주 ¦ shares ⟧"+(side==="buy"?"⟦매수 체결¦bought⟧":"⟦매도 체결¦sold⟧")+" · $"+fmtP(px));
    }else{
      var pend=ppPending().filter(o=>o.id!==edit);if(pend.length>=60){toast("⟦예약 주문은 60건까지예요¦You can have up to 60 scheduled orders⟧");return}
      pend.unshift({id:Date.now(),ts:Date.now(),side:side,ticker:ticker,qty:q,otype:otype,limit:otype==="stop"?null:lim,stop:otype==="limit"?null:stp,sl:sl,tp:tp,status:"pending"});
      setList("paperPending",pend);if(!old)ppMark([ticker]);PP.tab="orders";
      ppSuccess(ticker+" "+ppN(q)+"⟦주 예약 등록¦ shares · order placed⟧");setTimeout(refreshPaper,300);
    }
    PP.editId=null;closeSheet();try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}ppClickSound();if(state.view==="paper")render();
  }finally{PP.busy=false}
};
function ppSuccess(msg){
  var o=document.createElement("div");o.className="ppOk";o.innerHTML='<div class="ppOkC"><svg viewBox="0 0 52 52" width="56" height="56"><circle cx="26" cy="26" r="24" fill="none" stroke="var(--up)" stroke-width="3"/><path d="M15 27 l7 7 l15-16" fill="none" stroke="var(--up)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><div style="margin-top:8px;font-weight:800;font-size:14px">'+esc(msg)+'</div></div>';
  document.body.appendChild(o);requestAnimationFrame(()=>o.classList.add("show"));setTimeout(()=>{o.classList.remove("show");setTimeout(()=>o.remove(),300)},1050);
}
window.ppCancel=(id)=>{setList("paperPending",ppPending().filter(o=>o.id!==id));toast("⟦예약 주문 취소됨¦Scheduled order canceled⟧");render()};
window.ppEdit=(id)=>{var o=ppPending().find(x=>x.id===id);if(!o)return;openSheet(o.side,o.ticker);PP.editId=id;PP.otype=o.otype;PP.qty=String(o.qty);PP.limit=o.limit?String(o.limit):"";PP.stop=o.stop?String(o.stop):"";PP.sl=o.sl||"";PP.tp=o.tp||"";paintSheet()}; // 새 주문을 확정해야 예전 주문이 바뀜
// 보유 종목의 손절·익절 고치기
window.ppCond=t=>{var p=ppPos().find(x=>x.ticker===t);if(!p)return;var m=document.getElementById("ppConfirmBg");if(!m){m=document.createElement("div");m.id="ppConfirmBg";document.body.appendChild(m)}
  m.className="ppSheetBg show";m.style.zIndex="70";m.style.alignItems="center";m.setAttribute("onclick","if(event.target===this)this.classList.remove('show')");
  m.innerHTML='<div class="modal" role="dialog" aria-label="⟦손절·익절¦Stop loss and take profit⟧" style="max-width:360px"><div style="font-size:15px;font-weight:800;margin-bottom:4px">'+esc(t)+' ⟦손절·익절¦stop loss · take profit⟧</div><div style="font-size:12px;color:var(--sub);margin-bottom:12px">⟦평단¦Avg. cost⟧ $'+fmtP(p.avg)+' ⟦기준. 비우면 해제돼요.¦basis. Leave blank to turn off.⟧</div><div style="display:flex;gap:8px;margin-bottom:14px"><div style="flex:1"><label class="ppL" for="pcSl">⟦손절(-%)¦Stop loss (-%)⟧</label><input id="pcSl" class="ppNum" inputmode="decimal" value="'+(p.sl||"")+'"></div><div style="flex:1"><label class="ppL" for="pcTp">⟦익절(+%)¦Take profit (+%)⟧</label><input id="pcTp" class="ppNum" inputmode="decimal" value="'+(p.tp||"")+'"></div></div><button class="ppBig" style="background:var(--fill)" onclick="ppCondSave(\''+jsq(t)+'\')">⟦저장¦Save⟧</button></div>'};
window.ppCondSave=async t=>{var g=id=>Math.abs(ppF(document.getElementById(id).value)),sl=g("pcSl"),tp=g("pcTp");if(sl>=100){toast("⟦손절은 100%보다 작아야 해요¦Stop loss must be below 100%⟧");return}if(!(await ppReady(t)))return;const old=ppStale(t);
  var pos=ppPos(),p=pos.find(x=>x.ticker===t);if(p){if(sl)p.sl=sl;else delete p.sl;if(tp)p.tp=tp;else delete p.tp;setList("paperPos",pos);if(!old)ppMark([t])}document.getElementById("ppConfirmBg").classList.remove("show");render();refreshPaper()};
window.ppTab=(t)=>{PP.tab=t;render()};
function ppEquitySpark(range){
  var h=getList("paperEquityHist");
  if(range&&range!=="all"){var _ms={"1d":864e5,"1w":6048e5,"1m":2592e6,"3m":7776e6,"1y":31536e6}[range];if(_ms){var _cut=Date.now()-_ms;h=h.filter(x=>x.t>=_cut)}}var none=getList("paperEquityHist").length>1;
  if(h.length<2)return '<div style="height:110px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">'+(none?"⟦이 기간에는 아직 기록이 부족해요¦Not enough history for this period yet⟧":"⟦거래를 시작하면 자산 곡선이 그려져요¦Your portfolio chart will appear when you start trading⟧")+'</div>';
  var vs=h.map(x=>x.eq);var mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs);var pad=(mx-mn)*0.1||1;mn-=pad;mx+=pad;
  var W=520,H=110,n=h.length,t0=h[0].t,tw=h[n-1].t-t0||1;var X=i=>(h[i].t-t0)/tw*W,Y=v=>H-(v-mn)/(mx-mn)*H;var up=vs[n-1]>=vs[0];var col=up?"var(--up)":"var(--down)";
  var pts=h.map((x,i)=>X(i).toFixed(1)+","+Y(x.eq).toFixed(1)).join(" ");
  var start=paperStartAmt();var ys=Y(start);var base=(ys>=0&&ys<=H)?'<line x1="0" y1="'+ys.toFixed(1)+'" x2="'+W+'" y2="'+ys.toFixed(1)+'" stroke="var(--faint)" stroke-width="1" stroke-dasharray="3 3"/>':"";
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="110" preserveAspectRatio="none"><polygon points="0,'+H+' '+pts+' '+W+','+H+'" fill="'+col+'" opacity="0.08"/>'+base+'<polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="2"/></svg>';
}
function renderPaperReal(){if(ppOldApp())return;ppReopen();
  ppInjectCSS();
  var eq=paperEquity();var start=paperStartAmt();var pnl=eq.equity-start,pct=start?pnl/start*100:0;
  var invested=0;ppPos().forEach(p=>invested+=p.avg*p.qty);
  var miss=ppMissing(),todayPL=paperTodayPL(),wait=miss.length>0&&!PP.tried;if(!miss.length)paperSnapEquity(eq.equity);var upl=eq.posVal-invested; // 시세가 다 있을 때만 자산 기록(매수가로 셈한 값이 섞이지 않게)
  var pos=ppPos();var pend=ppPending();var ords=getList("paperOrders");
  var upPos=pnl>=0;var heroCol=todayPL==null?"var(--faint)":todayPL>=0?"var(--up)":"var(--down)";var tab=PP.tab||"hold";
  var app=myTabs("paper")+`
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><div style="display:flex;align-items:center;gap:8px"><h1 style="margin:0">⟦모의투자¦Paper trading⟧</h1><span class="pill" style="background:color-mix(in srgb,var(--steel) 16%,transparent);color:color-mix(in srgb,var(--steel) 80%,var(--ink));font-size:10px;font-weight:800">⟦가상 · 모의¦Virtual · Paper trading⟧</span></div><div style="display:flex;gap:6px"><button class="btn-g" onclick="paperShare()" style="color:var(--steel);font-size:12px;font-weight:700">⟦성과 공유¦Share performance⟧</button><button class="btn-g" onclick="ppMute()" aria-label="⟦체결음 켜기/끄기¦Toggle fill sounds⟧" style="color:var(--faint);font-size:12px">${localStorage.getItem("ppMute")==="1"?"🔇":"🔊"}</button><button class="btn-g" onclick="paperReset()" style="color:var(--faint);font-size:12px">⟦시작자금·초기화¦Starting capital · Reset⟧</button></div></div>
  ${storeNote("device")}
  <div class="ppHero">
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      <div><span class="sessBadge ${ppSession().k}" style="margin-bottom:4px;display:inline-block">${ppSession().t}</span><div style="font-size:12.5px;opacity:.7">⟦총 평가자산¦Total portfolio value⟧</div><div style="font-size:30px;font-weight:800;font-family:Inter;letter-spacing:-.5px">${wait?"…":"$"+fmt(eq.equity,0)}</div>
        <div style="font-size:13px;font-weight:700;margin-top:2px;color:${upPos?"var(--up)":"var(--down)"}">${wait?"⟦시세 불러오는 중¦Loading quotes⟧":ppS(pnl)+" · "+chgS(pct)} <span style="color:var(--sub);font-weight:500">⟦전체¦All⟧</span></div></div>
      <div style="text-align:right"><div style="font-size:11.5px;opacity:.7">${ppIsToday()?"⟦오늘 손익¦Today’s P&L⟧":"⟦최근 거래일 손익¦Last session’s P&L⟧"}</div><div style="font-size:16px;font-weight:800;color:${heroCol};font-family:Inter">${ppS(todayPL)}</div>
        ${pos.length||pend.length?'<button class="ppRefBtn" id="ppRefresh" onclick="refreshPaper()">⟦↻ 현재가¦↻ Current price⟧</button>':""}</div>
    </div>
    <div class="ppHeroGrid">
      <div><span>⟦보유 현금¦Cash held⟧</span><b>$${fmt(eq.cash,0)}</b></div>
      <div><span>⟦투자금(원가)¦Invested amount (cost basis)⟧</span><b>$${fmt(invested,0)}</b></div>
      <div><span>⟦평가손익¦Unrealized gain/loss⟧</span><b style="color:${upl>=0?"var(--up)":"var(--down)"}">${wait?"…":ppS(upl)}</b></div>
    </div>${miss.length&&PP.tried?`<div style="font-size:12px;color:var(--sub);margin-top:10px">⟦시세를 못 받아 매수가로 계산한 종목:¦No quote, so valued at cost:⟧ ${esc(miss.join(", "))}</div>`:""}
  </div>
  ${ppLateHTML()}<div class="ppSeg ppMainSeg">
    <button class="${tab==="hold"?"on":""}" onclick="ppTab('hold')">⟦보유¦Holdings⟧ ${pos.length?`<i>${pos.length}</i>`:""}</button>
    <button class="${tab==="orders"?"on":""}" onclick="ppTab('orders')">⟦주문내역¦Order history⟧ ${pend.length?`<i class="pend">${pend.length}</i>`:""}</button>
    <button class="${tab==="stats"?"on":""}" onclick="ppTab('stats')">⟦통계¦Stats⟧</button>
  </div>`;
  if(tab==="hold"){
    if(!pos.length){
      app+=`<div style="border:1px dashed var(--line-d);border-radius:16px;padding:38px 20px;text-align:center;color:var(--faint)"><div style="font-size:40px;line-height:1">📈</div><div style="margin-top:8px;font-size:14px">⟦아직 보유 종목이 없어요.¦You do not have any holdings yet.⟧<br/>⟦아래¦Use the⟧ <b>⟦주문하기¦Place an order⟧</b>⟦로 첫 모의 매수를 해보세요.¦ below to make your first paper trade.⟧</div></div>`;
    }else{
      app+=`<div class="card" style="padding:14px 16px;margin-bottom:12px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">⟦자산 비중¦Portfolio allocation⟧</div>`+ppDonut(pos,eq)+`</div>`;
      app+=`<div class="ppList">`+pos.map(p=>{
        var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:null;var val=(cur||p.avg)*p.qty;
        var pl=cur!=null?(cur-p.avg)*p.qty:null;var plp=cur!=null?(cur-p.avg)/p.avg*100:null;
        var wt=eq.equity?val/eq.equity*100:0;var col=pl>=0?"var(--up)":"var(--down)";
        return `<div class="ppRow">
          <div style="flex:1;min-width:0;cursor:pointer" onclick="loadStock('${p.ticker}')"><div style="font-weight:800;font-family:Inter;font-size:15px"><button type="button" class="tkb" onclick="event.stopPropagation();loadStock('${p.ticker}')">${p.ticker}</button> <span style="font-size:10.5px;color:var(--faint);font-weight:600">⟦비중¦Allocation⟧ ${fmt(wt,0)}%</span></div><div style="font-size:12px;color:var(--faint)">${ppN(p.qty)}⟦주 · 평단¦ shares · Avg. cost⟧ $${fmtP(p.avg)}${cur!=null?" ⟦· 현재¦· Current⟧ $"+fmtP(cur):""}</div><button class="ppCondB" onclick="event.stopPropagation();ppCond('${p.ticker}')">${p.sl||p.tp?[p.sl?"⟦손절¦Stop⟧ $"+fmtP(p.avg*(1-p.sl/100)):"",p.tp?"⟦익절¦Target⟧ $"+fmtP(p.avg*(1+p.tp/100)):""].filter(Boolean).join(" · "):"⟦＋ 손절·익절¦＋ Stop / target⟧"}</button></div>
          <div style="text-align:right;min-width:0">${cur!=null?`<div style="font-weight:800;color:${col};font-family:Inter;font-size:14px">${ppS(pl)}</div><div style="font-size:11.5px;font-weight:700;color:${col}">${chgS(plp)}</div>`:`<div style="font-weight:800;font-family:Inter">$${fmt(val,0)}</div><div style="font-size:11px;color:var(--faint)">⟦현재가 갱신 필요¦Current price needs updating⟧</div>`}</div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-left:10px"><button class="ppMini2 buy" onclick="openSheet('buy','${p.ticker}')">⟦매수¦Buy⟧</button><button class="ppMini2 sell" onclick="openSheet('sell','${p.ticker}')">⟦매도¦Sell⟧</button></div>
        </div>`;
      }).join("")+`</div>`;
    }
  }else if(tab==="orders"){
    if(pend.length){
      app+=`<div style="font-size:12.5px;font-weight:800;color:var(--faint);margin:4px 2px 8px">⟦미체결 · 예약 (¦Unfilled · Scheduled (⟧${pend.length})</div><div class="ppList">`+pend.map(o=>{
        var tl={limit:"⟦지정가¦Limit⟧",stop:"⟦스탑¦Stop⟧",stoplimit:"⟦스탑리밋¦Stop-limit⟧"}[o.otype];var pr=[o.stop?"⟦스탑¦Stop⟧ $"+fmtP(o.stop):"",o.limit?"⟦지정가¦Limit⟧ $"+fmtP(o.limit):"",o.sl?"⟦손절¦SL⟧ -"+o.sl+"%":"",o.tp?"⟦익절¦TP⟧ +"+o.tp+"%":""].filter(Boolean).join(" · "),cq=paperQ[o.ticker];
        return `<div class="ppRow"><div style="flex:1"><div style="font-weight:800;font-family:Inter;font-size:14px"><span style="color:${o.side==="buy"?"var(--up)":"var(--down)"}">${o.side==="buy"?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧"}</span> ${o.ticker} <span class="pillTiny">${tl}</span></div><div style="font-size:12px;color:var(--faint)">${ppN(o.qty)}⟦주¦ shares⟧ · ${pr}${cq&&cq.price?" · ⟦현재¦Now⟧ $"+fmtP(cq.price):""} · ${new Date(o.ts).toLocaleString("⟦ko-KR¦en-US⟧",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div><div style="display:flex;gap:6px"><button class="ppMini2" onclick="ppEdit(${o.id})">⟦수정¦Edit⟧</button><button class="ppMini2 sell" onclick="ppCancel(${o.id})">⟦취소¦Cancel⟧</button></div></div>`;
      }).join("")+`</div><div style="font-size:11.5px;color:var(--sub);margin:8px 2px 0;line-height:1.6">⟦예약·손절·익절은 이 화면을 열어 둔 동안 20초마다 확인해요. 닫아 둔 동안은 다시 열 때 정규장 차트를 되짚어, 닿은 주문을 그때 가격으로 체결해요. 다음 날 크게 뛰거나 떨어져 시작했으면 그 시작 가격이에요.¦Scheduled orders, stops and targets are checked every 20 seconds while this screen is open. When you come back, regular-session chart data is replayed and orders whose price was reached are filled at that price, or at the opening price if the stock gapped past it.⟧</div>`;
    }
    app+=`<div style="font-size:12.5px;font-weight:800;color:var(--faint);margin:${pend.length?"18px":"4px"} 2px 8px">⟦체결 내역¦Filled orders⟧</div>`;
    if(!ords.length){app+=`<div style="color:var(--faint);font-size:13px;padding:20px 2px">⟦아직 체결된 주문이 없어요.¦You do not have any filled orders yet.⟧</div>`;}
    else{app+=`<div class="ppList">`+ords.slice(0,40).map(o=>`<div class="ppRow"><div style="flex:1"><div style="font-weight:700;font-size:13.5px"><span style="color:${o.side==="buy"?"var(--up)":"var(--down)"};font-weight:800">${o.side==="buy"?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧"}</span> ${o.ticker} ${ppN(o.qty)}⟦주¦ shares⟧ <span class="pillTiny">${({market:"⟦시장가¦Market⟧",limit:"⟦지정가¦Limit⟧",stop:"⟦스탑¦Stop⟧",stoplimit:"⟦스탑리밋¦Stop-limit⟧",sl:"⟦손절¦Stop loss⟧",tp:"⟦익절¦Take profit⟧"}[o.type])||"⟦시장가¦Market⟧"}</span></div><div style="font-size:11.5px;color:var(--faint)">${new Date(o.ts).toLocaleString("⟦ko-KR¦en-US⟧",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div><div style="text-align:right"><div style="font-weight:700;font-family:Inter;font-size:13px">@ $${fmtP(o.price)}</div><div style="font-size:11px;color:var(--faint)">⟦체결 ✓¦Filled ✓⟧</div></div></div>`).join("")+`</div>`;}
  }else{
    var closed=ppClosed();var n=closed.length;var wins=closed.filter(c=>c.pnl>0).length;
    var winrate=n?wins/n*100:0;var realized=paperGetNum("paperRealized",0);
    var best=wins?Math.max.apply(null,closed.map(c=>c.pnl)):null;var worst=closed.some(c=>c.pnl<0)?Math.min.apply(null,closed.map(c=>c.pnl)):null;
    var mon={};closed.forEach(c=>{var _d=new Date(c.ts),k=_d.getFullYear()+"-"+String(_d.getMonth()+1).padStart(2,"0");mon[k]=(mon[k]||0)+c.pnl});
    var mk=Object.keys(mon).sort().slice(-6);
    app+=`<div class="ppStatG">
      <div class="ppStat"><span>⟦누적 수익률¦Cumulative return⟧</span><b style="color:${pct>=0?"var(--up)":"var(--down)"}">${chgS(pct)}</b></div>
      <div class="ppStat"><span>⟦실현손익¦Realized P&L⟧</span><b style="color:${realized>=0?"var(--up)":"var(--down)"}">${ppS(realized)}</b></div>
      <div class="ppStat"><span>⟦매도 횟수¦Sales⟧</span><b>${n}⟦회¦⟧</b></div>
      <div class="ppStat"><span>⟦승률¦Win rate⟧</span><b>${n?fmt(winrate,0)+"%":"—"}</b></div>
      <div class="ppStat"><span>⟦최대 수익¦Largest gain⟧</span><b style="color:${best==null?"var(--faint)":"var(--up)"}">${ppS(best)}</b></div>
      <div class="ppStat"><span>⟦최대 손실¦Largest loss⟧</span><b style="color:${worst==null?"var(--faint)":"var(--down)"}">${ppS(worst)}</b></div>
    </div>
    <div class="card" style="padding:14px 16px;margin-top:14px"><div style="font-size:13px;font-weight:800;margin-bottom:8px">⟦자산 추이¦Portfolio performance⟧</div>${ppRangeBtns()}${ppEquitySpark(PP.range||'all')}</div>`;
    if(mk.length){
      var mmax=Math.max.apply(null,mk.map(k=>Math.abs(mon[k])))||1;
      app+=`<div class="card" style="padding:14px 16px;margin-top:14px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">⟦월별 실현손익¦Monthly realized P&L⟧</div><div style="display:flex;align-items:flex-end;gap:10px;height:96px">`+mk.map(k=>{var v=mon[k];var h=Math.round(Math.abs(v)/mmax*72)+2;var up=v>=0;return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><div style="font-size:10px;font-weight:700;color:${up?"var(--up)":"var(--down)"}">${v>=0?"+":""}${fmt(v,0)}</div><div style="width:70%;height:${h}px;background:${up?"var(--up)":"var(--down)"};border-radius:5px;opacity:.85"></div><div style="font-size:10px;color:var(--faint);margin-top:5px">${⟦(+k.slice(5))+"월"¦new Date(k+"-15T12:00:00").toLocaleString("en-US",{month:"short"})⟧}</div></div>`}).join("")+`</div></div>`;
    }
    if(n)app+=`<div style="font-size:13px;font-weight:800;margin:18px 2px 8px">⟦최근 매도 결과¦Recent sales⟧</div><div class="ppList">`+closed.slice(0,10).map(c=>`<div class="ppRow"><div style="flex:1"><b style="font-family:Inter">${esc(c.ticker)}</b> ${ppN(c.qty)}⟦주¦ shares⟧<div style="font-size:11.5px;color:var(--faint)">${new Date(c.ts).toLocaleDateString("⟦ko-KR¦en-US⟧",{month:"short",day:"numeric"})}</div></div><div style="text-align:right;font-family:Inter;font-weight:800;color:${c.pnl>=0?"var(--up)":"var(--down)"}">${ppS(c.pnl)}<div style="font-size:11.5px">${chgS(c.ret*100)}</div></div></div>`).join("")+`</div>`;
  }
  app+=`<p style="font-size:11px;color:var(--faint);margin:16px 2px 2px;line-height:1.6">⟦⚠ 모의투자는 교육·연습용 가상거래입니다. 실제 현금 입출금·실물 주식 거래가 없으며, 시세는 지연·오차가 있을 수 있습니다. 「자본시장법」상 투자권유가 아닙니다.¦⚠ Paper trading is for education and practice only. No real cash deposits or withdrawals or actual stock trades take place. Quotes may be delayed or inaccurate. Not investment advice under the 「Capital Markets Act」.⟧</p>
  <div style="height:78px"></div>
  <button class="ppFab" onclick="openSheet('buy','')">⟦＋ 주문하기¦＋ Place an order⟧</button>`;
  document.getElementById("app").innerHTML=app;
  if((pos.length||pend.length)&&!PP.tried&&!PP.first){PP.first=1;setTimeout(()=>{if(state.view==="paper")refreshPaper();else PP.first=0},60)}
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
  .ppSeg>button i{font-style:normal;background:var(--fill);color:#fff;font-size:10px;font-weight:800;padding:0 6px;border-radius:9px;line-height:16px}
  .ppSeg>button i.pend{background:#B45309}
  .ppSeg2{display:flex;gap:6px}
  .ppSeg2>button{flex:1;border:1.5px solid var(--line-d);background:var(--card);color:var(--faint);font-weight:800;font-size:15px;padding:11px;border-radius:12px;cursor:pointer;transition:.15s}
  .ppSeg2>button.on.buy{background:color-mix(in srgb,var(--up) 66%,#000);border-color:transparent;color:#fff}
  .ppSeg2>button.on.sell{background:color-mix(in srgb,var(--down) 66%,#000);border-color:transparent;color:#fff}
  .ppList{display:flex;flex-direction:column;gap:8px}
  .ppLate{display:flex;flex-direction:column;gap:3px;margin:0 0 12px;padding:12px 15px;border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:13px;background:var(--card);font-size:12.5px;line-height:1.6;color:var(--sub)}.ppLate b{font-size:13px;color:var(--ink)}
  .ppRow{display:flex;align-items:center;gap:10px;padding:13px 15px;background:var(--card);border:1px solid var(--line);border-radius:13px;box-shadow:0 2px 10px rgba(20,30,60,.04)}
  .ppMini2{border:1px solid var(--line-d);background:var(--card);color:var(--ink);font-size:11.5px;font-weight:800;padding:5px 11px;border-radius:8px;cursor:pointer;transition:.12s}
  .ppCondB{margin-top:6px;min-height:28px;padding:3px 9px;border:1px solid var(--line-d);border-radius:8px;background:none;color:var(--sub);font-size:11.5px;font-weight:700;cursor:pointer}
  .ppSug{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .ppSug button{min-height:36px;padding:6px 11px;border:1px solid var(--line-d);border-radius:10px;background:var(--card);color:var(--ink);font-size:12.5px;cursor:pointer}
  .ppWhy{font-size:12.5px;color:var(--sub);text-align:center;margin:0 0 8px}
  .ppMini2:active{transform:scale(.94)}
  .ppMini2.buy{border-color:color-mix(in srgb,var(--up) 55%,transparent);color:var(--up)}
  .ppMini2.sell{border-color:color-mix(in srgb,var(--down) 55%,transparent);color:var(--down)}
  .pillTiny{font-size:9.5px;font-weight:800;color:var(--faint);border:1px solid var(--line-d);padding:1px 6px;border-radius:20px;vertical-align:middle}
  .ppStatG{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
  @media(max-width:420px){.ppStatG{grid-template-columns:1fr 1fr}}
  .ppStat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 13px}
  .ppStat span{display:block;font-size:11px;color:var(--faint)}.ppStat b{font-size:17px;font-family:Inter;font-weight:800}
  .ppFab{position:fixed;left:50%;transform:translateX(-50%);bottom:max(18px,calc(var(--ck,0px) + 10px));z-index:40;background:linear-gradient(135deg,var(--fill),color-mix(in srgb,var(--fill) 60%,#6C4CE0));color:#fff;border:none;font-size:15px;font-weight:800;padding:14px 40px;border-radius:30px;box-shadow:0 10px 30px rgba(59,91,219,.4);cursor:pointer;transition:.15s}
  .ppFab:active{transform:translateX(-50%) scale(.96)}
  @media(max-width:640px){.ppFab{left:16px;transform:none;bottom:max(calc(76px + env(safe-area-inset-bottom,0px)),calc(var(--ck,0px) + 10px));padding:14px 24px}.ppFab:active{transform:scale(.96)}}
  .ppSheetBg{position:fixed;inset:0;z-index:60;background:rgba(15,20,32,.5);display:flex;align-items:flex-end;justify-content:center;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .22s,visibility 0s .22s;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
  .ppSheetBg.show{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .22s}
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
  .sessBadge.reg{background:color-mix(in srgb,var(--up) 14%,transparent);color:color-mix(in srgb,var(--up) 80%,var(--ink))}[data-theme="dark"] .sessBadge.pre,[data-theme="dark"] .sessBadge.post{color:#FBBF24}
  .sessBadge.pre,.sessBadge.post{background:color-mix(in srgb,#F59E0B 22%,transparent);color:#92400E}
  [data-theme="dark"] .sessBadge.pre,[data-theme="dark"] .sessBadge.post{color:#FBBF24}
  .sessBadge.closed{background:var(--soft);color:var(--faint)}
  .sessBadge.night{background:color-mix(in srgb,#4F6BED 16%,transparent);color:color-mix(in srgb,#4F6BED 60%,var(--ink))}
  .obBox{background:var(--soft);border-radius:12px;padding:8px 10px;margin-bottom:12px}
  .obHd{font-size:11px;font-weight:800;color:var(--faint);margin-bottom:4px}
  .obPick{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}@media(max-width:520px){.obPick{grid-template-columns:repeat(3,minmax(0,1fr))}}
  .obPick button{display:flex;flex-direction:column;align-items:center;gap:1px;min-height:44px;justify-content:center;border:1px solid var(--line);border-radius:9px;background:var(--card);color:var(--ink);font-size:12.5px;font-variant-numeric:tabular-nums;cursor:pointer}.obPick .up span{color:var(--up)}.obPick .dn span{color:var(--down)}.obPick span{font-size:11px;font-weight:700}
  .aiPanel{background:linear-gradient(135deg,color-mix(in srgb,var(--steel) 10%,var(--card)),var(--card));border:1px solid color-mix(in srgb,var(--steel) 30%,var(--line));border-radius:12px;padding:11px 13px;margin-bottom:12px}
  .aiG{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-top:8px}
  .aiG>div{background:color-mix(in srgb,var(--card) 70%,transparent);border-radius:8px;padding:6px 5px;text-align:center}
  .aiG span{display:block;font-size:9px;color:var(--faint)}.aiG b{font-size:14px;font-family:Inter}
  .aiBtn{border:1px solid var(--steel);background:transparent;color:var(--steel);font-size:11.5px;font-weight:700;padding:5px 10px;border-radius:8px;cursor:pointer}
  .oaRow{display:flex;justify-content:space-between;gap:10px;font-size:11.5px}
  .oaRow>span{color:var(--faint);white-space:nowrap}
  .oaRow>b{text-align:right;font-weight:600}
  .donutBox{display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:center}
  .ppLg{display:flex;flex-direction:column;gap:5px;flex:1;min-width:120px}
  .lgItem{font-size:12px;color:var(--ink)}.lgItem b{font-family:Inter}
  .lgDot{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:middle}
  .ppSpin{width:44px;height:44px;border:4px solid var(--line-d);border-top-color:var(--steel);border-radius:50%;margin:0 auto;animation:ppSpin .7s linear infinite}
  @keyframes ppSpin{to{transform:rotate(360deg)}}
  .rangeBtns{display:flex;gap:5px;margin-bottom:10px;flex-wrap:wrap}
  .rangeBtns>button{border:1px solid var(--line-d);background:var(--card);color:var(--faint);font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:16px;cursor:pointer}
  .rangeBtns>button.on{background:var(--fill);color:#fff;border-color:var(--fill)}
  @keyframes ppCheck{to{stroke-dashoffset:0}}
  `;
  document.head.appendChild(s);
}
try{window.dispatchEvent(new Event("ax-paper-loaded"))}catch(e){}
