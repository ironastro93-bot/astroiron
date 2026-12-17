// 포트폴리오 (탭을 열 때 app-en.js의 loadPortfolio()가 불러옴). 수정 후: node _tools/stamp-assets.js
// ═══ 뷰: 포트폴리오 ═══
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
function renderPortfolioReal(){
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
window.addPort=()=>{const t=document.getElementById("pT").value.trim().toUpperCase(),q=parseFloat(document.getElementById("pQty").value),p=parseFloat(document.getElementById("pP").value);if(!/^[A-Z0-9.]{1,6}$/.test(t)||!(q>0&&isFinite(q))||!(p>0&&isFinite(p))){toast("Enter a ticker and a quantity and cost above 0");return}const list=getList("portfolio").filter(h=>h.ticker!==t);list.push({ticker:t,qty:q,price:p});setList("portfolio",list);render()};
window.delPort=(t)=>{setList("portfolio",getList("portfolio").filter(h=>h.ticker!==t));delete pQ[t];render()};
window.refreshPort=async()=>{const b=document.getElementById("pR");b.disabled=true;b.textContent="Loading···";await Promise.all(getList("portfolio").map(async(h)=>{try{pQ[h.ticker]=await finApi("quote",{symbol:h.ticker})}catch{}}));render()};
function pfBars(list,pal){return list.slice(0,6).map((x,i)=>`<div style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px"><span>${esc(x.k)}</span><b style="font-family:Inter">${fmt(x.pct,0)}%</b></div><div style="height:7px;background:var(--soft);border-radius:4px;overflow:hidden"><div style="width:${Math.min(100,x.pct)}%;height:100%;background:${pal[i%pal.length]}"></div></div></div>`).join("")}
function portfolioDeepHtml(sectors,countries,divScore,r){var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#F59E0B"];var dcol=divScore>=66?"var(--up)":divScore>=40?"var(--steel)":"var(--down)";var h='<div class="aibox">';h+='<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><div style="flex:1"><div style="font-size:12px;color:var(--faint)">Diversification score</div><div style="font-size:22px;font-weight:800;font-family:Inter;color:'+dcol+'">'+divScore+'<span style="font-size:13px;color:var(--faint)">/100</span></div></div><div style="flex:2"><div style="height:8px;background:var(--soft);border-radius:5px;overflow:hidden"><div style="width:'+divScore+'%;height:100%;background:'+dcol+'"></div></div><div style="font-size:11px;color:var(--faint);margin-top:4px">Higher means more diversified</div></div></div>';h+='<div style="font-size:12.5px;font-weight:800;margin:6px 0 8px">Industry weight</div>'+pfBars(sectors,pal);h+='<div style="font-size:12.5px;font-weight:800;margin:12px 0 8px">Country weight</div>'+pfBars(countries,pal);if(r&&!r.aiUnavailable){h+='<div style="border-top:1px solid var(--line);margin:12px 0 0;padding-top:12px"><div style="font-size:12.5px;font-weight:800;margin-bottom:6px">AI analysis'+(r._provider?' <span style="font-size:10px;color:var(--faint);font-weight:500">· '+String(r._provider).toUpperCase()+'</span>':'')+'</div><div style="font-size:13px;line-height:1.7"><b>Risk level:</b> '+esc(r.riskLevel||"—")+'<br/><b>Diversification:</b> '+esc(r.diversification||"—")+'<br/><b>Concentration:</b> '+esc(r.concentration||"—")+'</div>';if((r.rebalance||[]).length)h+='<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--steel);margin-bottom:4px">Rebalancing ideas</div><ul style="margin:0;padding-left:18px">'+r.rebalance.map(x=>'<li style="font-size:13px;line-height:1.6;margin-bottom:3px"><b>'+esc(x.action)+'</b> — '+esc(x.reason)+'</li>').join("")+'</ul></div>';if(r.overall)h+='<div style="font-size:13px;color:var(--sub);margin-top:8px">'+esc(r.overall)+'</div>';h+='</div>'}else{h+='<div style="font-size:12px;color:var(--faint);margin-top:10px">AI analysis is unavailable right now. Weights and diversification scores above are based on live data.</div>'}h+='<div style="font-size:11px;color:var(--faint);margin-top:10px">For reference only, based on general principles · Not personalized investment advice.</div></div>';return h}
window.aiPortfolioDiag=async()=>{const el=document.getElementById("pDiag");if(!el)return;const p=getList("portfolio");if(!p.length){el.innerHTML='<div class="aiwarn">Add holdings first.</div>';return}el.innerHTML='<div class="skel" style="height:120px"></div>';const rows=[];for(const h of p){let prof={};try{prof=cGet("prof_"+h.ticker)||await finApi("profile",{symbol:h.ticker});cSet("prof_"+h.ticker,prof)}catch(e){}const q=pQ[h.ticker];const val=(q?q.price:h.price)*h.qty;rows.push({ticker:h.ticker,val:val,sector:(prof&&prof.finnhubIndustry)||"Other",country:(prof&&prof.country)||"US"})}const total=rows.reduce((s,r)=>s+r.val,0)||1;const byKey=(key)=>{const m={};rows.forEach(r=>{m[r[key]]=(m[r[key]]||0)+r.val});return Object.entries(m).map(([k,v])=>({k:k,pct:v/total*100})).sort((a,b)=>b.pct-a.pct)};const sectors=byKey("sector"),countries=byKey("country");const hhi=rows.reduce((s,r)=>s+Math.pow(r.val/total,2),0);const divScore=Math.round((1-hhi)*100);const ctx={holdings:rows.map(r=>({ticker:r.ticker,weight:Math.round(r.val/total*100),sector:r.sector,country:r.country})),sectors:sectors.map(x=>({sector:x.k,pct:Math.round(x.pct)})),countries:countries.map(x=>({country:x.k,pct:Math.round(x.pct)})),diversificationScore:divScore};let r={aiUnavailable:true};try{r=await aiApi("portfolio_deep",ctx)}catch(e){}el.innerHTML=portfolioDeepHtml(sectors,countries,divScore,r)};

