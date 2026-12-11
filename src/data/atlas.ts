import raw from './atlas.json';
import type { Atlas, CaseFile, ChapterId, Chart, Entity, Link } from '../types/atlas';
import { CHAPTERS } from './meta';

export const atlas = raw as unknown as Atlas;

export const CASES: CaseFile[] = atlas.cases;
export const CASE_BY_ID: Record<string, CaseFile> = Object.fromEntries(CASES.map((c) => [c.id, c]));
export const ENTITY_BY_ID: Record<string, Entity> = Object.fromEntries(atlas.entities.map((e) => [e.id, e]));

export const casesInChapter = (ch: ChapterId) => CASES.filter((c) => c.chapter === ch);

export const ACTIVE_CHAPTERS = CHAPTERS.filter((c) => casesInChapter(c.id).length > 0);

const LINKS_BY_CASE = new Map<string, Link[]>();
for (const l of atlas.links) {
  for (const id of [l.from, l.to]) {
    if (!LINKS_BY_CASE.has(id)) LINKS_BY_CASE.set(id, []);
    LINKS_BY_CASE.get(id)!.push(l);
  }
}

const KIND_RANK: Record<Link['kind'], number> = { connector: 3, explicit: 2, shared: 1 };

export function linksFor(caseId: string): { other: CaseFile; link: Link }[] {
  return (LINKS_BY_CASE.get(caseId) || [])
    .map((link) => ({ link, other: CASE_BY_ID[link.from === caseId ? link.to : link.from] }))
    .filter((x) => x.other)
    .sort((a, b) => KIND_RANK[b.link.kind] - KIND_RANK[a.link.kind]);
}

export function threadsFor(caseId: string) {
  return atlas.threads.filter((t) => t.steps.some((s) => s.caseId === caseId));
}

/** Washing-machine rows: a person with a dated heat event (probe/raid/arrest), a switch, and ideally a relief. */
export interface WashRow {
  person: Entity;
  caseFile: CaseFile;
  heat?: { date: string; text: string };
  switched?: { date: string; text: string };
  relief?: { date: string; text: string };
}

export function washRows(): WashRow[] {
  const rows: WashRow[] = [];
  const seen = new Set<string>();
  const ACCUSERS = new Set(['p-narendra-modi', 'p-amit-shah', 'p-devendra-fadnavis', 'p-kirit-somaiya', 'p-uddhav-thackeray', 'p-sharad-pawar']);
  const HEAT = ['probe', 'raid', 'arrest', 'chargesheet'];
  // An expulsion from the BJP is recorded as a 'switch' event, but it is not someone joining.
  const joined = (t: CaseFile['timeline'][number]) => t.kind === 'switch' && !/expel/i.test(t.text);
  for (const c of CASES.filter((x) => x.timeline.some(joined))) {
    const sw = c.timeline.find(joined);
    if (!sw) continue;
    const candidates = c.people.map((p) => ENTITY_BY_ID[p]).filter((e) => e && e.type === 'person' && !ACCUSERS.has(e.id));
    const swText = sw.text.toLowerCase();
    // The switcher is the person named in the switch event; otherwise someone with a recorded party change.
    const named = candidates.find((e) => e.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3).some((w) => swText.includes(w)));
    const moved = candidates.find((e) => (e.partyHistory?.length || 0) >= 2);
    const person = named || moved || (c.chapter === 'washing-machine' ? candidates[0] : undefined);
    if (!person || seen.has(person.id)) continue;
    const heat = [...c.timeline].filter((t) => HEAT.includes(t.kind) && t.date <= sw.date).pop() || c.timeline.find((t) => HEAT.includes(t.kind));
    // Only relief that came on or after the switch counts.
    const relief = c.timeline.find((t) => t.kind === 'relief' && t.date >= sw.date);
    seen.add(person.id);
    rows.push({ person, caseFile: c, heat, switched: sw, relief });
  }
  return rows.sort((a, b) => Number(!!b.relief) - Number(!!a.relief) || (b.switched?.date || '').localeCompare(a.switched?.date || ''));
}

/** Money rails: cases with donation events. */
export function moneyCases(): CaseFile[] {
  return CASES.filter((c) => c.timeline.some((t) => t.kind === 'donation') && c.timeline.some((t) => ['raid', 'probe', 'arrest', 'contract'].includes(t.kind)));
}

export function spinCases(): CaseFile[] {
  return CASES.filter((c) => c.mediaSpin);
}

export function topMoney(n = 6): CaseFile[] {
  return [...CASES].filter((c) => c.money).sort((a, b) => (b.money!.crore - a.money!.crore)).slice(0, n);
}

export function searchCases(q: string): CaseFile[] {
  const s = q.trim().toLowerCase();
  if (s.length < 2) return [];
  const words = s.split(/\s+/);
  return CASES.map((c) => {
    const names = c.people.map((p) => ENTITY_BY_ID[p]?.name || '').join(' ');
    const hay = `${c.headline} ${c.dek} ${names} ${c.where} ${c.tags.join(' ')}`.toLowerCase();
    const score = words.reduce((acc, w) => acc + (hay.includes(w) ? (c.headline.toLowerCase().includes(w) ? 3 : 1) : -10), 0);
    return { c, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30)
    .map((x) => x.c);
}

export function searchPeople(q: string): Entity[] {
  const s = q.trim().toLowerCase();
  if (s.length < 2) return [];
  return atlas.entities.filter((e) => e.name.toLowerCase().includes(s)).slice(0, 8);
}

/** "In their own words": a dated statement followed by a contradicting act (switch, relief, contract, donation). */
export interface SaidDid {
  c: CaseFile;
  said: CaseFile['timeline'][number];
  did: CaseFile['timeline'][number];
}

const RULING_VOICE = /^(PM |Prime Minister|Modi|Narendra Modi|Amit Shah|Shah |Fadnavis|Devendra Fadnavis|BJP|Somaiya|Kirit Somaiya|Sitharaman|Nirmala|Jaitley|Malviya|Amit Malviya|Nadda|Rijiju|Sushil Modi|Union minister|Minister|Government|Govt|Centre|Prosecution|ED Director|Sudhanshu Trivedi|GVL|Shinde|Himanta|Yogi|Adityanath|Pradhan|Goyal|Thakur|Rajnath)/;

export function saidThenDid(): SaidDid[] {
  const out: SaidDid[] = [];
  for (const c of CASES) {
    const said = c.timeline.find((t) => t.kind === 'statement' && RULING_VOICE.test(t.text));
    if (!said) continue;
    const later = c.timeline.filter((t) => t.date > said.date);
    const did = ['switch', 'relief', 'contract', 'donation', 'law', 'cover-up'].map((k) => later.find((t) => t.kind === k)).find(Boolean);
    if (did) out.push({ c, said, did });
  }
  return out.sort((a, b) => EVIDENCE_RANK[b.c.evidence] - EVIDENCE_RANK[a.c.evidence] || b.c.sortKey.localeCompare(a.c.sortKey));
}

const EVIDENCE_RANK: Record<CaseFile['evidence'], number> = { court: 5, audit: 4, 'official-data': 3, investigation: 2, allegation: 1 };

/* ---------------- charts ---------------- */

export const CHARTS: Chart[] = atlas.charts || [];
export const chartsForChapter = (ch: ChapterId) => CHARTS.filter((c) => c.chapter === ch);
export const chartsForCase = (id: string) => CHARTS.filter((c) => c.caseId === id);

function dayGap(a?: string, b?: string): number | null {
  const t = (d?: string) => {
    const m = d?.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    return m ? Date.UTC(+m[1], m[2] ? +m[2] - 1 : 6, m[3] ? +m[3] : 15) : null;
  };
  const x = t(a);
  const y = t(b);
  return x == null || y == null ? null : Math.round((y - x) / 86400000);
}

/** Charts computed from the case files themselves (every value traces to a dated, sourced timeline entry). */
export function derivedCharts(): Chart[] {
  const out: Chart[] = [];
  const relief = washRows()
    .map((r) => ({ r, d: dayGap(r.switched?.date, r.relief?.date) }))
    .filter((x) => x.d != null && x.d >= 0)
    .sort((a, b) => a.d! - b.d!);
  if (relief.length >= 3) {
    const fast = relief.filter((x) => x.d! <= 365).length;
    out.push({
      id: 'derived-relief-speed',
      chapter: 'washing-machine',
      kicker: 'From the case files',
      title: `${fast} of ${relief.length} got relief within a year of switching sides.`,
      explain: 'Days between the date each leader joined the BJP or its allies and the first relief in their case: a closure report, a clean chit, released assets or a quashed charge. Red bars are within a year.',
      type: 'bars',
      unit: 'days',
      rows: relief.map(({ r, d }) => ({ label: r.person.name, value: d!, highlight: d! <= 365, note: r.relief?.text })),
      sources: [],
      derivedFrom: { text: `Dated entries in ${relief.length} washing-machine case files`, href: '/washing-machine/' },
    });
  }
  const fromParty = new Map<string, number>();
  for (const r of washRows()) {
    const h = r.person.partyHistory;
    const first = h && h.length >= 2 ? h[0].party : undefined;
    if (first && first !== 'party-bjp') fromParty.set(first, (fromParty.get(first) || 0) + 1);
  }
  if (fromParty.size >= 2) {
    const PL: Record<string, string> = { 'party-inc': 'Congress', 'party-ncp': 'NCP', 'party-tmc': 'TMC', 'party-tdp': 'TDP', 'party-shiv-sena': 'Shiv Sena', 'party-ysrcp': 'YSRCP', 'party-krpp': 'KRPP', 'party-jds': 'JD(S)' };
    const rows = [...fromParty.entries()].sort((a, b) => b[1] - a[1]).map(([p, n]) => ({ label: PL[p] || p.replace(/^party-/, '').toUpperCase(), value: n }));
    out.push({
      id: 'derived-defectors-from',
      chapter: 'washing-machine',
      kicker: 'From the case files',
      title: 'Where the defectors came from.',
      explain: 'The party each leader on the washing-machine board belonged to before switching, from the party history recorded in their case file.',
      type: 'bars',
      unit: 'leaders',
      rows,
      sources: [],
      derivedFrom: { text: 'Party histories in the washing-machine case files', href: '/washing-machine/' },
    });
  }
  const order: CaseFile['outcome'][] = ['buried', 'ignored', 'rewarded', 'punished-messenger', 'pending', 'partial-action', 'cleared', 'struck-down', 'convicted'];
  const LABEL: Record<string, string> = { buried: 'Buried (closed, clean chit)', ignored: 'Ignored (no probe)', rewarded: 'Accused rewarded', 'punished-messenger': 'Messenger punished', pending: 'Still pending', 'partial-action': 'Partial action', 'struck-down': 'Struck down by court', convicted: 'Convicted', cleared: 'Cleared by a court or regulator' };
  const counts = order.map((o) => ({ label: LABEL[o], value: CASES.filter((c) => c.outcome === o).length, highlight: ['buried', 'ignored', 'rewarded', 'punished-messenger'].includes(o) })).filter((r) => r.value > 0);
  out.push({
    id: 'derived-outcomes',
    kicker: 'From the case files',
    title: `${counts.filter((c) => c.highlight).reduce((s, c) => s + c.value, 0)} of ${CASES.length} cases ended with no accountability.`,
    explain: 'How every case in this file stands today. Red: closed, ignored, the accused rewarded, or the person who exposed it punished.',
    type: 'bars',
    rows: counts,
    sources: [],
    derivedFrom: { text: `All ${CASES.length} case files`, href: '/cases/' },
  });
  return out;
}
