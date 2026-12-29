// 로컬 확인용 서버. 이 PC에서만 접속된다(추가 설치 없음).
//
//   node _tools/serve.mjs [--port 5178] [--api live|local|종류,종류]
//
//   --api live(기본)              시세 같은 서버 자료는 운영 사이트에서 읽어 옴 → 화면 코드만 시험할 때
//   --api local                  지금 폴더의 api/ 코드로 답함(비밀값이 없어 Finnhub·AI 자료는 비어 있을 수 있음)
//   --api quotes,screener_page   적은 종류만 지금 폴더의 코드로, 나머지는 운영에서
//
// 주소 연결·이동·보안 헤더는 vercel.json을 그대로 따르고, .vercelignore에 있는 파일은 운영처럼 404로 답한다.
// 지키는 것: 읽기(GET)만 운영에 전달한다. 알림 발송·정기 작업·제휴 클릭 기록 주소(501)와 POST(AI·결제·번역, 빈 응답 204)는 전달하지 않는다.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), LIVE = "https://astroiron.com";
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const PORT = +opt("--port", 5178), API = opt("--api", "live"), LOCAL = new Set(API.split(","));
for (const k of Object.keys(process.env)) if (/UPSTASH|^KV_|TOSS|FIREBASE|CRON_SECRET/.test(k)) delete process.env[k]; // 운영 저장소에 쓰는 일이 없도록

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2" };
const hidden = fs.readFileSync(path.join(ROOT, ".vercelignore"), "utf8").split(/\r?\n/).filter((x) => x.startsWith("/")).concat("/package.json", "/package-lock.json", "/vercel.json", "/node_modules", "/api"); // 뒤쪽은 Vercel이 스스로 감추는 것
const isHidden = (p) => /\/[._][^/]*/.test(p.replace(/^\/(__\/auth|\.well-known)\//, "/")) || hidden.some((h) => p === h || p.startsWith(h + "/"));

// Vercel 주소 문법(:이름, :이름(정규식), :이름*, (정규식)) → 정규식
const compile = (source) => {
  const keys = [];
  const body = source.replace(/\/:(\w+)\*|:(\w+)(\((?:[^()\\]|\\.)*\))?|\((?!\?)/g, (m, star, name, group) => {
    keys.push(star || name || String(keys.length));
    return star ? "(?:/(.*))?" : name ? group || "([^/]+)" : "(";
  });
  const re = new RegExp(`^${body}$`);
  return (p) => { const m = re.exec(p); return m && Object.fromEntries(keys.map((k, i) => [k, m[i + 1] ?? ""])); };
};
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
const [redirects, rewrites, headers] = ["redirects", "rewrites", "headers"].map((k) => (cfg[k] || []).map((r) => ({ ...r, match: compile(r.source) })));
const find = (list, p) => { for (const r of list) { const v = r.match(p); if (v) return { ...r, to: (r.destination || "").replace(/:([a-zA-Z]\w*)\*?/g, (m, k) => v[k] ?? m) }; } };

const json = (res, code, o) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(o)); };
// 글 파일은 운영처럼 압축해 보냄: 압축 없이 보내면 속도를 잰 값이 운영보다 훨씬 나쁘게 나옴
const packed = new Map();
function pack(f) {
  const { mtimeMs, size } = fs.statSync(f), k = mtimeMs + "|" + size, old = packed.get(f);
  if (old && old.k === k) return old.b;
  const b = zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } });
  packed.set(f, { k, b }); return b;
}
function sendFile(res, p, code = 200) {
  const f = path.join(ROOT, p);
  if (isHidden(p) || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return false;
  const type = TYPES[path.extname(f).toLowerCase()] || "application/octet-stream", br = /^text|json|xml|javascript/.test(type) && /\bbr\b/.test(res.req.headers["accept-encoding"] || "");
  res.writeHead(code, { "Content-Type": type, "Cache-Control": /^image|font/.test(type) ? "public, max-age=600" : "no-store", ...(br ? { "Content-Encoding": "br", Vary: "Accept-Encoding" } : {}) });
  res.end(br ? pack(f) : fs.readFileSync(f));
  return true;
}
let turn = 0;
async function callLocal(name, query, req, res) {
  req.headers["x-forwarded-for"] = "10.0.0." + (turn++ % 200); // 시험 여러 개를 한꺼번에 돌려도 요청 제한에 걸리지 않게(제한은 qa.mjs guard가 시험)
  const { default: handler } = await import(pathToFileURL(path.join(ROOT, "api", name + ".js")).href);
  Object.assign(req, { query, cookies: {} });
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(o)); return res; };
  res.send = (b) => { res.end(b && typeof b === "object" && !Buffer.isBuffer(b) ? JSON.stringify(b) : b); return res; };
  res.redirect = (c, to) => { res.writeHead(to ? c : 307, { Location: to || c }); res.end(); return res; };
  await handler(req, res);
}

const BLOCKED = /^(aff|aff_stats|indexnow_cron)$/;
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  let p = decodeURIComponent(u.pathname);
  try {
    const go = find(redirects, p);
    if (go) { res.writeHead(go.permanent ? 308 : 307, { Location: go.to + u.search }); return res.end(); }
    for (const h of headers) if (h.match(p)) for (const x of h.headers) if (x.key !== "Cache-Control") res.setHeader(x.key, x.value);
    if (p.startsWith("/_vercel/")) { res.writeHead(200, { "Content-Type": TYPES[".js"] }); return res.end(""); } // 방문 통계 스크립트는 운영에만 있음
    if (!p.startsWith("/api/") && sendFile(res, p.endsWith("/") ? p + "index.html" : p)) return;

    let target = u;
    const rw = p.startsWith("/api/") ? null : find(rewrites, p);
    if (rw) {
      if (/^https?:/.test(rw.to)) return json(res, 501, { error: "로컬 서버는 외부 주소(로그인 등)를 잇지 않습니다." });
      target = new URL(rw.to, "http://localhost");
      for (const [k, v] of u.searchParams) if (!target.searchParams.has(k)) target.searchParams.set(k, v);
      if (!target.pathname.startsWith("/api/") && sendFile(res, target.pathname)) return;
    }
    const name = (/^\/api\/([a-z][\w-]*)$/.exec(target.pathname) || [])[1], type = target.searchParams.get("type") || "";
    if (!name || !fs.existsSync(path.join(ROOT, "api", name + ".js"))) { res.statusCode = 404; return (!p.startsWith("/api/") && sendFile(res, "/404.html", 404)) || res.end("The page could not be found"); }
    if (req.method !== "GET") { res.statusCode = 204; return res.end(); }
    if (name.startsWith("push-") || BLOCKED.test(type)) return json(res, 501, { error: "로컬 서버는 이 요청을 보내지 않습니다." });
    if (API === "local" || LOCAL.has(type) || LOCAL.has(name)) return await callLocal(name, Object.fromEntries(target.searchParams), req, res);
    const r = await fetch(LIVE + req.url, { redirect: "manual", headers: { "User-Agent": "astroiron-local" }, signal: AbortSignal.timeout(30000) });
    res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") || "text/plain", "Cache-Control": "no-store", ...(r.headers.get("location") ? { Location: r.headers.get("location") } : {}) });
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.error(req.method, req.url, e);
    if (!res.headersSent) json(res, 502, { error: String(e.message || e) }); else res.end();
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT} (서버 자료: ${API})`));
