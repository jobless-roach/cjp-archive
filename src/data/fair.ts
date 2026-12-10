import { CHARTS } from './atlas';
// Tests built from the research files live in fairExtra.ts.
import { ED_EXTRA, FAIR_EXTRA } from './fairExtra';
import type { Chart, ChartSource } from '../types/atlas';

/**
 * The fair test: things that got worse after 2014, each set against the best innocent
 * explanation and a fairer (usually proportional) measure.
 * Every value here is copied from a source listed with it. Nothing is estimated.
 */
export type Verdict = 'worse' | 'partly' | 'explained';

export interface FairTest {
  id: string;
  area: string;
  question: string;
  /** One-line finding for the story and the scorecard. */
  headline?: string;
  then: { value: string; label: string };
  now: { value: string; label: string };
  /** The best case that the change is normal or harmless. */
  defence: string;
  defenceSource?: ChartSource;
  /** What the fairer measure checks, in one sentence. */
  test: string;
  charts: Chart[];
  verdict: Verdict;
  verdictText: string;
  /** What did improve, stated plainly. */
  credit?: string;
  sources: ChartSource[];
  caseId?: string;
}

const chart = (id: string) => CHARTS.find((c) => c.id === id);
const nf = (n: number) => n.toLocaleString('en-IN');

export const VERDICT_LABEL: Record<Verdict, string> = {
  worse: 'Worse, even after the fair test',
  partly: 'Partly explained',
  explained: 'Explained by the innocent reason',
};

function edRaids(): FairTest | null {
  const raids = chart('ed-raids-upa-vs-modi');
  const pmla = chart('pmla-cases-vs-convictions');
  const r = raids?.rows?.[0];
  if (!r?.before || !r.after || !pmla?.total || !pmla.part) return null;
  return {
    id: 'ed-raids',
    area: 'Enforcement Directorate',
    question: 'Did more raids catch more criminals?',
    then: { value: nf(r.before), label: 'ED searches, 2004 to 2014' },
    now: { value: nf(r.after), label: 'ED searches, 2014 to 2024' },
    headline: `${nf(r.after)} raids in ten years, against ${nf(r.before)} the decade before. Convictions stayed under 2% of cases.`,
    defence: ED_EXTRA.defence,
    defenceSource: ED_EXTRA.defenceSource,
    test: ED_EXTRA.test,
    charts: [ED_EXTRA.merits, pmla],
    verdict: 'worse',
    verdictText: ED_EXTRA.verdictText,
    sources: [...(raids?.sources || []), ...pmla.sources, ...ED_EXTRA.sources],
    caseId: raids?.caseId,
  };
}

const ORDER = ['cash', 'ed-raids', 'ed-targets', 'bonds', 'writeoffs', 'press', 'cag-reports', 'covid'];

export const FAIR_TESTS: FairTest[] = [edRaids(), ...FAIR_EXTRA]
  .filter((t): t is FairTest => !!t)
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
