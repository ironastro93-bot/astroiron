// 포트폴리오 (탭을 열 때 app-ko.js의 loadPortfolio()가 불러옴). 수정 후: node _tools/stamp-assets.js
// ═══ 뷰: 포트폴리오 ═══
function pfChatHtml(){var h=window._pfChat||[];if(!h.length)return "";return '<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">'+h.map(function(m){if(m.role==="user")return '<div style="align-self:flex-end;max-width:85%;background:var(--steel);color:#fff;padding:8px 12px;border-radius:14px 14px 4px 14px;font-size:13px;line-height:1.6">'+esc(m.text)+'</div>';return '<div style="align-self:flex-start;max-width:90%;background:var(--soft);padding:9px 13px;border-radius:14px 14px 14px 4px;font-size:13px;line-height:1.7;white-space:pre-wrap">'+esc(m.text)+'</div>'}).join("")+'</div>'}
window.clearPfChat=function(){window._pfChat=[];var out=document.getElementById("pqOut");if(out)out.innerHTML="";render()};
function portfolioQAbox(){
  const chips=["내 포트폴리오에서 리스크가 큰 종목은?","섹터가 한쪽에 치우쳐 있나요?","방어적으로 바꾸려면 무엇을 볼까요?"];
  return `<div class="card" style="margin-top:16px"><div style="padding:16px 18px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><div style="font-size:14px;font-weight:800">AI에게 포트폴리오 질문</div>${(window._pfChat&&window._pfChat.length)?'<button class="btn-g" style="color:var(--faint);font-size:11px" onclick="clearPfChat()">대화 지우기</button>':''}</div>
    <div style="font-size:11.5px;color:var(--faint);margin-bottom:10px">보유 종목·비중·현재가를 근거로 답해요. 개인 맞춤 매매 지시는 하지 않아요(참고용).</div>
    <div style="display:flex;gap:8px"><input id="pqIn" placeholder="예) 내 포트폴리오에서 손실이 큰 종목은?" style="flex:1;min-width:0;padding:10px 12px;font-size:13.5px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)" onkeydown="if(event.key==='Enter')askPortfolioAI()"/><button class="btn-sm" onclick="askPortfolioAI()">질문</button></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${chips.map(c=>`<button class="tk" style="font-size:11.5px" onclick="document.getElementById('pqIn').value=this.textContent;askPortfolioAI()">${c}</button>`).join("")}</div>
    <div id="pqOut" style="margin-top:12px">${pfChatHtml()}</div>
  </div></div>`;
}
window.askPortfolioAI=async()=>{
  const inp=document.getElementById("pqIn");const q=(inp&&inp.value||"").trim();if(!q){toast("질문을 입력해 주세요");return}
  const p=getList("portfolio");if(!p.length){toast("먼저 보유 종목을 추가해 주세요");return}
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
  const ans=r.aiUnavailable?"현재 AI 답변을 사용할 수 없어요. 잠시 후 다시 시도해 주세요.":(r.answer||"");
  window._pfChat.push({role:"ai",text:ans});
  if(window._pfChat.length>20)window._pfChat=window._pfChat.slice(-20);
  const out2=document.getElementById("pqOut");if(out2)out2.innerHTML=pfChatHtml()+`<div style="font-size:10.5px;color:var(--faint);margin-top:6px">참고용 · 투자 권유 아님${isPro()?"":" · 오늘 무료 "+Math.max(0,FREE-getUsage())+"회 남음"} · 이전 대화 기억</div>`;
  if(inp)inp.value="";
};
function allocDonut(p,cost){
  if(!p.length||!cost)return "";
  const hasQ=Object.keys(pQ).length>0;
  let dayChg=0,now=0;p.forEach(h=>{const q=pQ[h.ticker];const pr=q?q.price:h.price;now+=pr*h.qty;if(q&&q.change!=null)dayChg+=q.change*h.qty});
  const dayPct=(now-dayChg)?dayChg/(now-dayChg)*100:0;
  const items=p.map(h=>({t:h.ticker,v:h.qty*h.price})).sort((a,b)=>b.v-a.v);
  let top=items.slice(0,6);const restV=items.slice(6).reduce((s,x)=>s+x.v,0);if(restV>0)top.push({t:"기타",v:restV});
  const cols=["#2F6BFF","#22C55E","#EAB308","#EF4444","#8B5CF6","#06B6D4","#94A3B8"];
  const R=54,Cc=2*Math.PI*R;let off=0,segs="",leg="";
  top.forEach((x,i)=>{const frac=x.v/cost,len=frac*Cc,col=cols[i%cols.length];
    segs+=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${col}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(Cc-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;off+=len;
    leg+=`<div style="display:flex;align-items:center;gap:7px;font-size:12.5px;margin:3px 0"><span style="width:10px;height:10px;border-radius:2px;background:${col};flex:0 0 auto"></span><b style="font-family:Inter">${esc(x.t)}</b><span style="color:var(--faint);margin-left:auto">${fmt(frac*100,1)}%</span></div>`;});
  const dayRow=hasQ?`<div style="padding:2px 20px 0;font-size:12.5px;color:var(--faint)">오늘 변동 <b style="color:${dayChg>=0?"var(--up)":"var(--down)"};font-family:Inter">${dayChg>=0?"+":""}$${fmt(dayChg,0)} (${dayPct>=0?"+":""}${fmt(dayPct)}%)</b></div>`:"";
  return `<div class="card" style="margin-bottom:16px"><div style="padding:16px 20px 4px"><h2 style="font-size:14.5px">자산 배분</h2></div>${dayRow}<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;padding:8px 20px 18px"><svg width="140" height="140" viewBox="0 0 140 140" style="flex:0 0 auto" role="img" aria-label="종목별 비중 도넛 차트">${segs}<text x="70" y="66" text-anchor="middle" style="font-size:11px;fill:var(--faint)">종목</text><text x="70" y="82" text-anchor="middle" style="font-size:16px;font-weight:800;fill:var(--ink);font-family:Inter">${p.length}</text></svg><div style="flex:1;min-width:160px">${leg}</div></div></div>`;
}
// 원화 환산 + 해외주식 양도소득세 예상(전량 매도 가정) — 서학개미 전용
function fxTaxCard(now,pnl){
  const rate=window._usdkrw;if(!rate||now==null)return "";
  const won=(v)=>"₩"+fmt(Math.round(v),0);
  const valueKRW=now*rate, gainKRW=pnl*rate, DED=2500000;
  const taxBase=Math.max(0,gainKRW-DED), tax=Math.round(taxBase*0.22), net=Math.round(valueKRW-tax);
  const row=(k,v,col)=>'<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px"><span style="color:var(--sub)">'+k+'</span><b style="font-family:Inter'+(col?';color:'+col:'')+'">'+v+'</b></div>';
  let h='<div class="card" style="margin-bottom:16px"><div style="padding:16px 20px">'+
    '<div style="font-size:14px;font-weight:800">원화 환산 · 양도세 예상</div>'+
    '<div style="font-size:11.5px;color:var(--faint);margin:3px 0 13px">전량 매도 가정 · 환율 ₩'+fmt(rate,0)+'/$ 기준</div>'+
    row("평가금액",won(valueKRW))+
    row("평가손익",(pnl>=0?"+":"-")+won(Math.abs(gainKRW)),pnl>=0?"var(--up)":"var(--down)")+
    '<div style="border-top:1px solid var(--line);margin:4px 0 12px"></div>';
  if(pnl<=0) h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.6">현재 평가손실 상태라 양도세가 발생하지 않아요.</div>';
  else if(gainKRW<=DED) h+='<div style="font-size:12.5px;color:var(--sub);line-height:1.6">평가차익이 연 기본공제(250만원) 이내라 예상 세액은 0원이에요.</div>';
  else h+=row("양도세 예상",won(tax),"var(--down)")+'<div style="display:flex;justify-content:space-between;font-size:14px;margin-top:4px"><span style="font-weight:800">세후 실수령(예상)</span><b style="font-family:Inter;font-weight:800">'+won(net)+'</b></div>';
  h+='<div style="font-size:10.5px;color:var(--faint);margin-top:12px;line-height:1.55">해외주식 양도소득세 22%(지방소득세 포함)·연 250만원 기본공제·손익통산 가정. 실제 신고액과 다를 수 있는 참고용이에요.</div></div></div>';
  return h;
}
function ensureFx(){
  if(window._usdkrw!=null)return;
  const c=aiCache("fx",60);
  if(c){window._usdkrw=c;return}
  finApi("fx").then(r=>{if(r&&r.usdkrw){window._usdkrw=r.usdkrw;aiCacheSet("fx",r.usdkrw);if(state.view==="portfolio")render()}}).catch(()=>{});
}
function renderPortfolioReal(){
  try{ensureFx()}catch(e){}
  const p=getList("portfolio");const cost=p.reduce((s,h)=>s+h.qty*h.price,0);const hasQ=Object.keys(pQ).length>0;
  const now=p.reduce((s,h)=>s+((pQ[h.ticker]?pQ[h.ticker].price:h.price)*h.qty),0);const pnl=now-cost;const pct=cost?pnl/cost*100:0;
  document.getElementById("app").innerHTML=myTabs("portfolio")+`<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px"><h1 style="margin:0">포트폴리오</h1>${p.length?'<div style="display:flex;gap:8px"><button class="btn-g" onclick="exportPortfolioCSV()">CSV 내보내기</button><button class="btn-sm" id="pR" onclick="refreshPort()">평가손익 계산</button></div>':""}</div><p class="lede">보유 종목·수량·평단을 입력하면 실시간 평가손익을 계산해요. (이 기기에 저장)</p>
  <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap"><input id="pT" placeholder="티커" style="width:90px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="pQty" placeholder="수량" inputmode="decimal" style="width:90px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><input id="pP" placeholder="평단($)" inputmode="decimal" style="width:110px;padding:10px 12px;font-size:14px;border-radius:9px;border:1.5px solid var(--line-d);background:var(--card);color:var(--ink)"/><button class="btn-sm" onclick="addPort()">추가</button></div>
  ${p.length===0?'<div style="border:1px dashed var(--line-d);border-radius:14px;padding:36px 22px;text-align:center"><div style="font-size:26px;margin-bottom:8px"></div><div style="font-size:14.5px;font-weight:700;margin-bottom:6px">아직 보유 종목이 없어요</div><div style="font-size:13px;color:var(--sub);line-height:1.7">위에 <b>티커·수량·평단($)</b>을 입력하고 추가하면,<br/>실시간 시세로 평가손익·비중을 계산해 드려요.<br/><span style="font-size:12px;color:var(--faint)">예) AAPL · 10주 · $180</span></div></div>':`
  <div class="grid" style="grid-template-columns:${hasQ?"repeat(auto-fit,minmax(150px,1fr))":"1fr"};margin-bottom:16px"><div style="background:var(--soft);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">투자 원금</div><div style="font-size:22px;font-weight:700;font-family:Inter">$${fmt(cost,0)}</div></div>${hasQ?`<div style="background:var(--soft);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">평가금액</div><div style="font-size:22px;font-weight:700;font-family:Inter">$${fmt(now,0)}</div></div><div style="background:color-mix(in srgb,${pnl>=0?"var(--up)":"var(--down)"} 8%,transparent);border-radius:12px;padding:16px 20px"><div style="font-size:12.5px;color:var(--faint)">평가손익</div><div style="font-size:22px;font-weight:700;color:${pnl>=0?"var(--up)":"var(--down)"};font-family:Inter">${pnl>=0?"+":""}$${fmt(pnl,0)} <span style="font-size:14px">(${pct>=0?"+":""}${fmt(pct)}%)</span></div></div>`:""}</div>
  ${hasQ?fxTaxCard(now,pnl):""}
  ${allocDonut(p,cost)}
  <div class="card">${p.map((h,i)=>{const c=h.qty*h.price;const w=cost?c/cost*100:0;const q=pQ[h.ticker];const pp=q?(q.price-h.price)*h.qty:null;const pc=q?(q.price-h.price)/h.price*100:null;const col=pp>=0?"var(--up)":"var(--down)";return `<div style="padding:14px 18px;border-bottom:${i<p.length-1?"1px solid var(--line)":"none"}"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px;flex-wrap:wrap"><div onclick="loadStock('${h.ticker}')" style="cursor:pointer"><b style="font-family:Inter;font-size:14.5px">${h.ticker}</b><span style="font-size:12.5px;color:var(--faint);margin-left:8px">${h.qty}주 × $${h.price}</span></div><div style="display:flex;align-items:center;gap:12px">${q?`<div style="text-align:right"><div style="font-size:13.5px;font-weight:700;color:${col};font-family:Inter">${pp>=0?"+":""}$${fmt(pp,0)} (${pc>=0?"+":""}${fmt(pc,1)}%)</div><div style="font-size:11.5px;color:var(--faint)">현재 $${fmt(q.price)}</div></div>`:`<span style="font-size:13.5px;font-weight:700;font-family:Inter">$${fmt(c,0)}</span>`}<button onclick="delPort('${h.ticker}')" style="font-size:12px;color:var(--faint);background:none;border:none">삭제</button></div></div><div style="height:5px;border-radius:3px;background:var(--line);overflow:hidden"><div style="width:${w}%;height:100%;background:var(--steel)"></div></div><div style="font-size:11.5px;color:var(--faint);margin-top:4px">비중 ${fmt(w,1)}%</div></div>`}).join("")}</div>
  ${isPro()?'<button class="btn-sm" style="margin-top:14px" onclick="aiPortfolioDiag()">AI 포트폴리오 심화 진단 (PRO)</button><div id="pDiag" style="margin-top:12px"></div>':'<div style="margin-top:14px">'+paywallBox("AI 포트폴리오 진단",'<div style="font-size:13.5px;line-height:1.8"><b>섹터 편중:</b> ●●●●● ●●●<br/><b>분산 수준:</b> ●●● ●●●●●<br/><b>위험도:</b> ●●●<br/><b>개선 의견:</b> ●●●● ●●●●● ●●</div>')+'</div>'}
  ${portfolioQAbox()}
  <p style="font-size:11.5px;color:var(--faint);margin-top:12px">현재가는 Finnhub 실시간 시세입니다.</p>`}`;
}
window.addPort=()=>{const t=document.getElementById("pT").value.trim().toUpperCase(),q=parseFloat(document.getElementById("pQty").value),p=parseFloat(document.getElementById("pP").value);if(!/^[A-Z0-9.]{1,6}$/.test(t)||!(q>0&&isFinite(q))||!(p>0&&isFinite(p))){toast("티커와 0보다 큰 수량·평단을 입력해 주세요");return}const list=getList("portfolio").filter(h=>h.ticker!==t);list.push({ticker:t,qty:q,price:p});setList("portfolio",list);render()};
window.delPort=(t)=>{setList("portfolio",getList("portfolio").filter(h=>h.ticker!==t));delete pQ[t];render()};
window.refreshPort=async()=>{const b=document.getElementById("pR");b.disabled=true;b.textContent="불러오는 중···";await Promise.all(getList("portfolio").map(async(h)=>{try{pQ[h.ticker]=await finApi("quote",{symbol:h.ticker})}catch{}}));render()};
function pfBars(list,pal){return list.slice(0,6).map((x,i)=>`<div style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px"><span>${esc(x.k)}</span><b style="font-family:Inter">${fmt(x.pct,0)}%</b></div><div style="height:7px;background:var(--soft);border-radius:4px;overflow:hidden"><div style="width:${Math.min(100,x.pct)}%;height:100%;background:${pal[i%pal.length]}"></div></div></div>`).join("")}
function portfolioDeepHtml(sectors,countries,divScore,r){var pal=["#4EA8FF","#6C4CE0","#00B4D8","#7C5CFF","#2DD4BF","#F59E0B"];var dcol=divScore>=66?"var(--up)":divScore>=40?"var(--steel)":"var(--down)";var h='<div class="aibox">';h+='<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><div style="flex:1"><div style="font-size:12px;color:var(--faint)">분산 점수</div><div style="font-size:22px;font-weight:800;font-family:Inter;color:'+dcol+'">'+divScore+'<span style="font-size:13px;color:var(--faint)">/100</span></div></div><div style="flex:2"><div style="height:8px;background:var(--soft);border-radius:5px;overflow:hidden"><div style="width:'+divScore+'%;height:100%;background:'+dcol+'"></div></div><div style="font-size:11px;color:var(--faint);margin-top:4px">높을수록 고르게 분산</div></div></div>';h+='<div style="font-size:12.5px;font-weight:800;margin:6px 0 8px">산업군 비중</div>'+pfBars(sectors,pal);h+='<div style="font-size:12.5px;font-weight:800;margin:12px 0 8px">국가 비중</div>'+pfBars(countries,pal);if(r&&!r.aiUnavailable){h+='<div style="border-top:1px solid var(--line);margin:12px 0 0;padding-top:12px"><div style="font-size:12.5px;font-weight:800;margin-bottom:6px">AI 진단'+(r._provider?' <span style="font-size:10px;color:var(--faint);font-weight:500">· '+String(r._provider).toUpperCase()+'</span>':'')+'</div><div style="font-size:13px;line-height:1.7"><b>위험도:</b> '+esc(r.riskLevel||"—")+'<br/><b>분산:</b> '+esc(r.diversification||"—")+'<br/><b>편중:</b> '+esc(r.concentration||"—")+'</div>';if((r.rebalance||[]).length)h+='<div style="margin-top:8px"><div style="font-size:12px;font-weight:700;color:var(--steel);margin-bottom:4px">리밸런싱 아이디어</div><ul style="margin:0;padding-left:18px">'+r.rebalance.map(x=>'<li style="font-size:13px;line-height:1.6;margin-bottom:3px"><b>'+esc(x.action)+'</b> — '+esc(x.reason)+'</li>').join("")+'</ul></div>';if(r.overall)h+='<div style="font-size:13px;color:var(--sub);margin-top:8px">'+esc(r.overall)+'</div>';h+='</div>'}else{h+='<div style="font-size:12px;color:var(--faint);margin-top:10px">AI 진단은 지금 불러올 수 없어요. 위 비중·분산 점수는 실데이터 기준입니다.</div>'}h+='<div style="font-size:11px;color:var(--faint);margin-top:10px">일반 원칙 기반 참고용 · 개인 맞춤 투자권유가 아닙니다.</div></div>';return h}
window.aiPortfolioDiag=async()=>{const el=document.getElementById("pDiag");if(!el)return;const p=getList("portfolio");if(!p.length){el.innerHTML='<div class="aiwarn">보유 종목을 먼저 추가해 주세요.</div>';return}el.innerHTML='<div class="skel" style="height:120px"></div>';const rows=[];for(const h of p){let prof={};try{prof=cGet("prof_"+h.ticker)||await finApi("profile",{symbol:h.ticker});cSet("prof_"+h.ticker,prof)}catch(e){}const q=pQ[h.ticker];const val=(q?q.price:h.price)*h.qty;rows.push({ticker:h.ticker,val:val,sector:(prof&&prof.finnhubIndustry)||"기타",country:(prof&&prof.country)||"US"})}const total=rows.reduce((s,r)=>s+r.val,0)||1;const byKey=(key)=>{const m={};rows.forEach(r=>{m[r[key]]=(m[r[key]]||0)+r.val});return Object.entries(m).map(([k,v])=>({k:k,pct:v/total*100})).sort((a,b)=>b.pct-a.pct)};const sectors=byKey("sector"),countries=byKey("country");const hhi=rows.reduce((s,r)=>s+Math.pow(r.val/total,2),0);const divScore=Math.round((1-hhi)*100);const ctx={holdings:rows.map(r=>({ticker:r.ticker,weight:Math.round(r.val/total*100),sector:r.sector,country:r.country})),sectors:sectors.map(x=>({sector:x.k,pct:Math.round(x.pct)})),countries:countries.map(x=>({country:x.k,pct:Math.round(x.pct)})),diversificationScore:divScore};let r={aiUnavailable:true};try{r=await aiApi("portfolio_deep",ctx)}catch(e){}el.innerHTML=portfolioDeepHtml(sectors,countries,divScore,r)};

