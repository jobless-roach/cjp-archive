import * as THREE from 'three';
import { CASES, CHARTS } from '../data/atlas';
import { CHAPTER_BY_ID, EVIDENCE_META, OUTCOME_META } from '../data/meta';
import { href } from '../lib/router';
import type { CaseFile, Chart, Evidence, Outcome } from '../types/atlas';
import type { Formation } from './engine';

/** A label pinned to a point in the 3D scene. */
export interface Tag {
  pos: [number, number, number];
  big: string;
  small?: string;
  tone?: 'red' | 'green' | 'paper' | 'grey' | 'blue';
  align?: 'top' | 'base';
}

export interface Scene3D {
  f: Formation;
  tags: Tag[];
}

export interface ViewOpts {
  wide: boolean;
}

const N = CASES.length;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PAL = {
  paper: '#efe6d2',
  red: '#ff2a1a',
  green: '#28b07a',
  blue: '#4f8bd6',
  grey: '#776f63',
  gold: '#f2c230',
};

function rgb(hex: string, k = 1): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r * k, c.g * k, c.b * k];
}

function alloc(n: number) {
  return { pos: new Float32Array(n * 3), scale: new Float32Array(n * 3), color: new Float32Array(n * 3), delay: new Float32Array(n) };
}

function put(a: Float32Array, i: number, v: [number, number, number] | number[]) {
  a[i * 3] = v[0];
  a[i * 3 + 1] = v[1];
  a[i * 3 + 2] = v[2];
}

/** Camera that leaves room for text on the left (wide screens) or below (portrait). */
function view(pos: [number, number, number], target: [number, number, number], o: ViewOpts, shift?: number): Formation['camera'] {
  const d = Math.hypot(pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]);
  // On wide screens the copy takes the left ~45%; slide the camera so the scene sits in the right half.
  const shiftX = shift ?? d * 0.29;
  if (o.wide) return { pos: [pos[0] - shiftX, pos[1], pos[2]], target: [target[0] - shiftX, target[1], target[2]] };
  const k = 1.18;
  const drop = d * 0.27;
  return {
    pos: [target[0] + (pos[0] - target[0]) * k, target[1] + (pos[1] - target[1]) * k - drop, target[2] + (pos[2] - target[2]) * k],
    target: [target[0], target[1] - drop, target[2]],
  };
}

const EV_COLOR: Record<Evidence, [number, number, number]> = {
  court: rgb(PAL.green, 1.25),
  audit: rgb(PAL.blue, 1.2),
  'official-data': rgb(PAL.blue, 0.9),
  investigation: rgb(PAL.paper, 0.72),
  allegation: rgb(PAL.grey, 0.7),
};

export const NO_ACCOUNT: Outcome[] = ['buried', 'ignored', 'rewarded', 'punished-messenger'];

/** Stack members of each group into towers with a w x d footprint. Returns the top of each tower. */
function towers(
  groups: number[][],
  o: { gap: number; w: number; d: number; cell: number; h: number; size: [number, number, number]; z?: number },
  out: ReturnType<typeof alloc>,
  colorOf: (i: number) => [number, number, number],
) {
  const tops: [number, number, number][] = [];
  const x0 = -((groups.length - 1) * o.gap) / 2;
  const maxLayers = Math.max(1, ...groups.map((g) => Math.ceil(g.length / (o.w * o.d))));
  groups.forEach((g, gi) => {
    const cx = x0 + gi * o.gap;
    g.forEach((idx, k) => {
      const layer = Math.floor(k / (o.w * o.d));
      const r = k % (o.w * o.d);
      const x = cx + ((r % o.w) - (o.w - 1) / 2) * o.cell;
      const z = (o.z || 0) + (Math.floor(r / o.w) - (o.d - 1) / 2) * o.cell;
      put(out.pos, idx, [x, layer * o.h + o.h / 2, z]);
      put(out.scale, idx, o.size);
      put(out.color, idx, colorOf(idx));
      out.delay[idx] = Math.min(1, (layer / maxLayers) * 0.8 + gi * 0.03 + Math.random() * 0.08);
    });
    tops.push([cx, Math.ceil(g.length / (o.w * o.d)) * o.h + 0.9, o.z || 0]);
  });
  return tops;
}

const nf = (n: number) => n.toLocaleString('en-IN');

/* ------------------------------------------------------------------ */
/* Case-file formations: block i is always CASES[i].                   */
/* ------------------------------------------------------------------ */

export function swirl(o: ViewOpts): Scene3D {
  const a = alloc(N);
  const R = rng(7);
  for (let i = 0; i < N; i++) {
    const ang = i * 2.39996;
    const r = 2.5 + Math.sqrt(i / N) * 21;
    put(a.pos, i, [Math.cos(ang) * r, 5 + (R() - 0.5) * 5 + Math.sin(ang * 2) * 1.2, Math.sin(ang) * r]);
    put(a.scale, i, [0.95, 1.3, 0.07]);
    const ev = CASES[i].evidence;
    put(a.color, i, ev === 'court' ? rgb(PAL.green, 1.6) : EV_COLOR[ev]);
    a.delay[i] = r / 24;
  }
  return {
    f: { key: 'swirl', count: N, ...a, camera: view([0, 15, 44], [0, 3, 0], o, 0), spin: 0.07, float: 0.35, duration: 3.4 },
    tags: [],
  };
}

export function wall(o: ViewOpts): Scene3D {
  const a = alloc(N);
  const cols = 24;
  const rows = Math.ceil(N / cols);
  for (let i = 0; i < N; i++) {
    const cx = i % cols;
    const cy = Math.floor(i / cols);
    put(a.pos, i, [(cx - (cols - 1) / 2) * 1.12, (rows - 1 - cy) * 1.52 + 1, 0]);
    put(a.scale, i, [0.96, 1.34, 0.06]);
    put(a.color, i, rgb(PAL.paper, 0.86));
    a.delay[i] = (cx / cols) * 0.7 + Math.random() * 0.3;
  }
  return {
    f: { key: 'wall', count: N, ...a, camera: view([0, 10, 46], [0, 9.5, 0], o), float: 0.06, duration: 2.8 },
    tags: [],
  };
}

const EV_ORDER: Evidence[] = ['court', 'audit', 'official-data', 'investigation', 'allegation'];

export function byEvidence(o: ViewOpts): Scene3D {
  const a = alloc(N);
  const groups = EV_ORDER.map((ev) => CASES.map((c, i) => (c.evidence === ev ? i : -1)).filter((i) => i >= 0));
  const tops = towers(groups, { gap: 6.2, w: 4, d: 4, cell: 1.02, h: 1.02, size: [0.86, 0.86, 0.86] }, a, (i) => EV_COLOR[CASES[i].evidence]);
  const tone: Record<Evidence, Tag['tone']> = { court: 'green', audit: 'blue', 'official-data': 'blue', investigation: 'paper', allegation: 'grey' };
  return {
    f: { key: 'evidence', count: N, ...a, camera: view([0, 15, 46], [0, 4, 0], o, 17), floor: true, duration: 2.6 },
    tags: EV_ORDER.map((ev, k) => ({ pos: tops[k], big: String(groups[k].length), small: EVIDENCE_META[ev].label, tone: tone[ev] })),
  };
}

const OUT_ORDER: Outcome[] = ['convicted', 'struck-down', 'cleared', 'partial-action', 'pending', 'buried', 'ignored', 'rewarded', 'punished-messenger'];

export function byOutcome(o: ViewOpts): Scene3D {
  const a = alloc(N);
  const groups = OUT_ORDER.map((oc) => CASES.map((c, i) => (c.outcome === oc ? i : -1)).filter((i) => i >= 0));
  const colorOf = (i: number) => {
    const oc = CASES[i].outcome;
    if (NO_ACCOUNT.includes(oc)) return rgb(PAL.red, 1.45);
    if (oc === 'convicted' || oc === 'struck-down') return rgb(PAL.green, 1.5);
    return rgb(PAL.paper, 0.5);
  };
  const tops = towers(groups, { gap: 3.9, w: 3, d: 3, cell: 1.02, h: 1.02, size: [0.86, 0.86, 0.86] }, a, colorOf);
  return {
    f: { key: 'outcome', count: N, ...a, camera: view([0, 15, 57], [0, 4.5, 0], o), floor: true, duration: 2.6 },
    tags: OUT_ORDER.map((oc, k) => ({
      pos: tops[k],
      big: String(groups[k].length),
      small: OUTCOME_META[oc].stamp,
      tone: NO_ACCOUNT.includes(oc) ? 'red' : oc === 'convicted' || oc === 'struck-down' ? 'green' : 'grey',
    })),
  };
}

export function byYear(o: ViewOpts): Scene3D {
  const a = alloc(N);
  const years = Array.from({ length: 13 }, (_, k) => 2014 + k);
  const groups: number[][] = [CASES.map((c, i) => (c.year != null && c.year < 2014 ? i : -1)).filter((i) => i >= 0)];
  for (const y of years) groups.push(CASES.map((c, i) => (c.year === y ? i : -1)).filter((i) => i >= 0));
  // Files without a year go with the earliest bucket so every block has a home.
  CASES.forEach((c, i) => c.year == null && groups[0].push(i));
  const tops = towers(groups, { gap: 2.4, w: 2, d: 2, cell: 1.0, h: 1.0, size: [0.84, 0.84, 0.84] }, a, (i) =>
    NO_ACCOUNT.includes(CASES[i].outcome) ? rgb(PAL.red, 1.35) : rgb(PAL.paper, 0.55),
  );
  const labels = ['Earlier', ...years.map(String)];
  return {
    f: { key: 'years', count: N, ...a, camera: view([0, 13, 52], [0, 4, 0], o), floor: true, duration: 2.4 },
    tags: labels.map((l, k) => ({ pos: tops[k], big: String(groups[k].length), small: l, tone: 'paper' as const })),
  };
}

export function sandbox(o: ViewOpts): Scene3D {
  const a = alloc(N);
  const chapters = Array.from(new Set(CASES.map((c) => c.chapter)));
  const R = 15;
  chapters.forEach((ch, gi) => {
    const idx = CASES.map((c, i) => (c.chapter === ch ? i : -1)).filter((i) => i >= 0);
    const ang = (gi / chapters.length) * Math.PI * 2;
    const cx = Math.cos(ang) * R;
    const cz = Math.sin(ang) * R;
    idx.forEach((i, k) => {
      const layer = Math.floor(k / 4);
      const r = k % 4;
      put(a.pos, i, [cx + ((r % 2) - 0.5) * 1.1, layer * 1.1 + 0.55, cz + (Math.floor(r / 2) - 0.5) * 1.1]);
      put(a.scale, i, [0.92, 0.92, 0.92]);
      const ev = CASES[i].evidence;
      put(a.color, i, NO_ACCOUNT.includes(CASES[i].outcome) ? rgb(PAL.red, 1.3) : EV_COLOR[ev]);
      a.delay[i] = layer / 9 + gi * 0.02;
    });
  });
  const hover = (i: number) => {
    const c: CaseFile | undefined = CASES[i];
    if (!c) return null;
    return { title: c.headline, sub: `${CHAPTER_BY_ID[c.chapter]?.title || ''} · ${EVIDENCE_META[c.evidence].label} · ${OUTCOME_META[c.outcome].stamp}`, href: href.case(c.id) };
  };
  return {
    f: { key: 'sandbox', count: N, ...a, camera: view([0, 25, 44], [0, 7, 0], o, 0), spin: 0.045, floor: true, duration: 2.8, hover },
    tags: [],
  };
}

export function drift(o: ViewOpts, tint: 'paper' | 'red' = 'paper'): Scene3D {
  const a = alloc(N);
  const R = rng(tint === 'red' ? 11 : 3);
  // A quiet backdrop for chart slides: dim, far back and slow, so the copy and charts in front stay easy to read.
  for (let i = 0; i < N; i++) {
    put(a.pos, i, [(R() - 0.5) * 120, R() * 36 - 6, -34 - R() * 60]);
    put(a.scale, i, [0.95, 1.3, 0.07]);
    const red = tint === 'red' && R() < 0.3;
    put(a.color, i, red ? rgb(PAL.red, 0.42) : rgb(PAL.paper, 0.1 + R() * 0.1));
    a.delay[i] = R();
  }
  return {
    f: { key: `drift-${tint}`, count: N, ...a, camera: view([0, 10, 38], [0, 10, 0], o, 0), float: 0.3, spin: 0.008, duration: 2.6 },
    tags: [],
  };
}

/* ------------------------------------------------------------------ */
/* Count formations: one block is one unit from a sourced chart.       */
/* ------------------------------------------------------------------ */

export const chart = (id: string): Chart | undefined => CHARTS.find((c) => c.id === id);

function field(
  a: ReturnType<typeof alloc>,
  start: number,
  n: number,
  cols: number,
  cell: number,
  size: number,
  cx: number,
  cz: number,
  color: [number, number, number],
) {
  const rows = Math.ceil(n / cols);
  for (let k = 0; k < n; k++) {
    const i = start + k;
    const x = cx + ((k % cols) - (cols - 1) / 2) * cell;
    const z = cz + (Math.floor(k / cols) - (rows - 1) / 2) * cell;
    put(a.pos, i, [x, size / 2, z]);
    put(a.scale, i, [size, size, size]);
    put(a.color, i, color);
  }
  return { w: cols * cell, d: rows * cell };
}

export function raids(o: ViewOpts): Scene3D | null {
  const c = chart('ed-raids-upa-vs-modi');
  const row = c?.rows?.[0];
  if (!row?.before || !row.after) return null;
  const n = row.before + row.after;
  const a = alloc(n);
  const cell = 0.42;
  const right = field(a, row.before, row.after, Math.ceil(Math.sqrt(row.after)), cell, 0.3, 0, 0, rgb(PAL.red, 1.05));
  // The UPA decade sits in front of the near corner, so the reader sees both at once.
  const leftX = -right.w / 2 + 2.5;
  const leftZ = right.d / 2 + 2.6;
  field(a, 0, row.before, Math.ceil(Math.sqrt(row.before)), cell, 0.3, leftX, leftZ, rgb(PAL.paper, 1.25));
  const far = Math.hypot(right.w, right.d);
  for (let i = 0; i < n; i++) a.delay[i] = i < row.before ? 0 : Math.min(1, Math.hypot(a.pos[i * 3] - leftX, a.pos[i * 3 + 2] - leftZ) / far + Math.random() * 0.1);
  return {
    f: {
      key: 'raids',
      count: n,
      ...a,
      // Shifted a little further than the default so the small UPA block clears the copy column.
      camera: view([0, 30, 50], [0, 0, 5], o, 19),
      floor: true,
      duration: 3.4,
    },
    tags: [
      { pos: [leftX, 1.4, leftZ], big: nf(row.before), small: c!.beforeLabel || '', tone: 'paper' },
      { pos: [0, 1.4, -right.d / 2 - 0.5], big: nf(row.after), small: c!.afterLabel || '', tone: 'red' },
    ],
  };
}

export function convictions(o: ViewOpts): Scene3D | null {
  const c = chart('pmla-cases-vs-convictions');
  if (!c?.total || !c.part) return null;
  const n = c.total.value;
  const lit = c.part.value;
  const a = alloc(n);
  const cols = Math.ceil(Math.sqrt(n));
  field(a, 0, n, cols, 0.42, 0.3, 0, 0, rgb(PAL.paper, 0.3));
  const R = rng(40);
  const chosen = new Set<number>();
  while (chosen.size < lit) chosen.add(Math.floor(R() * n));
  let front: [number, number, number] = [0, 0, 0];
  for (const i of chosen) {
    a.pos[i * 3 + 1] = 1.3;
    put(a.scale, i, [0.34, 2.6, 0.34]);
    put(a.color, i, rgb(PAL.red, 2.6));
    if (a.pos[i * 3 + 2] > front[2]) front = [a.pos[i * 3], 3.4, a.pos[i * 3 + 2]];
  }
  for (let i = 0; i < n; i++) a.delay[i] = chosen.has(i) ? 0.95 : Math.random() * 0.7;
  return {
    f: { key: 'pmla', count: n, ...a, camera: view([0, 22, 38], [0, 0, 0], o), floor: true, duration: 3.2 },
    tags: [{ pos: front, big: String(lit), small: 'convictions, lit', tone: 'red' }],
  };
}

export function targets(o: ViewOpts): Scene3D | null {
  const c = chart('ed-politicians-opposition-share');
  const opp = c?.parts?.find((p) => p.highlight)?.value;
  const rest = c?.parts?.find((p) => !p.highlight)?.value;
  if (!opp || !rest) return null;
  const n = opp + rest;
  const a = alloc(n);
  const cols = Math.ceil(Math.sqrt(n));
  const R = rng(121);
  const greys = new Set<number>();
  while (greys.size < rest) greys.add(Math.floor(R() * n));
  for (let i = 0; i < n; i++) {
    const x = ((i % cols) - (cols - 1) / 2) * 1.7;
    const z = (Math.floor(i / cols) - (cols - 1) / 2) * 1.7;
    put(a.pos, i, [x, 1.7, z]);
    put(a.scale, i, [0.95, 3.4, 0.95]);
    put(a.color, i, greys.has(i) ? rgb(PAL.paper, 1.2) : rgb(PAL.red, 1.25));
    a.delay[i] = (Math.floor(i / cols) / cols) * 0.8 + Math.random() * 0.2;
  }
  return {
    f: { key: 'targets', count: n, ...a, camera: view([0, 22, 38], [0, 1, 0], o), floor: true, duration: 2.6 },
    tags: [],
  };
}

export const BRICK_CRORE = 25;

export function bonds(o: ViewOpts): Scene3D | null {
  const c = chart('bonds-by-party-2018-2024');
  if (!c?.rows?.length) return null;
  // Smallest first, so the tallest tower lands last, on the right.
  const rows = [...c.rows].reverse();
  const counts = rows.map((r) => Math.round((r.value || 0) / BRICK_CRORE));
  const n = counts.reduce((s, x) => s + x, 0);
  const a = alloc(n);
  const groups: number[][] = [];
  let k = 0;
  for (const cnt of counts) {
    groups.push(Array.from({ length: cnt }, () => k++));
  }
  // Bricks are wide and shallow, like a bundle of notes.
  const tops = towers(groups, { gap: 4.3, w: 2, d: 3, cell: 1.08, h: 0.36, size: [1.0, 0.3, 1.0] }, a, () => rgb(PAL.paper, 0.6));
  groups.forEach((g, gi) => g.forEach((i) => put(a.color, i, rows[gi].highlight ? rgb(PAL.red, 1.35) : rgb(PAL.paper, 0.62))));
  return {
    f: { key: 'bonds', count: n, ...a, camera: view([0, 12, 54], [0, 9, 0], o, 14.5), floor: true, duration: 3.0 },
    tags: rows.map((r, gi) => ({ pos: tops[gi], big: `₹${nf(r.value || 0)} cr`, small: r.label, tone: r.highlight ? 'red' : 'paper' })),
  };
}

export const DEATH_UNIT = 10000;

export function covid(o: ViewOpts): Scene3D | null {
  const c = chart('covid-official-vs-registry-vs-who');
  if (!c?.rows?.length) return null;
  const counts = c.rows.map((r) => Math.round(((r.value || 0) * 100000) / DEATH_UNIT));
  const n = counts.reduce((s, x) => s + x, 0);
  const a = alloc(n);
  const groups: number[][] = [];
  let k = 0;
  for (const cnt of counts) groups.push(Array.from({ length: cnt }, () => k++));
  const colors = [rgb(PAL.paper, 1.15), rgb(PAL.red, 1.5), rgb(PAL.grey, 0.75)];
  const tops = towers(groups, { gap: 8.5, w: 6, d: 6, cell: 0.78, h: 0.78, size: [0.62, 0.62, 0.62] }, a, () => colors[0]);
  groups.forEach((g, gi) => g.forEach((i) => put(a.color, i, colors[gi] || colors[2])));
  return {
    f: { key: 'covid', count: n, ...a, camera: view([0, 12, 42], [0, 4.5, 0], o), floor: true, duration: 2.8 },
    tags: c.rows.map((r, gi) => ({ pos: tops[gi], big: `${r.value} lakh`, small: r.label, tone: gi === 1 ? 'red' : gi === 0 ? 'paper' : 'grey' })),
  };
}
