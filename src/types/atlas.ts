export type ChapterId =
  | 'washing-machine'
  | 'agency-raj'
  | 'bonds-money'
  | 'deals'
  | 'cronies'
  | 'public-loot'
  | 'collapse'
  | 'rigging-referee'
  | 'godi-media'
  | 'muzzled'
  | 'cover-up'
  | 'fled'
  | 'state-scams'
  | 'spy-deals'
  | 'protected'
  | 'policy-harm';

export type Evidence = 'court' | 'audit' | 'official-data' | 'investigation' | 'allegation';

export type Outcome =
  | 'buried'
  | 'rewarded'
  | 'pending'
  | 'struck-down'
  | 'convicted'
  | 'ignored'
  | 'punished-messenger'
  | 'partial-action'
  /** A court, regulator or independent inquiry examined the core claim and cleared the accused. */
  | 'cleared';

export type Kind =
  | 'probe'
  | 'raid'
  | 'arrest'
  | 'chargesheet'
  | 'switch'
  | 'donation'
  | 'contract'
  | 'relief'
  | 'verdict'
  | 'report'
  | 'denial'
  | 'cover-up'
  | 'law'
  | 'statement'
  | 'event';

export type SourceType =
  | 'court'
  | 'cag'
  | 'parliament'
  | 'govt'
  | 'investigation'
  | 'news'
  | 'factcheck'
  | 'international'
  | 'video';

export interface Source {
  id: string;
  title: string;
  outlet: string;
  date: string;
  url: string;
  type: SourceType;
  supports: string;
  checked: boolean;
  /** Small, regional or independent outlet that added facts but got little attention. */
  spotlight?: boolean;
  spotlightKind?: 'small-outlet' | 'regional-language' | 'independent-journalist' | 'youtube' | 'rti' | 'academic' | 'foreign-filing';
  /** Archived copy for pages that are dead, blocked or unreachable from India. */
  archiveUrl?: string;
}

export interface Media {
  type: 'image' | 'video' | 'document';
  url: string;
  caption: string;
  credit: string;
  sourcePage?: string;
  videoId?: string;
  thumb?: string;
}

export interface Claim {
  text: string;
  sources: string[];
}

export interface TimelineItem {
  date: string;
  kind: Kind;
  text: string;
  source?: string;
}

export interface CaseFile {
  id: string;
  agent: string;
  chapter: ChapterId;
  headline: string;
  dek: string;
  dateStart: string;
  dateEnd?: string;
  year: number | null;
  sortKey: string;
  where: string;
  money?: { crore: number; label: string };
  evidence: Evidence;
  outcome: Outcome;
  outcomeText: string;
  whatHappened: Claim[];
  officialLine?: Claim;
  mediaSpin?: { who: string; claim: string; reality: string; sources: string[] };
  verdict: string;
  timeline: TimelineItem[];
  people: string[];
  sources: Source[];
  media: Media[];
  tags: string[];
}

export interface Entity {
  id: string;
  name: string;
  type: 'person' | 'party' | 'company' | 'agency' | 'media' | 'institution' | 'scheme';
  party?: string;
  partyHistory?: { party: string; from: string; to?: string }[];
  role: string;
  photo?: string;
  photoCredit?: string;
  caseIds: string[];
}

export interface Link {
  from: string;
  to: string;
  why: string;
  kind: 'explicit' | 'connector' | 'shared';
  via?: string[];
  sourceUrl?: string;
}

export interface ThreadStep {
  text: string;
  date?: string;
  caseId?: string;
  entityId?: string;
  kind?: Kind;
  sourceUrl?: string;
}

export interface Thread {
  id: string;
  title: string;
  summary: string;
  steps: ThreadStep[];
}

export interface ChartSource {
  outlet: string;
  title: string;
  date?: string;
  url: string;
  type: SourceType;
}

export interface ChartRow {
  label: string;
  value?: number;
  before?: number;
  after?: number;
  highlight?: boolean;
  note?: string;
}

export interface Chart {
  id: string;
  chapter?: ChapterId;
  caseId?: string;
  kicker?: string;
  title: string;
  explain: string;
  type: 'bars' | 'pairs' | 'meter' | 'split' | 'line';
  unit?: string;
  invert?: boolean;
  beforeLabel?: string;
  afterLabel?: string;
  rows?: ChartRow[];
  parts?: ChartRow[];
  points?: { x: string | number; y: number; note?: string }[];
  total?: { label: string; value: number };
  part?: { label: string; value: number };
  sources: ChartSource[];
  derivedFrom?: { text: string; href: string };
  /** Vertical reference lines on a line chart, e.g. the year of a policy. */
  marks?: { x: string | number; label: string }[];
  /** Label for the y values, e.g. '% of GDP'. */
  yLabel?: string;
}

export interface Atlas {
  generatedAt: string;
  stats: {
    cases: number;
    sources: number;
    primarySources: number;
    people: number;
    videos: number;
    byChapter: Record<ChapterId, number>;
    byEvidence: Record<Evidence, number>;
    byOutcome: Record<Outcome, number>;
    byYear: Record<string, number>;
  };
  cases: CaseFile[];
  entities: Entity[];
  links: Link[];
  threads: Thread[];
  charts: Chart[];
  /** Claims checked and kept off the site as fact: "false" = the record contradicts them; "dropped" = could not be confirmed. */
  unverified: { claim: string; whatWasFound: string; sources?: string[]; agent: string; status?: 'false' | 'dropped' }[];
  crossLeads: { from: string; lead: string; agent: string }[];
}
