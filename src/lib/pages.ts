import { atlas, CASE_BY_ID, CASES, casesInChapter, CHARTS, ENTITY_BY_ID, washRows } from '../data/atlas';
import { CHAPTER_BY_ID, EVIDENCE_META } from '../data/meta';
import { CIRCUS } from '../data/circus';
import overpaid from '../data/overpaid.json';
import { pathOf, type Route } from './router';
import { TAGLINE } from './site';

/**
 * Title and description of every page. The app sets them on navigation and
 * scripts/prerender.mjs writes them into each page's static HTML, so both always agree.
 */

export const SITE_NAME = 'CJP Archive';
const nf = (n: number) => n.toLocaleString('en-IN');
const s = atlas.stats;

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  /** Short name for breadcrumbs and link text. */
  name: string;
}

const brand = (t: string) => `${t} | ${SITE_NAME}`;
const clip = (t: string, n = 300) => (t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);

export const HOME_TITLE = `${SITE_NAME}: ${TAGLINE} The record on BJP rule, 2014–2026`;

type Fixed = Exclude<Route['name'], 'case' | 'chapter' | 'person'>;

const FIXED: Record<Fixed, () => { name: string; title: string; description: string }> = {
  home: () => ({
    name: SITE_NAME,
    title: HOME_TITLE,
    description: `${TAGLINE} Twelve years of court orders, CAG audits, Parliament answers and official data on corruption, agency misuse, cover-ups and TV propaganda under BJP governments, 2014 to 2026. ${nf(s.cases)} cases, ${nf(s.sources)} sources, every claim linked.`,
  }),
  'washing-machine': () => ({
    name: 'The washing machine',
    title: brand(`The washing machine: ${washRows().length} leaders who joined the BJP, and their cases`),
    description: 'Leaders accused of corruption, often by the BJP itself, who then joined the BJP or an ally. Each one on the same timeline: the accusation, the switch, the relief. Every date sourced.',
  }),
  money: () => ({
    name: 'The money heist: electoral bonds',
    title: brand('Electoral bonds: raided, then donated. The money heist, company by company'),
    description: "Where the secret electoral bond money went, and the companies that paid soon after an ED, CBI or tax raid. Built on the bond data SBI published on the Supreme Court's orders in 2024.",
  }),
  overpaid: () => ({
    name: 'Mehenga Mart',
    title: brand(`Mehenga Mart: ${overpaid.length} receipts where public money paid far above a fair price`),
    description: `Mehenga Mart: ${overpaid.length} receipts where public money bought bins, lights, medicines, roads and jets far above a fair price. Each names what was paid, the benchmark, and where both numbers come from.`,
  }),
  numbers: () => ({
    name: 'Modi-fied: India in numbers',
    title: brand(`Modi-fied: India in numbers, ${CHARTS.length} charts from the official record`),
    description: `Modi-fied: what twelve years did to the numbers, in ${CHARTS.length} charts. Bank write-offs, CAG reports per year, ED convictions, press freedom and more, each from Parliament answers, audits, court filings or official data.`,
  }),
  tv: () => ({
    name: 'GODI media',
    title: brand('GODI media: what TV said, and what the record shows'),
    description: `What prime-time TV said, set against the court order, fact-check or official record that contradicts it. Plus the circus: ${CIRCUS.length} moments Indian TV aired when nobody checked.`,
  }),
  method: () => ({
    name: 'How we check',
    title: brand('How we check: evidence badges, sources and corrections'),
    description: 'How CJP Archive checks every claim: evidence badges from court record down to allegation, how cases ended, the rules we follow, the claims we checked and kept off the site, and how to report an error.',
  }),
  all: () => ({
    name: 'All cases',
    title: brand(`All ${nf(s.cases)} cases: corruption, agencies, electoral bonds and cover-ups, 2014–2026`),
    description: `All ${nf(s.cases)} cases in the archive, from the washing machine and electoral bonds to CAG audits, collapses, press freedom and cover-ups. Sort by evidence strength, date or money involved.`,
  }),
  data: () => ({
    name: 'Download the data',
    title: brand(`Download the data: ${nf(s.cases)} cases and ${nf(s.sources)} sources as JSON and CSV`),
    description: `The CJP Archive dataset: ${nf(s.cases)} cases and ${nf(s.sources)} sources as JSON and CSV, with evidence labels, outcomes, dates, people and a link to every source document. Free to check, copy and reuse.`,
  }),
  timeline: () => ({
    name: 'Year by year',
    title: brand('Year by year: every case on the calendar, 2014–2026'),
    description: 'Every case in the archive on one calendar, 2014 to 2026: raids, party switches, donations, verdicts and cover-ups, year by year.',
  }),
  connections: () => ({
    name: 'Connections',
    title: brand(`Connections: who links to whom across ${nf(s.cases)} cases`),
    description: `The people, companies, agencies and channels that turn up again and again across ${nf(s.cases)} cases, and ${atlas.threads.length} chains of events told step by step, each step dated and sourced.`,
  }),
  worse: () => ({
    name: 'What got worse',
    title: brand('What got worse since 2014, tested fairly'),
    description: 'Things that got worse since 2014, each set against the best innocent explanation and a fairer measure, and whether it still looks worse after the test.',
  }),
  story: () => ({
    name: 'The story',
    title: brand(`The story: ${TAGLINE} Eight short parts`),
    description: 'The record in eight short parts: the promise, the raids, the washing machine, the money, the vault, the media, the silence and the score. Every number links to its source.',
  }),
};

export function metaFor(route: Route): PageMeta {
  const path = pathOf(route);
  switch (route.name) {
    case 'case': {
      const c = CASE_BY_ID[route.id];
      if (!c) break;
      return { path, name: c.headline, title: brand(c.headline), description: clip(`${EVIDENCE_META[c.evidence]?.label || ''}. ${c.dek}`, 300) };
    }
    case 'chapter': {
      const ch = CHAPTER_BY_ID[route.id as keyof typeof CHAPTER_BY_ID];
      if (!ch) break;
      const n = casesInChapter(ch.id).length;
      return { path, name: ch.title, title: brand(`${ch.title}: ${n} cases. ${ch.kicker}`), description: clip(`${ch.line} ${n} case files, each with its sources, the official response and how it ended.`) };
    }
    case 'person': {
      const e = ENTITY_BY_ID[route.id];
      if (!e) break;
      const n = e.caseIds.length;
      const first = e.caseIds.map((id) => CASE_BY_ID[id]?.headline).filter(Boolean).slice(0, 2).join(' ');
      return {
        path,
        name: e.name,
        title: brand(`${e.name}: ${n} ${n === 1 ? 'case' : 'cases'} in the record`),
        description: clip(`${e.name}. ${e.role} ${first}`),
      };
    }
    case 'timeline':
      if (route.year) {
        const n = CASES.filter((c) => String(c.year) === route.year).length;
        return {
          path,
          name: route.year,
          title: brand(`${route.year}: ${n} cases that started that year`),
          description: `What happened in ${route.year}, from the record: ${n} cases that started that year, from raids and party switches to audits, verdicts and cover-ups. Every claim sourced.`,
        };
      }
      break;
    default:
      break;
  }
  const fixed = (FIXED as Record<string, () => Omit<PageMeta, 'path'>>)[route.name] || FIXED.home;
  return { path, ...fixed() };
}
