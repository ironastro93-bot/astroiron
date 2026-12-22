// 세계 지도 파일 생성: Natural Earth(퍼블릭 도메인) → world-geo.json(국경·해안선) + img/world-relief.webp(지형 음영)
// 사용: node _tools/build-worldmap.mjs <작업 폴더>
//   작업 폴더에 npm i d3-geo d3-geo-projection topojson-server topojson-client topojson-simplify sharp,
//   data/c50.geojson(ne_50m_admin_0_countries_lakes), data/sr/SR_50M.tif(ne 50m shaded relief)가 있어야 함. 사이트에는 이 라이브러리들이 실리지 않음.
// 투영: Equal Earth(면적 비율이 실제와 같음), 중심 동경 11°(날짜변경선 대신 베링 해협에서 갈라 러시아가 끊기지 않게). 남극은 뺌.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const work = path.resolve(process.argv[2] || "."), req = createRequire(path.join(work, "x.js")), root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const load = async (n) => import("file://" + req.resolve(n).replace(/\\/g, "/"));
const { geoEqualEarth } = await load("d3-geo"), { geoProject, geoStitch } = await load("d3-geo-projection"), { topology } = await load("topojson-server"), { presimplify, simplify } = await load("topojson-simplify");
const src = JSON.parse(fs.readFileSync(path.join(work, "data/c50.geojson"), "utf8"));

// 1) 국가 코드(ISO 3166-1 alpha-2). 원본에 코드가 없거나 유엔 기준과 다른 곳만 조정
const FIX = { SOL: "SO", CYN: "CY", KAS: "", IOA: "", ATC: "", ATA: "" };
const by = new Map();
const add = (cc, polys, p) => { const o = by.get(cc) || { polys: [], p }; o.polys.push(...polys); if (p.ISO_A2_EH === cc && !(p.ADM0_A3 in FIX)) o.p = p; by.set(cc, o); };
const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [e, f] = r[j]; if ((b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a) c = !c; } return c; };
for (const f of src.features) {
  const p = f.properties, cc = p.ADM0_A3 in FIX ? FIX[p.ADM0_A3] : p.ISO_A2_EH; let polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  if (!cc) continue; if (!/^[A-Z]{2}$/.test(cc)) throw new Error("코드 없음: " + p.NAME);
  if (cc === "RU") { const crimea = polys.filter((q) => inside([34.3, 45.3], q[0])); if (crimea.length !== 1) throw new Error("크림반도 폴리곤을 찾지 못함"); polys = polys.filter((q) => q !== crimea[0]); add("UA", crimea, { ADM0_A3: "KAS" }); }
  add(cc, polys, p);
}
// 2) 투영
const proj = geoEqualEarth().rotate([-11, 0]).precision(0).scale(1).translate([0, 0]);
const U = 10000, edge = proj([190.999, 0])[0], K = U / 2 / edge; proj.scale(K);
const feats = [...by].map(([cc, o]) => ({ type: "Feature", id: cc, properties: o.p, geometry: geoProject(geoStitch({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: o.polys } }), proj).geometry })).filter((f) => f.geometry);
let y0 = 1e9, y1 = -1e9; const walk = (c, fn) => typeof c[0] === "number" ? fn(c) : c.forEach((d) => walk(d, fn));
feats.forEach((f) => walk(f.geometry.coordinates, ([, y]) => { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
const top = Math.floor(y0 - 180), H = Math.ceil(y1 + 160 - top); feats.forEach((f) => walk(f.geometry.coordinates, (c) => { c[0] += U / 2; c[1] -= top; }));
// 3) 이웃 나라가 경계선을 공유하는 구조로 바꾼 뒤 단순화(국경이 벌어지거나 겹치지 않음)
const col = { type: "FeatureCollection", features: feats }; let topo = topology({ c: col }, 2e5);
const MIN = +(process.env.MIN || 4); topo = simplify(presimplify(topo), MIN);
const arcs = topo.arcs.map((a) => { const o = []; let px = 0, py = 0; a.forEach(([x, y], i) => { x = Math.round(x); y = Math.round(y); if (i && x === px && y === py) return; o.push(x - px, y - py); px = x; py = y; }); return o; });
const area = (r) => { let s = 0, pts = ringPts(r); for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return Math.abs(s / 2); };
const arcPts = (i) => { const a = arcs[i < 0 ? ~i : i], p = []; let x = 0, y = 0; for (let k = 0; k < a.length; k += 2) { x += a[k]; y += a[k + 1]; p.push([x, y]); } return i < 0 ? p.reverse() : p; };
const ringPts = (r) => r.flatMap((i, k) => k ? arcPts(i).slice(1) : arcPts(i));
const c = {}; let dropped = 0;
for (const g of topo.objects.c.geometries) {
  let polys = g.type === "Polygon" ? [g.arcs] : g.arcs || []; const ar = polys.map((p) => area(p[0])), mx = Math.max(...ar);
  const keep = polys.filter((p, i) => ar[i] >= 4 || ar[i] === mx); dropped += polys.length - keep.length;
  const big = keep.filter((p) => area(p[0]) >= mx * .2); let b = [1e9, 1e9, -1e9, -1e9]; big.forEach((p) => ringPts(p[0]).forEach(([x, y]) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }));
  const l = proj([g.properties.LABEL_X, g.properties.LABEL_Y]);
  c[g.id] = { n: g.properties.NAME_LONG || g.properties.NAME, l: [Math.round(l[0] + U / 2), Math.round(l[1] - top)], b, a: Math.round(keep.reduce((s, p) => s + area(p[0]), 0)), p: keep.map((p) => p.map((r) => r)) };
}
const used = new Map(), re = [], map = (i) => { const k = i < 0 ? ~i : i; if (!used.has(k)) { used.set(k, re.length); re.push(arcs[k]); } const n = used.get(k); return i < 0 ? ~n : n; };
for (const k in c) c[k].p = c[k].p.map((p) => p.map((r) => r.map(map)));
const gr = []; const line = (p) => gr.push("M" + p.map((q) => { const z = proj(q); return Math.round(z[0] + U / 2) + "," + Math.round(z[1] - top); }).join("L"));
for (let lo = -150; lo <= 180; lo += 30) line(Array.from({ length: 30 }, (_, i) => [lo, -60 + i * 5])); // 경위선 30° 간격
for (let la = -30; la <= 60; la += 30) line([[-168.9, la], [11, la], [190.9, la]]);
fs.writeFileSync(path.join(root, "world-geo.json"), JSON.stringify({ g: gr.join(""), src: "Natural Earth 1:50m (public domain), Equal Earth, lon0=11E", w: U, h: H, arcs: re, c }));
console.log("나라·지역", Object.keys(c).length, "· 선", re.length, "· 점", re.reduce((s, a) => s + a.length / 2, 0), "· 뺀 작은 섬", dropped, "· 크기", U + "x" + H);
// 4) 지형 음영: 평지는 투명, 그늘은 검정·볕은 흰색의 반투명(나라 색을 바꾸지 않음)
const sharp = (await load("sharp")).default, W = 1600, h2 = Math.round(W * H / U);
const { data, info } = await sharp(path.join(work, "data/sr/SR_50M.tif"), { limitInputPixels: false }).resize(5400, 2700).greyscale().blur(0.8).raw().toBuffer({ resolveWithObject: true });
const hist = new Array(256).fill(0); for (let i = 0; i < data.length; i += 7) hist[data[i]]++; const flat = hist.indexOf(Math.max(...hist)); const out = Buffer.alloc(W * h2 * 4);
for (let y = 0; y < h2; y++) for (let x = 0; x < W; x++) { const g = proj.invert([(x + .5) / W * U - U / 2, (y + .5) / W * U + top]); if (!g || !isFinite(g[0]) || Math.abs(g[1]) > 90) continue; const q = proj(g); if (Math.abs(q[0] - ((x + .5) / W * U - U / 2)) > 5) continue;
  const v = data[Math.min(info.height - 1, Math.floor((90 - g[1]) / 180 * info.height)) * info.width + ((Math.floor((g[0] + 180) / 360 * info.width) % info.width) + info.width) % info.width], d = v - flat, o = (y * W + x) * 4, w = d > 0 ? 255 : 0; out[o] = out[o + 1] = out[o + 2] = w; out[o + 3] = Math.min(150, Math.abs(d) * (d > 0 ? 2 : 1.5)); }
await sharp(out, { raw: { width: W, height: h2, channels: 4 } }).webp({ quality: 1, alphaQuality: 30, effort: 6 }).toFile(path.join(root, "img/world-relief.webp"));
console.log("평지 밝기", flat, "· 지형 이미지", Math.round(fs.statSync(path.join(root, "img/world-relief.webp")).size / 1024) + "KB");
