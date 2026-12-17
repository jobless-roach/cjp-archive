// Share cards: a 1200x630 PNG for every page, drawn from the page's own data in the site's fonts and colours.
// Link previews (WhatsApp, X, Telegram, Facebook, LinkedIn, Slack, iMessage) show this card; scripts/prerender.mjs
// points each page's og:image and twitter:image at it.
//
// Rendering is satori (layout to SVG) + resvg (SVG to PNG). Cards are cached in .cache/og by a hash of their
// content, so a rebuild only draws the cards whose page changed. The hash is also in the file name, so a changed
// card gets a new address and X and WhatsApp fetch it fresh instead of showing their cached copy.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

/** Bump to redraw every card after changing a template. */
export const OG_VERSION = 5;
export const OG_W = 1200;
export const OG_H = 630;

const C = { ink: '#14110f', paper: '#f3eee3', red: '#d7261e', yellow: '#f2c230', muted: '#6b6259', rule: '#d9d0c1', green: '#2f7d4f', bar: '#2b2521', track: '#e4dccd' };
const TONE = { red: C.red, ink: C.ink, green: C.green };
const PADX = 56;
const INNER = OG_W - 2 * PADX;

const LOGO_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#d7261e"/><path d="M8 5h16v20l-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2z" fill="#f3eee3"/><rect x="10.5" y="8.5" width="11" height="2.2" rx=".6" fill="#14110f"/><rect x="10.5" y="12.6" width="8" height="1.6" rx=".6" fill="#14110f" opacity=".75"/><rect x="10.5" y="15.8" width="9.5" height="1.6" rx=".6" fill="#14110f" opacity=".75"/><circle cx="19.6" cy="21" r="2.6" fill="none" stroke="#d7261e" stroke-width="1.5"/></svg>';
const dataUri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/* ---------- tiny element helper (satori takes React-shaped objects) ---------- */
function h(type, style = {}, ...children) {
  const kids = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== '');
  const s = type === 'div' && style.display === undefined ? { display: 'flex', ...style } : style;
  return { type, props: { style: s, children: kids.length === 0 ? undefined : kids.length === 1 ? kids[0] : kids } };
}
const img = (src, w, hgt, style = {}) => ({ type: 'img', props: { src, width: w, height: hgt, style: { width: w, height: hgt, ...style } } });

const nf = (n) => Number(n || 0).toLocaleString('en-IN');
/** "Rs 8,252 cr" for money units, "64%" for percentages, "193 cases" otherwise. */
function fmtVal(v, unit = '') {
  const n = nf(v);
  if (unit === '%') return `${n}%`;
  if (unit === '% of GDP') return `${n}% of GDP`;
  if ((unit === 'crore' || unit === 'Rs crore') && v > 0 && v < 1) return `Rs ${nf(Math.round(v * 100))} lakh`;
  if (unit === 'crore' || unit === 'Rs crore') return `Rs ${n} cr`;
  if (unit === 'score') return n;
  if (unit === 'lakh crore') return `Rs ${n} lakh cr`;
  if (unit === 'Rs crore per km') return `Rs ${n} cr/km`;
  return unit ? `${n} ${unit}` : n;
}
const isMoney = (unit) => /crore/.test(unit || '');
/** The figure alone for big numbers: money keeps its "Rs ... cr", counts drop their unit (the label says it). */
const bigVal = (v, unit) => (isMoney(unit) || unit === '%' ? fmtVal(v, unit) : nf(v));
const ARROW = dataUri('<svg xmlns="http://www.w3.org/2000/svg" width="72" height="48" viewBox="0 0 72 48"><path d="M4 24h56M44 8l18 16-18 16" fill="none" stroke="#6b6259" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>');

/** Lines a text needs at a size, by average glyph width (k = width per em). Close enough to choose a size. */
function lineCount(text, size, width, k) {
  const per = size * k;
  let lines = 1;
  let cur = 0;
  for (const w of String(text).split(/\s+/)) {
    const len = (w.length + (cur ? 1 : 0)) * per;
    if (cur && cur + len > width) {
      lines++;
      cur = w.length * per;
    } else cur += len;
  }
  return lines;
}
function fit(text, { max, min, width, lines, k }) {
  for (let s = max; s >= min; s -= 2) if (lineCount(text, s, width, k) <= lines) return s;
  return min;
}
const SERIF_K = 0.5;
const ANTON_K = 0.43;

/* ---------- the frame every card shares ---------- */
function frame({ label, body, footLeft, footRight = 'cjparchive.site' }) {
  return h(
    'div',
    { width: OG_W, height: OG_H, flexDirection: 'column', background: C.paper, fontFamily: 'Newsreader', color: C.ink },
    h(
      'div',
      { height: 88, background: C.ink, alignItems: 'center', justifyContent: 'space-between', padding: `0 ${PADX}px` },
      h(
        'div',
        { alignItems: 'center' },
        img(dataUri(LOGO_SVG), 48, 48),
        h('div', { marginLeft: 16, fontFamily: 'Stencil', fontSize: 48, letterSpacing: 1 }, h('span', { color: C.yellow }, 'CJP'), h('span', { color: C.paper, marginLeft: 12 }, 'ARCHIVE')),
      ),
      h('div', { fontFamily: 'Archivo', fontWeight: 800, fontSize: 20, color: C.paper, letterSpacing: 2.5 }, String(label || '').toUpperCase()),
    ),
    h('div', { height: 7, background: C.red }),
    h('div', { flex: 1, flexDirection: 'column', padding: `30px ${PADX}px 0 ${PADX}px` }, body),
    h(
      'div',
      { justifyContent: 'space-between', alignItems: 'center', margin: `0 ${PADX}px`, height: 62, borderTop: `2px solid ${C.rule}`, fontFamily: 'Plex Mono', fontSize: 19, color: C.muted },
      h('div', { maxWidth: 820, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', display: 'block' }, footLeft || ''),
      h('div', { color: C.ink, fontSize: 22 }, footRight),
    ),
    h('div', { height: 10, background: C.ink }),
  );
}

const kickerEl = (text, color = C.red) => h('div', { fontFamily: 'Archivo', fontWeight: 800, fontSize: 22, letterSpacing: 1.8, color, marginBottom: 14 }, String(text || '').toUpperCase());

function serifTitle(text, { max = 64, min = 36, lines = 3, width = INNER } = {}) {
  const size = fit(text, { max, min, width, lines, k: SERIF_K });
  return h('div', { display: 'block', fontFamily: 'Newsreader', fontWeight: 700, fontSize: size, lineHeight: 1.1, letterSpacing: -0.5, width, lineClamp: lines }, text);
}

/* ---------- case file ---------- */
function evidenceChip(ev) {
  const strong = ev.rank >= 3;
  const alleged = ev.rank <= 1;
  return h(
    'div',
    {
      fontFamily: 'Archivo',
      fontWeight: 800,
      fontSize: 20,
      letterSpacing: 1.5,
      padding: '8px 14px',
      borderRadius: 4,
      background: strong ? C.ink : 'transparent',
      color: strong ? C.paper : alleged ? C.red : C.ink,
      border: strong ? `3px solid ${C.ink}` : `3px solid ${alleged ? C.red : C.ink}`,
    },
    ev.label.toUpperCase(),
  );
}

function caseCard(s) {
  const meta = [s.when, s.where, s.money].filter(Boolean).join('  ·  ');
  return frame({
    label: 'Case file',
    body: [
      kickerEl(s.chapter),
      serifTitle(s.headline, { max: 66, min: 38, lines: 3 }),
      h('div', { flex: 1 }),
      h(
        'div',
        { alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 20 },
        h(
          'div',
          { flexDirection: 'column', maxWidth: 700 },
          h('div', {}, evidenceChip(s.evidence)),
          meta ? h('div', { display: 'block', marginTop: 12, fontFamily: 'Archivo', fontWeight: 600, fontSize: 21, color: C.muted, lineClamp: 1 }, meta) : null,
        ),
        h(
          'div',
          { transform: 'rotate(-6deg)', border: `5px solid ${TONE[s.tone] || C.red}`, color: TONE[s.tone] || C.red, borderRadius: 8, padding: '4px 20px', fontFamily: 'Anton', fontSize: 46, letterSpacing: 1.5, marginRight: 10, marginBottom: 6 },
          s.stamp.toUpperCase(),
        ),
      ),
    ],
    footLeft: `${s.sources} ${s.sources === 1 ? 'source' : 'sources'}, every claim linked`,
  });
}

/* ---------- chart: a small version of the chart itself ---------- */
function bigNum(value, label, color, size = 104) {
  return h(
    'div',
    { flexDirection: 'column', marginRight: 64 },
    h('div', { fontFamily: 'Anton', fontSize: size, lineHeight: 1, color, whiteSpace: 'nowrap' }, value),
    h('div', { display: 'block', fontFamily: 'Archivo', fontWeight: 600, fontSize: 20, color: C.muted, marginTop: 10, maxWidth: 420, lineClamp: 2 }, label),
  );
}

/** Anton size at which two figures fit side by side on one line. */
const pairSize = (a, b, max, gap = 200) => Math.min(max, Math.floor((INNER - gap) / ((String(a).length + String(b).length) * ANTON_K * 1.05)));

function meterViz(c) {
  const total = c.total?.value || 0;
  const part = c.part?.value || 0;
  const size = pairSize(bigVal(total, c.unit), bigVal(part, c.unit), 112);
  const frac = total ? Math.max(part / total, 0.008) : 0;
  return h(
    'div',
    { flexDirection: 'column' },
    h('div', { alignItems: 'flex-end' }, bigNum(bigVal(total, c.unit), c.total?.label, C.ink, size), bigNum(bigVal(part, c.unit), c.part?.label, C.red, size)),
    h('div', { marginTop: 18, height: 22, width: INNER, background: C.track, borderRadius: 4 }, h('div', { width: Math.round(INNER * Math.min(frac, 1)), height: 22, background: C.red, borderRadius: 4 })),
  );
}

function pairsViz(c) {
  const [first, ...rest] = c.rows || [];
  if (!first) return null;
  const unit = c.unit || '';
  const size = pairSize(bigVal(first.before, unit), bigVal(first.after, unit), 96, 330);
  return h(
    'div',
    { flexDirection: 'column' },
    h('div', { fontFamily: 'Archivo', fontWeight: 800, fontSize: 22, color: C.ink, marginBottom: 6 }, first.label),
    h('div', { alignItems: 'flex-end' }, bigNum(bigVal(first.before, unit), c.beforeLabel || 'Before', C.ink, size), h('div', { marginRight: 64, marginBottom: 58 }, img(ARROW, 72, 48)), bigNum(bigVal(first.after, unit), c.afterLabel || 'After', C.red, size)),
    rest.length ? h('div', { display: 'block', marginTop: 10, fontFamily: 'Archivo', fontWeight: 600, fontSize: 21, color: C.ink, lineClamp: 1 }, rest.slice(0, 2).map((r) => `${r.label}: ${fmtVal(r.before, unit)} to ${fmtVal(r.after, unit)}`).join('   ·   ')) : null,
  );
}

function barsViz(c, rows) {
  const list = rows.slice(0, 5);
  const max = Math.max(...list.map((r) => r.value || 0), 1);
  const LABEL_W = 330;
  const VALUE_W = 190;
  const BAR_W = INNER - LABEL_W - VALUE_W - 20;
  return h(
    'div',
    { flexDirection: 'column' },
    list.map((r) =>
      h(
        'div',
        { alignItems: 'center', height: list.length > 4 ? 40 : 48 },
        h('div', { display: 'block', width: LABEL_W, fontFamily: 'Archivo', fontWeight: 600, fontSize: 20, color: C.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 14 }, r.label),
        h('div', { width: Math.max(6, Math.round((BAR_W * (r.value || 0)) / max)), height: 26, background: r.highlight ? C.red : C.bar, borderRadius: 3 }),
        h('div', { marginLeft: 14, fontFamily: 'Archivo', fontWeight: 800, fontSize: 21, color: r.highlight ? C.red : C.ink }, fmtVal(r.value, c.unit)),
      ),
    ),
  );
}

function lineViz(c) {
  const pts = (c.points || []).filter((p) => typeof p.y === 'number');
  if (pts.length < 2) return null;
  const Wv = INNER;
  const Hv = 170;
  const ys = pts.map((p) => p.y);
  const lo = Math.min(...ys, 0);
  const hi = Math.max(...ys);
  const X = (i) => 8 + (i * (Wv - 16)) / (pts.length - 1);
  const Y = (v) => 10 + (Hv - 20) * (1 - (v - lo) / (hi - lo || 1));
  const line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const area = `8,${Hv} ${line} ${Wv - 8},${Hv}`;
  const last = pts[pts.length - 1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wv}" height="${Hv}" viewBox="0 0 ${Wv} ${Hv}"><polygon points="${area}" fill="#d7261e" fill-opacity="0.12"/><polyline points="${line}" fill="none" stroke="#d7261e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(pts.length - 1)}" cy="${Y(last.y)}" r="9" fill="#d7261e"/><circle cx="${X(0)}" cy="${Y(pts[0].y)}" r="7" fill="#14110f"/></svg>`;
  const val = (p) => fmtVal(p.y, c.unit);
  return h(
    'div',
    { flexDirection: 'column' },
    h('div', { justifyContent: 'space-between', fontFamily: 'Archivo', fontWeight: 800, fontSize: 22, marginBottom: 6 }, h('div', { color: C.ink }, `${pts[0].x}: ${val(pts[0])}`), h('div', { color: C.red }, `${last.x}: ${val(last)}`)),
    img(dataUri(svg), Wv, Hv),
  );
}

const SPLIT_COLORS = [C.red, C.ink, '#8a7f73', '#b5a998', '#d3c8b6', '#e7dfcf'];
function splitViz(c) {
  const parts = (c.parts || []).filter((p) => (p.value || 0) > 0);
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const ordered = [...parts].sort((a, b) => (b.highlight ? 1 : 0) - (a.highlight ? 1 : 0));
  return h(
    'div',
    { flexDirection: 'column' },
    h('div', { width: INNER, height: 56, borderRadius: 4, overflow: 'hidden' }, ordered.map((p, i) => h('div', { width: Math.max(3, Math.round((INNER * p.value) / total)), height: 56, background: SPLIT_COLORS[i % SPLIT_COLORS.length] }))),
    h(
      'div',
      { marginTop: 16, flexWrap: 'wrap' },
      ordered.slice(0, 4).map((p, i) =>
        h(
          'div',
          { alignItems: 'center', marginRight: 34, marginBottom: 8 },
          h('div', { width: 18, height: 18, background: SPLIT_COLORS[i % SPLIT_COLORS.length], marginRight: 8, borderRadius: 2 }),
          h('div', { fontFamily: 'Archivo', fontWeight: 800, fontSize: 21, color: C.ink }, `${p.label}: ${fmtVal(p.value, c.unit)}`),
        ),
      ),
    ),
  );
}

function chartCard(s) {
  const c = s.chart;
  const viz = c.type === 'meter' ? meterViz(c) : c.type === 'pairs' ? pairsViz(c) : c.type === 'bars' ? barsViz(c, c.rows || []) : c.type === 'line' ? lineViz(c) : c.type === 'split' ? splitViz(c) : null;
  const hasRows = c.type === 'bars' && (c.rows || []).length > 3;
  return frame({
    label: 'The numbers',
    body: [kickerEl(s.kicker), serifTitle(s.title, { max: hasRows ? 46 : 54, min: 34, lines: 2 }), h('div', { flex: 1 }), viz ? h('div', { marginBottom: 18 }, viz) : null],
    footLeft: s.source ? `Source: ${s.source}` : '',
  });
}

/* ---------- section, chapter, person, year and every other page ---------- */
function statRow(stats) {
  const chars = stats.reduce((t, st) => t + String(st.value).length, 0);
  const size = Math.min(stats.length > 3 ? 64 : 80, Math.floor((INNER - stats.length * 60) / (chars * ANTON_K * 1.05)));
  return h(
    'div',
    { alignItems: 'flex-end' },
    stats.map((st) =>
      h(
        'div',
        { flexDirection: 'column', marginRight: 52 },
        h('div', { fontFamily: 'Anton', fontSize: size, lineHeight: 1, color: st.hot ? C.red : C.ink, whiteSpace: 'nowrap' }, st.value),
        h('div', { display: 'block', fontFamily: 'Archivo', fontWeight: 600, fontSize: 19, color: C.muted, marginTop: 8, maxWidth: 300, lineClamp: 2 }, st.label),
      ),
    ),
  );
}

function itemList(items, width = INNER) {
  return h(
    'div',
    { flexDirection: 'column' },
    items.slice(0, 3).map((t) =>
      h('div', { alignItems: 'center', marginBottom: 8 }, h('div', { width: 12, height: 12, background: C.red, marginRight: 14, borderRadius: 2 }), h('div', { display: 'block', fontFamily: 'Newsreader', fontWeight: 400, fontSize: 25, color: C.ink, width: width - 30, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, t)),
    ),
  );
}

function pageCard(s) {
  const display = s.titleStyle === 'display';
  const titleEl = display
    ? h('div', { display: 'block', fontFamily: 'Anton', fontSize: fit(s.title, { max: 112, min: 60, width: INNER, lines: 1, k: ANTON_K }), lineHeight: 1, letterSpacing: 0.5, color: s.titleColor || C.ink, lineClamp: 1 }, s.title)
    : serifTitle(s.title, { max: s.title.length <= 34 ? 84 : s.stats?.length || s.items?.length ? 58 : 68, min: 36, lines: s.stats?.length || s.items?.length ? 2 : 3 });
  const both = s.stats?.length && s.items?.length;
  const dekLines = s.stats?.length || s.items?.length ? 2 : 3;
  return frame({
    label: s.label,
    body: [
      s.kicker ? kickerEl(s.kicker) : null,
      titleEl,
      s.dek ? h('div', { display: 'block', marginTop: 14, fontFamily: 'Newsreader', fontWeight: 400, fontSize: 27, lineHeight: 1.3, color: C.ink, lineClamp: dekLines, width: INNER }, s.dek) : null,
      h('div', { flex: 1 }),
      both
        ? h('div', { alignItems: 'flex-end', marginBottom: 20 }, h('div', { width: 300, flexShrink: 0 }, statRow(s.stats.slice(0, 1))), itemList(s.items, INNER - 330))
        : s.stats?.length
          ? h('div', { marginBottom: 22 }, statRow(s.stats))
          : s.items?.length
            ? h('div', { marginBottom: 14 }, itemList(s.items))
            : null,
    ],
    footLeft: s.foot || '',
  });
}

/* ---------- licence metadata ---------- */
const xmlEsc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/**
 * XMP with the IPTC fields Google Images reads for its "Licensable" badge (creator, credit line, copyright
 * notice, web statement of rights, licensor URL), plus the card's title and description. The file keeps them
 * wherever it is shared, so a reposted card still names its source.
 */
function xmpPacket({ title, alt, url, licenseUrl, licensePage, credit }) {
  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/" xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/" photoshop:Credit="${xmlEsc(credit)}" photoshop:Source="${xmlEsc(url)}" xmpRights:Marked="True" xmpRights:WebStatement="${xmlEsc(licenseUrl)}"><dc:creator><rdf:Seq><rdf:li>CJP Archive</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">CJP Archive, CC BY 4.0. Free to reuse with a link to ${xmlEsc(url)}</rdf:li></rdf:Alt></dc:rights><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(title)}</rdf:li></rdf:Alt></dc:title><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(alt)}</rdf:li></rdf:Alt></dc:description><xmpRights:UsageTerms><rdf:Alt><rdf:li xml:lang="x-default">CC BY 4.0: credit CJP Archive and link to the page.</rdf:li></rdf:Alt></xmpRights:UsageTerms><plus:Licensor><rdf:Seq><rdf:li rdf:parseType="Resource"><plus:LicensorName>CJP Archive</plus:LicensorName><plus:LicensorURL>${xmlEsc(licensePage)}</plus:LicensorURL></rdf:li></rdf:Seq></plus:Licensor><Iptc4xmpCore:CreatorContactInfo rdf:parseType="Resource"><Iptc4xmpCore:CiUrlWork>${xmlEsc(licensePage.replace(/\/data\/.*$/, '/'))}</Iptc4xmpCore:CiUrlWork></Iptc4xmpCore:CreatorContactInfo></rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="r"?>`;
}
/** The PNG with an iTXt XMP chunk right after IHDR, where readers look for it. */
function withXmp(png, meta) {
  if (!meta) return png;
  const text = Buffer.from(xmpPacket(meta), 'utf8');
  const data = Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\0\0\0\0', 'latin1'), text]);
  const type = Buffer.from('iTXt', 'latin1');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([type, data])) >>> 0);
  const ihdrEnd = 8 + 4 + 4 + png.readUInt32BE(8) + 4;
  return Buffer.concat([png.subarray(0, ihdrEnd), len, type, data, crc, png.subarray(ihdrEnd)]);
}

/* ---------- renderer ---------- */
export function createRenderer(root) {
  const nm = (pkg, file) => fs.readFileSync(path.join(root, 'node_modules', pkg, 'files', file));
  const font = (name, weight, pkg, base) => [
    { name, weight, style: 'normal', data: nm(pkg, `${base.replace('{s}', 'latin')}.woff`) },
    { name, weight, style: 'normal', data: nm(pkg, `${base.replace('{s}', 'latin-ext')}.woff`) },
  ];
  const fonts = [
    ...font('Newsreader', 700, '@fontsource/newsreader', 'newsreader-{s}-700-normal'),
    ...font('Newsreader', 400, '@fontsource/newsreader', 'newsreader-{s}-400-normal'),
    ...font('Anton', 400, '@fontsource/anton', 'anton-{s}-400-normal'),
    ...font('Archivo', 800, '@fontsource/archivo', 'archivo-{s}-800-normal'),
    ...font('Archivo', 600, '@fontsource/archivo', 'archivo-{s}-600-normal'),
    ...font('Plex Mono', 500, '@fontsource/ibm-plex-mono', 'ibm-plex-mono-{s}-500-normal'),
    { name: 'Stencil', weight: 900, style: 'normal', data: nm('@fontsource/big-shoulders-stencil-display', 'big-shoulders-stencil-display-latin-900-normal.woff') },
  ];
  const cacheDir = path.join(root, '.cache', 'og');
  fs.mkdirSync(cacheDir, { recursive: true });

  const tree = (spec) => (spec.kind === 'case' ? caseCard(spec) : spec.kind === 'chart' ? chartCard(spec) : pageCard(spec));
  const keyOf = (spec) => crypto.createHash('sha1').update(`${OG_VERSION}\n${JSON.stringify(spec)}`).digest('hex');

  async function png(spec) {
    const svg = await satori(tree(spec), { width: OG_W, height: OG_H, fonts });
    return new Resvg(svg, { fitTo: { mode: 'width', value: OG_W }, font: { loadSystemFonts: false } }).render().asPng();
  }

  return {
    keyOf,
    /**
     * Writes the card to `file`, drawing it only if the cache has no card for this content. Returns true if drawn.
     * `meta` ({ title, alt, url, licenseUrl, licensePage, credit }) goes into the file as XMP licence metadata.
     */
    async write(spec, file, meta) {
      const key = keyOf(spec);
      const cached = path.join(cacheDir, `${key}.png`);
      let drawn = false;
      if (!fs.existsSync(cached)) {
        fs.writeFileSync(cached, await png(spec));
        drawn = true;
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, withXmp(fs.readFileSync(cached), meta));
      return drawn;
    },
  };
}
