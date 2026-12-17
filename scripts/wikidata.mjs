// Links people, parties, companies and institutions in the archive to their Wikidata items, so search engines
// and AI answer engines know exactly who a page is about (schema.org sameAs). Writes src/data/wikidata.json.
// Not part of the build: run it by hand after adding people, then read the diff before committing.
//
//   node scripts/wikidata.mjs            add links for entities that have none yet
//   node scripts/wikidata.mjs --report   also print what was matched and why, for checking
//
// Two ways to match, strictest first:
//   1. photo: the entity's Wikimedia Commons photo is the image (P18) on exactly one Wikidata item.
//   2. name: the exact English name or alias, the item is tied to India, and its class fits ours
//      (a human for a person, a political party for a party). Anything ambiguous is left out.
// Names too common to match this way (Narendra Modi, the BJP, the CBI) were added by hand from their
// English Wikipedia articles; the script keeps every entry already in the file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src', 'data', 'wikidata.json');
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'atlas.json'), 'utf8'));
const report = process.argv.includes('--report');
const have = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const UA = { 'User-Agent': 'entity-linker/1.0 (schema.org sameAs builder)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sparql(q) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json' }, body: new URLSearchParams({ query: q }) });
    if (res.ok) return (await res.json()).results.bindings;
    console.error(`sparql ${res.status}: ${(await res.text()).slice(0, 200)}`);
    await sleep(5000 * (i + 1));
  }
  throw new Error('sparql failed');
}

// Checked by hand and wrong: a namesake (a film, a field hockey player, a state ministry, the parent party).
const WRONG = new Set(['i-finance-ministry', 'i-lokpal', 'p-gyanesh-kumar', 'p-hari-prasad', 'p-dinesh-arora', 'p-ravi-chopra', 'p-chetan-patil', 'p-kuldeep-kumar', 'p-rishikesh-upadhyay', 'p-amit-malviya', 'party-ncp-sp', 'c-dial-gmr']);
const todo = atlas.entities.filter((e) => e.caseIds.length && !have[e.id] && !WRONG.has(e.id));
const found = {};
const why = {};

// 1. By photo.
const fileOf = (u) => decodeURIComponent((u.match(/Special:FilePath\/([^?]+)/) || [])[1] || '').replace(/_/g, ' ');
const withPhoto = todo.filter((e) => e.photo && fileOf(e.photo));
for (let i = 0; i < withPhoto.length; i += 40) {
  const batch = withPhoto.slice(i, i + 40);
  const values = batch.map((e) => `<http://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileOf(e.photo))}>`).join(' ');
  const rows = await sparql(`SELECT ?item ?img WHERE { VALUES ?img { ${values} } ?item wdt:P18 ?img . }`);
  const byImg = {};
  for (const r of rows) (byImg[decodeURIComponent(r.img.value.split('/FilePath/')[1])] ||= new Set()).add(r.item.value.split('/').pop());
  for (const e of batch) {
    const hits = byImg[fileOf(e.photo)];
    if (hits?.size === 1) {
      found[e.id] = [...hits][0];
      why[e.id] = `photo ${fileOf(e.photo)}`;
    }
  }
  await sleep(500);
}

// 2. By name, for the rest: one SPARQL query per batch (the search API rate-limits anonymous clients hard).
// An item counts only if its English label or alias is the exact name, it is tied to India (citizenship,
// country or headquarters), and its class fits our type. A name with two such items is left out.
const KIND = {
  person: 'wdt:P31 wd:Q5',
  party: 'wdt:P31/wdt:P279* wd:Q7278',
};
const plainName = (n) => n.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
const rest = todo.filter((x) => !found[x.id]);
const groups = {};
for (const e of rest) (groups[KIND[e.type] ? e.type : 'org'] ||= []).push(e);
for (const [kind, list] of Object.entries(groups)) {
  for (let i = 0; i < list.length; i += 25) {
    const batch = list.slice(i, i + 25);
    const byName = {};
    for (const e of batch) for (const n of new Set([e.name, plainName(e.name), (e.name.match(/\(([^)]+)\)/) || [])[1]].filter(Boolean))) (byName[n] ||= []).push(e);
    const values = Object.keys(byName).map((n) => JSON.stringify(n) + '@en').join(' ');
    const cls = KIND[kind] ? `?item ${KIND[kind]} .` : 'FILTER NOT EXISTS { ?item wdt:P31 wd:Q5 }';
    const rows = await sparql(`SELECT DISTINCT ?name ?item ?desc WHERE {
      VALUES ?name { ${values} }
      ?item rdfs:label|skos:altLabel ?name .
      ${cls}
      { ?item wdt:P27 wd:Q668 } UNION { ?item wdt:P17 wd:Q668 } UNION { ?item wdt:P495 wd:Q668 }
      OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc) = "en") }
    }`);
    const hits = {};
    for (const r of rows) for (const e of byName[r.name.value] || []) ((hits[e.id] ||= new Map()).set(r.item.value.split('/').pop(), r.desc?.value || ''));
    for (const e of batch) {
      const h = hits[e.id];
      if (h?.size === 1) {
        const [[id, d]] = [...h];
        found[e.id] = id;
        why[e.id] = `name, "${d}"`;
      }
    }
    await sleep(1500);
  }
}

// English Wikipedia articles for the matched items.
const ids = [...new Set(Object.values(found))];
const wiki = {};
for (let i = 0; i < ids.length; i += 150) {
  const rows = await sparql(`SELECT ?item ?article WHERE { VALUES ?item { ${ids.slice(i, i + 150).map((q) => `wd:${q}`).join(' ')} } ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }`);
  for (const r of rows) wiki[r.item.value.split('/').pop()] = r.article.value;
  await sleep(1000);
}

const out = { ...have };
for (const [eid, qid] of Object.entries(found)) out[eid] = { wikidata: qid, ...(wiki[qid] ? { wikipedia: wiki[qid] } : {}) };
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(OUT, `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`wikidata: ${Object.keys(found).length} new links (${Object.keys(out).length} in all) for ${todo.length} entities without one`);
if (report) for (const e of todo) if (found[e.id]) console.log(`${e.id}\t${found[e.id]}\t${e.name}\t${why[e.id]}`);
