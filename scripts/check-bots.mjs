// Fetches the site the way readers, search crawlers and AI agents do, and checks they all get the real page.
//
//   node scripts/check-bots.mjs                         sample of pages on https://cjparchive.site
//   node scripts/check-bots.mjs http://localhost:8787   a local `wrangler dev`
//   node scripts/check-bots.mjs --all                   every page in dist/sitemap.xml
//   node scripts/check-bots.mjs --expect-md             also fail if Accept: text/markdown still gets HTML
//
// Per page: a browser and GPTBot get the same HTML with the text in it (no cloaking), index.md is Markdown with a
// canonical Link header, and Accept: text/markdown gets Markdown once the Cloudflare rewrite rule is on.
// Site-wide: robots.txt content signals, llms.txt, real 404s, old-name redirects, app sub-addresses.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:\/\//.test(a)) || 'https://cjparchive.site').replace(/\/$/, '');
const ALL = args.includes('--all');
const EXPECT_MD = args.includes('--expect-md');
const UA = {
  browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  gptbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  agent: 'Claude-User/1.0 (+https://www.anthropic.com)',
};

const sitemap = fs.readFileSync(path.join(ROOT, 'dist', 'sitemap.xml'), 'utf8');
const paths = [...sitemap.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
const KEY = ['/', '/electoral-bonds/', '/washing-machine/', '/godi-media/', '/cases/', '/numbers/', '/data/'];
const sample = ALL ? paths : [...new Set([...KEY, ...paths.filter((_, i) => i % Math.ceil(paths.length / 40) === 0)])];

const fails = [];
const warns = [];
const fail = (where, msg) => fails.push(`${where}: ${msg}`);

async function get(p, { ua = UA.browser, accept = 'text/html,application/xhtml+xml,*/*;q=0.8', redirect = 'follow' } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(BASE + p, { headers: { 'User-Agent': ua, Accept: accept }, redirect, signal: AbortSignal.timeout(45000) });
      return { status: res.status, type: res.headers.get('content-type') || '', link: res.headers.get('link') || '', location: res.headers.get('location') || '', vary: res.headers.get('vary') || '', text: await res.text() };
    } catch (e) {
      if (attempt >= 2) return { status: 0, type: '', link: '', location: '', vary: '', text: String(e) };
    }
  }
}

/** The page's own static copy, without anything an edge may inject per request. */
const staticCopy = (html) => html.match(/<div class="ssr" data-static="[^"]*">[\s\S]*?<\/footer><\/div><\/div>/)?.[0] || '';

async function checkPage(p) {
  const [human, bot, md, neg] = await Promise.all([
    get(p),
    get(p, { ua: UA.gptbot }),
    get(p === '/' ? '/index.md' : `${p}index.md`, { ua: UA.agent, accept: 'text/markdown, text/plain;q=0.9' }),
    get(p, { ua: UA.agent, accept: 'text/markdown, text/html;q=0.9, */*;q=0.8' }),
  ]);
  if (human.status !== 200 || !human.type.includes('text/html')) return fail(p, `browser got ${human.status} ${human.type}`);
  const copy = staticCopy(human.text);
  if (!copy.includes(`data-static="${p}"`)) fail(p, 'no static copy of this page in the HTML');
  if (!/<h1[\s>]/.test(copy)) fail(p, 'static copy has no <h1>');
  if (!human.text.includes('type="text/markdown"')) fail(p, 'no <link rel="alternate" type="text/markdown"> in <head>');
  const og = human.text.match(/<meta property="og:image" content="([^"]+)"/)?.[1] || '';
  if (!/\/og\/.+-[0-9a-f]{10}\.png$/.test(og)) fail(p, `og:image is not the page's own card: ${og}`);
  else {
    const card = await get(og.replace('https://cjparchive.site', ''), { accept: 'image/png,*/*' });
    if (card.status !== 200 || !card.type.includes('image/png')) fail(p, `card ${og} got ${card.status} ${card.type}`);
  }
  if (bot.status !== 200) fail(p, `GPTBot got ${bot.status}`);
  else if (staticCopy(bot.text) !== copy) fail(p, 'GPTBot got different page text than a browser');
  if (md.status !== 200 || !md.type.includes('markdown')) fail(`${p}index.md`, `got ${md.status} ${md.type}`);
  else {
    if (!md.text.startsWith('---\n') || !md.text.includes(`url: "https://cjparchive.site${p}"`)) fail(`${p}index.md`, 'front matter missing or wrong url');
    if (!/rel="canonical"/.test(md.link)) fail(`${p}index.md`, 'no canonical Link header');
  }
  const negotiated = neg.status === 200 && neg.type.includes('markdown');
  if (!negotiated) (EXPECT_MD ? fail : (w, m) => warns.push(`${w}: ${m}`))(p, `Accept: text/markdown got ${neg.status} ${neg.type.split(';')[0]} (rewrite rule not on yet?)`);
  return negotiated;
}

async function checkSite() {
  const robots = await get('/robots.txt', { ua: UA.gptbot });
  if (!robots.text.includes('Content-Signal: search=yes, ai-input=yes, ai-train=yes')) fail('/robots.txt', 'no Content-Signal line');
  if (!/Sitemap: https:\/\/cjparchive\.site\/sitemap\.xml/.test(robots.text)) fail('/robots.txt', 'no Sitemap line');
  const llms = await get('/llms.txt', { ua: UA.agent, accept: 'text/plain' });
  if (llms.status !== 200 || !llms.text.startsWith('# CJP Archive')) fail('/llms.txt', `got ${llms.status}`);
  const missing = await get('/no-such-page-' + Date.now() + '/');
  if (missing.status !== 404) fail('unknown address', `got ${missing.status}, want 404`);
  else if (!missing.text.includes('not in the archive')) fail('unknown address', '404 page text missing');
  const old = await get('/money/', { redirect: 'manual' });
  if (![301, 308].includes(old.status) || !old.location.endsWith('/electoral-bonds/')) fail('/money/', `got ${old.status} -> ${old.location}`);
  for (const [p, want] of [['/story/3/', '/story/'], ['/connections/p-amit-shah/', '/connections/']]) {
    const r = await get(p);
    if (r.status !== 200 || !r.text.includes(`data-static="${want}"`)) fail(p, `got ${r.status}, want the ${want} page`);
  }
  const cat = await get('/.well-known/api-catalog', { ua: UA.agent, accept: 'application/linkset+json' });
  if (cat.status !== 200 || !cat.type.includes('linkset+json') || !cat.text.includes('"linkset"')) fail('/.well-known/api-catalog', `got ${cat.status} ${cat.type}`);
  const search = await get('/.well-known/search?q=electoral+bonds', { ua: UA.agent, accept: 'text/markdown' });
  if (search.status !== 200) warns.push(`/.well-known/search: ${search.status} (Cloudflare Search for Agents; only on the live site)`);
}

let negotiated = 0;
await checkSite();
for (let i = 0; i < sample.length; i += 6) {
  const got = await Promise.all(sample.slice(i, i + 6).map(checkPage));
  negotiated += got.filter(Boolean).length;
}

console.log(`check-bots: ${BASE}, ${sample.length} pages x 4 fetches, plus site checks`);
console.log(`  Accept: text/markdown answered with Markdown on ${negotiated} of ${sample.length} pages`);
for (const w of [...new Set(warns)].slice(0, 8)) console.log(`  warn  ${w}`);
if (warns.length > 8) console.log(`  warn  ...and ${warns.length - 8} more`);
for (const f of fails) console.log(`  FAIL  ${f}`);
console.log(fails.length ? `${fails.length} failures` : 'all checks passed');
process.exit(fails.length ? 1 : 0);
