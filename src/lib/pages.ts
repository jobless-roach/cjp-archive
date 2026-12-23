import { atlas, CASE_BY_ID, CASES, casesInChapter, CHARTS, derivedCharts, ENTITY_BY_ID, washRows } from '../data/atlas';
import { CHAPTER_BY_ID, EVIDENCE_META } from '../data/meta';
import { CIRCUS } from '../data/circus';
import overpaid from '../data/overpaid.json';
import { href, pathOf, type Route } from './router';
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
  /** The <meta name="description">: at most DESC_MAX characters, so Google and Bing show it whole. */
  description: string;
  /** The longer summary: link previews, JSON-LD, llms.txt and the Markdown copy. */
  summary: string;
  /** Short name for breadcrumbs and link text. */
  name: string;
}

/** Bing flags titles over 70 characters; Google cuts them near 60. */
const TITLE_MAX = 70;
/** Bing flags descriptions over 160 characters; Google cuts them near 155. */
export const DESC_MAX = 158;

/** Adds the site name when it fits. Search engines show the site name on their own line anyway. */
const brand = (t: string) => (t.length + SITE_NAME.length + 3 <= TITLE_MAX ? `${t} | ${SITE_NAME}` : t);
const clip = (t: string, n = 300) => (t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
/** A description that fits DESC_MAX: whole sentences if they fill most of it, else cut at a word. */
export function shortDesc(t: string, n = DESC_MAX): string {
  if (t.length <= n) return t;
  const head = t.slice(0, n + 1);
  const end = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.endsWith('.') ? head.length - 1 : -1);
  if (end >= n * 0.6) return t.slice(0, end + 1);
  return clip(t, n);
}

/** Chapters that have a fuller page of their own. The chapter page names that page as its canonical address. */
const CHAPTER_SECTION: Record<string, string> = {
  'washing-machine': href.wash(),
  'bonds-money': href.money(),
  'godi-media': href.tv(),
};
/** The address search engines should index for a chapter: its section page if it has one. */
export const chapterPath = (id: string) => CHAPTER_SECTION[id] || href.chapter(id);

/** The one address a page should be indexed under. Views inside a page (a highlighted name, a slide) point at the page. */
export function canonicalPath(route: Route): string {
  switch (route.name) {
    case 'chapter':
      return chapterPath(route.id);
    case 'connections':
      return href.connections();
    case 'overpaid':
      return href.overpaid();
    case 'story':
      return href.story();
    default:
      return pathOf(route);
  }
}

export const HOME_TITLE = `BJP corruption scandal list: scams in India since 2014 | ${SITE_NAME}`;
/** What link previews (WhatsApp, X) show for the front page: the brand, not the search phrase. */
export const HOME_SHARE_TITLE = `${SITE_NAME}: ${TAGLINE} The record, 2014–2026`;

type Fixed = Exclude<Route['name'], 'case' | 'chapter' | 'person'>;

const FIXED: Record<Fixed, () => { name: string; title: string; description: string }> = {
  home: () => ({
    name: SITE_NAME,
    title: HOME_TITLE,
    description: `${TAGLINE} Twelve years of court orders, CAG audits, Parliament answers and official data on corruption, agency misuse, cover-ups and TV propaganda under BJP governments, 2014 to 2026. ${nf(s.cases)} cases, ${nf(s.sources)} sources, every claim linked.`,
  }),
  'washing-machine': () => ({
    name: 'The washing machine',
    title: brand(`BJP washing machine list: ${washRows().length} leaders who joined after corruption cases`),
    description: `The BJP washing machine, leader by leader: ${washRows().length} politicians accused of corruption, often by the BJP itself, who then joined the BJP or an ally. When they were accused, when they switched, and what happened to the ED, CBI or court case next. Every date sourced.`,
  }),
  money: () => ({
    name: 'The money heist: electoral bonds',
    title: brand('Electoral bonds list: party-wise totals, BJP share, top buyers'),
    description: "Electoral bonds, party-wise and company by company: how much the BJP and every other party cashed, the top buyers, and the firms that bought bonds while facing ED, CBI or tax action. Built on the bond data SBI published on the Supreme Court's orders in 2024.",
  }),
  overpaid: () => ({
    name: 'Mehenga Mart',
    title: brand(`Mehenga Mart: ${overpaid.length} overpriced government purchases`),
    description: `Mehenga Mart: ${overpaid.length} receipts where public money bought bins, lights, medicines, roads and jets far above a fair price. Each names what was paid, the benchmark, and where both numbers come from.`,
  }),
  numbers: () => ({
    name: 'Modi-fied: India in numbers',
    title: brand(`India since 2014 in ${CHARTS.length} charts: ED, bank write-offs, press freedom`),
    description: `Modi-fied: what twelve years did to the numbers, in ${CHARTS.length} charts. Bank write-offs, CAG reports per year, ED convictions, press freedom and more, each from Parliament answers, audits, court filings or official data.`,
  }),
  tv: () => ({
    name: 'GODI media',
    title: brand('Godi media meaning, channels list and what TV said vs the record'),
    description: `What godi media means, which channels turn up most in the record, and what prime-time TV said set against the court order, fact-check or official record that contradicts it. Plus the circus: ${CIRCUS.length} moments Indian TV aired when nobody checked.`,
  }),
  method: () => ({
    name: 'How we check',
    title: brand('How we check: evidence badges, sources and corrections'),
    description: 'How CJP Archive checks every claim: evidence badges from court record down to allegation, how cases ended, the rules we follow, the claims we checked and kept off the site, and how to report an error.',
  }),
  about: () => ({
    name: 'About',
    title: brand('About CJP Archive: who runs it, how it is funded, corrections'),
    description: 'What CJP Archive is, why the people who run it stay anonymous, how a case gets in, how to report a mistake, and how to cite or reuse it.',
  }),
  all: () => ({
    name: 'All cases',
    title: brand(`List of scams in India since 2014: all ${nf(s.cases)} sourced cases`),
    description: `All ${nf(s.cases)} cases in the archive, from the washing machine and electoral bonds to CAG audits, collapses, press freedom and cover-ups. Sort by evidence strength, date or money involved.`,
  }),
  data: () => ({
    name: 'Download the data',
    title: brand(`India corruption dataset: ${nf(s.cases)} cases, free CSV and JSON`),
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
  const m = rawMeta(route);
  return { ...m, summary: m.description, description: shortDesc(m.description) };
}

function rawMeta(route: Route): Omit<PageMeta, 'summary'> {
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
      const withCount = `${lead} (${n} cases)`;
      return { path, name: ch.title, title: brand(withCount.length <= TITLE_MAX ? withCount : lead), description: clip(`${ch.title}. ${ch.line} ${n} case files, each with its sources, the official response and how it ended.`) };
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
        // The chart's plain name, plus its finding only when the two fit in a search result's title.
        const full = name === c.title ? c.title : `${name}: ${c.title}`;
        return { path, name, title: brand(full.length <= TITLE_MAX ? full : name), description: clip(`${c.title} ${c.explain}${outlets ? ` Source: ${outlets}.` : ''}`, 300) };
      }
      break;
    case 'timeline':
      if (route.year) {
        const n = CASES.filter((c) => String(c.year) === route.year).length;
        return {
          path,
          name: route.year,
          title: brand(`India in ${route.year}: raids, arrests, verdicts and scams, month by month`),
          description: `${route.year} month by month, from the record: raids, arrests, verdicts, party switches, donations and audits, plus the ${n} cases that started that year. Every claim sourced.`,
        };
      }
      break;
    default:
      break;
  }
  const fixed = (FIXED as Record<string, () => Omit<PageMeta, 'path' | 'summary'>>)[route.name] || FIXED.home;
  return { path, ...fixed() };
}
