// Merges research/cases/*.json (+ research/connections*.json) into src/data/atlas.json.
// Validates every case, normalises entities, dedupes, and computes graph + stats.
// Usage: node scripts/build-atlas.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CASE_DIR = path.join(ROOT, 'research', 'cases');
const RESEARCH_DIR = path.join(ROOT, 'research');
const OUT = path.join(ROOT, 'src', 'data', 'atlas.json');

const CHAPTERS = [
  'washing-machine', 'agency-raj', 'bonds-money', 'deals', 'cronies', 'public-loot', 'collapse',
  'rigging-referee', 'godi-media', 'muzzled', 'cover-up', 'fled', 'state-scams', 'spy-deals',
  'protected', 'policy-harm',
];
const EVIDENCE = ['court', 'audit', 'official-data', 'investigation', 'allegation'];
const OUTCOMES = ['buried', 'rewarded', 'pending', 'struck-down', 'convicted', 'ignored', 'punished-messenger', 'partial-action', 'cleared'];
const KINDS = ['probe', 'raid', 'arrest', 'chargesheet', 'switch', 'donation', 'contract', 'relief', 'verdict', 'report', 'denial', 'cover-up', 'law', 'statement', 'event'];
const SOURCE_TYPES = ['court', 'cag', 'parliament', 'govt', 'investigation', 'news', 'factcheck', 'international', 'video'];

const warnings = [];
const warn = (file, id, msg) => warnings.push(`${file} :: ${id} :: ${msg}`);

const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const normName = (s) => String(s || '').toLowerCase().replace(/\b(shri|smt|dr|mr|ms|justice)\.?\s+/g, '').replace(/[^a-z]/g, '');

// Strip AI-ish dashes from prose (humanizer rule) without touching URLs/ids.
const prose = (s) => typeof s === 'string'
  ? s.replace(/\s*[—]\s*/g, ', ').replace(/(\d)\s*–\s*(\d)/g, '$1-$2').replace(/\s+–\s+/g, ', ').replace(/–/g, '-').replace(/,\s*,/g, ',').trim()
  : s;

function datePrecision(d) {
  if (!d) return null;
  const m = String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!m) return null;
  return { y: +m[1], m: m[2] ? +m[2] : null, d: m[3] ? +m[3] : null, sort: `${m[1]}-${m[2] || '00'}-${m[3] || '00'}` };
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    warnings.push(`${path.basename(file)} :: PARSE ERROR :: ${e.message}`);
    return null;
  }
}

const files = fs.existsSync(CASE_DIR) ? fs.readdirSync(CASE_DIR).filter((f) => f.endsWith('.json')).sort() : [];

const cases = [];
const caseIds = new Set();
const entityMap = new Map(); // id -> entity
const nameToId = new Map(); // normalised name -> canonical id
const alias = new Map(); // id -> canonical id
const unverified = [];
const crossLeads = [];

function registerEntity(e, file) {
  if (!e || !e.id || !e.name) return;
  let id = String(e.id).trim();
  const nn = normName(e.name) + ':' + (e.type || '');
  if (!entityMap.has(id) && nameToId.has(nn)) {
    alias.set(id, nameToId.get(nn));
    id = nameToId.get(nn);
  }
  const prev = entityMap.get(id);
  const next = {
    id,
    name: e.name,
    type: e.type || 'person',
    party: e.party || prev?.party,
    partyHistory: (e.partyHistory && e.partyHistory.length ? e.partyHistory : prev?.partyHistory) || undefined,
    role: prose(prev?.role && (prev.role.length >= (e.role || '').length) ? prev.role : e.role || ''),
    photo: prev?.photo || e.photo || undefined,
    photoCredit: prev?.photo ? prev.photoCredit : e.photoCredit || undefined,
    files: Array.from(new Set([...(prev?.files || []), file])),
  };
  entityMap.set(id, next);
  if (!nameToId.has(nn)) nameToId.set(nn, id);
}

const rawCases = [];
// Canonical entities registered last-resort (agents' richer versions win because they register first and merge).
const CANON = path.join(RESEARCH_DIR, 'canonical-entities.json');
const canon = fs.existsSync(CANON) ? readJson(CANON) || [] : [];
for (const file of files) {
  const data = readJson(path.join(CASE_DIR, file));
  if (!data) continue;
  for (const e of data.entities || []) registerEntity(e, file);
  for (const u of data.unverified || []) unverified.push({ ...u, agent: data.agent || file });
  for (const c of data.crossLeads || []) crossLeads.push({ ...c, agent: data.agent || file });
  for (const c of data.cases || []) rawCases.push({ c, file });
}

for (const e of canon) registerEntity(e, 'canonical');
const resolveEntity = (id) => alias.get(id) || id;

for (const { c, file } of rawCases) {
  const id0 = slug(c.id || c.headline);
  if (!c.headline || !Array.isArray(c.whatHappened) || !c.whatHappened.length || !Array.isArray(c.sources) || !c.sources.length) {
    warn(file, id0, 'dropped: missing headline/whatHappened/sources');
    continue;
  }
  let id = id0;
  let n = 2;
  while (caseIds.has(id)) id = `${id0}-${n++}`;
  caseIds.add(id);

  const chapter = CHAPTERS.includes(c.chapter) ? c.chapter : (warn(file, id, `bad chapter ${c.chapter}`), 'cover-up');
  const evidence = EVIDENCE.includes(c.evidence) ? c.evidence : (warn(file, id, `bad evidence ${c.evidence}`), 'investigation');
  const outcome = OUTCOMES.includes(c.outcome) ? c.outcome : (warn(file, id, `bad outcome ${c.outcome}`), 'pending');

  const sources = c.sources
    .filter((s) => s && s.url && /^https?:\/\//.test(s.url))
    .map((s, i) => ({
      id: String(s.id || `s${i + 1}`),
      title: prose(s.title || s.outlet || 'Source'),
      outlet: s.outlet || '',
      date: s.date || '',
      url: s.url,
      type: SOURCE_TYPES.includes(s.type) ? s.type : 'news',
      supports: prose(s.supports || ''),
      checked: s.checked !== false,
      // Small, regional or independent outlet that added facts but got little attention.
      ...(s.spotlight ? { spotlight: true, spotlightKind: s.spotlightKind || undefined } : {}),
      // Archived copy for pages that are dead, blocked or unreachable from India.
      ...(s.archiveUrl && /^https?:\/\//.test(s.archiveUrl) ? { archiveUrl: s.archiveUrl } : {}),
    }));
  const srcIds = new Set(sources.map((s) => s.id));
  const fixRefs = (refs) => (Array.isArray(refs) ? refs : refs ? [refs] : []).map(String).filter((r) => srcIds.has(r));

  const whatHappened = c.whatHappened
    .map((w) => (typeof w === 'string' ? { text: w, sources: [] } : w))
    .filter((w) => w && w.text)
    .map((w) => ({ text: prose(w.text), sources: fixRefs(w.sources) }));
  const unsourced = whatHappened.filter((w) => !w.sources.length).length;
  if (unsourced) warn(file, id, `${unsourced} whatHappened bullets without valid source refs`);

  const timeline = (c.timeline || [])
    .filter((t) => t && t.date && t.text)
    .map((t) => ({
      date: String(t.date),
      kind: KINDS.includes(t.kind) ? t.kind : 'event',
      text: prose(t.text),
      source: srcIds.has(String(t.source)) ? String(t.source) : undefined,
    }))
    .sort((a, b) => (datePrecision(a.date)?.sort || '').localeCompare(datePrecision(b.date)?.sort || ''));

  const people = Array.from(new Set((c.people || []).map(resolveEntity)));
  for (const p of people) if (!entityMap.has(p)) warn(file, id, `undefined entity ${p}`);

  const media = (c.media || [])
    .filter((m) => m && m.url && /^https?:\/\//.test(m.url))
    .map((m) => {
      const out = { type: ['image', 'video', 'document'].includes(m.type) ? m.type : 'document', url: m.url, caption: prose(m.caption || ''), credit: m.credit || '', sourcePage: m.sourcePage };
      if (out.type === 'video') {
        const vid = (m.url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/) || [])[1];
        if (!vid) return null;
        out.videoId = vid;
        out.thumb = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
      }
      return out;
    })
    .filter(Boolean);

  const ds = datePrecision(c.dateStart) || datePrecision(timeline[0]?.date);
  cases.push({
    id,
    origId: c.id,
    agent: file.replace(/\.json$/, ''),
    chapter,
    headline: prose(c.headline),
    dek: prose(c.dek || ''),
    dateStart: c.dateStart || timeline[0]?.date || '',
    dateEnd: c.dateEnd || undefined,
    year: ds?.y || null,
    sortKey: ds?.sort || '0000',
    where: c.where || 'National',
    money: c.money && Number.isFinite(+c.money.crore) && +c.money.crore > 0 ? { crore: +c.money.crore, label: prose(c.money.label || '') } : undefined,
    evidence,
    outcome,
    outcomeText: prose(c.outcomeText || ''),
    whatHappened,
    officialLine: c.officialLine && c.officialLine.text ? { text: prose(c.officialLine.text), sources: fixRefs(c.officialLine.sources) } : undefined,
    mediaSpin: c.mediaSpin && c.mediaSpin.claim ? { who: c.mediaSpin.who || '', claim: prose(c.mediaSpin.claim), reality: prose(c.mediaSpin.reality || ''), sources: fixRefs(c.mediaSpin.sources) } : undefined,
    verdict: prose(c.verdict || ''),
    timeline,
    people,
    sources,
    media,
    rawLinks: c.links || [],
    tags: (c.tags || []).map((t) => slug(t)).filter(Boolean),
  });
}

// ---- Quality lint: evidence badge vs source types, and AI-sounding copy ----
const EVIDENCE_NEEDS = { court: ['court'], audit: ['cag'], 'official-data': ['parliament', 'govt', 'cag', 'court'] };
const BANNED = /(delve|tapestry|testament|pivotal|underscore[sd]?|showcas\w*|landscape|robust|meticulous\w*|intricate|vibrant|bolster\w*|garner\w*|crucial|additionally|enduring|interplay|shocking|explosive|bombshell|damning|raises serious questions|sends a chilling)/i;
const lint = [];
for (const c of cases) {
  const need = EVIDENCE_NEEDS[c.evidence];
  if (need && !c.sources.some((s) => need.includes(s.type))) lint.push(`${c.agent} :: ${c.id} :: evidence "${c.evidence}" but no ${need.join('/')} source`);
  const unchecked = c.sources.filter((s) => !s.checked).length;
  if (unchecked && unchecked / c.sources.length > 0.5) lint.push(`${c.agent} :: ${c.id} :: ${unchecked}/${c.sources.length} sources not opened`);
  const copy = [c.headline, c.dek, c.verdict, c.outcomeText, ...c.whatHappened.map((w) => w.text)].join(' | ');
  const m = copy.match(BANNED);
  if (m) lint.push(`${c.agent} :: ${c.id} :: AI-ish word "${m[0]}"`);
  if (c.headline.split(/\s+/).length > 16) lint.push(`${c.agent} :: ${c.id} :: headline too long (${c.headline.split(/\s+/).length} words)`);
}
// --check [--only <file-stem>]: validate and lint without writing anything (safe to run in parallel).
const CHECK = process.argv.includes('--check');
const ONLY = (() => { const i = process.argv.indexOf('--only'); return i > -1 ? process.argv[i + 1] : null; })();
if (CHECK) {
  const keep = (l) => !ONLY || l.includes(ONLY);
  const w = warnings.filter(keep), li = lint.filter(keep);
  console.log(`CHECK${ONLY ? ' ' + ONLY : ''}: cases ${cases.filter((c) => !ONLY || c.agent === ONLY).length}, warnings ${w.length}, lint ${li.length}`);
  for (const l of [...w, ...li]) console.log('  ' + l);
  process.exit(0);
}
fs.mkdirSync(path.join(RESEARCH_DIR, 'notes'), { recursive: true });
fs.writeFileSync(path.join(RESEARCH_DIR, 'notes', 'lint.txt'), lint.join(String.fromCharCode(10)));

// Map original ids -> final ids, for links
const byOrig = new Map();
for (const c of cases) byOrig.set(c.origId, c.id), byOrig.set(c.id, c.id);

// Connections: explicit links + connector agents' files
const links = []; // {from, to, why, kind:'explicit'|'connector'|'shared'}
const linkKey = new Set();
function addLink(from, to, why, kind, extra = {}) {
  if (!from || !to || from === to) return;
  const k = [from, to].sort().join('|');
  if (linkKey.has(k)) return;
  linkKey.add(k);
  links.push({ from, to, why: prose(why || ''), kind, ...extra });
}
for (const c of cases) {
  for (const l of c.rawLinks) {
    const t = byOrig.get(l.to);
    if (t) addLink(c.id, t, l.why, 'explicit');
  }
  delete c.rawLinks;
}

let threads = [];
for (const f of fs.existsSync(RESEARCH_DIR) ? fs.readdirSync(RESEARCH_DIR) : []) {
  if (!/^connections.*\.json$/.test(f)) continue;
  const data = readJson(path.join(RESEARCH_DIR, f));
  if (!data) continue;
  for (const l of data.links || []) {
    const a = byOrig.get(l.from), b = byOrig.get(l.to);
    if (a && b) addLink(a, b, l.why, 'connector', { sourceUrl: l.sourceUrl });
    else warnings.push(`${f} :: link ${l.from} -> ${l.to} :: unknown case id`);
  }
  for (const t of data.threads || []) {
    const steps = (t.steps || []).map((s) => ({ ...s, text: prose(s.text), caseId: s.caseId ? byOrig.get(s.caseId) : undefined, entityId: s.entityId ? resolveEntity(s.entityId) : undefined }));
    threads.push({ id: slug(t.id || t.title), title: prose(t.title), summary: prose(t.summary || ''), steps });
  }
}

// Shared-entity links (only people/companies; institutions like ED link everything so skip them)
const entityCases = new Map();
for (const c of cases) for (const p of c.people) {
  if (!entityCases.has(p)) entityCases.set(p, []);
  entityCases.get(p).push(c.id);
}
const HUB_TYPES = new Set(['agency', 'institution', 'party', 'scheme']);
const sharedCount = new Map();
for (const [eid, ids] of entityCases) {
  const e = entityMap.get(eid);
  if (!e || HUB_TYPES.has(e.type) || ids.length > 25) continue;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const k = [ids[i], ids[j]].sort().join('|');
    if (!sharedCount.has(k)) sharedCount.set(k, []);
    sharedCount.get(k).push(eid);
  }
}
for (const [k, eids] of sharedCount) {
  const [a, b] = k.split('|');
  const names = eids.map((e) => entityMap.get(e)?.name).filter(Boolean);
  addLink(a, b, `Both involve ${names.slice(0, 3).join(', ')}`, 'shared', { via: eids });
}

// Entities: keep only referenced ones, attach case ids
const entities = [];
for (const [id, e] of entityMap) {
  const ids = entityCases.get(id) || [];
  if (!ids.length) continue;
  const { files: _f, ...rest } = e;
  entities.push({ ...rest, caseIds: ids });
}
entities.sort((a, b) => b.caseIds.length - a.caseIds.length);

cases.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

const stats = {
  cases: cases.length,
  sources: cases.reduce((s, c) => s + c.sources.length, 0),
  primarySources: cases.reduce((s, c) => s + c.sources.filter((x) => ['court', 'cag', 'parliament', 'govt'].includes(x.type)).length, 0),
  people: entities.filter((e) => e.type === 'person').length,
  videos: cases.reduce((s, c) => s + c.media.filter((m) => m.type === 'video').length, 0),
  byChapter: Object.fromEntries(CHAPTERS.map((ch) => [ch, cases.filter((c) => c.chapter === ch).length])),
  byEvidence: Object.fromEntries(EVIDENCE.map((ev) => [ev, cases.filter((c) => c.evidence === ev).length])),
  byOutcome: Object.fromEntries(OUTCOMES.map((o) => [o, cases.filter((c) => c.outcome === o).length])),
  byYear: cases.reduce((acc, c) => (c.year && (acc[c.year] = (acc[c.year] || 0) + 1), acc), {}),
};

// Curated, sourced chart datasets: research/charts.json + research/charts-*.json
const charts = [];
for (const f of fs.readdirSync(RESEARCH_DIR).filter((x) => /^charts.*\.json$/.test(x))) {
  for (const ch of readJson(path.join(RESEARCH_DIR, f)) || []) {
    if (!ch.id || !ch.title || !ch.type || !Array.isArray(ch.sources) || !ch.sources.length) { warnings.push(`${f} :: chart ${ch.id} :: missing fields`); continue; }
    if (charts.some((x) => x.id === ch.id)) continue;
    if (ch.caseId && !byOrig.get(ch.caseId)) { warnings.push(`${f} :: chart ${ch.id} :: unknown caseId ${ch.caseId}`); ch.caseId = undefined; }
    else if (ch.caseId) ch.caseId = byOrig.get(ch.caseId);
    charts.push({ ...ch, title: prose(ch.title), explain: prose(ch.explain || '') });
  }
}

const atlas = { generatedAt: new Date().toISOString(), stats, cases, entities, links, threads, charts, unverified, crossLeads };
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(atlas));
fs.writeFileSync(path.join(RESEARCH_DIR, 'notes', 'build-warnings.txt'), warnings.join('\n'));

console.log(`files: ${files.length}  cases: ${cases.length}  entities: ${entities.length}  links: ${links.length}  threads: ${threads.length}  unverified: ${unverified.length}`);
console.log(`charts: ${charts.length}`);
console.log(`sources: ${stats.sources} (primary ${stats.primarySources})  videos: ${stats.videos}`);
console.log(`warnings: ${warnings.length} (research/notes/build-warnings.txt)  lint: ${lint.length} (research/notes/lint.txt)`);
console.log('by chapter:', JSON.stringify(stats.byChapter));
