// 성능·접근성 측정(읽기 전용). 실제 Chrome 헤드리스, 휴대폰 조건: 390px, 4G(1.6Mbps·150ms), CPU 4배 느리게, 캐시 없음
//   node _tools/audit.mjs [--base http://localhost:5178] [--runs 1] [--pages /,/en/]
// 실험실 측정이라 실제 방문자 지표(CrUX)와 다를 수 있음. 전후 비교는 같은 PC·같은 --base로 할 것
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const BASE = opt("--base", "https://astroiron.com").replace(/\/$/, ""), RUNS = +opt("--runs", 1), JSON_OUT = argv.includes("--json");
const PAGES = opt("--pages", "/,/en/,/stock/NVDA,/stocks/nvda.html,/#my,/#map,/#cal,/#news").split(",");
const CHROME = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => p && existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OBS = `window.__m={lcp:0,cls:0,long:0,shifts:[]};
new PerformanceObserver(l=>{for(const e of l.getEntries()){__m.lcp=e.startTime;const n=e.element;__m.el=n?(n.tagName+(n.id?'#'+n.id:'')+(n.className&&n.className.baseVal===undefined?'.'+String(n.className).split(' ')[0]:'')+' '+(n.innerText||n.src||'').slice(0,40)):''}}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput){__m.cls+=e.value;for(const s of e.sources||[]){const n=s.node&&(s.node.nodeType===1?s.node:s.node.parentElement);if(n)__m.shifts.push([+e.value.toFixed(3),Math.round(e.startTime),n.tagName+(n.id?'#'+n.id:'')+'.'+String(n.className).slice(0,30)])}}}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())__m.long+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});`;
// 자동으로 확실히 판정되는 항목만: 이름 없는 버튼·링크·입력, 대비, 키보드로 못 가는 클릭 요소, 제목 순서, 작은 터치 영역
const A11Y = `(()=>{const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&+s.opacity>0&&!e.closest('[aria-hidden=true],[hidden]')};
const d=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:'')+' "'+(e.innerText||e.placeholder||'').trim().replace(/\\s+/g,' ').slice(0,24)+'"';
const name=e=>(e.getAttribute('aria-label')||e.getAttribute('title')||(e.getAttribute('aria-labelledby')&&(document.getElementById(e.getAttribute('aria-labelledby'))||{}).textContent)||e.innerText||[...e.querySelectorAll('img[alt]')].map(i=>i.alt).join('')||'').trim();
const o={noName:[],noLabel:[],noAlt:[],mouseOnly:[],contrast:[],small:[],headings:[]};
document.querySelectorAll('button,a[href],[role=button]').forEach(e=>{if(vis(e)&&!name(e))o.noName.push(d(e))});
document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach(e=>{if(vis(e)&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!(e.labels&&e.labels.length))o.noLabel.push(d(e))});
document.querySelectorAll('img:not([alt])').forEach(e=>o.noAlt.push(e.src.slice(-50)));
document.querySelectorAll('[onclick]').forEach(e=>{if(vis(e)&&!/^(BUTTON|A|INPUT|SELECT|LABEL|SUMMARY)$/.test(e.tagName)&&!(e.tabIndex>=0))o.mouseOnly.push(d(e))});
const P=c=>{const m=c.match(/[\\d.]+/g);if(!m)return null;const v=m.map(Number);if(/^color\\(srgb/.test(c))return[v[0]*255,v[1]*255,v[2]*255,v[3]===undefined?1:v[3]];if(!/^rgb/.test(c))return null;return[v[0],v[1],v[2],v[3]===undefined?1:v[3]]};
const L=c=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const bg=e=>{let st=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage!=='none')return null;const c=P(s.backgroundColor);if(!c)return null;if(c[3]>0){st.push(c);if(c[3]>=1)break}}let r=[255,255,255];for(const c of st.reverse())r=r.map((x,i)=>x*(1-c[3])+c[i]*c[3]);return r};
const seen=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const t=w.currentNode,e=t.parentElement;if(!t.data.trim()||!e||seen.has(e)||e.closest('script,style,svg,noscript')||!vis(e))continue;seen.add(e);const s=getComputedStyle(e),c=P(s.color),b=bg(e);if(!c||!b)continue;const fg=c.slice(0,3).map((x,i)=>x*c[3]+b[i]*(1-c[3]));const a=L(fg),z=L(b),k=(Math.max(a,z)+.05)/(Math.min(a,z)+.05),px=parseFloat(s.fontSize),big=px>=24||(px>=18.66&&+s.fontWeight>=700);if(k<(big?3:4.5)-.05)o.contrast.push(k.toFixed(2)+' '+d(e))}
document.querySelectorAll('button,a[href],input,select').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();if((r.width<24||r.height<24)&&getComputedStyle(e).display!=='inline')o.small.push(Math.round(r.width)+'x'+Math.round(r.height)+' '+d(e))});
let p=0;const hs=[...document.querySelectorAll('h1,h2,h3,h4')].filter(vis);if(hs.filter(h=>h.tagName==='H1').length!==1)o.headings.push('h1 '+hs.filter(h=>h.tagName==='H1').length+'개');hs.forEach(h=>{const n=+h.tagName[1];if(p&&n>p+1)o.headings.push('h'+p+'→h'+n+' '+h.innerText.slice(0,20));p=n});
if(!document.querySelector('main,[role=main]'))o.headings.push('main 없음');const r={};for(const k in o)r[k]={n:o[k].length,ex:[...new Set(o[k])].slice(0,8)};return r})()`;
const prof = mkdtempSync(join(tmpdir(), "ai-audit-")), port = 9800 + Math.floor(Math.random() * 150);
const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--disable-extensions", "--mute-audio", "about:blank"], { stdio: "ignore" });
try {
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { await sleep(250); } }
  const out = [];
  for (const page of PAGES) {
    const runs = [];
    for (let k = 0; k < RUNS; k++) {
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
      const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
      let id = 0; const wait = new Map(), req = new Map();
      ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m.result || {}); return; }
        if (m.method === "Network.responseReceived") req.set(m.params.requestId, { type: m.params.type, url: m.params.response.url, n: 0 });
        if (m.method === "Network.loadingFinished") { const r = req.get(m.params.requestId); if (r) r.n = m.params.encodedDataLength; } };
      const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
      const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.value;
      await send("Network.enable"); await send("Page.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });
      await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
      await send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await send("Page.addScriptToEvaluateOnNewDocument", { source: OBS });
      await send("Page.navigate", { url: BASE + page }); await sleep(11000);
      const m = await ev(`(()=>{const f=performance.getEntriesByName('first-contentful-paint')[0];return {...__m,fcp:f?f.startTime:0}})()`);
      const kb = {}; let tot = 0; for (const r of req.values()) { kb[r.type] = (kb[r.type] || 0) + r.n / 1024; tot += r.n / 1024; }
      await send("Emulation.setCPUThrottlingRate", { rate: 1 });
      const big = [...req.values()].sort((a, b) => b.n - a.n).slice(0, 6).map((r) => Math.round(r.n / 1024) + "KB " + r.url.replace(BASE, "").slice(0, 70));
      runs.push({ page, fcp: Math.round(m.fcp), lcp: Math.round(m.lcp), el: m.el, cls: +m.cls.toFixed(3), tbt: Math.round(m.long), req: req.size, total: Math.round(tot), kb: Object.fromEntries(Object.entries(kb).map(([a, b]) => [a, Math.round(b)])), big, shifts: m.shifts.sort((a, b) => b[0] - a[0]).slice(0, 5), a11y: k === 0 ? await ev(A11Y) : undefined });
      await send("Page.close"); ws.close();
    }
    const best = runs.slice().sort((a, b) => a.lcp - b.lcp)[Math.floor(runs.length / 2)]; best.a11y = runs[0].a11y; out.push(best);
    if (!JSON_OUT) { const b = best; console.log(`\n■ ${page}  FCP ${b.fcp}ms · LCP ${b.lcp}ms (${b.el}) · CLS ${b.cls} · 막힘 ${b.tbt}ms · 요청 ${b.req} · ${b.total}KB ${JSON.stringify(b.kb)}`);
      console.log("  큰 파일:", b.big.join(" | ")); if (b.cls > 0.02) console.log("  밀림:", JSON.stringify(b.shifts));
      for (const [k, v] of Object.entries(b.a11y || {})) if (v.n) console.log(`  접근성 ${k} ${v.n}: ${v.ex.join(" | ")}`); }
  }
  if (JSON_OUT) console.log(JSON.stringify(out));
} finally { proc.kill(); await sleep(800); try { rmSync(prof, { recursive: true, force: true }); } catch {} }
