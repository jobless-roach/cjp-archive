// After `vite build`: writes dist/case/<id>/index.html for every case, each with its own
// <title>, description and Open Graph tags, so links shared on WhatsApp / X preview the case.
// The page boots the same app; the router reads /case/<id>/ from the path.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'atlas.json'), 'utf8'));
const shell = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const EV = { court: 'Court record', audit: 'Govt audit', 'official-data': "Govt's own data", investigation: 'Investigation', allegation: 'Allegation' };

const SITE = 'https://cjparchive.site';
let n = 0;
for (const c of atlas.cases) {
  const title = `${c.headline} | CJP Archive`;
  const desc = `${EV[c.evidence] || ''}. ${c.dek}`.slice(0, 280);
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(c.headline)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="article" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(c.headline)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(desc)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${SITE}/case/${c.id}/" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${SITE}/case/${c.id}/" />`);
  // Asset paths in the shell are absolute (/assets/...), which works when the site is served from the domain root.
  const dir = path.join(DIST, 'case', c.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  n++;
}
console.log(`prerendered ${n} case pages`);

// sitemap.xml + robots.txt so search engines find every case page.
const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>`];
for (const c of atlas.cases) {
  const lm = today;
  urls.push(`  <url><loc>${SITE}/case/${c.id}/</loc><lastmod>${lm}</lastmod></url>`);
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`sitemap: ${urls.length} urls`);
