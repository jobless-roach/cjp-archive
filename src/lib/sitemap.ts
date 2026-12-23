import { CASES, casesInChapter, CHARTS } from '../data/atlas';
import { CHAPTER_BY_ID } from '../data/meta';
import type { ChapterId } from '../types/atlas';
import { href, type Route } from './router';

/**
 * The whole site as a metro map. Every page and chapter is a station; themes are lines.
 * Header, Index overlay, "next station" strip and keyboard jumps all read from here.
 */

export type LineId = 'record' | 'agency' | 'money' | 'media' | 'hidden' | 'years';

export interface Line {
  id: LineId;
  name: string;
  color: string;
  /** Text colour that reads on top of the line colour. */
  on: string;
  blurb: string;
}

export const LINES: Line[] = [
  { id: 'record', name: 'Main line', color: '#14110f', on: '#fff', blurb: 'The big pages, end to end.' },
  { id: 'agency', name: 'Agency line', color: '#2266b0', on: '#fff', blurb: 'Raids, switches, deals and the referees.' },
  { id: 'money', name: 'Money line', color: '#e8a317', on: '#14110f', blurb: 'Bonds, cronies, frauds and the auditor.' },
  { id: 'media', name: 'Media line', color: '#7b3fa0', on: '#fff', blurb: 'TV, the circus, and the reporters jailed.' },
  { id: 'hidden', name: 'Cover-up line', color: '#1e7a55', on: '#fff', blurb: 'What was hidden, what fell down, what hurt.' },
  { id: 'years', name: 'Year line', color: '#d7261e', on: '#fff', blurb: '2014 to 2026, one stop a year.' },
];
export const LINE_BY_ID = Object.fromEntries(LINES.map((l) => [l.id, l])) as Record<LineId, Line>;

export interface Station {
  id: string;
  label: string;
  /** Short name for the map. */
  short?: string;
  to: string;
  lines: LineId[];
  blurb: string;
  /** Keyboard jump: press g then this key. */
  key?: string;
  count?: number;
  countLabel?: string;
  x: number;
  y: number;
  /** Which side the map label sits on. */
  side: 'b' | 't' | 'l' | 'r';
  kind: 'page' | 'chapter' | 'year' | 'anchor';
}

const chapterCount = (id: ChapterId) => casesInChapter(id).length;

const TRUNK_Y = 250;
const tx = (i: number) => 60 + i * 96;

function chapterStation(id: ChapterId, line: LineId, x: number, y: number, side: Station['side'], short?: string): Station {
  const ch = CHAPTER_BY_ID[id];
  return {
    id: `ch-${id}`,
    label: ch?.title || id,
    short,
    to: href.chapter(id),
    lines: [line],
    blurb: ch?.line || '',
    count: chapterCount(id),
    countLabel: 'cases',
    x,
    y,
    side,
    kind: 'chapter',
  };
}

const years = Array.from({ length: 13 }, (_, i) => 2014 + i);

export const STATIONS: Station[] = [
  // Main line, left to right
  { id: 'home', label: 'Front page', short: 'Front page', to: href.home(), lines: ['record'], blurb: 'The promise, the score, and where to start.', key: 'h', x: tx(0), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'story', label: 'Watch the story', short: 'The story', to: href.story(), lines: ['record'], blurb: 'Eight short parts. Every number linked to its source.', key: 's', x: tx(1), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'worse', label: 'What got worse', short: 'Got worse', to: href.worse(), lines: ['record'], blurb: 'Each worsening, the best excuse, and whether it holds.', key: 'x', x: tx(2), y: TRUNK_Y, side: 't', kind: 'page' },
  { id: 'wash', label: 'Washing machine', short: 'Washing machine', to: href.wash(), lines: ['record', 'agency'], blurb: 'Accused, joined the BJP, case went quiet.', key: 'w', count: chapterCount('washing-machine'), countLabel: 'cases', x: tx(3), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'money', label: 'Money heist', short: 'Money heist', to: href.money(), lines: ['record', 'money'], blurb: 'Raided, then donated. The bond files, company by company.', key: 'm', count: chapterCount('bonds-money'), countLabel: 'cases', x: tx(4), y: TRUNK_Y, side: 't', kind: 'page' },
  { id: 'tv', label: 'GODI media', short: 'GODI media', to: href.tv(), lines: ['record', 'media'], blurb: 'What TV said against what the record shows. Plus the circus.', key: 'g', count: chapterCount('godi-media'), countLabel: 'cases', x: tx(5), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'numbers', label: 'Modi-fied: India in numbers', short: 'Modi-fied', to: href.numbers(), lines: ['record', 'hidden'], blurb: 'Every chart in one place, CAG reports year by year included.', key: 'n', count: CHARTS.length, countLabel: 'charts', x: tx(6), y: TRUNK_Y, side: 't', kind: 'page' },
  { id: 'timeline', label: 'Year by year', short: 'Timeline', to: href.timeline(), lines: ['record', 'years'], blurb: 'Every case on the calendar, 2014 to 2026.', key: 't', x: tx(7), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'connections', label: 'Connections', short: 'Connections', to: href.connections(), lines: ['record'], blurb: 'Who links to whom: the map, the chains, one person\'s circle.', key: 'c', x: tx(8), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'all', label: 'All cases', short: 'All cases', to: href.all(), lines: ['record'], blurb: 'Every file, sortable by evidence, date or money.', key: 'a', count: CASES.length, countLabel: 'cases', x: tx(9), y: TRUNK_Y, side: 'b', kind: 'page' },
  { id: 'method', label: 'How we check', short: 'Method', to: href.method(), lines: ['record'], blurb: 'Evidence badges, endings, and how to report an error.', key: 'k', x: tx(10), y: TRUNK_Y, side: 'b', kind: 'page' },

  // Agency line: up from the washing machine
  chapterStation('agency-raj', 'agency', tx(3), 195, 'l', 'Agencies on a leash'),
  chapterStation('deals', 'agency', tx(3), 150, 'l', 'The deals'),
  chapterStation('protected', 'agency', tx(3), 105, 'l', 'Protected'),
  chapterStation('rigging-referee', 'agency', tx(3), 60, 'l', 'Rigging the referee'),

  // Money line: down from the money heist
  { id: 'overpaid', label: 'Mehenga Mart', short: 'Mehenga Mart', to: href.overpaid(), lines: ['money'], blurb: 'Paid too much: bins, lights, roads and jets bought far above a fair price.', key: 'o', x: tx(4), y: 305, side: 'l', kind: 'page' },
  chapterStation('cronies', 'money', tx(4), 345, 'l', 'Friends of the govt'),
  chapterStation('public-loot', 'money', tx(4), 385, 'l', 'What the auditor found'),
  chapterStation('fled', 'money', tx(4), 425, 'l', 'Flew away'),
  chapterStation('state-scams', 'money', tx(4), 465, 'l', 'In BJP-run states'),

  // Media line: up from GODI media
  { id: 'circus', label: 'The circus', short: 'The circus', to: `${href.tv()}?at=circus`, lines: ['media'], blurb: 'Avatars, fake victories, mango interviews. What prime time aired.', key: 'p', x: tx(5), y: 195, side: 'r', kind: 'anchor' },
  chapterStation('godi-media', 'media', tx(5), 150, 'r', 'TV lies, case files'),
  chapterStation('muzzled', 'media', tx(5), 105, 'r', 'Muzzled'),
  chapterStation('spy-deals', 'media', tx(5), 60, 'r', 'Spyware and secret deals'),

  // Cover-up line: down from numbers
  { id: 'cag', label: 'CAG reports, year by year', short: 'CAG year by year', to: `${href.numbers()}?at=cag`, lines: ['hidden'], blurb: 'How many audit reports reached Parliament each year.', x: tx(6), y: 305, side: 'r', kind: 'anchor' },
  chapterStation('cover-up', 'hidden', tx(6), 350, 'r', 'What they hid'),
  chapterStation('collapse', 'hidden', tx(6), 395, 'r', 'Built to fall'),
  chapterStation('policy-harm', 'hidden', tx(6), 440, 'r', 'Decisions that hurt'),

  // Year line: a diagonal spur up and right from the timeline
  ...years.map((y, i): Station => ({
    id: `y${y}`,
    label: String(y),
    to: href.timeline(y),
    lines: ['years'],
    blurb: `Cases that started in ${y}.`,
    count: CASES.filter((c) => c.year === y).length,
    countLabel: 'cases',
    x: tx(7) + 36 + i * 22,
    y: TRUNK_Y - 50 - i * 14.5,
    side: 't',
    kind: 'year',
  })),
];

export const STATION_BY_ID = Object.fromEntries(STATIONS.map((s) => [s.id, s])) as Record<string, Station>;

/** Ordered stops per line, used for the map paths and for "next station". */
export const LINE_STOPS: Record<LineId, string[]> = {
  record: ['home', 'story', 'worse', 'wash', 'money', 'tv', 'numbers', 'timeline', 'connections', 'all', 'method'],
  agency: ['wash', 'ch-agency-raj', 'ch-deals', 'ch-protected', 'ch-rigging-referee'],
  money: ['money', 'overpaid', 'ch-cronies', 'ch-public-loot', 'ch-fled', 'ch-state-scams'].filter((id) => id !== 'ch-bonds-money-hidden'),
  media: ['tv', 'circus', 'ch-godi-media', 'ch-muzzled', 'ch-spy-deals'],
  hidden: ['numbers', 'cag', 'ch-cover-up', 'ch-collapse', 'ch-policy-harm'],
  years: ['timeline', ...years.map((y) => `y${y}`)],
};

/** Chapters with no station of their own on the map (their feature page stands in). */
const CHAPTER_HOME: Partial<Record<ChapterId, string>> = {
  'washing-machine': 'wash',
  'bonds-money': 'money',
};

/** Which station a route belongs to. Case pages resolve to their chapter. */
export function stationFor(route: Route, chapterOfCase?: (id: string) => ChapterId | undefined): Station | undefined {
  switch (route.name) {
    case 'home':
      return STATION_BY_ID.home;
    case 'story':
      return STATION_BY_ID.story;
    case 'worse':
      return STATION_BY_ID.worse;
    case 'washing-machine':
      return STATION_BY_ID.wash;
    case 'money':
      return STATION_BY_ID.money;
    case 'tv':
      return STATION_BY_ID.tv;
    case 'numbers':
      return STATION_BY_ID.numbers;
    case 'overpaid':
      return STATION_BY_ID.overpaid;
    case 'timeline':
      return route.year ? STATION_BY_ID[`y${route.year}`] || STATION_BY_ID.timeline : STATION_BY_ID.timeline;
    case 'connections':
    case 'person':
      return STATION_BY_ID.connections;
    case 'all':
      return STATION_BY_ID.all;
    case 'method':
    case 'about':
      return STATION_BY_ID.method;
    case 'chapter': {
      const id = route.id as ChapterId;
      return STATION_BY_ID[CHAPTER_HOME[id] || `ch-${id}`];
    }
    case 'case': {
      const ch = chapterOfCase?.(route.id);
      if (!ch) return STATION_BY_ID.all;
      return STATION_BY_ID[CHAPTER_HOME[ch] || `ch-${ch}`];
    }
  }
  return undefined;
}

/** The line a station is "on" for the purpose of next/previous: its branch if it has one, else the main line. */
export function primaryLine(s: Station): LineId {
  return s.lines.find((l) => l !== 'record') && s.kind !== 'page' ? s.lines.find((l) => l !== 'record')! : s.lines[0];
}

export function neighbours(s: Station, line: LineId = primaryLine(s)): { prev?: Station; next?: Station; line: Line } {
  const stops = LINE_STOPS[line];
  const i = stops.indexOf(s.id);
  return {
    prev: i > 0 ? STATION_BY_ID[stops[i - 1]] : undefined,
    next: i >= 0 && i < stops.length - 1 ? STATION_BY_ID[stops[i + 1]] : undefined,
    line: LINE_BY_ID[line],
  };
}

/** Lines you can change to at this station, other than the one you are on. */
export function interchanges(s: Station, line: LineId): Line[] {
  return s.lines.filter((l) => l !== line).map((l) => LINE_BY_ID[l]);
}
