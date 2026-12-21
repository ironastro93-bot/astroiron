// IndexNow: 바뀐 페이지를 Bing·네이버·Yandex 등에 바로 알림 (구글은 IndexNow 미지원 → 서치콘솔 사용)
// 사용: node _tools/indexnow.cjs                 → rss.xml에 있는 글 전체(블로그·종목 해설) + 주요 허브
//       node _tools/indexnow.cjs /stocks/pdd.html /blog/etf-guide.html   → 지정한 주소만
// 배포가 끝난 뒤 실행할 것 (검색엔진이 키 파일과 페이지를 바로 확인함)
// 자동: Vercel Cron(매일 23:30 UTC) → /cron/indexnow 가 사이트맵·RSS 중 아직 안 보낸 주소와, 사이트맵 lastmod가 바뀐 주소를 api.indexnow.org로 전송 (api/finance.js indexNowRun)
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "..");
const HOST = "astroiron.com";
const KEY = fs.readdirSync(R).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);
let urls = process.argv.slice(2).map((u) => (u.startsWith("http") ? u : `https://${HOST}${u.startsWith("/") ? "" : "/"}${u}`));
if (!urls.length) {
  const rss = fs.readFileSync(path.join(R, "rss.xml"), "utf8");
  urls = [`https://${HOST}/`, `https://${HOST}/stocks/`, `https://${HOST}/blog/`, `https://${HOST}/rss.xml`, ...[...rss.matchAll(/<link>(https:[^<]+)<\/link>/g)].map((m) => m[1]).filter((u) => u !== `https://${HOST}/`)];
}
urls = [...new Set(urls)];
const body = JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls });
const targets = ["https://api.indexnow.org/indexnow", "https://searchadvisor.naver.com/indexnow"];
(async () => {
  for (const t of targets) {
    try {
      const r = await fetch(t, { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body });
      console.log(`${t} → ${r.status} ${r.status === 200 || r.status === 202 ? "OK" : (await r.text()).slice(0, 200)}`);
    } catch (e) { console.log(`${t} → 실패 ${e.message}`); }
  }
  console.log(`${urls.length}개 주소 전송`);
})();
