// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver and others) which pages changed, so they
// recrawl them within hours instead of weeks. Bing's index also feeds DuckDuckGo and Yahoo.
// Google does not use IndexNow; it reads sitemap.xml, which Search Console already has.
//
//   node scripts/indexnow.mjs          pages whose content changed today (UTC), per dist/sitemap.xml
//   node scripts/indexnow.mjs --all    every page in the sitemap
//
// Run it after `wrangler deploy` (npm run deploy does), so the key file below is live.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://cjparchive.site';
const KEY = '59c9ccbfcd519212ea60081e0452db5b'; // public by design: public/<KEY>.txt proves we own the site
const all = process.argv.includes('--all');
const today = new Date().toISOString().slice(0, 10);

const xml = fs.readFileSync(path.join(ROOT, 'dist', 'sitemap.xml'), 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].filter(([, , lm]) => all || lm === today).map(([, loc]) => loc);
if (!urls.length) {
  console.log('indexnow: nothing changed today; use --all to send every page');
  process.exit(0);
}

const keyRes = await fetch(`${SITE}/${KEY}.txt`).catch(() => null);
if (!keyRes?.ok || (await keyRes.text()).trim() !== KEY) {
  console.log(`indexnow: ${SITE}/${KEY}.txt is not live yet. Deploy first, then run this again.`);
  process.exit(0);
}

for (let i = 0; i < urls.length; i += 10000) {
  const urlList = urls.slice(i, i + 10000);
  // Bing's endpoint: IndexNow engines share submissions with each other. (api.indexnow.org answered 403 on 2026-12-12 while Bing and Yandex accepted.)
  const res = await fetch('https://www.bing.com/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });
  console.log(`indexnow: sent ${urlList.length} urls, response ${res.status} ${res.statusText}`);
}
