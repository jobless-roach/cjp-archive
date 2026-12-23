import { CASE_BY_ID, CASES } from '../data/atlas';
import type { CaseFile, Entity } from '../types/atlas';

/** Dated events pulled out of the case files, for the pages about one person and one year. */
export type DatedEvent = CaseFile['timeline'][number] & { c: CaseFile };

/** Two cases often carry the same event (a verdict, an election); keep the first copy. */
function dedupe(list: DatedEvent[]): DatedEvent[] {
  const seen = new Set<string>();
  return list.filter((l) => {
    const k = `${l.date}|${l.text.slice(0, 40)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const flat = (cases: CaseFile[]) => cases.flatMap((c) => c.timeline.map((t) => ({ ...t, c }))).sort((a, b) => a.date.localeCompare(b.date));

/** Every dated event across the cases that name someone, oldest first. */
export const personEvents = (e: Entity) => dedupe(flat(e.caseIds.map((id) => CASE_BY_ID[id]).filter(Boolean)));

/** What an agency, a court, a party or Parliament did in one year. Speeches, denials and background events stay on the case pages. */
export const yearEvents = (year: string | number) =>
  dedupe(flat(CASES)).filter((t) => t.date.startsWith(`${year}-`) && !['event', 'statement', 'denial'].includes(t.kind));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function byMonth(list: DatedEvent[]): { month: string; events: DatedEvent[] }[] {
  const groups = new Map<string, DatedEvent[]>();
  for (const t of list) {
    const m = t.date.slice(5, 7);
    groups.set(m, [...(groups.get(m) || []), t]);
  }
  return [...groups.entries()].map(([m, events]) => ({ month: MONTHS[+m - 1], events }));
}

/**
 * Whether a person or organisation page says enough of its own to go in a search index: three or more cases,
 * or two cases whose events name them at least twice. The rest stay open to readers and links, but ask
 * search engines to skip them (they mostly repeat the case pages).
 */
export function worthIndexing(e: Entity): boolean {
  const n = e.caseIds.filter((id) => CASE_BY_ID[id]).length;
  if (n >= 3) return true;
  if (n < 2) return false;
  const last = e.name.replace(/\(.*?\)/g, '').trim().split(/\s+/).pop() || '';
  return last.length > 3 && personEvents(e).filter((t) => t.text.includes(last)).length >= 2;
}
