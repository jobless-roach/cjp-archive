// Network data and a deterministic force layout for "The web": cases + the people and firms that recur across them.
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from 'd3-force';
import { atlas, CASES, ENTITY_BY_ID, washRows } from '../data/atlas';
import { CHAPTERS } from '../data/meta';
import type { CaseFile, ChapterId, Entity, Outcome } from '../types/atlas';

/** How a case ended, in three plain groups. Colour: red / hollow / blue (validated pair, open = outline). */
export type Ending = 'away' | 'open' | 'cleared' | 'held';
export const ENDING: Record<Outcome, Ending> = {
  buried: 'away',
  rewarded: 'away',
  ignored: 'away',
  'punished-messenger': 'away',
  pending: 'open',
  'partial-action': 'open',
  convicted: 'held',
  'struck-down': 'held',
  cleared: 'cleared',
};
export const ENDING_META: Record<Ending, { label: string; long: string }> = {
  away: { label: 'Got away', long: 'Buried, ignored, rewarded, or the messenger was punished' },
  open: { label: 'Still open', long: 'Pending, or only partial action so far' },
  cleared: { label: 'Cleared', long: 'A court, regulator or independent inquiry examined it and cleared the accused' },
  held: { label: 'Held to account', long: 'Conviction, or a court struck the decision down' },
};

/** Party side for a person: BJP, joined the BJP or an ally after a case, or anyone else. */
export type Side = 'bjp' | 'switched' | 'other' | 'org' | 'agency';
let SWITCHERS: Set<string> | null = null;
export function switchers(): Set<string> {
  if (!SWITCHERS) {
    SWITCHERS = new Set(washRows().map((r) => r.person.id));
    for (const e of Object.values(ENTITY_BY_ID)) {
      const h = e.partyHistory || [];
      if (h.length >= 2 && h[h.length - 1].party === 'party-bjp' && h.slice(0, -1).some((p) => p.party !== 'party-bjp')) SWITCHERS.add(e.id);
    }
  }
  return SWITCHERS;
}
export function sideOf(e: Entity): Side {
  if (e.type === 'agency') return 'agency';
  if (e.type !== 'person') return 'org';
  if (switchers().has(e.id)) return 'switched';
  if (e.party === 'party-bjp') return 'bjp';
  return 'other';
}
export const SIDE_META: Record<Side, string> = {
  bjp: 'BJP',
  switched: 'Joined BJP or an ally',
  other: 'Other party or none',
  org: 'Company, channel or body',
  agency: 'Agency or regulator (ED, CBI, tax, CAG)',
};

/** Short label for an agency node: the abbreviation in brackets, else initials. */
export const agencyShort = (name: string) => (name.match(/(([A-Z][A-Za-z]{1,6}))/) || [])[1] || name.split(/s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('').slice(0, 4);

/** Smaller Commons thumbnails for dense graphics. */
export const thumb = (url?: string, w = 120) => (url ? url.replace(/([?&])width=\d+/, `$1width=${w}`) : undefined);

export interface GNode extends SimulationNodeDatum {
  id: string;
  kind: 'case' | 'entity';
  r: number;
  chapter?: ChapterId;
  c?: CaseFile;
  e?: Entity;
  side?: Side;
  ending?: Ending;
  degree: number;
}
export interface GLink extends SimulationLinkDatum<GNode> {
  source: GNode | string;
  target: GNode | string;
}
export interface CaseTie { s: GNode; t: GNode; why: string; kind: string; sourceUrl?: string }
export interface Web {
  nodes: GNode[];
  links: { s: GNode; t: GNode; soft?: boolean }[];
  /** Documented case-to-case connections (explicit or found by the connection agents). */
  caseLinks: CaseTie[];
  /** Cases with no person, firm or connection on record: a faint line to their chapter label. */
  ties: { s: GNode; x: number; y: number }[];
  anchors: { id: ChapterId; title: string; x: number; y: number; n: number }[];
  byId: Map<string, GNode>;
  neighbours: Map<string, Set<string>>;
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

const ENTITY_TYPES = new Set(['person', 'company', 'media']);
// Agencies and regulators appear as hubs when they recur; their spokes are drawn faint.
const AGENCY_MIN = 3;

let CACHE: Web | null = null;

/** Build once: every case, plus every person/firm/channel in 2+ cases. Chapters are placed on an ellipse; cases are pulled to their chapter. */
export function buildWeb(): Web {
  if (CACHE) return CACHE;
  const W = 1700;
  const H = 1100;
  const chapters = CHAPTERS.filter((ch) => CASES.some((c) => c.chapter === ch.id));
  const anchors = chapters.map((ch, i) => {
    const a = (i / chapters.length) * Math.PI * 2 - Math.PI / 2;
    return { id: ch.id, title: ch.title, x: Math.cos(a) * W * 0.4, y: Math.sin(a) * H * 0.4, n: CASES.filter((c) => c.chapter === ch.id).length };
  });
  const anchorOf = Object.fromEntries(anchors.map((a) => [a.id, a]));

  const nodes: GNode[] = [];
  const byId = new Map<string, GNode>();
  for (const c of CASES) {
    const a = anchorOf[c.chapter];
    const n: GNode = { id: c.id, kind: 'case', r: 5, chapter: c.chapter, c, ending: ENDING[c.outcome], degree: 0, x: a.x + ((nodes.length * 37) % 60) - 30, y: a.y + ((nodes.length * 53) % 60) - 30 };
    nodes.push(n);
    byId.set(n.id, n);
  }
  const entityCases = new Map<string, string[]>();
  for (const c of CASES) for (const p of c.people) {
    if (!entityCases.has(p)) entityCases.set(p, []);
    entityCases.get(p)!.push(c.id);
  }
  for (const [id, ids] of entityCases) {
    const e = ENTITY_BY_ID[id];
    if (!e || !(ENTITY_TYPES.has(e.type) ? ids.length >= 2 : e.type === 'agency' && ids.length >= AGENCY_MIN)) continue;
    // Start at the centroid of the entity's cases.
    const cs = ids.map((x) => byId.get(x)!).filter(Boolean);
    const cx = cs.reduce((s, n) => s + (n.x || 0), 0) / cs.length;
    const cy = cs.reduce((s, n) => s + (n.y || 0), 0) / cs.length;
    const n: GNode = { id, kind: 'entity', r: e.type === 'agency' ? 9 + Math.sqrt(ids.length) * 1.6 : 7 + Math.sqrt(ids.length) * 3.2, e, side: sideOf(e), degree: ids.length, x: cx, y: cy };
    nodes.push(n);
    byId.set(id, n);
  }
  const links: { s: GNode; t: GNode; soft?: boolean }[] = [];
  const simLinks: GLink[] = [];
  const neighbours = new Map<string, Set<string>>();
  const nb = (a: string, b: string) => {
    if (!neighbours.has(a)) neighbours.set(a, new Set());
    neighbours.get(a)!.add(b);
  };
  for (const n of nodes) if (n.kind === 'entity') for (const cid of entityCases.get(n.id) || []) {
    const c = byId.get(cid);
    if (!c) continue;
    const soft = n.side === 'agency';
    links.push({ s: n, t: c, soft });
    if (!soft) simLinks.push({ source: n.id, target: c.id });
    nb(n.id, c.id);
    nb(c.id, n.id);
    c.degree++;
  }
  // Documented case-to-case connections.
  const caseLinks: CaseTie[] = [];
  for (const l of atlas.links) {
    if (l.kind === 'shared') continue;
    const s = byId.get(l.from), t = byId.get(l.to);
    if (!s || !t || s.kind !== 'case' || t.kind !== 'case') continue;
    caseLinks.push({ s, t, why: l.why, kind: l.kind, sourceUrl: l.sourceUrl });
    nb(s.id, t.id);
    nb(t.id, s.id);
    s.degree++;
    t.degree++;
  }

  // Cases hold tight to their chapter; people float between the chapters they appear in.
  const sim = forceSimulation<GNode>(nodes)
    .force('link', forceLink<GNode, GLink>(simLinks).id((d) => d.id).distance((l) => 30 + (l.source as GNode).r).strength((l) => 0.22 / Math.sqrt((l.source as GNode).degree)))
    .force('charge', forceManyBody<GNode>().strength((d) => (d.kind === 'entity' ? -40 - d.degree * 3 : -10)).distanceMax(260))
    .force('x', forceX<GNode>((d) => (d.kind === 'case' ? anchorOf[d.chapter!].x : 0)).strength((d) => (d.kind === 'case' ? 0.42 : d.side === 'agency' ? 0.03 : 0.01)))
    .force('y', forceY<GNode>((d) => (d.kind === 'case' ? anchorOf[d.chapter!].y : 0)).strength((d) => (d.kind === 'case' ? 0.42 : d.side === 'agency' ? 0.03 : 0.01)))
    .force('collide', forceCollide<GNode>((d) => d.r + (d.kind === 'entity' ? 5 : 2)).iterations(3))
    .stop();
  for (let i = 0; i < 480; i++) sim.tick();

  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of nodes) {
    x0 = Math.min(x0, n.x! - n.r); y0 = Math.min(y0, n.y! - n.r);
    x1 = Math.max(x1, n.x! + n.r); y1 = Math.max(y1, n.y! + n.r);
  }
  // Chapter labels sit just outside their cluster, on the side away from the centre, so they never cover the hubs.
  for (const a of anchors) {
    const cs = nodes.filter((n) => n.chapter === a.id);
    const cx = cs.reduce((s, n) => s + n.x!, 0) / cs.length;
    const cy = cs.reduce((s, n) => s + n.y!, 0) / cs.length;
    const len = Math.hypot(cx, cy) || 1;
    const dx = cx / len, dy = cy / len;
    const reach = Math.max(...cs.map((n) => (n.x! - cx) * dx + (n.y! - cy) * dy));
    // ~34 units clears the cluster's outermost mark; +11 puts the text's middle (not its baseline) on that point.
    a.x = cx + dx * (reach + 34);
    a.y = cy + dy * (reach + 34) + 11;
    // Room for the label text: it runs left of x when end-anchored (left side), right of x when start-anchored.
    // Titles are at most 30 units tall (see .anchor in viz.css); Anton caps run about 0.56em wide each.
    const textW = a.title.length * 17;
    if (a.x < -260) x0 = Math.min(x0, a.x - textW);
    else if (a.x > 260) x1 = Math.max(x1, a.x + textW);
    else { x0 = Math.min(x0, a.x - textW / 2); x1 = Math.max(x1, a.x + textW / 2); }
    y0 = Math.min(y0, a.y - 34); y1 = Math.max(y1, a.y + 14);
  }
  // Any case still without a line gets a faint tie to its chapter label, so no mark floats alone.
  const ties = nodes.filter((n) => n.kind === 'case' && !(neighbours.get(n.id)?.size)).map((n) => ({ s: n, x: anchorOf[n.chapter!].x, y: anchorOf[n.chapter!].y - 8 }));
  CACHE = { nodes, links, caseLinks, ties, anchors, byId, neighbours, bounds: { x0: x0 - 20, y0: y0 - 20, x1: x1 + 20, y1: y1 + 30 } };
  return CACHE;
}

/** Days and a plain label between two ISO-ish dates. */
export function yearsSpan(dates: string[]): [number, number] {
  const ys = dates.map((d) => +d.slice(0, 4)).filter((y) => y > 1900);
  return [Math.min(...ys), Math.max(...ys)];
}
