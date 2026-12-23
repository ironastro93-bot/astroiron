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
function ppTick(px){if(px<1)return 0.001;if(px<10)return 0.01;if(px<100)return 0.05;if(px<1000)return 0.1;return 0.5}
function ppOrderBook(px){var tick=ppTick(px),asks=[],bids=[];function vol(i){return Math.round(120+Math.abs(Math.sin((px*7.3)+i*1.7))*860)}for(var i=3;i>=1;i--)asks.push({p:+(px+tick*i).toFixed(3),v:vol(i)});for(var i=1;i<=3;i++)bids.push({p:+(px-tick*i).toFixed(3),v:vol(i+7)});return{asks:asks,bids:bids}}
function ppBookHTML(px){var ob=ppOrderBook(px);var mxv=Math.max.apply(null,ob.asks.concat(ob.bids).map(x=>x.v))||1;var row=(x,side)=>'<div class="obRow '+side+'" onclick="ppBook('+x.p+')"><div class="obBar" style="width:'+(x.v/mxv*100).toFixed(0)+'%"></div><span class="obP">'+fmt(x.p)+'</span><span class="obV">'+fmt(x.v,0)+'</span></div>';return '<div class="obBox"><div class="obHd">⟦호가¦Bid/Ask⟧ <span style="color:var(--faint);font-weight:500">⟦· 모의(현재가 기준)¦· Paper trading (based on current price)⟧</span></div>'+ob.asks.map(a=>row(a,"ask")).join("")+'<div class="obCur">⟦현재가¦Current is⟧ <b>$'+fmt(px)+'</b></div>'+ob.bids.map(b=>row(b,"bid")).join("")+'</div>'}
window.ppBook=(pr)=>{if(PP.otype==="market")PP.otype="limit";PP.limit=String(pr);paintSheet()};
window.ppField=(k,v)=>{PP[k]=v};
function ppAIScore(q){if(!q||q.price==null)return null;var chg=q.changePercent||0;var rng=(q.high!=null&&q.low!=null&&q.price)?(q.high-q.low)/q.price*100:null;var pos=(q.high!=null&&q.low!=null&&q.high>q.low)?(q.price-q.low)/(q.high-q.low):null;var score=50+Math.max(-22,Math.min(22,chg*4));if(pos!=null)score+=(pos-0.5)*16;score=Math.round(Math.max(1,Math.min(99,score)));var risk=rng==null?"—":(rng>6?"⟦높음¦High⟧":rng>3?"⟦중간¦Medium⟧":"⟦낮음¦Low⟧");return{score:score,risk:risk,rng:rng,pos:pos,chg:chg}}
function ppAIHTML(){var a=ppAIScore(PP.quote);if(!a)return "";var col=a.score>=66?"var(--up)":a.score>=40?"var(--steel)":"var(--down)";return '<div class="aiPanel"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:12px;font-weight:800;color:var(--steel)">⟦참고 지표 · 규칙 계산¦Reference indicators · rule-based⟧</div><span style="font-size:9.5px;color:var(--faint)">⟦실데이터·투자권유 아님¦Real data · Not investment advice⟧</span></div><div class="aiG"><div><span>⟦모멘텀 점수¦Momentum score⟧</span><b style="color:'+col+'">'+a.score+'</b></div><div><span>⟦리스크¦Risk⟧</span><b>'+a.risk+'</b></div><div><span>⟦일중 위치¦Intraday range⟧</span><b>'+(a.pos!=null?fmt(a.pos*100,0)+"%":"—")+'</b></div><div><span>⟦전일대비¦vs. previous close⟧</span><b style="color:'+(a.chg>=0?"var(--up)":"var(--down)")+'">'+(a.chg>=0?"+":"")+fmt(a.chg,2)+'%</b></div></div><div id="ppAIComment" style="font-size:12px;color:var(--faint);margin-top:8px">'+(PP.aiComment?esc(PP.aiComment)+' ⟦· 참고용¦· For reference only⟧':'<button class="aiBtn" onclick="ppAIComment()">⟦AI 주문 분석¦AI order analysis⟧</button>')+'</div></div>'}
window.ppAIComment=async()=>{var el=document.getElementById("ppAIComment");if(el)el.innerHTML='<span style="color:var(--faint)">⟦NVIDIA AI 분석 중…¦Analyzing NVIDIA with AI…⟧</span>';var q=PP.quote;var ctx={ticker:PP.ticker,price:q&&q.price,changePercent:q&&q.changePercent,high:q&&q.high,low:q&&q.low,open:q&&q.open,prevClose:q&&q.prevClose};var r=await aiApi("order_assist",ctx);var e2=document.getElementById("ppAIComment");if(!e2)return;if(r.aiUnavailable){e2.innerHTML='<span style="color:var(--faint)">⟦지금은 AI 주문 분석을 불러올 수 없어요.¦AI order analysis is unavailable right now.⟧</span>';return}var rk=r.risk||"—";var rc=rk==="⟦높음¦High⟧"?"var(--down)":rk==="⟦낮음¦Low⟧"?"var(--up)":"var(--steel)";var prov=r._provider?(" · "+String(r._provider).toUpperCase()):"";e2.innerHTML='<div style="display:flex;flex-direction:column;gap:5px;margin-top:2px">'+'<div class="oaRow"><span>⟦밸류에이션¦Valuation⟧</span><b>'+esc(r.valuation||"—")+'</b></div>'+'<div class="oaRow"><span>⟦예상 변동성¦Estimated volatility⟧</span><b>'+esc(r.volatility||"—")+'</b></div>'+'<div class="oaRow"><span>⟦손절 참고¦Stop-loss reference⟧</span><b>'+esc(r.suggestStop||"—")+'</b></div>'+'<div class="oaRow"><span>⟦익절 참고¦Take-profit reference⟧</span><b>'+esc(r.suggestTake||"—")+'</b></div>'+'<div class="oaRow"><span>⟦위험도¦Risk level⟧</span><b style="color:'+rc+'">'+esc(rk)+'</b></div>'+(r.opinion?'<div style="font-size:11.5px;color:var(--faint);margin-top:2px">'+esc(r.opinion)+'</div>':"")+'<div style="font-size:10px;color:var(--faint)">⟦참고용·투자권유 아님¦For reference only · Not investment advice⟧'+prov+' ⟦분석¦analysis⟧</div></div>'};
function ppSLTPHTML(){return '<div style="display:flex;gap:8px;margin-bottom:12px"><div style="flex:1"><label class="ppL">⟦손절(-%) · 선택¦Stop loss (-%) · Optional⟧</label><input class="ppNum" inputmode="decimal" value="'+(PP.sl||"")+'" oninput="ppField(\'sl\',this.value)" placeholder="⟦예: 5¦Example: 5⟧"></div><div style="flex:1"><label class="ppL">⟦익절(+%) · 선택¦Take profit (+%) · Optional⟧</label><input class="ppNum" inputmode="decimal" value="'+(PP.tp||"")+'" oninput="ppField(\'tp\',this.value)" placeholder="⟦예: 10¦Example: 10⟧"></div></div>'}
function ppClickSound(){try{if(localStorage.getItem("ppMute")==="1")return;var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ppAC=ppAC||new A();var t=ppAC.currentTime;var o=ppAC.createOscillator(),g=ppAC.createGain();o.type="triangle";o.frequency.setValueAtTime(880,t);o.frequency.exponentialRampToValueAtTime(320,t+0.09);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+0.14);o.connect(g);g.connect(ppAC.destination);o.start(t);o.stop(t+0.15)}catch(e){}}
window.ppMute=()=>{try{localStorage.setItem("ppMute",localStorage.getItem("ppMute")==="1"?"0":"1")}catch(e){}render()};
function ppEvalOCO(){var pos=ppPos();var acts=[];pos.slice().forEach(p=>{var q=paperQ[p.ticker];var px=(q&&q.price!=null)?q.price:null;if(px==null)return;if(p.tp&&px>=p.avg*(1+p.tp/100)){var r=ppFill("sell",p.ticker,p.qty,px,"market");if(r.ok)acts.push(p.ticker+" ⟦익절 +¦Take profit +⟧"+p.tp+"%")}else if(p.sl&&px<=p.avg*(1-p.sl/100)){var r2=ppFill("sell",p.ticker,p.qty,px,"market");if(r2.ok)acts.push(p.ticker+" ⟦손절 -¦Stop loss -⟧"+p.sl+"%")}});return acts}
function ppFillSequence(done){var steps=["⟦주문 접수¦Order received⟧","⟦주문 대기¦Order pending⟧","⟦체결 완료¦Order filled⟧"];var i=0;var o=document.createElement("div");o.className="ppOk show";o.id="ppSeq";o.innerHTML='<div class="ppOkC"><div class="ppSpin" id="ppSeqIcon"></div><div id="ppSeqTxt" style="margin-top:12px;font-weight:800;font-size:15px">'+steps[0]+'</div></div>';document.body.appendChild(o);var iv=setInterval(()=>{i++;var t=document.getElementById("ppSeqTxt");if(i<steps.length&&t)t.textContent=steps[i];if(i>=2){clearInterval(iv);var ic=document.getElementById("ppSeqIcon");if(ic)ic.outerHTML='<svg viewBox="0 0 52 52" width="52" height="52"><circle cx="26" cy="26" r="24" fill="none" stroke="var(--up)" stroke-width="3"/><path d="M15 27 l7 7 l15-16" fill="none" stroke="var(--up)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';try{done()}catch(e){}setTimeout(()=>{o.classList.remove("show");setTimeout(()=>o.remove(),300)},650)}},450)}
function ppTradeToast(side,ticker,qty,px){toast(ticker+" "+fmt(qty,0)+"⟦주 ·¦shares ·⟧ $"+fmt(px)+" · "+(side==="buy"?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧")+" ⟦체결 완료 ✓¦Order filled ✓⟧")}
function ppDonut(pos,eq){var segs=pos.map(p=>{var q=paperQ[p.ticker];var cur=(q&&q.price!=null)?q.price:p.avg;return{label:p.ticker,val:cur*p.qty}});segs.push({label:"⟦현금¦Cash⟧",val:eq.cash});segs.sort((a,b)=>b.val-a.val);var total=segs.reduce((a,b)=>a+b.val,0)||1;var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#5B8DEF","#F59E0B","#8B5CF6"];var r=54,c=2*Math.PI*r,off=0,arcs="",leg="";segs.forEach((seg,i)=>{var frac=seg.val/total;var col=seg.label==="⟦현금¦Cash⟧"?"#94A3B8":pal[i%pal.length];var len=frac*c;arcs+='<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="18" stroke-dasharray="'+len.toFixed(2)+' '+(c-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)"/>';off+=len;leg+='<div class="lgItem"><span class="lgDot" style="background:'+col+'"></span>'+esc(seg.label)+' <b>'+fmt(frac*100,0)+'%</b></div>'});return '<div class="donutBox"><svg viewBox="0 0 140 140" width="140" height="140">'+arcs+'<text x="70" y="66" text-anchor="middle" font-size="10" fill="var(--faint)">⟦총자산¦Total assets⟧</text><text x="70" y="82" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">$'+fmt(eq.equity,0)+'</text></svg><div class="ppLg">'+leg+'</div></div>'}
function ppRangeBtns(){var opts=[["1d","⟦오늘¦Today⟧"],["1w","⟦1주¦1 share⟧"],["1m","⟦1개월¦1 month⟧"],["3m","⟦3개월¦3 months⟧"],["1y","⟦1년¦1 year⟧"],["all","⟦전체¦All⟧"]];var r=PP.range||"all";return '<div class="rangeBtns">'+opts.map(o=>'<button class="'+(r===o[0]?"on":"")+'" onclick="ppSetRange(\''+o[0]+'\')">'+o[1]+'</button>').join("")+'</div>'}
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
    if(cost>cash+1e-6)return {ok:false,msg:"⟦현금 부족 · 보유¦Insufficient cash · Holdings⟧ $"+fmt(cash,0)};
    paperSetCash(cash-cost);
    if(idx<0)pos.push({ticker:ticker,qty:qty,avg:px});
    else{var tot=pos[idx].qty+qty;pos[idx].avg=(pos[idx].avg*pos[idx].qty+px*qty)/tot;pos[idx].qty=tot}
  }else{
    if(idx<0||pos[idx].qty<qty-1e-9)return {ok:false,msg:"⟦보유 수량 부족¦Insufficient shares⟧"};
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
  var b=document.getElementById("ppRefresh");if(b){b.disabled=true;b.textContent="⟦갱신 중…¦Updating…⟧"}
  var syms={};ppPos().forEach(p=>syms[p.ticker]=1);ppPending().forEach(o=>syms[o.ticker]=1);
  for(var t of Object.keys(syms)){try{paperQ[t]=await finApi("quote",{symbol:t})}catch(e){}}
  var n=ppEvalPending();var oco=ppEvalOCO();if(n)toast("⟦예약 주문¦Scheduled order⟧ "+n+"⟦건 체결됐어요 ✓¦items filled ✓⟧");if(oco.length)toast("⟦자동체결 ·¦Auto-filled ·⟧ "+oco.join(", "));
  if(state.view==="paper")render();
};
function ppStartPoll(){ppStopPoll();_ppPoll=setInterval(()=>{if(state.view==="paper"){var s={};ppPos().forEach(p=>s[p.ticker]=1);ppPending().forEach(o=>s[o.ticker]=1);var ks=Object.keys(s);if(!ks.length)return;Promise.all(ks.map(t=>finApi("quote",{symbol:t}).then(q=>{paperQ[t]=q}).catch(()=>{}))).then(()=>{var n=ppEvalPending();var oco=ppEvalOCO();if(state.view==="paper")render();if(n)toast("⟦예약 주문¦Scheduled order⟧ "+n+"⟦건 체결 ✓¦items filled ✓⟧");if(oco.length)toast("⟦자동체결 ·¦Auto-filled ·⟧ "+oco.join(", "))})}},20000)}
function ppStopPoll(){if(_ppPoll){clearInterval(_ppPoll);_ppPoll=null}}
window.paperReset=()=>{
  var cur=paperStartAmt();var v=window.prompt("⟦시작 자금(가상 달러)을 입력하세요.\n예) 100000, 1000000, 100000000¦Enter starting capital (virtual dollars).\nExample: 100000, 1000000, 100000000⟧",String(cur));if(v==null)return;
  var n=parseFloat(String(v).replace(/[,$\s]/g,""));if(!n||n<=0){toast("⟦올바른 금액을 입력해 주세요¦Enter a valid amount⟧");return}
  paperSetNum("paperStart",n);paperSetCash(n);
  setList("paperPos",[]);setList("paperOrders",[]);setList("paperPending",[]);setList("paperClosed",[]);
  setListLocal("paperEquityHist",[]);try{localStorage.removeItem("paperDayBase")}catch(e){}paperSetNum("paperRealized",0);
  paperQ={};toast("⟦시작 자금¦Starting capital⟧ $"+fmt(n,0)+"⟦로 초기화했어요¦ reset⟧");render();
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
  PP.loadingQ=true;var h=document.getElementById("ppQuoteLine");if(h)h.innerHTML='<span style="color:var(--faint)">⟦현재가 불러오는 중…¦Loading current price…⟧</span>';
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
  set("pp_fill","$"+fmt(fill,2));set("pp_fee","$"+fmt(fee,2)+' <span style="color:var(--faint)">'+(PP.side==="buy"?"⟦(무료)¦(Free)⟧":"⟦(규제수수료)¦(Regulatory fee)⟧")+'</span>');
  set("pp_bp","$"+fmt(paperCash(),0));set("pp_max",fmt(ppMaxQty(),0)+"⟦주¦Week⟧");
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
  if(!d||d.length<2){box.innerHTML='<div style="height:96px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">⟦차트 준비 중…¦Preparing chart…⟧</div>';return}
  var cs=d.map(x=>x.c);var mn=Math.min.apply(null,cs),mx=Math.max.apply(null,cs);var pad=(mx-mn)*0.12||1;mn-=pad;mx+=pad;
  var W=520,H=96,n=d.length;var X=i=>i/(n-1)*W;var Y=v=>H-(v-mn)/(mx-mn)*H;
  var up=cs[n-1]>=cs[0];var col=up?"var(--up)":"var(--down)";
  var pts=d.map((x,i)=>X(i).toFixed(1)+","+Y(x.c).toFixed(1)).join(" ");
  var lines="";var pos=ppPos().find(x=>x.ticker===PP.ticker);
  if(pos){var ya=Y(pos.avg);if(ya>=0&&ya<=H)lines+='<line x1="0" y1="'+ya.toFixed(1)+'" x2="'+W+'" y2="'+ya.toFixed(1)+'" stroke="var(--steel)" stroke-width="1" stroke-dasharray="4 3"/><text x="4" y="'+Math.max(10,ya-3).toFixed(1)+'" font-size="9" fill="var(--steel)">⟦평단¦Avg. cost⟧ $'+fmt(pos.avg)+'</text>'}
  var op=ppRefPrice();if((PP.otype!=="market")&&op){var yo=Y(op);if(yo>=0&&yo<=H)lines+='<line x1="0" y1="'+yo.toFixed(1)+'" x2="'+W+'" y2="'+yo.toFixed(1)+'" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2 2"/><text x="4" y="'+Math.min(H-2,yo+10).toFixed(1)+'" font-size="9" fill="#F59E0B">⟦주문¦Order⟧ $'+fmt(op)+'</text>'}
  box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="96" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.8"/>'+lines+'</svg>';
}
function paintSheet(){
  var sh=document.getElementById("ppSheet");if(!sh)return;
  var q=PP.quote;var nm=(q&&q.name)?q.name:PP.ticker;var px=(q&&q.price!=null)?q.price:null;var chg=(q&&q.changePercent!=null)?q.changePercent:null;
  var buy=PP.side==="buy";var accent=buy?"var(--up)":"var(--down)";var ss=ppSession();
  var types=[["market","⟦시장가¦Market⟧"],["limit","⟦지정가¦Limit⟧"],["stop","⟦스탑¦Stop⟧"],["stoplimit","⟦스탑리밋¦Stop-limit⟧"]];
  var needLimit=(PP.otype==="limit"||PP.otype==="stoplimit"),needStop=(PP.otype==="stop"||PP.otype==="stoplimit");
  var quoteLine=px!=null?('<b style="font-family:Inter;font-size:19px">$'+fmt(px)+'</b> <span style="color:'+(chg>=0?"var(--up)":"var(--down)")+';font-size:13px;font-weight:700">'+(chg>=0?"▲":"▼")+" "+fmt(Math.abs(chg||0),2)+'%</span>'):(PP.loadingQ?'<span style="color:var(--faint)">⟦현재가 불러오는 중…¦Loading current price…⟧</span>':'<span style="color:var(--faint)">⟦티커를 입력하세요¦Enter a ticker⟧</span>');
  var priceInputs="";
  if(needLimit)priceInputs+='<div style="flex:1"><label class="ppL">⟦지정가(¦Limit price (⟧$)</label><input class="ppNum" inputmode="decimal" value="'+(PP.limit||"")+'" oninput="ppPrice(\'limit\',this.value)" placeholder="'+(px!=null?fmt(px):"0")+'"></div>';
  if(needStop)priceInputs+='<div style="flex:1"><label class="ppL">⟦스탑가(¦Stop price (⟧$)</label><input class="ppNum" inputmode="decimal" value="'+(PP.stop||"")+'" oninput="ppPrice(\'stop\',this.value)" placeholder="'+(px!=null?fmt(px):"0")+'"></div>';
  sh.className="ppSheetBg show";sh.setAttribute("onclick","if(event.target===this)closeSheet()");
  sh.innerHTML='<div id="ppSheetCard" class="ppCard">'
   +'<div class="ppGrab"></div>'
   +'<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px"><div><div style="font-size:16px;font-weight:800">'+esc(nm||"⟦주문¦Order⟧")+(PP.ticker?' <span style="font-family:Inter;color:var(--faint);font-size:13px">'+esc(PP.ticker)+'</span>':"")+'</div><div id="ppQuoteLine" style="margin-top:2px">'+quoteLine+'</div></div><div style="text-align:right;white-space:nowrap"><span class="sessBadge '+ss.k+'">'+ss.t+'</span> <button onclick="closeSheet()" aria-label="⟦주문창 닫기¦Close order panel⟧" style="background:none;border:none;font-size:20px;color:var(--faint);cursor:pointer;line-height:1">×</button></div></div>'
   +(PP.ticker&&PP.quote?"":'<div style="margin-bottom:12px"><input id="ppTk" class="ppNum" style="text-transform:uppercase" value="'+esc(PP.ticker)+'" placeholder="⟦티커 (예: NVDA)¦Ticker (e.g., NVDA)⟧" autocomplete="off" onchange="ppTkChange(this.value)" onkeydown="if(event.key===\'Enter\')ppTkChange(this.value)"></div>')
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
   +'<div class="ppRows"><div><span>⟦주문가능금액¦Buying power⟧</span><b id="pp_bp">$'+fmt(paperCash(),0)+'</b></div><div><span>'+(buy?"⟦구매가능수량¦Shares available to buy⟧":"⟦보유수량¦Shares held⟧")+'</span><b id="pp_max">'+fmt(ppMaxQty(),0)+'⟦주¦Week⟧</b></div><div><span>⟦예상 체결금액¦Estimated fill amount⟧</span><b id="pp_fill">$0</b></div><div><span>⟦예상 수수료¦Estimated fee⟧</span><b id="pp_fee">$0</b></div></div>'
   +'<button id="ppSubmit" class="ppBig" style="background:'+accent+'" disabled onclick="ppConfirm()">'+(buy?"⟦매수 주문¦Buy order⟧":"⟦매도 주문¦Sell order⟧")+'</button>'
   +'<div style="font-size:11px;color:var(--faint);text-align:center;margin-top:8px">'+(PP.otype==="market"?"⟦현재 시세로 즉시 체결(시뮬레이션)¦Fill immediately at the current quote (simulation)⟧":"⟦조건 도달 시 자동 체결 · 예약 주문으로 등록¦Automatically fill when conditions are met · Add as a scheduled order⟧")+' ⟦· 가상거래¦· Paper trading⟧</div>'
   +'</div>';
  requestAnimationFrame(()=>{var c=document.getElementById("ppSheetCard");if(c)c.classList.add("up")});
  paintMini();ppRecalc();
}
window.ppConfirm=()=>{
  var px=ppRefPrice();var q=parseFloat(PP.qty)||0;if(q<=0||!px)return;
  var fill=q*px,fee=estFee(PP.side,fill);var buy=PP.side==="buy";
  var tl={market:"⟦시장가¦Market⟧",limit:"⟦지정가¦Limit⟧",stop:"⟦스탑¦Stop⟧",stoplimit:"⟦스탑리밋¦Stop-limit⟧"}[PP.otype];
  var m=document.getElementById("ppConfirmBg");if(!m){m=document.createElement("div");m.id="ppConfirmBg";document.body.appendChild(m)}
  m.className="ppSheetBg show";m.style.zIndex="70";m.style.alignItems="center";m.setAttribute("onclick","if(event.target===this)this.classList.remove('show')");
  m.innerHTML='<div class="modal" style="max-width:360px" onclick="event.stopPropagation()"><div style="font-size:15px;font-weight:800;margin-bottom:14px">⟦주문 확인¦Review order⟧</div>'
   +'<div class="ppRows" style="margin:0 0 16px"><div><span>⟦구분¦Side⟧</span><b style="color:'+(buy?"var(--up)":"var(--down)")+'">'+PP.ticker+' '+(buy?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧")+'</b></div><div><span>⟦주문유형¦Order type⟧</span><b>'+tl+'</b></div><div><span>⟦수량¦Shares⟧</span><b>'+fmt(q,0)+'⟦주¦Week⟧</b></div><div><span>'+(PP.otype==="market"?"⟦예상 단가¦Estimated price per share⟧":"⟦주문가¦Order price⟧")+'</span><b>$'+fmt(px)+'</b></div><div><span>⟦예상¦Estimated⟧ '+(buy?"⟦매수금액¦Buy amount⟧":"⟦매도금액¦Sell amount⟧")+'</span><b>$'+fmt(fill,2)+'</b></div><div><span>⟦예상 수수료¦Estimated fee⟧</span><b>$'+fmt(fee,2)+'</b></div></div>'
   +'<div style="display:flex;gap:8px"><button onclick="document.getElementById(\'ppConfirmBg\').classList.remove(\'show\')" style="flex:1;padding:12px;border-radius:11px;border:1px solid var(--line-d);background:var(--card);color:var(--ink);font-weight:700">⟦취소¦Cancel⟧</button><button onclick="ppSubmit()" style="flex:1.4;padding:12px;border-radius:11px;border:none;background:'+(buy?"var(--up)":"var(--down)")+';color:#fff;font-weight:800">'+(buy?"⟦매수 확정¦Confirm buy⟧":"⟦매도 확정¦Confirm sell⟧")+'</button></div></div>';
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
      toast("⟦예약 주문 등록 ·¦Scheduled order placed ·⟧ "+ticker+" "+fmt(q,0)+"⟦주 ✓¦shares ✓⟧");setTimeout(refreshPaper,300);
    }
    render();
  });
};
function ppSuccess(msg){
  var o=document.createElement("div");o.className="ppOk";o.innerHTML='<div class="ppOkC"><svg viewBox="0 0 52 52" width="56" height="56"><circle cx="26" cy="26" r="24" fill="none" stroke="var(--up)" stroke-width="3"/><path d="M15 27 l7 7 l15-16" fill="none" stroke="var(--up)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><div style="margin-top:8px;font-weight:800;font-size:14px">'+esc(msg)+'</div></div>';
  document.body.appendChild(o);requestAnimationFrame(()=>o.classList.add("show"));setTimeout(()=>{o.classList.remove("show");setTimeout(()=>o.remove(),300)},1050);
}
window.ppCancel=(id)=>{setList("paperPending",ppPending().filter(o=>o.id!==id));toast("⟦예약 주문 취소됨¦Scheduled order canceled⟧");render()};
window.ppEdit=(id)=>{var o=ppPending().find(x=>x.id===id);if(!o)return;setList("paperPending",ppPending().filter(x=>x.id!==id));openSheet(o.side,o.ticker);setTimeout(()=>{PP.otype=o.otype;PP.qty=String(o.qty);if(o.limit)PP.limit=String(o.limit);if(o.stop)PP.stop=String(o.stop);paintSheet()},140)};
window.ppTab=(t)=>{PP.tab=t;render()};
function ppEquitySpark(range){
  var h=getList("paperEquityHist");
  if(range&&range!=="all"){var _ms={"1d":864e5,"1w":6048e5,"1m":2592e6,"3m":7776e6,"1y":31536e6}[range];if(_ms){var _cut=Date.now()-_ms;var _f=h.filter(x=>x.t>=_cut);if(_f.length>=2)h=_f}}
  if(h.length<2)return '<div style="height:110px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-size:12px">⟦거래를 시작하면 자산 곡선이 그려져요¦Your portfolio chart will appear when you start trading⟧</div>';
  var vs=h.map(x=>x.eq);var mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs);var pad=(mx-mn)*0.1||1;mn-=pad;mx+=pad;
  var W=520,H=110,n=h.length;var X=i=>i/(n-1)*W,Y=v=>H-(v-mn)/(mx-mn)*H;var up=vs[n-1]>=vs[0];var col=up?"var(--up)":"var(--down)";
  var pts=h.map((x,i)=>X(i).toFixed(1)+","+Y(x.eq).toFixed(1)).join(" ");
  var start=paperStartAmt();var ys=Y(start);var base=(ys>=0&&ys<=H)?'<line x1="0" y1="'+ys.toFixed(1)+'" x2="'+W+'" y2="'+ys.toFixed(1)+'" stroke="var(--faint)" stroke-width="1" stroke-dasharray="3 3"/>':"";
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="110" preserveAspectRatio="none"><polygon points="0,'+H+' '+pts+' '+W+','+H+'" fill="'+col+'" opacity="0.08"/>'+base+'<polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="2"/></svg>';
}
function renderPaperReal(){
  ppInjectCSS();
  var eq=paperEquity();var start=paperStartAmt();var pnl=eq.equity-start,pct=start?pnl/start*100:0;
  var invested=0;ppPos().forEach(p=>invested+=p.avg*p.qty);
  var todayPL=paperTodayPL(eq.equity);paperSnapEquity(eq.equity);
  var pos=ppPos();var pend=ppPending();var ords=getList("paperOrders");
  var upPos=pnl>=0;var heroCol=todayPL>=0?"var(--up)":"var(--down)";var tab=PP.tab||"hold";
  var app=myTabs("paper")+`
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><div style="display:flex;align-items:center;gap:8px"><h1 style="margin:0">⟦모의투자¦Paper trading⟧</h1><span class="pill" style="background:color-mix(in srgb,var(--steel) 16%,transparent);color:var(--steel);font-size:10px;font-weight:800">⟦가상 · 모의¦Virtual · Paper trading⟧</span></div><div style="display:flex;gap:6px"><button class="btn-g" onclick="paperShare()" style="color:var(--steel);font-size:12px;font-weight:700">⟦성과 공유¦Share performance⟧</button><button class="btn-g" onclick="ppMute()" aria-label="⟦체결음 켜기/끄기¦Toggle fill sounds⟧" style="color:var(--faint);font-size:12px">${localStorage.getItem("ppMute")==="1"?"🔇":"🔊"}</button><button class="btn-g" onclick="paperReset()" style="color:var(--faint);font-size:12px">⟦시작자금·초기화¦Starting capital · Reset⟧</button></div></div>
  ${storeNote("device")}
  <div class="ppHero">
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      <div><span class="sessBadge ${ppSession().k}" style="margin-bottom:4px;display:inline-block">${ppSession().t}</span><div style="font-size:12.5px;opacity:.7">⟦총 평가자산¦Total portfolio value⟧</div><div style="font-size:30px;font-weight:800;font-family:Inter;letter-spacing:-.5px">$${fmt(eq.equity,0)}</div>
        <div style="font-size:13px;font-weight:700;margin-top:2px;color:${upPos?"var(--up)":"var(--down)"}">${pnl>=0?"+":""}$${fmt(pnl,0)} · ${pct>=0?"+":""}${fmt(pct,2)}% <span style="opacity:.6;font-weight:500">⟦전체¦All⟧</span></div></div>
      <div style="text-align:right"><div style="font-size:11.5px;opacity:.7">⟦오늘 손익¦Today’s P&L⟧</div><div style="font-size:16px;font-weight:800;color:${heroCol};font-family:Inter">${todayPL>=0?"+":""}$${fmt(todayPL,0)}</div>
        ${pos.length?'<button class="ppRefBtn" id="ppRefresh" onclick="refreshPaper()">⟦↻ 현재가¦↻ Current price⟧</button>':""}</div>
    </div>
    <div class="ppHeroGrid">
      <div><span>⟦보유 현금¦Cash held⟧</span><b>$${fmt(eq.cash,0)}</b></div>
      <div><span>⟦투자금(원가)¦Invested amount (cost basis)⟧</span><b>$${fmt(invested,0)}</b></div>
      <div><span>⟦평가손익¦Unrealized gain/loss⟧</span><b style="color:${upPos?"var(--up)":"var(--down)"}">${pnl>=0?"+":""}$${fmt(pnl,0)}</b></div>
    </div>
  </div>
  <div class="ppSeg ppMainSeg">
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
          <div style="flex:1;min-width:0;cursor:pointer" onclick="loadStock('${p.ticker}')"><div style="font-weight:800;font-family:Inter;font-size:15px">${p.ticker} <span style="font-size:10.5px;color:var(--faint);font-weight:600">⟦비중¦Allocation⟧ ${fmt(wt,0)}%</span></div><div style="font-size:12px;color:var(--faint)">${fmt(p.qty,0)}⟦주 · 평단¦ shares · Avg. cost⟧ $${fmt(p.avg)}${cur!=null?" ⟦· 현재¦· Current⟧ $"+fmt(cur):""}</div></div>
          <div style="text-align:right;min-width:0">${cur!=null?`<div style="font-weight:800;color:${col};font-family:Inter;font-size:14px">${pl>=0?"+":""}$${fmt(pl,0)}</div><div style="font-size:11.5px;font-weight:700;color:${col}">${plp>=0?"+":""}${fmt(plp,2)}%</div>`:`<div style="font-weight:800;font-family:Inter">$${fmt(val,0)}</div><div style="font-size:11px;color:var(--faint)">⟦현재가 갱신 필요¦Current price needs updating⟧</div>`}</div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-left:10px"><button class="ppMini2 buy" onclick="openSheet('buy','${p.ticker}')">⟦매수¦Buy⟧</button><button class="ppMini2 sell" onclick="openSheet('sell','${p.ticker}')">⟦매도¦Sell⟧</button></div>
        </div>`;
      }).join("")+`</div>`;
    }
  }else if(tab==="orders"){
    if(pend.length){
      app+=`<div style="font-size:12.5px;font-weight:800;color:var(--faint);margin:4px 2px 8px">⟦미체결 · 예약 (¦Unfilled · Scheduled (⟧${pend.length})</div><div class="ppList">`+pend.map(o=>{
        var tl={limit:"⟦지정가¦Limit⟧",stop:"⟦스탑¦Stop⟧",stoplimit:"⟦스탑리밋¦Stop-limit⟧"}[o.otype];var pr=o.limit||o.stop;
        return `<div class="ppRow"><div style="flex:1"><div style="font-weight:800;font-family:Inter;font-size:14px"><span style="color:${o.side==="buy"?"var(--up)":"var(--down)"}">${o.side==="buy"?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧"}</span> ${o.ticker} <span class="pillTiny">${tl}</span></div><div style="font-size:12px;color:var(--faint)">${fmt(o.qty,0)}⟦주 · 조건가¦ shares · Limit price⟧ $${fmt(pr)} · ${new Date(o.ts).toLocaleString("⟦ko-KR¦en-US⟧",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div><div style="display:flex;gap:6px"><button class="ppMini2" onclick="ppEdit(${o.id})">⟦수정¦Edit⟧</button><button class="ppMini2 sell" onclick="ppCancel(${o.id})">⟦취소¦Cancel⟧</button></div></div>`;
      }).join("")+`</div>`;
    }
    app+=`<div style="font-size:12.5px;font-weight:800;color:var(--faint);margin:${pend.length?"18px":"4px"} 2px 8px">⟦체결 내역¦Order history⟧</div>`;
    if(!ords.length){app+=`<div style="color:var(--faint);font-size:13px;padding:20px 2px">⟦아직 체결된 주문이 없어요.¦You do not have any filled orders yet.⟧</div>`;}
    else{app+=`<div class="ppList">`+ords.slice(0,40).map(o=>`<div class="ppRow"><div style="flex:1"><div style="font-weight:700;font-size:13.5px"><span style="color:${o.side==="buy"?"var(--up)":"var(--down)"};font-weight:800">${o.side==="buy"?"⟦매수¦Buy⟧":"⟦매도¦Sell⟧"}</span> ${o.ticker} ${fmt(o.qty,0)}⟦주¦ shares⟧ <span class="pillTiny">${({market:"⟦시장가¦Market⟧",limit:"⟦지정가¦Limit⟧",stop:"⟦스탑¦Stop⟧",stoplimit:"⟦스탑리밋¦Stop-limit⟧"}[o.type])||"⟦시장가¦Market⟧"}</span></div><div style="font-size:11.5px;color:var(--faint)">${new Date(o.ts).toLocaleString("⟦ko-KR¦en-US⟧",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div><div style="text-align:right"><div style="font-weight:700;font-family:Inter;font-size:13px">@ $${fmt(o.price)}</div><div style="font-size:11px;color:var(--faint)">⟦체결 ✓¦Filled ✓⟧</div></div></div>`).join("")+`</div>`;}
  }else{
    var closed=ppClosed();var n=closed.length;var wins=closed.filter(c=>c.pnl>0).length;
    var winrate=n?wins/n*100:0;var realized=paperGetNum("paperRealized",0);
    var best=n?Math.max.apply(null,closed.map(c=>c.pnl)):0;var worst=n?Math.min.apply(null,closed.map(c=>c.pnl)):0;
    var mon={};closed.forEach(c=>{var k=new Date(c.ts).toISOString().slice(0,7);mon[k]=(mon[k]||0)+c.pnl});
    var mk=Object.keys(mon).sort().slice(-6);
    app+=`<div class="ppStatG">
      <div class="ppStat"><span>⟦누적 수익률¦Cumulative return⟧</span><b style="color:${pct>=0?"var(--up)":"var(--down)"}">${pct>=0?"+":""}${fmt(pct,2)}%</b></div>
      <div class="ppStat"><span>⟦실현손익¦Realized P&L⟧</span><b style="color:${realized>=0?"var(--up)":"var(--down)"}">${realized>=0?"+":""}$${fmt(realized,0)}</b></div>
      <div class="ppStat"><span>⟦총 청산거래¦Total liquidation trades⟧</span><b>${n}⟦건¦ items⟧</b></div>
      <div class="ppStat"><span>⟦승률¦Win rate⟧</span><b>${fmt(winrate,0)}%</b></div>
      <div class="ppStat"><span>⟦최대 수익¦Largest gain⟧</span><b style="color:var(--up)">+$${fmt(best,0)}</b></div>
      <div class="ppStat"><span>⟦최대 손실¦Largest loss⟧</span><b style="color:var(--down)">$${fmt(worst,0)}</b></div>
    </div>
    <div class="card" style="padding:14px 16px;margin-top:14px"><div style="font-size:13px;font-weight:800;margin-bottom:8px">⟦자산 추이¦Portfolio performance⟧</div>${ppRangeBtns()}${ppEquitySpark(PP.range||'all')}</div>`;
    if(mk.length){
      var mmax=Math.max.apply(null,mk.map(k=>Math.abs(mon[k])))||1;
      app+=`<div class="card" style="padding:14px 16px;margin-top:14px"><div style="font-size:13px;font-weight:800;margin-bottom:10px">⟦월별 실현손익¦Monthly realized P&L⟧</div><div style="display:flex;align-items:flex-end;gap:10px;height:96px">`+mk.map(k=>{var v=mon[k];var h=Math.round(Math.abs(v)/mmax*72)+2;var up=v>=0;return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><div style="font-size:10px;font-weight:700;color:${up?"var(--up)":"var(--down)"}">${v>=0?"+":""}${fmt(v,0)}</div><div style="width:70%;height:${h}px;background:${up?"var(--up)":"var(--down)"};border-radius:5px;opacity:.85"></div><div style="font-size:10px;color:var(--faint);margin-top:5px">${k.slice(5)}⟦월¦ month⟧</div></div>`}).join("")+`</div></div>`;
    }
    app+=`<div style="font-size:11.5px;color:var(--faint);margin-top:12px;padding:0 2px">⟦글로벌 수익률 랭킹은 준비 중이에요. 지금은 개인 성과 기준으로 표시됩니다.¦Global return rankings are in the works. Showing individual performance for now.⟧</div>`;
  }
  app+=`<p style="font-size:11px;color:var(--faint);margin:16px 2px 2px;line-height:1.6">⟦⚠ 모의투자는 교육·연습용 가상거래입니다. 실제 현금 입출금·실물 주식 거래가 없으며, 시세는 지연·오차가 있을 수 있습니다. 「자본시장법」상 투자권유가 아닙니다.¦⚠ Paper trading is for education and practice only. No real cash deposits or withdrawals or actual stock trades take place. Quotes may be delayed or inaccurate. Not investment advice under the 「Capital Markets Act」.⟧</p>
  <div style="height:78px"></div>
  <button class="ppFab" onclick="openSheet('buy','')">⟦＋ 주문하기¦＋ Place an order⟧</button>`;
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
  .ppSeg2>button.on.buy{background:color-mix(in srgb,var(--up) 66%,#000);border-color:transparent;color:#fff}
  .ppSeg2>button.on.sell{background:color-mix(in srgb,var(--down) 66%,#000);border-color:transparent;color:#fff}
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
  .ppLg{display:flex;flex-direction:column;gap:5px;flex:1;min-width:120px}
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
try{window.dispatchEvent(new Event("ax-paper-loaded"))}catch(e){}
