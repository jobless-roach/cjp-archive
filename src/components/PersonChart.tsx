import { useMemo, useState } from 'react';
import { CASE_BY_ID } from '../data/atlas';
import { KIND_META, partyLabel } from '../data/meta';
import { fmtDate, toTime } from '../lib/format';
import { href } from '../lib/router';
import type { CaseFile, Entity, Kind } from '../types/atlas';
import { KindIcon } from './ui';

type Lane = 'heat' | 'switch' | 'money' | 'relief' | 'record';
const LANES: { id: Lane; label: string; kinds: Kind[] }[] = [
  { id: 'heat', label: 'Probe, raid, arrest', kinds: ['probe', 'raid', 'arrest', 'chargesheet'] },
  { id: 'switch', label: 'Switch, statements', kinds: ['switch', 'statement'] },
  { id: 'money', label: 'Money, contracts', kinds: ['donation', 'contract'] },
  { id: 'relief', label: 'Relief', kinds: ['relief'] },
  { id: 'record', label: 'Courts, reports, laws', kinds: ['verdict', 'report', 'law', 'denial', 'cover-up', 'event'] },
];
const laneOf = (k: Kind): Lane => LANES.find((l) => l.kinds.includes(k))?.id || 'record';

interface Ev { date: string; t: number; kind: Kind; text: string; c: CaseFile }

/**
 * One person's record on a single time axis: party membership as bands on top, every dated event in its lane below.
 * For leaders who switched, the gold line shows the day they joined; heat before it and relief after it is the pattern to look for.
 */
export function LifeOnRecord({ e }: { e: Entity }) {
  const [hov, setHov] = useState<number | null>(null);
  const events = useMemo(() => {
    const out: Ev[] = [];
    const seen = new Set<string>();
    for (const id of e.caseIds) {
      const c = CASE_BY_ID[id];
      if (!c) continue;
      for (const tl of c.timeline) {
        if (!/^\d{4}-\d{2}/.test(tl.date)) continue;
        const k = `${tl.date}|${tl.text.slice(0, 30)}`;
        if (seen.has(k)) continue;
        seen.add(k);
        const t = toTime(tl.date);
        if (t != null) out.push({ date: tl.date, t, kind: tl.kind, text: tl.text, c });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  }, [e]);
  if (events.length < 3) return null;

  const hist = e.partyHistory || [];
  const y0 = Math.min(+events[0].date.slice(0, 4), ...hist.map((h) => +h.from.slice(0, 4)).filter((y) => y >= 2000));
  const start = Date.UTC(Math.max(y0, 2000), 0, 1);
  const end = Date.UTC(2027, 0, 1);
  const W = 1000;
  const L = 150;
  const R = 16;
  const x = (t: number) => L + ((t - start) / (end - start)) * (W - L - R);
  const bandY = 8;
  const bandH = 28;
  const laneY = (i: number) => 64 + i * 34;
  const H = laneY(LANES.length) + 30;
  const years: number[] = [];
  for (let y = new Date(start).getUTCFullYear(); y <= 2026; y++) years.push(y);
  const step = years.length > 14 ? 2 : 1;
  const switches = hist.slice(1).map((h) => ({ t: toTime(h.from)!, party: h.party })).filter((s) => s.t != null);
  // Stack events that collide in a lane.
  const placed = events.map((ev) => ({ ev, lane: LANES.findIndex((l) => l.id === laneOf(ev.kind)), dx: 0 }));
  const lastX: Record<number, number[]> = {};
  for (const p of placed) {
    const px = x(p.ev.t);
    const row = (lastX[p.lane] ||= []);
    let k = 0;
    while (row[k] != null && px - row[k] < 14) k++;
    row[k] = px;
    p.dx = k;
  }
  const h = hov != null ? placed[hov] : null;

  // Busy records (60+ events): one circle per type per year, sized by the count, instead of a pile of dots.
  const dense = events.length > 60;
  const bins = new Map<string, { lane: number; year: number; n: number; first: Ev }>();
  if (dense) for (const p of placed) {
    const y = +p.ev.date.slice(0, 4);
    const k = `${p.lane}|${y}`;
    const b = bins.get(k);
    if (b) b.n++;
    else bins.set(k, { lane: p.lane, year: y, n: 1, first: p.ev });
  }
  const binList = [...bins.values()];
  const [hovBin, setHovBin] = useState<string | null>(null);
  const hb = hovBin ? bins.get(hovBin) : null;

  return (
    <figure className="life">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${e.name}: party membership and ${events.length} dated events, ${fmtDate(events[0].date)} to ${fmtDate(events[events.length - 1].date)}`}>
        {years.filter((y) => (y - years[0]) % step === 0).map((y) => (
          <g key={y}>
            <line x1={x(Date.UTC(y, 0, 1))} x2={x(Date.UTC(y, 0, 1))} y1={bandY + bandH + 6} y2={H - 22} className="grid" />
            <text x={x(Date.UTC(y, 0, 1))} y={H - 8} textAnchor="middle" className="tick">{y}</text>
          </g>
        ))}
        {/* party bands */}
        <text x={L - 10} y={bandY + bandH / 2 + 4} textAnchor="end" className="lane-lbl">Party</text>
        {hist.length ? (
          hist.map((p, i) => {
            const a = Math.max(start, toTime(p.from) ?? start);
            const b = p.to ? toTime(p.to)! : i < hist.length - 1 ? toTime(hist[i + 1].from)! : end;
            const w = Math.max(2, x(b) - x(a));
            return (
              <g key={i}>
                <rect x={x(a)} y={bandY} width={w} height={bandH} className={`band${p.party === 'party-bjp' ? ' bjp' : ''}`} />
                {w > 60 && <text x={x(a) + 8} y={bandY + bandH / 2 + 4} className="band-lbl">{partyLabel(p.party)}</text>}
              </g>
            );
          })
        ) : e.party ? (
          <g>
            <rect x={L} y={bandY} width={W - L - R} height={bandH} className={`band${e.party === 'party-bjp' ? ' bjp' : ''}`} />
            <text x={L + 8} y={bandY + bandH / 2 + 4} className="band-lbl">{partyLabel(e.party)} (dates of membership not in our file)</text>
          </g>
        ) : (
          <text x={L} y={bandY + bandH / 2 + 4} className="tick">No party on record</text>
        )}
        {switches.map((s, i) => (
          <g key={i}>
            <line x1={x(s.t)} x2={x(s.t)} y1={bandY} y2={H - 22} className={`switch-line${s.party === 'party-bjp' ? ' bjp' : ''}`} />
          </g>
        ))}
        {/* lanes */}
        {LANES.map((l, i) => (
          <g key={l.id}>
            <line x1={L} x2={W - R} y1={laneY(i)} y2={laneY(i)} className="lane" />
            <text x={L - 10} y={laneY(i) + 4} textAnchor="end" className="lane-lbl">{l.label}</text>
          </g>
        ))}
        {dense && binList.map((b) => {
          const k = `${b.lane}|${b.year}`;
          const r = Math.min(15, 3.5 + Math.sqrt(b.n) * 2.6);
          const g = LANES[b.lane].id;
          return (
            <g key={k} onMouseEnter={() => setHovBin(k)} onMouseLeave={() => setHovBin(null)} style={{ cursor: 'default' }}>
              <circle cx={x(Date.UTC(b.year, 6, 1))} cy={laneY(b.lane)} r={hovBin === k ? r + 2 : r} className={`ev-dot k-${g}`} />
              {r >= 9 && (
                <text x={x(Date.UTC(b.year, 6, 1))} y={laneY(b.lane) + 4} textAnchor="middle" className="bin-n">
                  {b.n}
                </text>
              )}
            </g>
          );
        })}
        {!dense && placed.map((p, i) => {
          const cx = x(p.ev.t);
          const cy = laneY(p.lane) - p.dx * 9;
          return (
            <a key={i} href={href.case(p.ev.c.id)} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(i)} onBlur={() => setHov(null)}>
              <circle cx={cx} cy={cy} r={hov === i ? 9 : 6.5} className={`ev-dot k-${LANES[p.lane].id === 'heat' ? 'heat' : LANES[p.lane].id === 'switch' ? 'switch' : LANES[p.lane].id === 'money' ? 'money' : LANES[p.lane].id === 'relief' ? 'relief' : 'record'}`} />
            </a>
          );
        })}
      </svg>
      <figcaption className="life-cap">
        {dense && hb ? (
          <span>
            <strong>{hb.year}:</strong> {hb.n} dated event{hb.n === 1 ? '' : 's'} of type “{LANES[hb.lane].label.toLowerCase()}” across their cases. Every one is listed in the ledger below.
          </span>
        ) : dense ? (
          <>So many dated events that each circle counts one type of event in one year; the bigger the circle, the more events. Every event is in the ledger below.</>
        ) : h ? (
          <span className="life-tip">
            <span className={`dot k-${laneOf(h.ev.kind)}`}>
              <KindIcon kind={h.ev.kind} />
            </span>
            <span>
              <span className="mono">{fmtDate(h.ev.date)}</span> <strong>{KIND_META[h.ev.kind].label}.</strong> {h.ev.text}
            </span>
          </span>
        ) : switches.some((s) => s.party === 'party-bjp') ? (
          <>The gold line marks the day they joined the BJP. Red dots are probes, raids and arrests; green dots are relief. Point at a dot to read it; tap to open the case.</>
        ) : (
          <>Every dated event in their cases, by type. Point at a dot to read it; tap to open the case.</>
        )}
      </figcaption>
    </figure>
  );
}
