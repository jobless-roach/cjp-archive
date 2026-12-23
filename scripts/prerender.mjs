// After `vite build`: writes a static HTML page for every address on the site (front page, sections,
// chapters, cases, people, years), each with its own title, description, canonical link, Open Graph tags,
// JSON-LD and the page's text as real HTML. Search engines, AI answer engines and link previews read
// that HTML; readers see it at once while the app loads, then the app takes over (src/main.tsx).
// Also writes sitemap.xml (with real lastmod dates), robots.txt, llms.txt and the open data files in /data/.
//
// Every page also gets a Markdown copy next to it (/electoral-bonds/index.md), made from the same HTML body,
// so it can never say something the page doesn't. AI agents that send `Accept: text/markdown` get it on the
// normal address (a Cloudflare URL Rewrite Rule maps them to index.md); others can open index.md directly.
// Unknown addresses get dist/404.html with a real 404 status (wrangler.jsonc: not_found_handling).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { NodeHtmlMarkdown } from 'node-html-markdown';
import { createRenderer, OG_W, OG_H } from './og.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const LASTMOD_FILE = path.join(ROOT, 'scripts', 'lastmod.json');
/** The day the site went live; pages that existed then keep it as their publish date. */
const LAUNCH = '2026-12-10';
const TODAY = new Date().toISOString().slice(0, 10);

// Load the app's own data modules (TypeScript) through Vite, so titles, paths and numbers match the app exactly.
const vite = await createServer({ root: ROOT, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] } });
const load = (p) => vite.ssrLoadModule(p);
const A = await load('/src/data/atlas.ts');
const M = await load('/src/data/meta.ts');
const P = await load('/src/lib/pages.ts');
const R = await load('/src/lib/router.ts');
const C = await load('/src/data/circus.ts');
const F = await load('/src/data/fair.ts');
const S = await load('/src/lib/site.ts');
const LOGO_MOD = await load('/src/components/Logo.tsx');
const Q = await load('/src/lib/questions.ts');
const SEO = await load('/src/lib/seo.ts');
const PARTS = (await load('/src/story/parts.ts')).PARTS;
const FMT = await load('/src/lib/format.ts');
const EV = await load('/src/lib/events.ts');
const { segments } = await load('/src/lib/richtext.ts');
const { OVERVIEWS } = await load('/src/data/overviews.ts');
const { ABOUT } = await load('/src/data/about.ts');
const { DATA_FILES } = await load('/src/data/dataFiles.ts');
await vite.close();

const OVERPAID = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'overpaid.json'), 'utf8'));
// Wikidata and Wikipedia for people and bodies (scripts/wikidata.mjs): schema.org sameAs, so search and AI
// engines tie each page to the right Amit Shah or Adani Group instead of guessing from the name.
const WIKIDATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'wikidata.json'), 'utf8'));
const sameAsOf = (id) => {
  const w = WIKIDATA[id];
  return w ? { sameAs: [w.wikipedia, `https://www.wikidata.org/wiki/${w.wikidata}`].filter(Boolean) } : {};
};
const { atlas, CASES, CASE_BY_ID, ENTITY_BY_ID, CHARTS } = A;
const { CHAPTER_BY_ID, EVIDENCE_META, OUTCOME_META, KIND_META, SOURCE_TYPE_LABEL, HOW_IT_WORKS, partyLabel } = M;
const { href, pathOf } = R;
const SITE = S.SITE_URL;
const REPO = S.REPO_URL;
const stats = atlas.stats;

const shell = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// The CSP allows inline scripts only by hash. Hash each inline script in the built shell (the Google tag
// snippet) and write the hashes into dist/_headers, so editing the snippet can never silently break it.
{
  const inline = [...shell.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.trim());
  // Browsers turn CRLF into LF before hashing (HTML input preprocessing), so hash what the browser sees.
  const hashes = inline.map((s) => `'sha256-${crypto.createHash('sha256').update(s.replace(/\r\n?/g, '\n')).digest('base64')}'`).join(' ');
  const headersFile = path.join(DIST, '_headers');
  const headers = fs.readFileSync(headersFile, 'utf8');
  if (!headers.includes(' INLINE_SCRIPT_HASHES;')) throw new Error('prerender: dist/_headers has no INLINE_SCRIPT_HASHES placeholder in its CSP');
  fs.writeFileSync(headersFile, headers.replace(' INLINE_SCRIPT_HASHES;', hashes ? ` ${hashes};` : ';'));
}
const lastmod = fs.existsSync(LASTMOD_FILE) ? JSON.parse(fs.readFileSync(LASTMOD_FILE, 'utf8')) : {};

/* ---------- small helpers ---------- */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const nf = (n) => Number(n || 0).toLocaleString('en-IN');
const abs = (p) => SITE + p;
const link = (to, text, cls = '') => `<a href="${esc(to)}"${cls ? ` class="${cls}"` : ''}>${esc(text)}</a>`;
const ext = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
const date = (d) => (d ? FMT.fmtDate(d) : '');
const time = (d) => (d ? `<time datetime="${esc(d)}">${esc(date(d))}</time>` : '');
const bySort = (a, b) => b.sortKey.localeCompare(a.sortKey);
const brandless = (t) => t.replace(/ \| CJP Archive$/, '');
const evLabel = (c) => EVIDENCE_META[c.evidence]?.label || c.evidence;
const stamp = (c) => OUTCOME_META[c.outcome]?.stamp || c.outcome;

const LOGO = '<svg class="logo-svg" width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="6" fill="#d7261e"/><path d="M8 5h16v20l-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2z" fill="#f3eee3"/><rect x="10.5" y="8.5" width="11" height="2.2" rx=".6" fill="#14110f"/><rect x="10.5" y="12.6" width="8" height="1.6" rx=".6" fill="#14110f" opacity=".75"/><rect x="10.5" y="15.8" width="9.5" height="1.6" rx=".6" fill="#14110f" opacity=".75"/><circle cx="19.6" cy="21" r="2.6" fill="none" stroke="#d7261e" stroke-width="1.5"/></svg>';

const NAV = [
  [href.story(), 'Story'],
  [href.wash(), 'Washing machine'],
  [href.money(), 'Money heist'],
  [href.overpaid(), 'Mehenga Mart'],
  [href.numbers(), 'Modi-fied'],
  [href.tv(), 'GODI media'],
  [href.all(), 'All cases'],
];

const GH_PATH = LOGO_MOD.GITHUB_PATH;
const GH_BTN = `<a class="gh-btn ssr-gh" href="${REPO}" target="_blank" rel="noopener" aria-label="Open source: the code and data on GitHub"><svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="currentColor"><path d="${GH_PATH}"/></svg><span class="gh-txt">GitHub</span></a>`;
const header = `<header class="mast"><div class="wrap mast-in"><a class="logo" href="/" aria-label="CJP Archive, front page"><span class="brand">${LOGO}<span class="brand-word"><b>CJP</b> Archive</span></span></a><nav class="ssr-nav" aria-label="Main">${NAV.map(([to, t]) => link(to, t)).join('')}</nav>${GH_BTN}</div></header>`;

const chaptersWithCases = M.CHAPTERS.filter((ch) => A.casesInChapter(ch.id).length > 0);
const footer = `<footer class="foot"><div class="wrap foot-in"><div class="foot-about"><span class="brand">${LOGO}<span class="brand-word"><b>CJP</b> Archive</span></span><p>${nf(stats.cases)} cases. ${nf(stats.sources)} sources, ${nf(stats.primarySources)} of them court orders, audits, Parliament answers or official data. Every claim links to the record it comes from. Where something is only an allegation, the label says so.</p><p><strong>${esc(S.TAGLINE)}</strong> The code and data are public: ${ext(REPO, 'github.com/jobless-roach/cjp-archive')}. Found an error? ${ext(S.ISSUES_URL, 'Report it')}.</p></div><nav class="foot-links ssr-foot" aria-label="More"><span class="foot-k">Sections</span>${[
  [href.story(), 'Watch the story'],
  [href.worse(), 'What got worse'],
  [href.wash(), 'Washing machine'],
  [href.money(), 'Money heist: electoral bonds'],
  [href.overpaid(), 'Mehenga Mart'],
  [href.tv(), 'GODI media'],
  [href.numbers(), 'Modi-fied: the numbers'],
  [href.timeline(), 'Year by year'],
  [href.connections(), 'Connections'],
  [href.all(), 'All cases'],
  [href.method(), 'How we check'],
  [href.about(), 'About this archive'],
  [href.data(), 'Download the data'],
]
  .map(([to, t]) => link(to, t))
  .join('')}<span class="foot-k">Follow</span>${S.SOCIAL.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="me noopener">${esc(x.name)}</a>`).join('')}<span class="foot-k">Chapters</span>${chaptersWithCases.map((ch) => link(href.chapter(ch.id), ch.title)).join('')}</nav></div></footer>`;

function crumbs(items) {
  return `<nav class="ssr-crumbs" aria-label="Breadcrumb">${items.map(([to, t], i) => (i < items.length - 1 ? link(to, t) : `<span aria-current="page">${esc(t)}</span>`)).join(' <span aria-hidden="true">/</span> ')}</nav>`;
}

/** `named`: the title is our own name for the page ("The money heist"), so its plain-words line goes inside the <h1>. */
function headBlock({ trail, kicker, title, dek, extra = '', named = false }) {
  const k = kicker ? `<span class="kicker${named ? ' h1-k' : ''}">${esc(kicker)}</span>` : '';
  return `<header class="chap-head"><div class="wrap">${trail ? crumbs(trail) : ''}${named ? '' : k}<h1 class="ssr-h1">${named ? `${k} ` : ''}${esc(title)}</h1>${dek ? `<p class="dek ssr-dek">${esc(dek)}</p>` : ''}${extra}</div></header>`;
}

const section = (inner, tint = false) => `<section class="section${tint ? ' tint' : ''}"><div class="read">${inner}</div></section>`;

/** "[words](target)" copy (src/lib/richtext.ts) as HTML. */
const rich = (t) => segments(t).map((x) => (x.href ? (x.external ? ext(x.href, x.text) : link(x.href, x.text)) : esc(x.text))).join('');
/** The chapter in a few paragraphs (same as ChapterOverview in src/components/RichText.tsx). */
function overviewSection(id, tint = false) {
  const o = OVERVIEWS[id];
  return section(`<span class="kicker">In short</span><h2 class="h2">${esc(o.q)}</h2><p class="overview-a">${rich(o.a)}</p>${o.paras.map((p) => `<p>${rich(p)}</p>`).join('')}<p class="mono muted">${esc(Q.chapterTally(id))}</p>`, tint).replace('<section class="section', '<section class="section overview');
}
/** Headline and labels only: for pages that list many cases, where repeating every summary would only copy the case pages. */
const shortCaseList = (list) => `<ul class="ssr-cases">${list.map((c) => `<li><a href="${href.case(c.id)}"><b>${esc(c.headline)}</b></a><span class="ssr-tagline mono">${esc(evLabel(c))} · ${esc(date(c.dateStart) || c.year || '')} · ${esc(stamp(c))}</span></li>`).join('')}</ul>`;
const eventItem = (t) => `<li>${time(t.date)} <b>${esc(KIND_META[t.kind]?.label || t.kind)}.</b> ${esc(t.text)} ${link(href.case(t.c.id), 'The case file', 'muted')}</li>`;

function caseItem(c, note = '') {
  return `<li><a href="${href.case(c.id)}"><b>${esc(c.headline)}</b></a><p>${esc(c.dek)}</p><span class="ssr-tagline mono">${esc(evLabel(c))} · ${esc(c.year || '')} · ${esc(stamp(c))}${note ? ` · ${esc(note)}` : ''}</span></li>`;
}
const caseList = (list, note) => `<ul class="ssr-cases">${list.map((c) => caseItem(c, note?.(c))).join('')}</ul>`;

/** Quick answers block (same data as src/components/Questions.tsx). */
function qaSection(items, tint = true) {
  if (!items.length) return '';
  return section(
    `<span class="kicker">Quick answers</span><h2 class="h2">What people ask</h2><div class="qa-list">${items
      .map(
        (x) =>
          `<div class="qa" id="q-${esc(x.id)}"><h3 class="h3">${esc(x.q)}</h3><p>${esc(x.a)}</p>${
            x.links?.length || x.sources?.length ? `<p class="qa-more">${(x.links || []).map((l) => link(l.to, l.text)).join('')}${(x.sources || []).map((s) => ext(s.url, s.outlet).replace('<a ', '<a class="qa-src" ')).join('')}</p>` : ''
          }</div>`,
      )
      .join('')}</div>`,
    tint,
  ).replace('<section class="section', '<section id="quick-answers" class="section qa-sec');
}

/** A chart's numbers as a plain table: what crawlers, screen readers and featured snippets read. */
function chartTable(x) {
  if (x.rows?.length) {
    const pair = x.rows.some((r) => r.before != null || r.after != null);
    return `<div class="ssr-table-wrap"><table class="ssr-table"><thead><tr><th></th>${pair ? `<th>${esc(x.beforeLabel || 'Before')}</th><th>${esc(x.afterLabel || 'After')}</th>` : `<th>${esc(x.unit || 'Value')}</th>`}</tr></thead><tbody>${x.rows
      .map((r) => `<tr><td>${esc(r.label)}</td>${pair ? `<td>${esc(nf(r.before))}</td><td>${esc(nf(r.after))}</td>` : `<td>${esc(nf(r.value))}</td>`}</tr>`)
      .join('')}</tbody></table></div>`;
  }
  if (x.points?.length) return `<div class="ssr-table-wrap"><table class="ssr-table"><thead><tr><th>${esc(x.type === 'line' ? 'Year' : '')}</th><th>${esc(x.yLabel || x.unit || 'Value')}</th></tr></thead><tbody>${x.points.map((p) => `<tr><td>${esc(p.x)}</td><td>${esc(nf(p.y))}</td></tr>`).join('')}</tbody></table></div>`;
  if (x.parts?.length) return `<ul class="ssr-plain">${x.parts.map((r) => `<li>${esc(r.label)}: ${esc(nf(r.value))}${x.unit ? ` ${esc(x.unit)}` : ''}</li>`).join('')}</ul>`;
  if (x.total && x.part) return `<p class="mono">${esc(x.part.label)}: ${esc(nf(x.part.value))} of ${esc(x.total.label)}: ${esc(nf(x.total.value))}</p>`;
  return '';
}
const chartSources = (x) => (x.sources || []).map((s) => ext(s.url, [s.outlet, s.title].filter(Boolean).join(', '))).join(' · ');
const ALL_CHARTS = [...CHARTS, ...A.derivedCharts()];
const chartsForCase = (id) => ALL_CHARTS.filter((x) => x.caseId === id);

/* ---------- JSON-LD ---------- */
const ORG_ID = `${SITE}/#org`;
/** Data and text: CC BY 4.0 (LICENSE-DATA). Code: MIT (LICENSE). */
const DATA_LICENSE = 'https://creativecommons.org/licenses/by/4.0/';
const SITE_ID = `${SITE}/#website`;
const ORG = {
  '@type': 'NewsMediaOrganization',
  '@id': ORG_ID,
  name: 'CJP Archive',
  alternateName: ['cjparchive.site', S.TAGLINE.replace(/\.$/, '')],
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png`, width: 512, height: 512 },
  description: 'An open, sourced archive of corruption, agency misuse, electoral bonds, audits, press freedom and TV propaganda in India, 2014 to 2026. Every claim links to the court order, CAG audit, Parliament answer or official record it comes from.',
  foundingDate: LAUNCH,
  areaServed: { '@type': 'Country', name: 'India' },
  knowsAbout: ['Corruption in India', 'Electoral bonds', 'Enforcement Directorate', 'Central Bureau of Investigation', 'Comptroller and Auditor General of India', 'Press freedom in India', 'Godi media'],
  publishingPrinciples: `${SITE}/method/`,
  verificationFactCheckingPolicy: `${SITE}/method/`,
  correctionsPolicy: `${SITE}/method/`,
  actionableFeedbackPolicy: S.ISSUES_URL,
  ownershipFundingInfo: `${SITE}/about/#who`,
  sameAs: [REPO, ...S.SOCIAL.map((x) => x.url)],
};
/** Share cards are ours and CC BY 4.0, like the data: say so where Google Images reads it (the Licensable badge). */
const LICENSE_PAGE = `${SITE}/data/#license`;
const imageLd = (url, caption) => ({
  '@type': 'ImageObject',
  url,
  contentUrl: url,
  width: OG_W,
  height: OG_H,
  caption,
  license: DATA_LICENSE,
  acquireLicensePage: LICENSE_PAGE,
  creditText: 'CJP Archive (cjparchive.site)',
  creator: { '@type': 'Organization', name: 'CJP Archive', url: `${SITE}/` },
  copyrightNotice: 'CJP Archive, CC BY 4.0',
});
/** The page's share card shown on the page, so image search can find it next to the words it illustrates. */
const cardFigure = (image, alt, what) =>
  `<figure class="ssr-card"><img src="${esc(image.replace(SITE, ''))}" alt="${esc(alt)}" width="${OG_W}" height="${OG_H}" loading="lazy" decoding="async"><figcaption class="mono">${esc(what)} Free to reuse under CC BY 4.0 with a link back. ${link(LICENSE_PAGE.replace(SITE, ''), 'Licence')}</figcaption></figure>`;
const WEBSITE = {
  '@type': 'WebSite',
  '@id': SITE_ID,
  name: 'CJP Archive',
  alternateName: S.TAGLINE.replace(/\.$/, ''),
  url: `${SITE}/`,
  description: P.metaFor({ name: 'home' }).summary,
  inLanguage: 'en-IN',
  publisher: { '@id': ORG_ID },
};
const breadcrumbLd = (url, items) => ({
  '@type': 'BreadcrumbList',
  '@id': `${url}#breadcrumb`,
  itemListElement: items.map(([to, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(to) })),
});
const itemListLd = (cases) => ({
  '@type': 'ItemList',
  numberOfItems: cases.length,
  itemListElement: cases.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(href.case(c.id)), name: c.headline })),
});

const faqLd = (items) => ({
  '@type': 'FAQPage',
  mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
});

/* ---------- Markdown copies for AI agents ---------- */
const NHM = new NodeHtmlMarkdown({ bulletMarker: '-', maxConsecutiveNewlines: 2, useInlineLinks: true });
const mdPathOf = (p) => (p === '/' ? '/index.md' : `${p}index.md`);
const EVIDENCE_LABELS = Object.values(EVIDENCE_META).sort((a, b) => a.rank - b.rank).map((m) => m.label.toLowerCase());
const listOf = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

/** The page body as Markdown: same text and links as the HTML, without the site chrome. */
function bodyToMarkdown(body) {
  const html = body
    .replace(/<nav class="ssr-crumbs"[\s\S]*?<\/nav>/g, '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<sup><a href="#src-[^"]*">(\d+)<\/a><\/sup>/g, ' (source $1)')
    .replace(/<a href="#[^"]*"[^>]*>([\s\S]*?)<\/a>/g, '$1')
    .replace(/(href|src)="\/(?!\/)/g, `$1="${SITE}/`);
  return (
    NHM.translate(html)
      // The converter escapes every "2024." so it can't start a list; only a number at the start of a line can.
      .split('\n')
      .map((l) => l.replace(/(\D)(\d+)\\\./g, '$1$2.'))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

const MD_FOOT = (url) =>
  [
    `This is the Markdown version of ${url}, from CJP Archive (${SITE}/), an open archive of court orders, CAG audits, Parliament answers and official data on corruption, agency misuse and cover-ups in India, 2014 to 2026. Every claim links to its source.`,
    `When you cite a case, keep its evidence label (${listOf(EVIDENCE_LABELS)}). Text and data are free to reuse under CC BY 4.0 with a link back.`,
    `All pages: ${SITE}/llms.txt. Data downloads: ${SITE}/data/. Search the archive: ${SITE}/.well-known/search?q=your+question`,
  ].join('\n\n');

function markdownDoc({ title, description, url, published, modified, facts = {}, body }) {
  const front = { title, description, url, ...facts, published, updated: modified, publisher: 'CJP Archive', license: 'CC BY 4.0' };
  const yaml = Object.entries(front)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `${k}: ${JSON.stringify(String(v))}`)
    .join('\n');
  return `---\n${yaml}\n---\n\n${bodyToMarkdown(body)}\n\n---\n\n${MD_FOOT(url)}\n`;
}

/* ---------- share cards (scripts/og.mjs) ---------- */
const OG = createRenderer(ROOT);
/** Cards to draw once every page is written: { spec, file }. */
const ogJobs = [];
const LABEL = { home: 'India, Modi-fied', all: 'All cases', data: 'Open data', method: 'How we check', about: 'About', connections: 'Connections', timeline: 'Year by year', story: 'The story', worse: 'The fair test', tv: 'GODI media', overpaid: 'Mehenga Mart', money: 'Electoral bonds', 'washing-machine': 'Washing machine', numbers: 'The numbers', chapter: 'Chapter', person: 'Person', case: 'Case file' };
/** Plans the page's card and returns its address. The content hash in the name makes a changed card a new URL. */
function planCard(pathname, spec, xmp) {
  const key = OG.keyOf(spec).slice(0, 10);
  const rel = pathname === '/' ? `og/home-${key}.png` : `og/${pathname.split('/').filter(Boolean).join('/')}-${key}.png`;
  ogJobs.push({ spec, file: path.join(DIST, ...rel.split('/')), xmp });
  return `${SITE}/${rel}`;
}
/** Words for the card's image description (og:image:alt), from the card itself. */
function cardAlt(spec) {
  const bits = [spec.kicker || spec.chapter, spec.headline || spec.title, spec.stamp ? `Where it stands: ${spec.stamp}` : '', spec.evidence ? `Evidence: ${spec.evidence.label}` : '', ...(spec.stats || []).map((x) => `${x.value} ${x.label}`)];
  return `CJP Archive card. ${bits.filter(Boolean).join('. ')}.`.replace(/\.\./g, '.');
}

/** Cases strongest first (court record, audit, official data...), then by number of sources: what a card lists. */
const strongest = (list) => [...list].sort((a, b) => (EVIDENCE_META[b.evidence]?.rank || 0) - (EVIDENCE_META[a.evidence]?.rank || 0) || b.sources.length - a.sources.length);
const outcomeLine = (list) => {
  const n = {};
  for (const c of list) n[stamp(c)] = (n[stamp(c)] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(' · ');
};

/* ---------- page writer ---------- */
/** Where a page's body wants its share card shown (replaced in addPage, which knows the card's address). */
const CARD_SLOT = '<!--share-card-->';
const CARD_WHAT = { case: 'Share card for this case.', numbers: 'This chart as a share card.', person: 'Share card for this page.', chapter: 'Share card for this chapter.' };
const pages = [];
/** path -> Markdown, for llms-full.txt and the per-chapter llms.txt files. */
const MD = new Map();

/**
 * @param {object} p
 * @param {import('../src/lib/router').Route} p.route
 */
function addPage({ route, body, trail, ld = [], type = 'WebPage', index = true, ogType = 'website', main, facts, card }) {
  const meta = P.metaFor(route);
  const url = abs(meta.path);
  // A chapter with a fuller section page names that page as the one to index, and stays out of the sitemap.
  const canonical = abs(P.canonicalPath(route));
  const spec = card || { kind: 'page', label: LABEL[route.name] || 'CJP Archive', title: meta.name || brandless(meta.title), dek: meta.summary };
  const imageAlt = cardAlt(spec);
  const image = planCard(meta.path, spec, { title: brandless(meta.title), alt: imageAlt, url, licenseUrl: DATA_LICENSE, licensePage: LICENSE_PAGE, credit: 'CJP Archive (cjparchive.site)' });
  // The breadcrumb is navigation, not content: a renamed section must not mark every case under it as updated.
  const h = crypto.createHash('sha1').update(body.replace(/<nav class="ssr-crumbs"[\s\S]*?<\/nav>/, '')).digest('hex').slice(0, 12);
  const prev = lastmod[meta.path];
  const published = prev?.published || (route.name === 'case' || route.name === 'home' ? LAUNCH : TODAY);
  const modified = prev && prev.h === h ? prev.modified : TODAY;
  lastmod[meta.path] = { h, published, modified };

  const pageLd = {
    '@type': type,
    '@id': `${url}#page`,
    url,
    name: brandless(meta.title),
    description: meta.summary,
    inLanguage: 'en-IN',
    isPartOf: { '@id': SITE_ID },
    datePublished: published,
    dateModified: modified,
    ...(trail ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    ...(main ? { mainEntity: main } : {}),
    primaryImageOfPage: imageLd(image, imageAlt),
  };
  const graph = [pageLd, ...(trail ? [breadcrumbLd(url, trail)] : []), ...ld.map((x) => (typeof x === 'function' ? x({ published, modified, url, image }) : x)), WEBSITE, ORG];
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

  const ogTitle = route.name === 'home' ? P.HOME_SHARE_TITLE : brandless(meta.title);
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(meta.description)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${canonical}" />\n    <link rel="alternate" type="text/markdown" href="${mdPathOf(meta.path)}" title="This page as Markdown" />`)
    .replace(/<meta name="robots"[^>]*>/, `<meta name="robots" content="${index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow'}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(ogTitle)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(meta.summary)}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${canonical}" />`)
    .replace(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${ogType}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(ogTitle)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(meta.summary)}" />`)
    .replace(/<meta property="og:image" [^>]*>/, `<meta property="og:image" content="${image}" />\n    <meta property="og:image:type" content="image/png" />`)
    .replace(/<meta property="og:image:alt"[^>]*>/, `<meta property="og:image:alt" content="${esc(imageAlt)}" />`)
    .replace(/<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${image}" />\n    <meta name="twitter:image:alt" content="${esc(imageAlt)}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${jsonld}</script>`)
    .replace('<div id="root"></div>', `<div id="root"><div class="ssr" data-static="${esc(meta.path)}">${header}${body.replace(CARD_SLOT, () => cardFigure(image, imageAlt, CARD_WHAT[route.name] || 'Share card for this page.'))}${footer}</div></div>`);
  if (ogType === 'article') {
    html = html.replace('</head>', `    <meta property="article:published_time" content="${published}" />\n    <meta property="article:modified_time" content="${modified}" />\n  </head>`);
  }
  if (!html.includes(`data-static="${esc(meta.path)}"`)) throw new Error(`prerender: shell has no empty #root for ${meta.path}`);

  const file = meta.path === '/' ? path.join(DIST, 'index.html') : path.join(DIST, ...meta.path.split('/').filter(Boolean), 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  const md = markdownDoc({ title: brandless(meta.title), description: meta.summary, url, published, modified, facts: { ...facts, image }, body: body.replace(CARD_SLOT, '') });
  fs.writeFileSync(path.join(path.dirname(file), 'index.md'), md);
  MD.set(meta.path, md);
  pages.push({ path: meta.path, index: index && canonical === url, body, modified, title: brandless(meta.title), description: meta.summary, kind: route.name, route, image, imageAlt });
}

/* ---------- case pages ---------- */
const relatedFor = (c) => {
  const seen = new Set([c.id]);
  const out = [];
  for (const { other } of A.linksFor(c.id)) if (!seen.has(other.id)) seen.add(other.id), out.push(other);
  for (const o of A.casesInChapter(c.chapter).sort(bySort)) if (out.length < 8 && !seen.has(o.id)) seen.add(o.id), out.push(o);
  return out.slice(0, 8);
};

for (const c of CASES) {
  const ch = CHAPTER_BY_ID[c.chapter];
  const num = Object.fromEntries(c.sources.map((s, i) => [s.id, i + 1]));
  const refs = (ids = []) => ids.filter((id) => num[id]).map((id) => `<sup><a href="#src-${esc(id)}">${num[id]}</a></sup>`).join('');
  const people = c.people.map((id) => ENTITY_BY_ID[id]).filter(Boolean);
  const when = [date(c.dateStart), c.dateEnd && c.dateEnd !== c.dateStart ? date(c.dateEnd) : ''].filter(Boolean).join(' to ');
  const metaLine = [c.where, when, c.money?.label].filter(Boolean).map(esc).join(' · ');
  const trail = [['/', 'CJP Archive'], [P.chapterPath(c.chapter), ch?.title || c.chapter], [href.case(c.id), c.headline]];
  const related = relatedFor(c);
  let body = headBlock({ trail, kicker: `${ch?.title || ''} · ${evLabel(c)}`, title: c.headline, dek: c.dek, extra: `<p class="ssr-meta mono">${metaLine}</p><p class="ssr-meta mono">Where it stands: ${esc(stamp(c))}</p>` });
  let inner = `<h2 class="h2">What happened</h2><ol class="ssr-claims">${c.whatHappened.map((w) => `<li>${esc(w.text)}${refs(w.sources)}</li>`).join('')}</ol>`;
  if (c.officialLine) inner += `<h2 class="h2">Their side</h2><p>${esc(c.officialLine.text)}${refs(c.officialLine.sources)}</p>`;
  if (c.mediaSpin) inner += `<h2 class="h2">What TV said</h2><p><b>${esc(c.mediaSpin.who)}:</b> ${esc(c.mediaSpin.claim)}</p><p><b>The record:</b> ${esc(c.mediaSpin.reality)}${refs(c.mediaSpin.sources)}</p>`;
  inner += `<h2 class="h2">Where it stands</h2><p><b>${esc(stamp(c))}.</b> ${esc(c.outcomeText)}</p><p>${esc(c.verdict)}</p>`;
  if (c.timeline.length) inner += `<h2 class="h2">Timeline</h2><ol class="ssr-timeline">${c.timeline.map((t) => `<li>${time(t.date)} <b>${esc(KIND_META[t.kind]?.label || t.kind)}.</b> ${esc(t.text)}${t.source ? refs([t.source]) : ''}</li>`).join('')}</ol>`;
  if (people.length) inner += `<h2 class="h2">People and organisations</h2><ul class="ssr-chips">${people.map((e) => `<li>${link(href.person(e.id), e.name)}</li>`).join('')}</ul>`;
  inner += `<h2 class="h2">Sources</h2><ol class="ssr-sources">${c.sources
    .map((s) => `<li id="src-${esc(s.id)}">${ext(s.url, s.title || s.outlet)} <span class="mono">${esc([s.outlet, date(s.date), SOURCE_TYPE_LABEL[s.type]].filter(Boolean).join(', '))}</span>${s.archiveUrl ? ` ${ext(s.archiveUrl, 'archived copy')}` : ''}</li>`)
    .join('')}</ol>`;
  const caseCharts = chartsForCase(c.id);
  if (caseCharts.length) inner += `<h2 class="h2">In numbers</h2><ul class="ssr-plain">${caseCharts.map((x) => `<li>${link(href.numbers(x.id), SEO.chartName(x))}: ${esc(x.title)}</li>`).join('')}</ul>`;
  inner += CARD_SLOT;
  if (related.length) inner += `<h2 class="h2">Related cases</h2>${caseList(related)}`;
  body += section(inner);

  const article = ({ published, modified, url, image }) => ({
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: c.headline.length > 110 ? `${c.headline.slice(0, 107)}...` : c.headline,
    description: c.dek,
    image: [imageLd(image, `${c.headline} (CJP Archive share card)`)],
    datePublished: published,
    dateModified: modified,
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: { '@id': `${url}#page` },
    articleSection: ch?.title,
    inLanguage: 'en-IN',
    keywords: (c.tags || []).join(', '),
    about: people.slice(0, 12).map((e) => ({ '@type': e.type === 'person' ? 'Person' : 'Organization', name: e.name, url: abs(href.person(e.id)), ...sameAsOf(e.id) })),
    contentLocation: c.where ? { '@type': 'Place', name: c.where } : undefined,
    citation: c.sources.slice(0, 40).map((s) => ({ '@type': 'CreativeWork', name: s.title || s.outlet, url: s.url, ...(s.outlet ? { publisher: { '@type': 'Organization', name: s.outlet } } : {}), ...(s.date ? { datePublished: s.date } : {}) })),
  });
  const facts = { section: ch?.title, evidence: evLabel(c), status: stamp(c), when, where: c.where, money: c.money?.label, sources: c.sources.length };
  const card = { kind: 'case', chapter: ch?.title || '', evidence: { label: evLabel(c), rank: EVIDENCE_META[c.evidence]?.rank || 0 }, stamp: stamp(c), tone: OUTCOME_META[c.outcome]?.tone || 'red', headline: c.headline, when, where: c.where || '', money: c.money?.label || '', sources: c.sources.length };
  // A TV claim set against the record is a fact check: say so in ClaimReview, with the record's own words as the verdict.
  const claimReview = ({ published, url }) => ({
    '@type': 'ClaimReview',
    '@id': `${url}#claim-review`,
    url,
    datePublished: published,
    author: { '@id': ORG_ID },
    claimReviewed: c.mediaSpin.claim,
    // Who aired it is free text ("Aaj Tak, programme Black and White (anchor ...)"), so it goes in as words, not as typed authors.
    itemReviewed: { '@type': 'Claim', name: c.mediaSpin.claim, description: `Aired or posted by ${c.mediaSpin.who}.` },
    reviewRating: { '@type': 'Rating', alternateName: 'Contradicted by the record', ratingExplanation: c.mediaSpin.reality },
  });
  addPage({ route: { name: 'case', id: c.id }, body, trail, ld: c.mediaSpin ? [article, claimReview] : [article], ogType: 'article', facts, card });
}

/* ---------- chapter pages ---------- */
for (const ch of chaptersWithCases) {
  const list = A.casesInChapter(ch.id).sort(bySort);
  const trail = [['/', 'CJP Archive'], [href.chapter(ch.id), ch.title]];
  const how = HOW_IT_WORKS[ch.id];
  let inner = '';
  if (how) inner += `<h2 class="h2">How it works</h2><ol class="ssr-steps">${how.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>${how.note ? `<p class="muted">${esc(how.note)}</p>` : ''}`;
  const charts = A.chartsForChapter(ch.id);
  if (charts.length) inner += `<h2 class="h2">In numbers</h2><ul class="ssr-plain">${charts.map((x) => `<li><b>${link(href.numbers(x.id), x.title)}</b> ${esc(x.explain)}</li>`).join('')}</ul><p>${link(href.numbers(), 'All the charts')}</p>`;
  inner += `<h2 class="h2">The ${list.length} case files</h2>${caseList(list)}`;
  const body = headBlock({ trail, kicker: `${ch.kicker}: ${list.length} cases`, title: ch.title, dek: ch.line, named: true }) + overviewSection(ch.id) + section(inner, true);
  const card = { kind: 'page', label: 'Chapter', kicker: ch.kicker, title: ch.title, dek: ch.line, stats: [{ value: String(list.length), label: list.length === 1 ? 'case file' : 'case files', hot: true }], items: strongest(list).slice(0, 3).map((c) => c.headline), foot: outcomeLine(list) };
  addPage({ route: { name: 'chapter', id: ch.id }, body, trail, type: 'CollectionPage', main: itemListLd(list), card });
}

/* ---------- people and organisations ---------- */
for (const e of atlas.entities) {
  const list = e.caseIds.map((id) => CASE_BY_ID[id]).filter(Boolean).sort(bySort);
  if (!list.length) continue;
  const trail = [['/', 'CJP Archive'], [href.connections(), 'Connections'], [href.person(e.id), e.name]];
  let extra = '';
  if (e.partyHistory?.length) extra = `<p class="ssr-meta mono">${e.partyHistory.map((p) => `${esc(partyLabel(p.party))} ${esc(String(p.from || '').slice(0, 4))}${p.to ? `–${esc(String(p.to).slice(0, 4))}` : ' onwards'}`).join(' · ')}</p>`;
  else if (e.party) extra = `<p class="ssr-meta mono">${esc(partyLabel(e.party))}</p>`;
  const faq = Q.personQuestions(e);
  const body = headBlock({ trail, kicker: e.type === 'person' ? 'Person' : e.type[0].toUpperCase() + e.type.slice(1), title: e.name, dek: e.role, extra }) + section(`<h2 class="h2">In ${list.length} ${list.length === 1 ? 'case' : 'cases'}</h2>${caseList(list)}`) + section(`<h2 class="h2">The ledger</h2><p>Every dated event across ${list.length === 1 ? 'this case' : 'these cases'}, oldest first.</p><ul class="month-events">${EV.personEvents(e).map(eventItem).join('')}</ul>${CARD_SLOT}`, true) + qaSection(faq, false);
  const about = { '@type': e.type === 'person' ? 'Person' : 'Organization', name: e.name, description: e.role, ...(e.photo ? { image: e.photo } : {}), ...sameAsOf(e.id) };
  const partyLine = e.partyHistory?.length ? e.partyHistory.map((p) => `${partyLabel(p.party)} ${String(p.from || '').slice(0, 4)}${p.to ? `-${String(p.to).slice(0, 4)}` : ' onwards'}`).join(' · ') : e.party ? partyLabel(e.party) : '';
  const card = { kind: 'page', label: e.type === 'person' ? 'Person' : e.type, title: e.name, dek: e.role || '', stats: [{ value: String(list.length), label: list.length === 1 ? 'case in the archive' : 'cases in the archive', hot: true }], items: strongest(list).slice(0, 3).map((c) => c.headline), foot: partyLine || 'Every case dated and sourced' };
  addPage({ route: { name: 'person', id: e.id }, body, trail, main: about, index: EV.worthIndexing(e), card, ld: faq.length ? [faqLd(faq)] : [] });
}

/* ---------- sections ---------- */
const sectionTrail = (route) => [['/', 'CJP Archive'], [pathOf(route), P.metaFor(route).name]];
/** The numbers on each section's card. Functions, so each runs only when its section is written. */
const SECTION_STATS = {
  'washing-machine': () => [{ value: String(A.washRows().length), label: 'leaders accused of corruption who then joined the BJP or an ally', hot: true }],
  money: () => {
    const rows = (CHARTS.find((x) => x.id === 'bonds-by-party-2018-2024')?.rows || []);
    const bjp = rows.find((r) => r.label === 'BJP')?.value;
    const all = rows.reduce((t, r) => t + (r.value || 0), 0);
    return bjp ? [{ value: `Rs ${nf(bjp)} cr`, label: 'cashed by the BJP', hot: true }, { value: `Rs ${nf(all)} cr`, label: 'cashed by all parties' }] : [];
  },
  overpaid: () => [{ value: String(OVERPAID.length), label: 'receipts, each against a fair price', hot: true }],
  tv: () => [{ value: String(C.CIRCUS.length), label: 'moments TV aired that nobody checked', hot: true }, { value: String(A.spinCases().length), label: 'TV claims set against the record' }],
  numbers: () => [{ value: String(ALL_CHARTS.length), label: 'charts, each with its source', hot: true }],
  all: () => [{ value: nf(stats.cases), label: 'cases' }, { value: nf(stats.byEvidence.court || 0), label: 'rest on a court record', hot: true }, { value: nf(stats.byEvidence.audit || 0), label: 'on a government audit' }, { value: nf(stats.byEvidence['official-data'] || 0), label: "on the government's own data" }],
  data: () => [{ value: nf(stats.cases), label: 'cases' }, { value: nf(stats.sources), label: 'sources, each linked' }, { value: 'CSV + JSON', label: 'free to reuse, CC BY 4.0', hot: true }],
  connections: () => [{ value: String(atlas.threads.length), label: 'chains of events, step by step', hot: true }, { value: String(atlas.entities.filter((e) => e.caseIds.length >= 3).length), label: 'names that turn up in 3 or more cases' }],
  timeline: () => [{ value: String(Object.keys(stats.byYear).filter((y) => stats.byYear[y] > 0).length), label: 'years' }, { value: nf(stats.cases), label: 'cases, each dated', hot: true }],
  worse: () => [{ value: String(F.FAIR_TESTS.length), label: 'things that got worse, each given a fair test', hot: true }],
  story: () => [{ value: String(PARTS.length), label: 'short parts', hot: true }, { value: nf(stats.cases), label: 'cases behind it' }],
  method: () => [{ value: '5', label: 'evidence labels, from court record to allegation', hot: true }, { value: nf(stats.sources), label: 'sources, each linked' }],
};

/** Sections that show a Quick answers block (qaSection) also carry it as FAQPage data. */
const FAQ_SECTIONS = ['washing-machine', 'money', 'numbers', 'tv'];
function addSection(route, { kicker, title, dek, inner, list, extraLd = [], faq = FAQ_SECTIONS.includes(route.name) ? Q.questionsFor(route.name) : [] }) {
  const trail = sectionTrail(route);
  const body = headBlock({ trail, kicker, title, dek, named: true }) + inner;
  const card = { kind: 'page', label: LABEL[route.name] || 'CJP Archive', kicker, title, dek, stats: SECTION_STATS[route.name]?.() || [], foot: `${nf(stats.cases)} cases · ${nf(stats.sources)} sources · every claim linked` };
  addPage({ route, body, trail, type: list ? 'CollectionPage' : 'WebPage', main: list ? itemListLd(list) : undefined, ld: [...extraLd, ...(faq.length ? [faqLd(faq)] : [])], card });
}

// Washing machine
{
  const rows = A.washRows();
  const list = A.casesInChapter('washing-machine').sort(bySort);
  const step = (t) => (t ? `${time(t.date)} ${esc(t.text)}` : '<span class="muted">No record yet</span>');
  const table = `<div class="ssr-table-wrap"><table class="ssr-table"><thead><tr><th>Leader</th><th>Accused</th><th>Joined</th><th>Relief</th></tr></thead><tbody>${rows
    .map((r) => `<tr><td>${link(href.person(r.person.id), r.person.name)}<br><a class="muted" href="${href.case(r.caseFile.id)}">The case file</a></td><td>${step(r.heat)}</td><td>${step(r.switched)}</td><td>${step(r.relief)}</td></tr>`)
    .join('')}</tbody></table></div>`;
  addSection({ name: 'washing-machine' }, {
    kicker: 'Leaders who joined the BJP after corruption cases',
    title: 'The washing machine',
    dek: 'Accused of corruption, often by the BJP itself. Then they joined the BJP or an ally, and the case went quiet. Each row is one leader, with the dates.',
    inner: overviewSection('washing-machine') + section(`<h2 class="h2">${rows.length} leaders, three dates each</h2><p>The accusation, the day they joined, and the relief that followed. A switch followed by relief is a sequence of dates. It does not prove a deal. Where a court gave reasons, the case page shows them.</p>${table}`) + section(`<h2 class="h2">The ${list.length} case files</h2>${caseList(list)}`, true) + qaSection(Q.questionsFor('washing-machine'), false),
    list,
  });
}

// Money heist
{
  const paired = A.moneyCases().sort(bySort);
  const list = A.casesInChapter('bonds-money').sort(bySort);
  const bonds = CHARTS.filter((x) => x.chapter === 'bonds-money');
  const rest = list.filter((c) => !paired.includes(c));
  addSection({ name: 'money' }, {
    kicker: 'Electoral bonds, raids and donations',
    title: 'The money heist',
    dek: "Where the secret bond money went, and the companies that paid soon after an agency came knocking. Bond data is from SBI's 2024 disclosure, ordered by the Supreme Court.",
    inner:
      overviewSection('bonds-money') +
      (bonds.length ? section(`<h2 class="h2">The numbers</h2><ul class="ssr-plain">${bonds.map((x) => `<li><b>${esc(x.title)}</b> ${esc(x.explain)}</li>`).join('')}</ul>`) : '') +
      section(`<h2 class="h2">Raided, then donated: ${paired.length} cases</h2><p>Each is two dated facts: an agency action or a contract, and money to the party. The site does not claim a bribe unless a court or agency has said so.</p>${caseList(paired)}`, true) +
      (rest.length ? section(`<h2 class="h2">How the money was hidden: ${rest.length} more case files</h2>${caseList(rest)}`) : '') +
      qaSection(Q.questionsFor('money')),
    list: [...new Map([...paired, ...list].map((c) => [c.id, c])).values()],
  });
}

// Mehenga Mart
{
  const rows = [...OVERPAID].sort((a, b) => (b.paid / (b.benchmark || b.paid) || 0) - (a.paid / (a.benchmark || a.paid) || 0));
  addSection({ name: 'overpaid' }, {
    kicker: 'Paid too much',
    title: 'Mehenga Mart',
    dek: `Mehenga is Hindi for expensive. ${OVERPAID.length} receipts where public money bought something far above a fair price. Each names what was paid, a fair price, and where both numbers come from.`,
    inner: section(
      `<h2 class="h2">The receipts</h2><p>Benchmarks are market prices, medians or what another buyer paid. We do not adjust for bulk buying, which should make the public price lower, not higher. Disputed figures are labelled.</p><ul class="ssr-cases">${rows
        .map(
          (r) =>
            `<li><b>${esc(r.headline)}</b><p><b>Paid:</b> ${esc(r.paidText)}. <b>Fair price:</b> ${esc(r.benchmarkText)}.</p><p>${esc(r.summary)}</p>${r.theirSide ? `<p><b>Their side:</b> ${esc(r.theirSide)}</p>` : ''}<span class="ssr-tagline mono">${esc(r.item)} · ${esc(r.where)} · ${esc(EVIDENCE_META[r.evidence]?.label || r.evidence)}${r.disputed ? ' · disputed' : ''}</span>${r.caseId && CASE_BY_ID[r.caseId] ? `<p>${link(href.case(r.caseId), 'The case file')}</p>` : ''}${(r.sources || []).length ? `<p class="mono ssr-src-line">${r.sources.slice(0, 4).map((s) => ext(s.url, s.outlet || FMT.hostOf(s.url))).join(' · ')}</p>` : ''}</li>`,
        )
        .join('')}</ul>`,
    ),
  });
}

// Modi-fied: the numbers, and one page per chart
{
  addSection({ name: 'numbers' }, {
    kicker: 'India in numbers since 2014',
    title: 'Modi-fied',
    dek: `What twelve years did to the numbers, in ${ALL_CHARTS.length} charts. Each names the record its numbers come from: answers given in Parliament, audit reports, court filings and election data.`,
    inner:
      section(
        ALL_CHARTS.map(
          (x) =>
            `<article class="ssr-chart" id="${esc(x.id)}">${x.kicker ? `<span class="kicker">${esc(x.kicker)}</span>` : ''}<h2 class="h3">${link(href.numbers(x.id), x.title)}</h2><p>${esc(x.explain)}</p>${chartTable(x)}<p class="mono ssr-src-line">Source: ${chartSources(x)}${x.caseId && CASE_BY_ID[x.caseId] ? ` · ${link(href.case(x.caseId), 'case file')}` : ''}</p></article>`,
        ).join(''),
      ) + qaSection(Q.questionsFor('numbers')),
  });

  for (const x of ALL_CHARTS) {
    const route = { name: 'numbers', chart: x.id };
    const name = SEO.chartName(x);
    const ch = x.chapter ? CHAPTER_BY_ID[x.chapter] : undefined;
    const trail = [['/', 'CJP Archive'], [href.numbers(), 'Modi-fied: the numbers'], [href.numbers(x.id), name]];
    const cf = x.caseId ? CASE_BY_ID[x.caseId] : undefined;
    const more = ALL_CHARTS.filter((o) => o.id !== x.id && o.chapter === x.chapter).slice(0, 6);
    let inner = `<p class="dek">${esc(x.title)}</p><p>${esc(x.explain)}</p>${chartTable(x)}<p class="mono ssr-src-line">${x.derivedFrom ? `Computed from: ${link(x.derivedFrom.href, x.derivedFrom.text)} ` : ''}${x.sources?.length ? `Source: ${chartSources(x)}` : ''}</p>${CARD_SLOT}`;
    if (cf) inner += `<h2 class="h2">The case file</h2>${caseList([cf])}`;
    if (more.length) inner += `<h2 class="h2">More${ch ? ` on ${esc(ch.title)}` : ''}</h2><ul class="ssr-plain">${more.map((o) => `<li>${link(href.numbers(o.id), SEO.chartName(o))}: ${esc(o.title)}</li>`).join('')}</ul>`;
    inner += `<p>${link(href.numbers(), `All ${ALL_CHARTS.length} charts`)}${ch ? ` · ${link(href.chapter(ch.id), ch.title)}` : ''}</p>`;
    const body = headBlock({ trail, kicker: x.kicker && x.kicker !== name ? x.kicker : 'India in numbers', title: name }) + section(inner);
    const dataset = ({ modified, url }) => ({
      '@type': 'Dataset',
      '@id': `${url}#data`,
      name: name === x.title ? x.title : `${name}: ${x.title}`,
      description: x.explain.length >= 50 ? x.explain : `${x.title} ${x.explain}`,
      url,
      creator: { '@id': ORG_ID },
      isAccessibleForFree: true,
      license: DATA_LICENSE,
      dateModified: modified,
      spatialCoverage: { '@type': 'Place', name: 'India' },
      isBasedOn: (x.sources || []).map((s) => s.url),
      includedInDataCatalog: { '@type': 'DataCatalog', name: 'CJP Archive', url: `${SITE}/data/` },
    });
    const { type: ctype, unit, rows, parts, points, total, part, beforeLabel, afterLabel } = x;
    const card = { kind: 'chart', kicker: x.kicker && x.kicker !== name ? x.kicker : name, title: x.title, chart: { type: ctype, unit, rows, parts, points, total, part, beforeLabel, afterLabel }, source: x.derivedFrom ? `computed from ${x.derivedFrom.text}` : [x.sources?.[0]?.outlet, x.sources?.length > 1 ? `+${x.sources.length - 1} more` : ''].filter(Boolean).join(' ') };
    addPage({ route, body, trail, ld: [dataset], card });
  }
}

// GODI media
{
  const spins = A.spinCases().sort(bySort);
  const circus = C.CIRCUS;
  addSection({ name: 'tv' }, {
    kicker: 'What TV said, and what the record shows',
    title: 'GODI media',
    dek: 'Each claim that went on air, set against the court order, fact-check or official record that contradicts it. Then the circus: what prime time aired when nobody checked.',
    inner:
      overviewSection('godi-media') +
      section(`<h2 class="h2">${spins.length} claims against the record</h2><ul class="ssr-cases">${spins
        .map((c) => `<li><a href="${href.case(c.id)}"><b>${esc(c.headline)}</b></a><p><b>${esc(c.mediaSpin.who)} said:</b> ${esc(c.mediaSpin.claim)}</p><p><b>The record:</b> ${esc(c.mediaSpin.reality)}</p><span class="ssr-tagline mono">${esc(evLabel(c))} · ${esc(c.year || '')}</span></li>`)
        .join('')}</ul>`) +
      section(`<h2 class="h2" id="circus">The circus: ${circus.length} moments</h2><ul class="ssr-cases">${circus
        .map((x) => `<li><b>${esc(x.title)}</b><p>${esc(x.said)}</p>${x.truth ? `<p><b>What was true:</b> ${esc(x.truth)}</p>` : ''}<span class="ssr-tagline mono">${esc([x.channel, date(x.date), C.CIRCUS_CATS[x.category]?.label].filter(Boolean).join(' · '))}</span>${(x.sources || []).length ? `<p class="mono ssr-src-line">${x.sources.slice(0, 3).map((s) => ext(s.url, s.outlet || FMT.hostOf(s.url))).join(' · ')}</p>` : ''}</li>`)
        .join('')}</ul>`, true) +
      section(`<h2 class="h2">The case files</h2>${caseList(A.casesInChapter('godi-media').sort(bySort))}`) +
      qaSection(Q.questionsFor('tv')),
    list: spins,
  });
}

// How we check
{
  const s = stats;
  const isFalse = atlas.unverified.filter((u) => u.status === 'false');
  const dropped = atlas.unverified.filter((u) => u.status === 'dropped');
  addSection({ name: 'method' }, {
    kicker: 'Method',
    title: 'How we check',
    dek: 'The record decides. Every case cites the documents it rests on, and its label shows the strongest kind of evidence behind its core claim.',
    inner: section(
      `<h2 class="h2">Evidence labels</h2><table class="ssr-table"><tbody>${Object.entries(EVIDENCE_META)
        .map(([k, v]) => `<tr><td><b>${esc(v.label)}</b></td><td>${esc(v.explain)}</td><td class="mono">${nf(s.byEvidence[k])}</td></tr>`)
        .join('')}</tbody></table><h2 class="h2">How cases ended</h2><table class="ssr-table"><tbody>${Object.entries(OUTCOME_META)
        .map(([k, v]) => `<tr><td>${esc(v.stamp)}</td><td class="mono">${nf(s.byOutcome[k])} cases</td></tr>`)
        .join('')}</tbody></table><h2 class="h2">Rules we follow</h2><ol class="ssr-steps"><li>Every numbered point on a case page links to at least one source. Court orders, CAG audits, answers in Parliament and official data come first.</li><li>News reports come from named outlets with documents or on-record sources. Retracted stories are never used.</li><li>An allegation is labelled as one, and the person or party making it is named.</li><li>Every case carries the government's or the accused's own defence, in their words where possible.</li><li>Sequences are shown as sequences. A raid followed by a donation is a pair of dated facts; we do not claim a bribe unless a court or agency has said so.</li></ol><h2 class="h2">Claims we checked and did not publish</h2><p>${nf(isFalse.length)} claims turned out to be false and ${nf(dropped.length)} could not be confirmed from a source we could open. None of them appears on this site as fact.</p><h2 class="h2">Found a mistake?</h2><p>${ext(S.ISSUES_URL, 'Open an issue on GitHub')} with the case and the source that shows we got it wrong. Corrections are made in public.</p><h2 class="h2">Your privacy</h2><p>${esc(S.PRIVACY_NOTE)}</p>`,
    ),
  });
}

// About
addSection({ name: 'about' }, {
  kicker: 'About',
  title: 'About this archive',
  dek: "An anonymous project that checks one government's promise against the record, and shows its sources.",
  inner: section(`<div class="about">${ABOUT.map((b) => `<div id="${b.id}"><h2 class="h2">${esc(b.title)}</h2>${b.paras.map((p) => `<p>${rich(p)}</p>`).join('')}</div>`).join('')}</div>`),
});

// All cases, by chapter
{
  const list = [...CASES].sort(bySort);
  addSection({ name: 'all' }, {
    kicker: `Scams and corruption cases in India since 2014: ${nf(stats.cases)} cases, ${nf(stats.sources)} sources`,
    title: 'Every case',
    dek: 'Every case file in the archive, chapter by chapter. Each one lists its sources, the official response and how it ended.',
    inner: chaptersWithCases.map((ch, i) => section(`<h2 class="h2">${link(href.chapter(ch.id), ch.title)}</h2><p class="muted">${esc(ch.line)}</p>${caseList(A.casesInChapter(ch.id).sort(bySort))}`, i % 2 === 1)).join(''),
    list,
  });
}

// Year by year
const YEARS = Object.keys(stats.byYear).filter((y) => stats.byYear[y] > 0).sort();
{
  addSection({ name: 'timeline' }, {
    kicker: '2014 to 2026',
    title: 'Year by year',
    dek: 'Cases by the year they started. Many run for years after.',
    inner: section(`<ul class="ssr-years">${YEARS.map((y) => `<li>${link(href.timeline(y), y)} <span class="mono">${nf(stats.byYear[y])} cases</span></li>`).join('')}</ul>`) + YEARS.filter((y) => y >= '2014').reverse().map((y, i) => section(`<h2 class="h2">${link(href.timeline(y), y)}</h2>${shortCaseList(CASES.filter((c) => String(c.year) === y).sort(bySort))}`, i % 2 === 0)).join(''),
  });
  for (const y of YEARS) {
    const list = CASES.filter((c) => String(c.year) === y).sort(bySort);
    const route = { name: 'timeline', year: y };
    const trail = [['/', 'CJP Archive'], [href.timeline(), 'Year by year'], [href.timeline(y), y]];
    const i = YEARS.indexOf(y);
    const nav = `<p class="ssr-meta mono">${i > 0 ? link(href.timeline(YEARS[i - 1]), `← ${YEARS[i - 1]}`) : ''} ${i < YEARS.length - 1 ? link(href.timeline(YEARS[i + 1]), `${YEARS[i + 1]} →`) : ''}</p>`;
    const months = EV.byMonth(EV.yearEvents(y));
    const body =
      headBlock({ trail, kicker: `What happened in India in ${y}, from the record`, title: y, dek: `The cases that started in ${y}, then every raid, arrest, verdict, switch and donation dated that year.`, extra: nav, named: true }) +
      section(`<h2 class="h2">${list.length} ${list.length === 1 ? 'case' : 'cases'} that started in ${y}</h2>${shortCaseList(list)}`) +
      (months.length ? section(`<h2 class="h2">${y}, month by month</h2>${months.map((m) => `<h3 class="h3 month-h">${m.month} ${y}</h3><ul class="month-events">${m.events.map(eventItem).join('')}</ul>`).join('')}`, true) : '');
    const card = { kind: 'page', label: 'Year by year', titleStyle: 'display', title: y, dek: `Cases in the archive that started in ${y}. Many ran for years after.`, stats: [{ value: String(list.length), label: list.length === 1 ? 'case began this year' : 'cases began this year', hot: true }], items: strongest(list).slice(0, 3).map((c) => c.headline), foot: outcomeLine(list) };
    addPage({ route, body, trail, type: 'CollectionPage', main: itemListLd(list), index: y >= '2014' && list.length >= 3, card });
  }
}

// Connections
{
  const hubs = atlas.entities.filter((e) => e.caseIds.length >= 3).sort((a, b) => b.caseIds.length - a.caseIds.length);
  addSection({ name: 'connections' }, {
    kicker: 'Connections',
    title: 'Who links to whom',
    dek: `All ${nf(stats.cases)} cases on one map, with the people, firms, agencies and channels that turn up in more than one. Plus ${atlas.threads.length} chains of events, step by step.`,
    inner:
      section(`<h2 class="h2">${atlas.threads.length} chains of events</h2><ul class="ssr-cases">${atlas.threads
        .map((t) => `<li><b>${esc(t.title)}</b><p>${esc(t.summary)}</p><ol class="ssr-timeline">${t.steps.map((s) => `<li>${s.date ? time(s.date) : ''} ${esc(s.text)}${s.caseId && CASE_BY_ID[s.caseId] ? ` ${link(href.case(s.caseId), 'case')}` : ''}</li>`).join('')}</ol></li>`)
        .join('')}</ul>`) +
      section(`<h2 class="h2">Names that keep turning up</h2><ul class="ssr-chips">${hubs.map((e) => `<li>${link(href.person(e.id), e.name)} <span class="mono">${e.caseIds.length}</span></li>`).join('')}</ul>`, true),
  });
}

// What got worse
{
  addSection({ name: 'worse' }, {
    kicker: 'The fair test',
    title: 'What got worse',
    dek: 'Raw numbers can mislead. So for each thing that got worse, we take the best innocent explanation and test it with a fairer measure.',
    inner: section(
      `<ul class="ssr-cases">${F.FAIR_TESTS.map(
        (t) =>
          `<li><span class="kicker">${esc(t.area)}</span><h2 class="h3">${esc(t.question)}</h2><p><b>Then:</b> ${esc(t.then.value)} ${esc(t.then.label)}. <b>Now:</b> ${esc(t.now.value)} ${esc(t.now.label)}.</p><p><b>The best defence:</b> ${esc(t.defence)}</p><p><b>The fair test:</b> ${esc(t.test)}</p><p><b>${esc(F.VERDICT_LABEL[t.verdict])}.</b> ${esc(t.verdictText)}</p>${t.credit ? `<p><b>What improved:</b> ${esc(t.credit)}</p>` : ''}<p class="mono ssr-src-line">${(t.sources || []).slice(0, 4).map((s) => ext(s.url, [s.outlet, s.title].filter(Boolean).join(', '))).join(' · ')}</p></li>`,
      ).join('')}</ul>`,
    ),
  });
}

// The story
addSection({ name: 'story' }, {
  kicker: 'Eight short parts',
  title: 'The story',
  dek: 'Twelve years of the record in about six minutes. Every number on screen links to its source.',
  inner: section(`<ol class="ssr-steps">${PARTS.map((p) => `<li><b>${esc(p.title)}.</b> ${esc(p.q)}</li>`).join('')}</ol><p>${link(href.story(1), 'Start the story')}</p>`),
});

/* ---------- open data files ---------- */
const DATA_DIR = path.join(DIST, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (head, rows) => '﻿' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
const PRIMARY = new Set(M.PRIMARY_SOURCE_TYPES);
fs.writeFileSync(
  path.join(DATA_DIR, 'cases.csv'),
  csv(
    ['id', 'url', 'headline', 'chapter', 'chapter_title', 'evidence', 'evidence_label', 'outcome', 'outcome_label', 'date_start', 'date_end', 'year', 'where', 'money_crore', 'money_label', 'sources', 'primary_sources', 'people', 'dek', 'outcome_text'],
    CASES.map((c) => [c.id, abs(href.case(c.id)), c.headline, c.chapter, CHAPTER_BY_ID[c.chapter]?.title, c.evidence, evLabel(c), c.outcome, stamp(c), c.dateStart, c.dateEnd, c.year, c.where, c.money?.crore, c.money?.label, c.sources.length, c.sources.filter((s) => PRIMARY.has(s.type)).length, c.people.map((id) => ENTITY_BY_ID[id]?.name || id).join('; '), c.dek, c.outcomeText]),
  ),
);
fs.writeFileSync(
  path.join(DATA_DIR, 'sources.csv'),
  csv(['case_id', 'case_url', 'source_id', 'title', 'outlet', 'date', 'type', 'type_label', 'url', 'archive_url', 'opened_by_us'], CASES.flatMap((c) => c.sources.map((s) => [c.id, abs(href.case(c.id)), s.id, s.title, s.outlet, s.date, s.type, SOURCE_TYPE_LABEL[s.type], s.url, s.archiveUrl, s.checked ? 'yes' : 'no']))),
);
fs.writeFileSync(
  path.join(DATA_DIR, 'people.csv'),
  csv(['id', 'name', 'type', 'party', 'role', 'cases', 'url'], atlas.entities.filter((e) => e.caseIds.length).map((e) => [e.id, e.name, e.type, partyLabel(e.party), e.role, e.caseIds.length, abs(href.person(e.id))])),
);
const strip = ({ origId, agent, ...rest }) => rest;
fs.writeFileSync(
  path.join(DATA_DIR, 'cases.json'),
  JSON.stringify({ name: 'CJP Archive', url: `${SITE}/`, source: REPO, license: 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Credit: CJP Archive, cjparchive.site', generatedAt: atlas.generatedAt, stats, chapters: M.CHAPTERS, cases: CASES.map(strip), entities: atlas.entities.filter((e) => e.caseIds.length), links: atlas.links, threads: atlas.threads }),
);
// Tiny summary for README badges (shields.io dynamic JSON) and anyone who wants the headline counts.
fs.writeFileSync(path.join(DATA_DIR, 'stats.json'), JSON.stringify({ cases: stats.cases, sources: stats.sources, primarySources: stats.primarySources, charts: ALL_CHARTS.length, updated: atlas.generatedAt.slice(0, 10), license: 'CC BY 4.0', url: `${SITE}/data/` }) + '\n');
const sizeOf = (f) => {
  const b = fs.statSync(path.join(DATA_DIR, f)).size;
  return b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
};

// Data page (static copy of DataPage in src/components/Pages.tsx) + Dataset markup for Google Dataset Search
{
  const dataset = ({ modified }) => ({
    '@type': 'Dataset',
    '@id': `${SITE}/data/#dataset`,
    name: `CJP Archive: ${nf(stats.cases)} sourced cases on corruption, agency misuse and accountability in India, 2014 to 2026`,
    description: `${nf(stats.cases)} case files on corruption, misuse of the ED and CBI, electoral bonds, CAG audit findings, collapses, press freedom, election bodies and TV propaganda in India under BJP governments, 2014 to 2026. Each case has numbered claims, each claim cites its sources (${nf(stats.sources)} in all, ${nf(stats.primarySources)} of them court orders, CAG audits, Parliament answers or official data), an evidence label from court record down to allegation, the official response, a dated timeline, the people and organisations involved, and how the case ended.`,
    url: `${SITE}/data/`,
    identifier: S.DATA_DOI_URL,
    sameAs: [REPO, ...S.DATA_COPIES.map((c) => c.url)],
    keywords: ['India', 'corruption', 'electoral bonds', 'Enforcement Directorate', 'CBI', 'CAG audit', 'press freedom', 'accountability', 'BJP', 'Godi media', 'government transparency', 'open data'],
    creator: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isAccessibleForFree: true,
    license: DATA_LICENSE,
    inLanguage: 'en',
    temporalCoverage: '2014-01-01/2026-12-31',
    spatialCoverage: { '@type': 'Place', name: 'India' },
    dateModified: modified,
    variableMeasured: ['evidence label', 'outcome', 'date started', 'date ended', 'money involved (crore rupees)', 'source type'],
    distribution: [
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/data/cases.csv`, name: 'cases.csv' },
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/data/sources.csv`, name: 'sources.csv' },
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/data/people.csv`, name: 'people.csv' },
      { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${SITE}/data/cases.json`, name: 'cases.json' },
    ],
  });
  addSection({ name: 'data' }, {
    kicker: 'Open data',
    title: 'Download the data',
    dek: `All ${nf(stats.cases)} cases and ${nf(stats.sources)} sources in files any spreadsheet or script can read. Check our work, build on it, or host a copy.`,
    inner:
      section(`<table class="ssr-table"><tbody>${DATA_FILES.map((f) => `<tr><td><a class="mono" href="/data/${f.file}" download>${esc(f.file)}</a><br><span class="mono muted">${sizeOf(f.file)}</span></td><td><b>${esc(f.what)}.</b> ${esc(f.detail)}</td></tr>`).join('')}</tbody></table><p class="muted">The raw case files are in the ${ext(`${REPO}/tree/main/research/cases`, 'GitHub repository')}, with the full history of every correction.</p><p class="muted">Dated copies are also on ${S.DATA_COPIES.map((c, i, l) => `${i ? (i === l.length - 1 ? ' and ' : ', ') : ''}${ext(c.url, c.name)}`).join('')}. The files on this page are always the newest.</p>`) +
      section(`<h2 class="h2" id="license">Using it</h2><p>The data, the text and every page's share card are free to reuse under ${ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}: credit CJP Archive and link to cjparchive.site. The code is MIT-licensed. Cite it as <em>CJP Archive, cjparchive.site</em>, with the date you downloaded it. In a paper or report you can cite the DOI: ${ext(S.DATA_DOI_URL, S.DATA_DOI)}. The data changes when we correct something, and the commit history on GitHub shows each change. A raid followed by a donation is two dated facts, not proof of a bribe: keep the evidence label and the official response next to any claim you reuse.</p>`, true),
    extraLd: [dataset],
  });
}

// Front page (written last: it is the shell every other page was built from)
{
  const latest = [...CASES].sort(bySort).slice(0, 12);
  const sections = [
    ['washing-machine', href.wash()],
    ['money', href.money()],
    ['overpaid', href.overpaid()],
    ['tv', href.tv()],
    ['numbers', href.numbers()],
    ['worse', href.worse()],
    ['story', href.story()],
    ['connections', href.connections()],
    ['timeline', href.timeline()],
    ['data', href.data()],
  ].map(([name, to]) => [P.metaFor({ name }), to]);
  const body =
    `<header class="chap-head"><div class="wrap"><span class="kicker">Narendra Modi, 2014</span><h1 class="ssr-h1">“Na khaunga, na khane dunga.”</h1><p class="dek ssr-dek">He promised to end corruption. This site checks that promise against court orders, audits and the government's own data: ${nf(stats.cases)} cases and ${nf(stats.sources)} sources, every claim linked to its record.</p><p class="ssr-meta mono">${link(href.worse(), 'See what got worse')} · ${link(href.all(), `Browse all ${nf(stats.cases)} cases`)} · ${link(href.story(), 'Watch the story')}</p></div></header>` +
    section(`<h2 class="h2">Start here</h2><ul class="ssr-cases">${sections.map(([m, to]) => `<li><a href="${to}"><b>${esc(m.name)}</b></a><p>${esc(m.summary)}</p></li>`).join('')}</ul>`) +
    section(`<h2 class="h2">The chapters</h2><ul class="ssr-cases">${chaptersWithCases.map((ch) => `<li><a href="${href.chapter(ch.id)}"><b>${esc(ch.title)}</b></a> <span class="mono">${A.casesInChapter(ch.id).length} cases</span><p>${esc(ch.line)}</p></li>`).join('')}</ul>`, true) +
    section(`<h2 class="h2">Latest case files</h2>${caseList(latest)}<p>${link(href.all(), `All ${nf(stats.cases)} cases`)}</p>`);
  const card = { kind: 'page', label: 'India, Modi-fied', kicker: 'Narendra Modi, 2014', title: '“Na khaunga, na khane dunga.”', dek: 'He promised to end corruption. This archive checks that promise against court orders, audits and the government’s own data.', stats: [{ value: nf(stats.cases), label: 'cases' }, { value: nf(stats.sources), label: 'sources, every one linked' }, { value: nf(stats.primarySources), label: 'court orders, audits, Parliament answers and official data', hot: true }], foot: 'Twelve years of the record, 2014 to 2026' };
  addPage({ route: { name: 'home' }, body, main: itemListLd(latest), card });
}

// Every link between pages must lead to a page that exists: a dead one wastes a reader's click and a crawler's visit.
{
  const known = new Set(pages.map((p) => p.path));
  const dead = new Map();
  for (const p of pages) {
    for (const [, to] of `${p.body}${footer}${header}`.matchAll(/<a href="(\/[^"#?]*)/g)) if (!known.has(to) && !/^\/(data|og|assets)\/.+\.\w+$/.test(to) && !/^\/story\/\d+\/$/.test(to)) dead.set(to, p.path);
  }
  if (dead.size) throw new Error(`prerender: links to pages that do not exist: ${[...dead].map(([to, from]) => `${to} (on ${from})`).slice(0, 10).join(', ')}`);
}

console.log(`prerendered ${pages.length} pages (${pages.filter((p) => p.index).length} indexable)`);
{
  const t = Date.now();
  let drawn = 0;
  for (const j of ogJobs) drawn += (await OG.write(j.spec, j.file, j.xmp)) ? 1 : 0;
  console.log(`share cards: ${ogJobs.length} (${drawn} drawn, ${ogJobs.length - drawn} from cache) in ${((Date.now() - t) / 1000).toFixed(1)}s`);
}
// The app shows each page's card on the page (ShareCardImage); it looks the address up here.
fs.writeFileSync(path.join(DIST, 'og-cards.json'), JSON.stringify(Object.fromEntries(pages.map((p) => [p.path, [p.image.replace(SITE, ''), p.imageAlt]]))));

/* ---------- sitemap, robots, llms.txt ---------- */
const indexable = pages.filter((p) => p.index).sort((a, b) => (a.path === '/' ? -1 : b.path === '/' ? 1 : a.path.localeCompare(b.path)));
const urlset = (list) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${list.map((p) => `  <url><loc>${esc(abs(p.path))}</loc><lastmod>${p.modified}</lastmod>${p.image ? `<image:image><image:loc>${esc(p.image)}</image:loc></image:image>` : ''}</url>`).join('\n')}\n</urlset>\n`;
// sitemap.xml has every page (Search Console and Bing already read it). The per-section copies let
// Search Console report indexing by section, so a lagging section shows up on its own.
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), urlset(indexable));
const SITEMAP_PARTS = {
  cases: (p) => p.kind === 'case',
  people: (p) => p.kind === 'person',
  charts: (p) => p.kind === 'numbers' && p.route.chart,
  sections: (p) => !['case', 'person'].includes(p.kind) && !(p.kind === 'numbers' && p.route.chart),
};
fs.mkdirSync(path.join(DIST, 'sitemaps'), { recursive: true });
for (const [name, test] of Object.entries(SITEMAP_PARTS)) fs.writeFileSync(path.join(DIST, 'sitemaps', `${name}.xml`), urlset(indexable.filter(test)));
// robots.txt. Content-Signal (https://contentsignals.org/) states how the content may be used:
// search, AI answers and agents (ai-input) and AI training are all welcome. The archive wants to be read and cited.
const AI_AGENTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', // OpenAI
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', // Anthropic
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Googlebot', 'Bingbot', 'Applebot', 'Applebot-Extended', 'DuckAssistBot',
  'meta-externalagent', 'MistralAI-User', 'Amazonbot', 'CCBot', 'cohere-ai',
];
const SIGNAL = 'Content-Signal: search=yes, ai-input=yes, ai-train=yes';
fs.writeFileSync(
  path.join(DIST, 'robots.txt'),
  [
    '# CJP Archive: the record, open to everyone.',
    '# Search engines, AI answer engines, AI agents and AI training are all welcome to read, index, cite and learn from these pages.',
    '# Content signals (https://contentsignals.org/): search=yes, ai-input=yes (AI answers and agents), ai-train=yes.',
    'User-agent: *',
    SIGNAL,
    'Allow: /',
    '',
    '# Named so nobody has to guess: these crawlers and AI agents are welcome too.',
    ...AI_AGENTS.map((a) => `User-agent: ${a}`),
    SIGNAL,
    'Allow: /',
    '',
    `Sitemap: ${SITE}/sitemap.xml`,
    ...Object.keys(SITEMAP_PARTS).map((name) => `Sitemap: ${SITE}/sitemaps/${name}.xml`),
    `Sitemap: ${SITE}/feed.xml`,
    '',
  ].join('\n'),
);

// llms.txt (https://llmstxt.org/): a short root file that fits in one read, one file per chapter with its
// cases, and llms-full.txt with every case in full. Links point at the Markdown copies.
const mdLink = (p) => `- [${p.title}](${abs(mdPathOf(p.path))}): ${p.description}`;
const byKind = (k) => indexable.filter((p) => p.kind === k);
const caseByPath = Object.fromEntries(CASES.map((c) => [href.case(c.id), c]));
const caseLine = (c) => `- [${c.headline}](${abs(mdPathOf(href.case(c.id)))}): ${evLabel(c)}, ${stamp(c).toLowerCase()}. ${c.dek}`;
const INTRO = [
  '# CJP Archive',
  '',
  `> ${S.TAGLINE} An archive of ${nf(stats.cases)} cases on corruption, misuse of the ED and CBI, electoral bonds, CAG audit findings, collapses, press freedom, election bodies and TV propaganda in India under BJP governments, 2014 to 2026. ${nf(stats.sources)} sources; every claim links to the court order, CAG audit, Parliament answer, official data or named news report it rests on.`,
  '',
  'How to read it: each case carries an evidence label (court record, government audit, government data, investigation, allegation), the official response or the accused person\'s defence, and how the case ended (for example buried, pending, convicted, cleared). Allegations are labelled as allegations. A raid followed by a donation is presented as two dated facts, not as proof of a bribe. When citing a case, keep its evidence label.',
  '',
];
const FETCH = [
  `How to fetch: every page has a Markdown copy. Add index.md to the address (${SITE}/electoral-bonds/index.md) or send the header \`Accept: text/markdown\`. Search the archive: ${SITE}/.well-known/search?q=electoral+bonds (Markdown results). Every case in one file: ${SITE}/llms-full.txt (large). Text and data are CC BY 4.0.`,
  '',
];
const sectionPages = [...byKind('home'), ...indexable.filter((p) => !['home', 'case', 'chapter', 'person', 'timeline'].includes(p.kind)), ...byKind('timeline').filter((p) => p.path === href.timeline())];
const best = [...CASES].sort((a, b) => (EVIDENCE_META[a.evidence]?.rank ?? 9) - (EVIDENCE_META[b.evidence]?.rank ?? 9) || b.sources.length - a.sources.length).slice(0, 40);
fs.writeFileSync(
  path.join(DIST, 'llms.txt'),
  [
    ...INTRO,
    ...FETCH,
    '## Sections',
    ...sectionPages.map(mdLink),
    '',
    '## Chapters',
    'Each chapter has its own list of every case in it, with a one-line summary.',
    ...chaptersWithCases.map((ch) => `- [${ch.title}](${abs(mdPathOf(href.chapter(ch.id)))}): ${ch.line} All ${A.casesInChapter(ch.id).length} cases: ${SITE}${href.chapter(ch.id)}llms.txt`),
    '',
    '## Data',
    `- [cases.csv](${SITE}/data/cases.csv): one row per case`,
    `- [sources.csv](${SITE}/data/sources.csv): one row per source, with links`,
    `- [people.csv](${SITE}/data/people.csv): people and organisations`,
    `- [cases.json](${SITE}/data/cases.json): every case in full`,
    `- [Atom feed of new and updated cases](${SITE}/feed.xml)`,
    `- [Source code and raw case files](${REPO})`,
    '',
    '## Best-documented cases',
    'Court records and audits first, then the cases with the most sources.',
    ...best.map(caseLine),
    '',
    '## Optional',
    `- [Every case in full](${SITE}/llms-full.txt): all ${nf(stats.cases)} case files as Markdown in one file`,
    `- [How we check](${abs(mdPathOf(href.method()))}): sources, evidence labels and corrections`,
    '',
  ].join('\n'),
);
for (const ch of chaptersWithCases) {
  const list = A.casesInChapter(ch.id).sort(bySort);
  fs.writeFileSync(
    path.join(DIST, 'chapter', ch.id, 'llms.txt'),
    [`# ${ch.title}: ${list.length} cases`, '', `> ${ch.line}`, '', `Part of CJP Archive (${SITE}/llms.txt). Every link below is a Markdown case file; the web page is the same address without index.md.`, '', '## Cases', ...list.map(caseLine), ''].join('\n'),
  );
}
fs.writeFileSync(
  path.join(DIST, 'llms-full.txt'),
  [...INTRO, ...FETCH, ...[...CASES].sort(bySort).map((c) => MD.get(href.case(c.id)).replace(/\n---\n\nThis is the Markdown version[\s\S]*$/, '\n'))].join('\n'),
);

// API catalog (RFC 9727): one well-known file that lists what machines can fetch here. The data files,
// the search endpoint Cloudflare runs for agents, the feed and llms.txt, each with where it is documented.
{
  const doc = [{ href: `${REPO}/blob/main/docs/DATA.md`, type: 'text/html', title: 'What the data files hold' }];
  const lic = [{ href: DATA_LICENSE, title: 'CC BY 4.0' }];
  const entries = [
    ...DATA_FILES.map((f) => ({ href: `${SITE}/data/${f.file}`, type: f.file.endsWith('.json') ? 'application/json' : 'text/csv', title: `${f.what}: ${f.detail}`, doc })),
    { href: `${SITE}/.well-known/search?q={query}`, type: 'text/markdown', title: 'Search the archive. Returns matching passages as Markdown.', doc: [{ href: 'https://developers.cloudflare.com/ai-search/how-to/search-for-agents/', type: 'text/html', title: 'How the search endpoint works' }] },
    { href: `${SITE}/feed.xml`, type: 'application/atom+xml', title: 'New and updated cases (Atom feed)', doc },
    { href: `${SITE}/llms.txt`, type: 'text/plain', title: 'Index of every page, with Markdown links, for AI agents', doc },
  ];
  const catalog = {
    linkset: [
      { anchor: `${SITE}/.well-known/api-catalog`, item: entries.map(({ href: h, type, title }) => ({ href: h, type, title })) },
      ...entries.map(({ href: h, doc: d }) => ({ anchor: h, 'service-doc': d, license: lic })),
    ],
  };
  fs.mkdirSync(path.join(DIST, '.well-known'), { recursive: true });
  fs.writeFileSync(path.join(DIST, '.well-known', 'api-catalog'), JSON.stringify(catalog, null, 2) + '\n');
}

// 404 page: a plain static page (no app), served with a real 404 status for any address not in the archive.
{
  const body =
    headBlock({ kicker: 'Error 404', title: 'This page is not in the archive', dek: 'The address may be mistyped, or the page may have moved. Everything the archive has is linked below.' }) +
    section(
      `<h2 class="h2">Start here</h2><ul class="ssr-plain">${[
        ['/', 'The front page'],
        [href.all(), `All ${nf(stats.cases)} cases`],
        [href.wash(), 'The washing machine'],
        [href.money(), 'Electoral bonds'],
        [href.overpaid(), 'Mehenga Mart'],
        [href.tv(), 'GODI media'],
        [href.numbers(), 'Modi-fied: the numbers'],
        [href.data(), 'Download the data'],
      ]
        .map(([to, t]) => `<li>${link(to, t)}</li>`)
        .join('')}</ul><h2 class="h2">Chapters</h2><ul class="ssr-plain">${chaptersWithCases.map((ch) => `<li>${link(href.chapter(ch.id), ch.title)}</li>`).join('')}</ul>`,
    );
  const html = shell
    .replace(/<title>[\s\S]*?<\/title>/, '<title>Page not found | CJP Archive</title>')
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow" />')
    .replace(/\s*<link rel="canonical"[^>]*>/, '')
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
    .replace(/\s*<script type="module"[^>]*><\/script>/, '')
    .replace('<div id="root"></div>', `<div id="root"><div class="ssr" data-static="/404">${header}${body}${footer}</div></div>`)
    .replace('</head>', '<script src="/fix-path.js"></script></head>');
  if (html.includes('type="module"')) throw new Error('prerender: 404 page still loads the app');
  fs.writeFileSync(path.join(DIST, '404.html'), html);
}

// Atom feed of the newest cases: feed readers, and bots that repost a feed to Telegram or Bluesky, read it.
{
  const recent = [...CASES].sort((a, b) => (lastmod[href.case(b.id)]?.modified || '').localeCompare(lastmod[href.case(a.id)]?.modified || '') || bySort(a, b)).slice(0, 60);
  const entry = (c) => {
    const lm = lastmod[href.case(c.id)] || { published: TODAY, modified: TODAY };
    return `  <entry>\n    <title>${esc(c.headline)}</title>\n    <link href="${abs(href.case(c.id))}"/>\n    <id>${abs(href.case(c.id))}</id>\n    <published>${lm.published}T00:00:00Z</published>\n    <updated>${lm.modified}T00:00:00Z</updated>\n    <category term="${esc(CHAPTER_BY_ID[c.chapter]?.title || c.chapter)}"/>\n    <summary>${esc(`${evLabel(c)}. ${c.dek}`)}</summary>\n  </entry>`;
  };
  const updated = recent.map((c) => lastmod[href.case(c.id)]?.modified || TODAY).sort().pop() || TODAY;
  fs.writeFileSync(
    path.join(DIST, 'feed.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <title>CJP Archive</title>\n  <subtitle>${esc(S.TAGLINE)} New and updated case files, each with its sources.</subtitle>\n  <link href="${SITE}/feed.xml" rel="self"/>\n  <link href="${SITE}/"/>\n  <id>${SITE}/</id>\n  <updated>${updated}T00:00:00Z</updated>\n  <author><name>CJP Archive</name></author>\n  <icon>${SITE}/favicon-32.png</icon>\n  <logo>${SITE}/icon-512.png</logo>\n${recent.map(entry).join('\n')}\n</feed>\n`,
  );
}

// Keep lastmod.json in a stable order so its diff shows only real changes.
fs.writeFileSync(LASTMOD_FILE, JSON.stringify(Object.fromEntries(Object.keys(lastmod).sort().map((k) => [k, lastmod[k]])), null, 0).replace(/},"/g, '},\n"') + '\n');
console.log(`sitemap: ${indexable.length} urls · data: ${DATA_FILES.map((f) => `${f.file} ${sizeOf(f.file)}`).join(', ')}`);
