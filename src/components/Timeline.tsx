import { Fragment, useMemo, useState } from 'react';
import type { CaseFile, Kind } from '../types/atlas';
import { KIND_META } from '../data/meta';
import { daysBetween, fmtDate, gapLabel, toTime } from '../lib/format';

type Ev = CaseFile['timeline'][number];

/** Swimlanes: every case reads the same way, top to bottom. */
const LANES: { id: string; label: string; kinds: Kind[] }[] = [
  { id: 'heat', label: 'Agency action', kinds: ['probe', 'raid', 'arrest', 'chargesheet'] },
  { id: 'politics', label: 'Politics', kinds: ['switch', 'statement'] },
  { id: 'money', label: 'Money and favours', kinds: ['donation', 'contract'] },
  { id: 'outcome', label: 'What happened next', kinds: ['relief', 'verdict', 'report', 'law', 'cover-up', 'denial', 'event'] },
];
const laneOf = (k: Kind) => LANES.find((l) => l.kinds.includes(k))?.id || 'outcome';

const HEAT: Kind[] = ['probe', 'raid', 'arrest', 'chargesheet'];
const exact = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}/.test(d);

export interface Gap {
  a: Ev;
  b: Ev;
  days: number;
  label: string;
}

/** The one sequence worth pointing at: agency action then money, money near a contract, or a switch then relief. */
export function keyGap(events: Ev[]): Gap | null {
  let best: Gap | null = null;
  const consider = (a: Ev, b: Ev, label: string) => {
    const d = daysBetween(a.date, b.date);
    if (d == null || d < 0) return;
    // A month-only date cannot carry a gap shorter than a month.
    if ((!exact(a.date) || !exact(b.date)) && d < 31) return;
    if (!best || d < best.days) best = { a, b, days: d, label };
  };
  const money = events.filter((t) => t.kind === 'donation');
  for (const h of events.filter((t) => HEAT.includes(t.kind))) {
    const m = money.find((t) => t.date > h.date);
    if (m) consider(h, m, `after the ${KIND_META[h.kind].label.toLowerCase()}`);
  }
  if (!best) {
    for (const k of events.filter((t) => t.kind === 'contract')) {
      const m = money.find((t) => t.date < k.date);
      if (m) consider(m, k, 'from payment to favour');
    }
  }
  if (!best) {
    const sw = events.find((t) => t.kind === 'switch');
    const rel = sw && events.find((t) => t.kind === 'relief' && t.date >= sw.date);
    if (sw && rel) consider(sw, rel, 'from switching sides to relief');
  }
  return best;
}

const AMOUNT = /Rs\s*([\d,]+(?:\.\d+)?)\s*crore/gi;
/** "₹50 cr" when the event names exactly one amount; nothing when it names several. */
export function amountOf(text: string): string | null {
  const m = [...text.matchAll(AMOUNT)];
  if (m.length !== 1) return null;
  return `₹${m[0][1]} cr`;
}

export function datedEvents(c: CaseFile): Ev[] {
  return c.timeline.filter((t) => toTime(t.date) != null).sort((a, b) => toTime(a.date)! - toTime(b.date)!);
}

/**
 * A case on one page: lanes for who acted, events placed to scale in time, numbered markers
 * keyed to a list, and the key gap shaded. Used on the money heist page and on every case page.
 */
export function CaseTimeline({ c, list = true, compact = false }: { c: CaseFile; list?: boolean; compact?: boolean }) {
  const events = useMemo(() => datedEvents(c), [c]);
  const [hi, setHi] = useState<number | null>(null);
  if (events.length < 2) return null;
  const ts = events.map((t) => toTime(t.date)!);
  const min = Math.min(...ts);
  const max = Math.max(...ts);
  const span = Math.max(max - min, 86400000 * 60);
  const x = (t: number) => 3 + ((t - min) / span) * 94;
  const lanes = LANES.filter((l) => events.some((e) => laneOf(e.kind) === l.id));
  const gap = keyGap(events);

  // Year ticks: every year, thinned when the span is long.
  const y0 = new Date(min).getUTCFullYear();
  const y1 = new Date(max).getUTCFullYear();
  const step = y1 - y0 > 8 ? 2 : 1;
  const years: number[] = [];
  for (let y = y0 + 1; y <= y1; y += step) years.push(y);

  // Nudge markers that would sit on top of each other in the same lane.
  const pos = events.map((e) => ({ e, left: x(toTime(e.date)!), lane: laneOf(e.kind), row: 0 }));
  // Three rows per lane (middle, above, below); each marker takes the first row with room.
  for (const l of lanes) {
    const lastInRow = [-99, -99, -99];
    for (const p of pos.filter((q) => q.lane === l.id)) {
      const row = [0, 1, 2].find((r) => p.left - lastInRow[r] >= 3.4) ?? 0;
      p.row = row;
      lastInRow[row] = p.left;
    }
  }

  return (
    <figure className={`ctl${compact ? ' compact' : ''}`}>
      <div className="ctl-chart" role="img" aria-label={`Timeline of ${events.length} dated events from ${fmtDate(events[0].date)} to ${fmtDate(events[events.length - 1].date)}`}>
        {/* Overlay aligned with the tracks, for the gap band and the tooltip. */}
        <div className="ctl-overlay">
          {gap && (
            <div className="ctl-gap" style={{ left: `${x(toTime(gap.a.date)!)}%`, width: `${Math.max(0.6, x(toTime(gap.b.date)!) - x(toTime(gap.a.date)!))}%` }}>
              {/* Anchor the label on whichever side of the gap has more room, so it stays inside the chart. */}
              <span className={`ctl-gap-lbl${x(toTime(gap.a.date)!) > 35 ? ' end' : ''}`}>
                {exact(gap.a.date) && exact(gap.b.date) ? `${gap.days} days` : `About ${gapLabel(gap.days)}`} {gap.label}
              </span>
            </div>
          )}
          {hi != null && (
            <div className="ctl-tip" style={{ left: `clamp(0px, calc(${pos[hi - 1].left}% - 140px), calc(100% - 280px))` }}>
              <b>
                {hi}. {fmtDate(events[hi - 1].date)}
              </b>
              <span>{events[hi - 1].text}</span>
            </div>
          )}
        </div>
        {lanes.map((l) => (
          <div key={l.id} className={`ctl-lane lane-${l.id}`}>
            <span className="ctl-lane-lbl">{l.label}</span>
            <div className="ctl-track">
              {pos
                .map((p, i) => ({ ...p, n: i + 1 }))
                .filter((p) => p.lane === l.id)
                .map((p) => {
                  const amt = p.e.kind === 'donation' ? amountOf(p.e.text) : null;
                  return (
                    <button
                      key={p.n}
                      type="button"
                      className={`ctl-mk k-${p.e.kind}${hi === p.n ? ' on' : ''}${p.row === 1 ? ' up' : p.row === 2 ? ' down' : ''}`}
                      style={{ left: `${p.left}%` }}
                      onMouseEnter={() => setHi(p.n)}
                      onMouseLeave={() => setHi(null)}
                      onFocus={() => setHi(p.n)}
                      onBlur={() => setHi(null)}
                      aria-label={`${p.n}. ${fmtDate(p.e.date)}: ${p.e.text}`}
                    >
                      <span className="n">{p.n}</span>
                      {amt && p.row === 0 && <span className="amt">{amt}</span>}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
        <div className="ctl-axis" aria-hidden>
          <span className="ctl-lane-lbl" />
          <div className="ctl-track">
            {years.map((y) => {
              const t = Date.UTC(y, 0, 1);
              if (t < min || t > max) return null;
              return (
                <span key={y} className="ctl-year" style={{ left: `${x(t)}%` }}>
                  {y}
                </span>
              );
            })}
            {years.length < 2 && (
              <>
                <span className="ctl-end a">{fmtDate(events[0].date)}</span>
                <span className="ctl-end b">{fmtDate(events[events.length - 1].date)}</span>
              </>
            )}
          </div>
        </div>
      </div>
      {list && (
        <ol className="ctl-list">
          {events.map((e, i) => (
            <Fragment key={i}>
              <li className={`${hi === i + 1 ? 'on' : ''}`} onMouseEnter={() => setHi(i + 1)} onMouseLeave={() => setHi(null)}>
                <span className={`ctl-num k-${e.kind}`}>{i + 1}</span>
                <span className="when">{fmtDate(e.date)}</span>
                <span className="what">
                  <span className={`kind lane-${laneOf(e.kind)}`}>{KIND_META[e.kind].label}</span> {e.text}
                </span>
              </li>
            </Fragment>
          ))}
        </ol>
      )}
    </figure>
  );
}

/** Legend shared by every case timeline. */
export function TimelineKey() {
  return (
    <p className="ctl-key">
      <span>
        <i className="k-raid" /> Agency action
      </span>
      <span>
        <i className="k-switch" /> Switch or statement
      </span>
      <span>
        <i className="k-donation" /> Money to a party
      </span>
      <span>
        <i className="k-contract" /> Contract or favour
      </span>
      <span>
        <i className="k-relief" /> Relief
      </span>
      <span>
        <i className="k-verdict" /> Court, report or other
      </span>
      <span>
        <i className="gap" /> Key gap
      </span>
    </p>
  );
}
