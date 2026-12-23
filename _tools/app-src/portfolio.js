// ═══ 뷰: 포트폴리오 ═══
function pfChatHtml(){var h=window._pfChat||[];if(!h.length)return "";return '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">'+h.map(function(m){if(m.role==="user")return '<div style="align-self:flex-end;max-width:85%;background:var(--steel);color:#fff;padding:8px 12px;border-radius:14px 14px 4px 14px;font-size:13px;line-height:1.6">'+esc(m.text)+'</div>';return '<div style="align-self:flex-start;max-width:90%;background:var(--soft);padding:9px 13px;border-radius:14px 14px 14px 4px;font-size:13px;line-height:1.7;white-space:pre-wrap">'+esc(m.text)+'</div>'}).join("")+'</div>'}
window.clearPfChat=function(){window._pfChat=[];var out=document.getElementById("pqOut");if(out)out.innerHTML="";render()};
function portfolioQAbox(){
  const chips=["⟦내 포트폴리오에서 리스크가 큰 종목은?¦Which holdings in my portfolio carry the most risk?⟧","⟦섹터가 한쪽에 치우쳐 있나요?¦Is my portfolio concentrated in one sector?⟧","⟦방어적으로 바꾸려면 무엇을 볼까요?¦What could I look at to make my portfolio more defensive?⟧"];
  return `<div class="card" style="margin-top:16px"><div style="padding:16px 18px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><div style="font-size:14px;font-weight:800">⟦AI에게 포트폴리오 질문¦Ask AI about your portfolio⟧</div>${(window._pfChat&&window._pfChat.length)?'<button class="btn-g" style="color:var(--faint);font-size:11px" onclick="clearPfChat()">⟦대화 지우기¦Clear chat⟧</button>':''}</div>
    <div style="font-size:11.5px;color:var(--faint);margin-bottom:10px">⟦보유 종목·비중·현재가를 근거로 답해요. 개인 맞춤 매매 지시는 하지 않아요(참고용).¦Answers are based on your holdings, weights, and current prices. No personalized trading instructions (for reference only).⟧</div>
    <div style="display:flex;gap:8px"><input id="pqIn" placeholder="⟦예) 내 포트폴리오에서 손실이 큰 종목은?¦e.g., Which holding in my portfolio has the biggest loss?⟧" style="flex:1;min-width:0;padding:10px 12px;font-size:13.5px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)" onkeydown="if(event.key==='Enter')askPortfolioAI()"/><button class="btn-sm" onclick="askPortfolioAI()">⟦질문¦Question⟧</button></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${chips.map(c=>`<button class="tk" style="font-size:11.5px" onclick="document.getElementById('pqIn').value=this.textContent;askPortfolioAI()">${c}</button>`).join("")}</div>
    <div id="pqOut" style="margin-top:12px">${pfChatHtml()}</div>
  </div></div>`;
}
window.askPortfolioAI=async()=>{
  const inp=document.getElementById("pqIn");const q=(inp&&inp.value||"").trim();if(!q){toast("⟦질문을 입력해 주세요¦Enter a question⟧");return}
  const p=getList("portfolio");if(!p.length){toast("⟦먼저 보유 종목을 추가해 주세요¦Add holdings first⟧");return}
  if(getUsage()>=FREE){aiLimitToast();return}
  window._pfChat=window._pfChat||[];
  const hist=window._pfChat.slice(-8);
  window._pfChat.push({role:"user",text:q});
  if(inp)inp.value="";
  const out=document.getElementById("pqOut");if(out)out.innerHTML=pfChatHtml()+'<div class="skel" style="height:46px;margin-bottom:4px"></div>';
  await pfLoad();
  const cost=p.reduce((s,h)=>s+h.qty*h.price,0),tot=pfCalc(p).now;
  const holdings=p.map(h=>{const qq=pQ[h.ticker];const cur=qq?qq.price:null;const val=(cur||h.price)*h.qty;return {ticker:h.ticker,qty:h.qty,avg:h.price,current:cur,weightPct:+(tot?val/tot*100:0).toFixed(1),plPct:cur!=null?+((cur-h.price)/h.price*100).toFixed(1):null,dayPct:qq&&qq.changePercent!=null?+qq.changePercent.toFixed(1):null}});
  const ctx={holdings,totalCostUSD:Math.round(cost)};
  addUsage();
  const r=await aiApi("chat",ctx,q,hist);
  const ans=r.aiUnavailable?"⟦현재 AI 답변을 사용할 수 없어요. 잠시 후 다시 시도해 주세요.¦AI answers are unavailable right now. Please try again later.⟧":(r.answer||"");
  window._pfChat.push({role:"ai",text:ans});
  if(window._pfChat.length>20)window._pfChat=window._pfChat.slice(-20);
  const out2=document.getElementById("pqOut");if(out2)out2.innerHTML=pfChatHtml()+`<div style="font-size:10.5px;color:var(--faint);margin-top:6px">⟦참고용 · 투자 권유 아님¦For reference only · Not investment advice⟧${" ⟦· 오늘 무료¦· Free today:⟧ "+Math.max(0,FREE-getUsage())+"⟦회 남음¦ uses left⟧"} ⟦· 이전 대화 기억¦· Remembers previous chats⟧</div>`;
  if(inp)inp.value="";
};
// 한 번에 계산: 시세를 받은 종목만 손익에 넣고, 못 받은 종목은 miss에 따로 모아 화면에 알림
const pfNum=v=>{const n=parseFloat(String(v??"").replace(/[,\s$]/g,""));return isFinite(n)?n:0}; // '1,000'을 1로 읽지 않게
const pfS=(v,d=0)=>(+Math.abs(v).toFixed(d)===0?"":v<0?"-":"+")+"$"+fmt(Math.abs(v),d);
const pfCol=v=>v>=0?"var(--up)":"var(--down)";
function pfCalc(p){
  const r={rows:[],cost:0,now:0,pnl:0,day:0,prev:0,miss:[],base:0};
  p.forEach(h=>{const q=pQ[h.ticker],ok=!!(q&&q.price>0),c=h.qty*h.price,v=ok?q.price*h.qty:c,pl=ok?v-c:null,d=ok&&q.change!=null?q.change*h.qty:null;
    r.cost+=c;r.now+=v;if(ok){r.pnl+=pl;r.base+=c}else r.miss.push(h.ticker);if(d!=null){r.day+=d;r.prev+=v-d}
    r.rows.push({t:h.ticker,h,q:ok?q:null,c,v,pl,d})});
  r.pct=r.base?r.pnl/r.base*100:0;r.dayPct=r.prev?r.day/r.prev*100:0;return r;
}
// 시세를 30종목씩 묶어 받고, 빠진 종목만 하나씩 다시 받음. 1분 안에 받은 값은 그대로 씀
async function pfLoad(force){
  const need=new Set(getList("portfolio").map(h=>h.ticker).filter(t=>force||!pQ[t]||!(Date.now()-pQ[t].at<60000))),ks=[...need];if(!ks.length)return;
  for(let i=0;i<ks.length;i+=30){try{const b=(await finApi("quotes",{symbols:ks.slice(i,i+30).join(",")})).quotes||{};for(const t in b){const v=b[t];if(v.price>0){pQ[t]={price:v.price,changePercent:v.changePercent,change:v.changePercent==null?null:v.price-v.price/(1+v.changePercent/100),at:Date.now()};need.delete(t)}}}catch(e){}}
  await Promise.all([...need].slice(0,10).map(async t=>{try{const q=await finApi("quote",{symbol:t});if(q&&q.price>0)pQ[t]=Object.assign({},q,{at:Date.now()})}catch(e){}}));
}
// 업종: 회사 정보의 업종 이름. ETF는 업종이 비어 있음
let pfSec={},_pfSecP=null;
const PF_IND=⟦{"Technology":"기술","Semiconductors":"반도체","Banking":"은행","Financial Services":"금융 서비스","Insurance":"보험","Media":"미디어","Communications":"통신·인터넷","Telecommunication":"통신","Retail":"소매","Automobiles":"자동차","Auto Components":"자동차 부품","Pharmaceuticals":"제약","Biotechnology":"바이오","Health Care":"헬스케어","Life Sciences Tools & Services":"생명과학 장비","Energy":"에너지","Utilities":"유틸리티","Real Estate":"부동산","Aerospace & Defense":"항공우주·방위","Airlines":"항공","Machinery":"기계","Electrical Equipment":"전기장비","Industrial Conglomerates":"복합기업","Chemicals":"화학","Metals & Mining":"금속·광업","Beverages":"음료","Food Products":"식품","Consumer products":"생활용품","Hotels, Restaurants & Leisure":"호텔·외식·여가","Textiles, Apparel & Luxury Goods":"의류·명품","Logistics & Transportation":"물류·운송","Road & Rail":"도로·철도","Building":"건축","Construction":"건설","Commercial Services & Supplies":"상업 서비스","Professional Services":"전문 서비스","Tobacco":"담배","Packaging":"포장","Leisure Products":"여가용품","Diversified Consumer Services":"소비자 서비스","Distributors":"유통","Trading Companies & Distributors":"유통","Marine":"해운","Paper & Forest":"제지·임업"}¦{}⟧;
function pfLoadSec(){
  if(_pfSecP)return;const need=getList("portfolio").map(h=>h.ticker).filter(t=>pfSec[t]===undefined);if(!need.length)return;
  const one=async()=>{while(need.length){const t=need.shift();let r=cGet("prof_"+t);if(!r)try{r=await finApi("profile",{symbol:t});if(r&&!r.error)cSet("prof_"+t,r)}catch(e){r=null}pfSec[t]=r&&!r.error?(r.finnhubIndustry||"ETF"):null}};
  _pfSecP=Promise.all([one(),one(),one()]).then(()=>{_pfSecP=null;const el=document.getElementById("pfSecs");if(el)el.innerHTML=pfSecHtml(pfCalc(getList("portfolio")))});
}
function pfBar(name,right,w,col){return '<div style="margin:0 0 10px"><div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-bottom:4px"><span style="min-width:0;overflow-wrap:anywhere">'+name+'</span><span style="font-family:Inter;font-weight:700;white-space:nowrap">'+right+'</span></div><div style="height:7px;background:var(--soft);border-radius:4px;overflow:hidden"><div style="width:'+Math.max(0,Math.min(100,w)).toFixed(1)+'%;height:100%;border-radius:4px;background:'+col+'"></div></div></div>'}
function pfSecHtml(r){
  if(r.rows.some(x=>pfSec[x.t]===undefined))return '<div class="skel" style="height:90px"></div>';
  const m={};r.rows.forEach(x=>{const s=pfSec[x.t],k=s==null?"⟦업종을 확인하지 못함¦Industry unavailable⟧":s==="ETF"?"⟦ETF·업종 정보 없음¦ETF or no industry data⟧":(PF_IND[s]||s);(m[k]=m[k]||{v:0,t:[]}).v+=x.v;m[k].t.push(x.t)});
  const L=Object.entries(m).sort((a,b)=>b[1].v-a[1].v),top=L.slice(0,8),rest=L.slice(8);if(rest.length)top.push(["⟦그 밖의 업종¦Other industries⟧",{v:rest.reduce((s,x)=>s+x[1].v,0),t:rest.flatMap(x=>x[1].t)}]);
  return top.map(([k,x])=>pfBar('<b>'+esc(k)+'</b> <span style="color:var(--faint);font-size:12px">'+esc(x.t.slice(0,4).join(", "))+(x.t.length>4?" +"+(x.t.length-4):"")+'</span>',fmt(r.now?x.v/r.now*100:0,1)+"%",r.now?x.v/r.now*100:0,"var(--steel)")).join("")+'<div style="font-size:11.5px;color:var(--faint);line-height:1.6">⟦ETF 안에 담긴 종목의 업종은 나누지 않았어요.¦Holdings inside ETFs are not split by industry.⟧</div>';
}
// 기여도: 전체 수익률에서 각 종목이 차지한 몫(%p). 다 더하면 전체 수익률과 같음
let pfCtr="all";
window.pfCtrSet=k=>{pfCtr=k;const el=document.getElementById("pfCtrs");if(el)el.innerHTML=pfCtrHtml(pfCalc(getList("portfolio")))};
function pfCtrHtml(r){
  const day=pfCtr==="day",base=day?r.prev:r.base,L=r.rows.map(x=>({t:x.t,v:day?x.d:x.pl})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v),mx=Math.max(...L.map(x=>Math.abs(x.v)),0)||1,show=L.length>12?L.slice(0,6).concat(L.slice(-6)):L;
  const tab=(k,t)=>'<button type="button" class="chip'+(pfCtr===k?" on":"")+'" aria-pressed="'+(pfCtr===k)+'" onclick="pfCtrSet(\''+k+'\')">'+t+'</button>';
  return '<div style="display:flex;gap:6px;margin-bottom:14px">'+tab("all","⟦매수 후 전체¦Since purchase⟧")+tab("day","⟦최근 거래일¦Last session⟧")+'</div>'
    +(L.length&&base>0?show.map(x=>pfBar('<b style="font-family:Inter">'+esc(x.t)+'</b>','<span style="color:'+pfCol(x.v)+'">'+pfS(x.v)+' · '+(x.v>=0?"+":"")+fmt(x.v/base*100,2)+'%p</span>',Math.abs(x.v)/mx*100,pfCol(x.v))).join("")
      +(L.length>show.length?'<div style="font-size:12px;color:var(--faint);margin-bottom:8px">⟦가운데 ¦⟧'+(L.length-show.length)+'⟦종목은 줄였어요¦ holdings in the middle are hidden⟧</div>':"")
      +'<div style="font-size:12px;color:var(--sub);line-height:1.6">⟦더하면 전체 수익률¦Adds up to the total return of⟧ <b>'+((day?r.dayPct:r.pct)>=0?"+":"")+fmt(day?r.dayPct:r.pct,2)+'%</b>⟦가 돼요.¦.⟧</div>'
      :'<div style="font-size:13px;color:var(--faint)">⟦시세를 받으면 계산해 드려요.¦Available once quotes load.⟧</div>');
}
function pfAnalysis(r){
  const box=(t,sub,id,html)=>'<section class="card" style="margin-bottom:16px;padding:16px 20px"><h2 style="font-size:14.5px;margin:0 0 3px">'+t+'</h2><div style="font-size:12px;color:var(--sub);margin-bottom:14px;line-height:1.6">'+sub+'</div><div id="'+id+'">'+html+'</div></section>';
  const s=r.rows.slice().sort((a,b)=>b.v-a.v),pc=n=>fmt(r.now?s.slice(0,n).reduce((a,x)=>a+x.v,0)/r.now*100:0,1)+"%";
  return box("⟦업종 비중¦Industry weights⟧","⟦가장 큰 종목¦Largest holding⟧ <b>"+esc(s[0].t)+" "+pc(1)+"</b>"+(s.length>3?" · ⟦상위 3종목¦Top 3⟧ <b>"+pc(3)+"</b>":""),"pfSecs",pfSecHtml(r))
    +box("⟦종목별 기여도¦Contribution by holding⟧","⟦어느 종목이 전체 수익률을 올리고 내렸는지 보여 줘요.¦Which holdings raised or lowered your total return.⟧","pfCtrs",pfCtrHtml(r));
}
function allocDonut(r){
  if(!r.rows.length||!r.now)return "";
  const items=r.rows.map(x=>({t:x.t,v:x.v})).sort((a,b)=>b.v-a.v);
  let top=items.slice(0,6);const restV=items.slice(6).reduce((s,x)=>s+x.v,0);if(restV>0)top.push({t:"⟦기타¦Other⟧",v:restV});
  const cols=["#2F6BFF","#22C55E","#EAB308","#EF4444","#8B5CF6","#06B6D4","#94A3B8"];
  const R=54,Cc=2*Math.PI*R;let off=0,segs="",leg="";
  top.forEach((x,i)=>{const frac=x.v/r.now,len=frac*Cc,col=cols[i%cols.length];
    segs+=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${col}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(Cc-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;off+=len;
    leg+=`<div style="display:flex;align-items:center;gap:7px;font-size:12.5px;margin:3px 0"><span style="width:10px;height:10px;border-radius:2px;background:${col};flex:0 0 auto"></span><b style="font-family:Inter">${esc(x.t)}</b><span style="color:var(--faint);margin-left:auto">${fmt(frac*100,1)}%</span></div>`;});
  const dayRow=r.prev?`<div style="padding:2px 20px 0;font-size:12.5px;color:var(--faint)">⟦최근 거래일 변동¦Last session’s change⟧ <b style="color:${pfCol(r.day)};font-family:Inter">${pfS(r.day)} (${r.dayPct>=0?"+":""}${fmt(r.dayPct)}%)</b></div>`:"";
  return `<div class="card" style="margin-bottom:16px"><div style="padding:16px 20px 4px"><h2 style="font-size:14.5px">⟦자산 배분 · 평가금액 기준¦Asset allocation · by market value⟧</h2></div>${dayRow}<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;padding:8px 20px 18px"><svg width="140" height="140" viewBox="0 0 140 140" style="flex:0 0 auto" role="img" aria-label="⟦종목별 비중 도넛 차트¦Holdings by weight · donut chart⟧">${segs}<text x="70" y="66" text-anchor="middle" style="font-size:11px;fill:var(--faint)">⟦종목¦Holdings⟧</text><text x="70" y="82" text-anchor="middle" style="font-size:16px;font-weight:800;fill:var(--ink);font-family:Inter">${r.rows.length}</text></svg><div style="flex:1;min-width:160px">${leg}</div></div></div>`;
}
// 원화 환산 + 해외주식 양도소득세 예상(전량 매도 가정) — 서학개미 전용
function fxTaxCard(now,pnl){
  const rate=window._usdkrw;if(!rate||now==null)return "";
  const won=(v)=>"₩"+fmt(Math.round(v),0);
  const valueKRW=now*rate, gainKRW=pnl*rate, DED=2500000;
  const taxBase=Math.max(0,gainKRW-DED), tax=Math.round(taxBase*0.22), net=Math.round(valueKRW-tax);
  const row=(k,v,col)=>'<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px"><span style="color:var(--sub)">'+k+'</span><b style="font-family:Inter'+(col?';color:'+col:'')+'">'+v+'</b></div>';
  let h='<div class="card" style="margin-bottom:16px"><div style="padding:16px 20px">'+
    '<div style="font-size:14px;font-weight:800">⟦원화 환산 · 양도세 예상¦KRW conversion · estimated capital gains tax⟧</div>'+
    '<div style="font-size:11.5px;color:var(--faint);margin:3px 0 13px">⟦전량 매도 가정 · 환율 ₩¦Assumes full liquidation · exchange rate ₩⟧'+fmt(rate,0)+'/$ ⟦기준¦basis⟧</div>'+
    row("⟦평가금액¦Market value⟧",won(valueKRW))+
    row("⟦평가손익¦Unrealized gain/loss⟧",(pnl>=0?"+":"-")+won(Math.abs(gainKRW)),pnl>=0?"var(--up)":"var(--down)")+
    '<div style="border-top:1px solid var(--line);margin:4px 0 12px"></div>';
  if(pnl<=0) h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.6">⟦현재 평가손실 상태라 양도세가 발생하지 않아요.¦Your position is currently at an unrealized loss, so no capital gains tax applies.⟧</div>';
  else if(gainKRW<=DED) h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.6">⟦평가차익이 연 기본공제(250만원) 이내라 예상 세액은 0원이에요.¦Your unrealized gain is within the annual standard deduction (KRW 2.5 million), so estimated tax is KRW 0.⟧</div>';
  else h+=row("⟦양도세 예상¦Estimated capital gains tax⟧",won(tax),"var(--down)")+'<div style="display:flex;justify-content:space-between;font-size:14px;margin-top:4px"><span style="font-weight:800">⟦세후 실수령(예상)¦Estimated proceeds after tax⟧</span><b style="font-family:Inter;font-weight:800">'+won(net)+'</b></div>';
  h+='<div style="font-size:10.5px;color:var(--faint);margin-top:12px;line-height:1.55">⟦해외주식 양도소득세 22%(지방소득세 포함)·연 250만원 기본공제·손익통산 가정. 살 때의 환율은 반영하지 않아 실제 신고액과 다를 수 있는 참고용이에요.¦22% overseas stock capital gains tax (including local income tax) · KRW 2.5 million annual deduction · assumes gains and losses are offset. Exchange rates at purchase are not reflected. For reference only; actual tax filing may differ.⟧</div></div></div>';
  return h;
}
function ensureFx(){
  if(window.EN_SITE||window._usdkrw!=null)return;
  const c=aiCache("fx",60);
  if(c){window._usdkrw=c;return}
  finApi("fx").then(r=>{if(r&&r.usdkrw){window._usdkrw=r.usdkrw;aiCacheSet("fx",r.usdkrw);if(state.view==="portfolio")render()}}).catch(()=>{});
}
function renderPortfolioReal(){
  try{ensureFx()}catch(e){}
  const p=getList("portfolio"),r=pfCalc(p),{cost,now,pnl,pct}=r,hasQ=p.length>r.miss.length;
  document.getElementById("app").innerHTML=myTabs("portfolio")+`<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px"><h1 style="margin:0">⟦포트폴리오¦Portfolio⟧</h1>${p.length?'<div style="display:flex;gap:8px"><button class="btn-g" onclick="exportPortfolioCSV()">⟦CSV 내보내기¦Export CSV⟧</button><button class="btn-sm" id="pR" onclick="refreshPort()">⟦시세 새로고침¦Refresh quotes⟧</button></div>':""}</div><p class="lede">⟦보유 종목·수량·평단을 입력하면 실시간 평가손익을 계산해요.¦Enter your holdings, share count, and average cost to calculate unrealized gain/loss in real time.⟧</p>
  ${storeNote()}
  <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap"><input id="pT" placeholder="⟦종목·티커¦Ticker⟧" aria-label="⟦종목 이름이나 티커¦Stock name or ticker⟧" autocomplete="off" style="width:120px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="pQty" aria-label="⟦수량¦Shares⟧" placeholder="⟦수량¦Shares⟧" inputmode="decimal" style="width:90px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="pP" aria-label="⟦평균 매수가(달러)¦Average cost in dollars⟧" placeholder="⟦평단(¦Avg. cost (⟧$)" inputmode="decimal" style="width:110px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addPort()">⟦추가¦Add⟧</button></div>
  ${p.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:36px 22px;text-align:center"><div style="font-size:26px;margin-bottom:8px"></div><div style="font-size:14.5px;font-weight:700;margin-bottom:6px">⟦아직 보유 종목이 없어요¦No holdings yet⟧</div><div style="font-size:13px;color:var(--sub);line-height:1.7">⟦위에¦Enter⟧ <b>⟦티커·수량·평단(¦ticker · shares · avg. cost (⟧$)</b>⟦을 입력하고 추가하면,¦ above and add it to⟧<br/>⟦실시간 시세로 평가손익·비중을 계산해 드려요.¦calculate unrealized gain/loss · portfolio weight using real-time quotes.⟧<br/><span style="font-size:12px;color:var(--faint)">⟦예) AAPL · 10주 ·¦e.g., AAPL · 10 shares ·⟧ $180</span></div></div>':`
  <div class="grid" style="grid-template-columns:${hasQ?"repeat(auto-fit,minmax(150px,1fr))":"1fr"};margin-bottom:16px"><div style="background:var(--soft);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">⟦투자 원금¦Invested⟧</div><div style="font-size:22px;font-weight:700;font-family:Inter">$${fmt(cost,0)}</div></div>${hasQ?`<div style="background:var(--soft);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">⟦평가금액¦Market value⟧</div><div style="font-size:22px;font-weight:700;font-family:Inter">$${fmt(now,0)}</div></div><div style="background:color-mix(in srgb,${pnl>=0?"var(--up)":"var(--down)"} 8%,transparent);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">⟦평가손익¦Unrealized gain/loss⟧</div><div style="font-size:22px;font-weight:700;color:${pnl>=0?"var(--up)":"var(--down)"};font-family:Inter">${pfS(pnl)} <span style="font-size:14px">(${pct>=0?"+":""}${fmt(pct)}%)</span></div></div>`:""}</div>
  ${r.miss.length?`<div class="ud-note" role="status" style="margin-bottom:16px">${window._pfBusy||r.miss.some(t=>!pfTried[t])?"⟦시세를 불러오는 중이에요…¦Loading quotes…⟧":"⟦시세를 못 받은 종목은 매수가로 넣고 손익에서는 뺐어요:¦No quote for these, so they are valued at cost and left out of gains:⟧ "+esc(r.miss.join(", "))}</div>`:""}
  ${allocDonut(r)}
  ${pfAnalysis(r)}
  ${hasQ&&!r.miss.length?fxTaxCard(now,pnl):""}
  <div class="card">${r.rows.map((x,i)=>{const h=x.h,t=esc(h.ticker),w=r.now?x.v/r.now*100:0,pc=x.pl==null?0:x.pl/x.c*100;return `<div style="padding:14px 18px;border-bottom:${i<p.length-1?"1px solid var(--line)":"none"}"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px;flex-wrap:wrap"><div onclick="loadStock('${t}')" style="cursor:pointer"><b style="font-family:Inter;font-size:14.5px">${t}</b><span style="font-size:12.5px;color:var(--faint);margin-left:8px">${fmt(h.qty,6)}⟦주 ×¦ shares ×⟧ $${fmt(h.price,4)}</span></div><div style="display:flex;align-items:center;gap:6px">${x.q?`<div style="text-align:right;margin-right:6px"><div style="font-size:13.5px;font-weight:700;color:${pfCol(x.pl)};font-family:Inter">${pfS(x.pl)} (${pc>=0?"+":""}${fmt(pc,1)}%)</div><div style="font-size:11.5px;color:var(--faint)">⟦현재¦Now⟧ $${fmt(x.q.price)}</div></div>`:`<div style="text-align:right;margin-right:6px"><div style="font-size:13.5px;font-weight:700;font-family:Inter">$${fmt(x.c,0)}</div><div style="font-size:11.5px;color:var(--faint)">⟦매수가 기준¦At cost⟧</div></div>`}<button class="btn-g" onclick="pfEdit('${t}')" style="font-size:12px" aria-label="${t} ⟦수정¦edit⟧">⟦수정¦Edit⟧</button><button class="btn-g" onclick="delPort('${t}')" style="font-size:12px;color:var(--faint)" aria-label="${t} ⟦삭제¦delete⟧">⟦삭제¦Delete⟧</button></div></div>${window._pfEd===h.ticker?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px"><input id="peQ" inputmode="decimal" value="${h.qty}" aria-label="⟦수량¦Shares⟧" style="width:100px;padding:9px 11px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="peP" inputmode="decimal" value="${h.price}" aria-label="⟦평균 매수가(달러)¦Average cost in dollars⟧" style="width:110px;padding:9px 11px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="pfSave('${t}')">⟦저장¦Save⟧</button><button class="btn-g" onclick="pfEdit('')">⟦취소¦Cancel⟧</button></div>`:""}<div style="height:5px;border-radius:3px;background:var(--line);overflow:hidden"><div style="width:${w}%;height:100%;background:var(--steel)"></div></div><div style="font-size:11.5px;color:var(--faint);margin-top:4px">⟦비중¦Weight⟧ ${fmt(w,1)}%</div></div>`}).join("")}</div>
  
  ${portfolioQAbox()}
  <p style="font-size:11.5px;color:var(--faint);margin-top:12px">⟦시세는 Yahoo Finance와 Finnhub 자료이며 늦을 수 있어요. 업종은 Finnhub 분류예요.¦Quotes come from Yahoo Finance and Finnhub and may be delayed. Industries follow Finnhub’s classification.⟧</p>`}`;
  if(p.length){if(r.miss.some(t=>!pfTried[t])&&!window._pfBusy)pfAuto();pfLoadSec()}
}
let pfTried={};
// 화면을 열면 시세를 스스로 받음. 다시 그릴 때 입력하던 글자는 그대로 둠
function pfPaint(){if(state.view!=="portfolio")return;const ids=["pT","pQty","pP","peQ","peP","pqIn"],v={},a=document.activeElement&&document.activeElement.id;ids.forEach(i=>{const e=document.getElementById(i);if(e)v[i]=e.value});render();ids.forEach(i=>{const e=document.getElementById(i);if(e&&v[i]!=null)e.value=v[i]});if(ids.includes(a)){const e=document.getElementById(a);if(e)e.focus({preventScroll:true})}}
async function pfAuto(force){window._pfBusy=true;const t=getList("portfolio").map(h=>h.ticker);try{await pfLoad(force)}finally{t.forEach(x=>{pfTried[x]=1});window._pfBusy=false;pfPaint()}}
window.pfEdit=t=>{window._pfEd=t;render();const e=document.getElementById("peQ");if(e)e.focus()};
window.pfSave=t=>{const q=pfNum(document.getElementById("peQ").value),c=pfNum(document.getElementById("peP").value);if(!(q>0)||!(c>0)){toast("⟦0보다 큰 수량과 평단을 입력해 주세요¦Enter shares and an average cost above 0⟧");return}const l=getList("portfolio"),h=l.find(x=>x.ticker===t);if(h){h.qty=q;h.price=c;setList("portfolio",l)}window._pfEd="";render()};
// 이미 있는 종목이면 덮어쓰지 않고 더해서 평단을 다시 계산
window.addPort=()=>{const raw=document.getElementById("pT").value.trim(),q=pfNum(document.getElementById("pQty").value),p=pfNum(document.getElementById("pP").value),t=resolveExact(raw)||(/^[A-Za-z0-9.\-]{1,6}$/.test(raw)?raw.toUpperCase():resolveQuery(raw));if(!t||!/^[A-Z0-9.\-]{1,7}$/.test(t)||!(q>0)||!(p>0)){toast("⟦종목과 0보다 큰 수량·평단을 입력해 주세요¦Enter a ticker and a quantity and cost above 0⟧");return}const list=getList("portfolio"),h=list.find(x=>x.ticker===t);if(h){const n=h.qty+q;h.price=+((h.price*h.qty+p*q)/n).toFixed(4);h.qty=+n.toFixed(6);toast(t+" ⟦기존 보유에 더했어요 ·¦added to your holding ·⟧ "+fmt(h.qty,6)+"⟦주, 평단 ¦ shares, avg. cost ⟧$"+fmt(h.price))}else list.push({ticker:t,qty:q,price:p});setList("portfolio",list);render()};
window.delPort=(t)=>{setList("portfolio",getList("portfolio").filter(h=>h.ticker!==t));delete pQ[t];delete pfTried[t];render()};
window.refreshPort=async()=>{const b=document.getElementById("pR");if(b){b.disabled=true;b.textContent="⟦불러오는 중···¦Loading···⟧"}await pfAuto(true)};
function pfBars(list,pal){return list.slice(0,6).map((x,i)=>`<div style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px"><span>${esc(x.k)}</span><b style="font-family:Inter">${fmt(x.pct,0)}%</b></div><div style="height:7px;background:var(--soft);border-radius:4px;overflow:hidden"><div style="width:${Math.min(100,x.pct)}%;height:100%;background:${pal[i%pal.length]}"></div></div></div>`).join("")}
function portfolioDeepHtml(sectors,countries,divScore,r){var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#F59E0B"];var dcol=divScore>=66?"var(--up)":divScore>=40?"var(--steel)":"var(--down)";var h='<div class="aibox">';h+='<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><div style="flex:1"><div style="font-size:12px;color:var(--faint)">⟦분산 점수¦Diversification score⟧</div><div style="font-size:22px;font-weight:800;font-family:Inter;color:'+dcol+'">'+divScore+'<span style="font-size:13px;color:var(--faint)">/100</span></div></div><div style="flex:2"><div style="height:8px;background:var(--soft);border-radius:5px;overflow:hidden"><div style="width:'+divScore+'%;height:100%;background:'+dcol+'"></div></div><div style="font-size:11px;color:var(--faint);margin-top:4px">⟦높을수록 고르게 분산¦Higher means more diversified⟧</div></div></div>';h+='<div style="font-size:12.5px;font-weight:800;margin:6px 0 8px">⟦산업군 비중¦Industry weight⟧</div>'+pfBars(sectors,pal);h+='<div style="font-size:12.5px;font-weight:800;margin:12px 0 8px">⟦국가 비중¦Country weight⟧</div>'+pfBars(countries,pal);if(r&&!r.aiUnavailable){h+='<div style="border-top:1px solid var(--line);margin:12px 0 0;padding-top:12px"><div style="font-size:12.5px;font-weight:800;margin-bottom:6px">⟦AI 진단¦AI analysis⟧'+(r._provider?' <span style="font-size:10px;color:var(--faint);font-weight:500">· '+String(r._provider).toUpperCase()+'</span>':'')+'</div><div style="font-size:13px;line-height:1.7"><b>⟦위험도:¦Risk level:⟧</b> '+esc(r.riskLevel||"—")+'<br/><b>⟦분산:¦Diversification:⟧</b> '+esc(r.diversification||"—")+'<br/><b>⟦편중:¦Concentration:⟧</b> '+esc(r.concentration||"—")+'</div>';if((r.rebalance||[]).length)h+='<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--steel);margin-bottom:4px">⟦리밸런싱 아이디어¦Rebalancing ideas⟧</div><ul style="margin:0;padding-left:18px">'+r.rebalance.map(x=>'<li style="font-size:13px;line-height:1.6;margin-bottom:3px"><b>'+esc(x.action)+'</b> — '+esc(x.reason)+'</li>').join("")+'</ul></div>';if(r.overall)h+='<div style="font-size:13px;color:var(--sub);margin-top:8px">'+esc(r.overall)+'</div>';h+='</div>'}else{h+='<div style="font-size:12px;color:var(--faint);margin-top:10px">⟦AI 진단은 지금 불러올 수 없어요. 위 비중·분산 점수는 실데이터 기준입니다.¦AI analysis is unavailable right now. Weights and diversification scores above are based on live data.⟧</div>'}h+='<div style="font-size:11px;color:var(--faint);margin-top:10px">⟦일반 원칙 기반 참고용 · 개인 맞춤 투자권유가 아닙니다.¦For reference only, based on general principles · Not personalized investment advice.⟧</div></div>';return h}
window.aiPortfolioDiag=async()=>{const el=document.getElementById("pDiag");if(!el)return;const p=getList("portfolio");if(!p.length){el.innerHTML='<div class="aiwarn">⟦보유 종목을 먼저 추가해 주세요.¦Add holdings first.⟧</div>';return}el.innerHTML='<div class="skel" style="height:120px"></div>';const rows=[];for(const h of p){let prof={};try{prof=cGet("prof_"+h.ticker)||await finApi("profile",{symbol:h.ticker});cSet("prof_"+h.ticker,prof)}catch(e){}const q=pQ[h.ticker];const val=(q?q.price:h.price)*h.qty;rows.push({ticker:h.ticker,val:val,sector:(prof&&prof.finnhubIndustry)||"⟦기타¦Other⟧",country:(prof&&prof.country)||"US"})}const total=rows.reduce((s,r)=>s+r.val,0)||1;const byKey=(key)=>{const m={};rows.forEach(r=>{m[r[key]]=(m[r[key]]||0)+r.val});return Object.entries(m).map(([k,v])=>({k:k,pct:v/total*100})).sort((a,b)=>b.pct-a.pct)};const sectors=byKey("sector"),countries=byKey("country");const hhi=rows.reduce((s,r)=>s+Math.pow(r.val/total,2),0);const divScore=Math.round((1-hhi)*100);const ctx={holdings:rows.map(r=>({ticker:r.ticker,weight:Math.round(r.val/total*100),sector:r.sector,country:r.country})),sectors:sectors.map(x=>({sector:x.k,pct:Math.round(x.pct)})),countries:countries.map(x=>({country:x.k,pct:Math.round(x.pct)})),diversificationScore:divScore};let r={aiUnavailable:true};try{r=await aiApi("portfolio_deep",ctx)}catch(e){}el.innerHTML=portfolioDeepHtml(sectors,countries,divScore,r)};

