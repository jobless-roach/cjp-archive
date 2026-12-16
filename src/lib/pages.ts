import { atlas, CASE_BY_ID, CASES, casesInChapter, CHARTS, derivedCharts, ENTITY_BY_ID, washRows } from '../data/atlas';
import { CHAPTER_BY_ID, EVIDENCE_META } from '../data/meta';
import { CIRCUS } from '../data/circus';
import overpaid from '../data/overpaid.json';
import { pathOf, type Route } from './router';
import { TAGLINE } from './site';
import { CHAPTER_SEO, chartName } from './seo';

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

export const HOME_TITLE = `${SITE_NAME}: ${TAGLINE} Corruption, agencies and cover-ups under BJP rule, 2014–2026`;

type Fixed = Exclude<Route['name'], 'case' | 'chapter' | 'person'>;

const FIXED: Record<Fixed, () => { name: string; title: string; description: string }> = {
  home: () => ({
    name: SITE_NAME,
    title: HOME_TITLE,
    description: `${TAGLINE} Twelve years of court orders, CAG audits, Parliament answers and official data on corruption, agency misuse, cover-ups and TV propaganda under BJP governments, 2014 to 2026. ${nf(s.cases)} cases, ${nf(s.sources)} sources, every claim linked.`,
  }),
  'washing-machine': () => ({
    name: 'The washing machine',
    title: brand(`BJP washing machine: ${washRows().length} leaders who joined the BJP after corruption cases`),
    description: `The BJP washing machine, leader by leader: ${washRows().length} politicians accused of corruption, often by the BJP itself, who then joined the BJP or an ally. When they were accused, when they switched, and what happened to the ED, CBI or court case next. Every date sourced.`,
  }),
  money: () => ({
    name: 'The money heist: electoral bonds',
    title: brand('Electoral bonds data: party-wise totals and the companies that paid after raids'),
    description: "Electoral bonds, party-wise and company by company: how much the BJP and every other party cashed, the top buyers, and the firms that bought bonds while facing ED, CBI or tax action. Built on the bond data SBI published on the Supreme Court's orders in 2024.",
  }),
  overpaid: () => ({
    name: 'Mehenga Mart',
    title: brand(`Mehenga Mart: ${overpaid.length} overpriced government purchases, receipt by receipt`),
    description: `Mehenga Mart: ${overpaid.length} receipts where public money bought bins, lights, medicines, roads and jets far above a fair price. Each names what was paid, the benchmark, and where both numbers come from.`,
  }),
  numbers: () => ({
    name: 'Modi-fied: India in numbers',
    title: brand(`India since 2014 in numbers: ED convictions, bank write-offs, press freedom and ${CHARTS.length - 3} more charts`),
    description: `Modi-fied: what twelve years did to the numbers, in ${CHARTS.length} charts. Bank write-offs, CAG reports per year, ED convictions, press freedom and more, each from Parliament answers, audits, court filings or official data.`,
  }),
  tv: () => ({
    name: 'GODI media',
    title: brand('GODI media: what it means, the channels, and what TV said against the record'),
    description: `What godi media means, which channels turn up most in the record, and what prime-time TV said set against the court order, fact-check or official record that contradicts it. Plus the circus: ${CIRCUS.length} moments Indian TV aired when nobody checked.`,
  }),
  method: () => ({
    name: 'How we check',
    title: brand('How we check: evidence badges, sources and corrections'),
    description: 'How CJP Archive checks every claim: evidence badges from court record down to allegation, how cases ended, the rules we follow, the claims we checked and kept off the site, and how to report an error.',
  }),
  all: () => ({
    name: 'All cases',
    title: brand(`All ${nf(s.cases)} cases: corruption, scams and cover-ups under BJP rule, 2014–2026`),
    description: `All ${nf(s.cases)} cases in the archive, from the washing machine and electoral bonds to CAG audits, collapses, press freedom and cover-ups. Sort by evidence strength, date or money involved.`,
  }),
  data: () => ({
    name: 'Download the data',
    title: brand(`India corruption dataset: ${nf(s.cases)} cases and ${nf(s.sources)} sources, free CSV and JSON download`),
    description: `The CJP Archive dataset: ${nf(s.cases)} cases and ${nf(s.sources)} sources as JSON and CSV, with evidence labels, outcomes, dates, people and a link to every source document. Free to check, copy and reuse.`,
  }),
  timeline: () => ({
    name: 'Year by year',
    title: brand('Modi government timeline, 2014–2026: every case year by year'),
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
      const lead = CHAPTER_SEO[ch.id] || `${ch.title}: ${ch.kicker}`;
      return { path, name: ch.title, title: brand(`${lead} (${n} cases)`), description: clip(`${ch.title}. ${ch.line} ${n} case files, each with its sources, the official response and how it ended.`) };
    }
    case 'person': {
      const e = ENTITY_BY_ID[route.id];
      if (!e) break;
      const n = e.caseIds.length;
      const cs = e.caseIds.map((id) => CASE_BY_ID[id]).filter(Boolean);
      const first = cs.map((c) => c.headline).slice(0, 2).join(' ');
      const years = cs.map((c) => c.year).filter(Boolean).sort();
      const span = years.length > 1 && years[0] !== years[years.length - 1] ? `, ${years[0]}–${years[years.length - 1]}` : years.length ? `, ${years[0]}` : '';
      const lead = `${e.name} is named in ${n} sourced case ${n === 1 ? 'file' : 'files'}${span}.`;
      return {
        path,
        name: e.name,
        title: brand(`${e.name}: ${n} ${n === 1 ? 'case' : 'cases'} in the record`),
        description: clip(`${lead} ${e.role} ${first}`),
      };
    }
    case 'numbers':
      if (route.chart) {
        const c = [...CHARTS, ...derivedCharts()].find((x) => x.id === route.chart);
        if (!c) break;
        const name = chartName(c);
        const outlets = [...new Set(c.sources.map((x) => x.outlet).filter(Boolean))].slice(0, 3).join(', ');
        return { path, name, title: brand(name === c.title ? c.title : `${name}: ${c.title}`), description: clip(`${c.title} ${c.explain}${outlets ? ` Source: ${outlets}.` : ''}`, 300) };
      }
      break;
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
