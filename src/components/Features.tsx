import type { CaseFile } from '../types/atlas';
import type { SaidDid, WashRow } from '../data/atlas';
import { partyLabel } from '../data/meta';
import { daysBetween, fmtCrore, fmtShortDate, gapLabel, toTime } from '../lib/format';
import { href } from '../lib/router';
import { Avatar, EvidenceBadge, kindGroup } from './ui';

/* ---------------- Washing machine card ---------------- */

function partyPath(row: WashRow): string {
  const h = row.person.partyHistory;
  if (h && h.length >= 2) {
    const names = h.map((p) => partyLabel(p.party));
    return names.filter((n, i) => n !== names[i - 1]).join(' → ');
  }
  return partyLabel(row.person.party) || '';
}

export function WashCard({ row }: { row: WashRow }) {
  const { person, caseFile, heat, switched, relief } = row;
  const gap = relief && switched ? daysBetween(switched.date, relief.date) : null;
  return (
    <a className="wash" href={href.case(caseFile.id)}>
      <div className="wash-who">
        <Avatar entity={person} size="lg" />
        <div>
          <div className="name">{person.name}</div>
          <div className="party">{partyPath(row)}</div>
        </div>
      </div>
      <div className="wash-half before">
        <span className="label">Before</span>
        {heat ? (
          <>
            <span className="when">{fmtShortDate(heat.date)}</span>
            <span>{heat.text}</span>
          </>
        ) : (
          <span>{caseFile.dek}</span>
        )}
      </div>
      <div className="wash-half after">
        <span className="label">After joining</span>
        {relief ? (
          <>
            <span className="when">{fmtShortDate(relief.date)}</span>
            <span>{relief.text}</span>
          </>
        ) : (
          <span>{caseFile.outcomeText || 'No action since.'}</span>
        )}
      </div>
      <div className="wash-gap">
        <span>
          Joined <span className="hi">{switched ? fmtShortDate(switched.date) : '?'}</span>
        </span>
        {gap != null && gap >= 0 ? (
          <span>
            Relief <span className="hi">{gapLabel(gap)}</span> later
          </span>
        ) : (
          <span>{caseFile.outcome === 'pending' ? 'Case frozen' : ''}</span>
        )}
      </div>
    </a>
  );
}

/* ---------------- Money rail ---------------- */

const GROUP_FILL: Record<string, string> = {
  heat: '#d7261e',
  switch: '#f2c230',
  money: '#14110f',
  relief: '#1e5b45',
  record: '#1f3a5f',
  quiet: '#cfc7b6',
};

const HEAT_KINDS = ['raid', 'probe', 'arrest', 'chargesheet'];

function railStyle(kind: string): React.CSSProperties {
  if (kind === 'donation') return { background: '#14110f', borderRadius: 2 };
  if (kind === 'contract') return { background: '#fbf8f1', borderRadius: 2, transform: 'translateX(-50%) rotate(45deg) scale(.85)' };
  const g = kindGroup(kind as never);
  return { background: GROUP_FILL[g], borderRadius: '50%' };
}

type Ev = CaseFile['timeline'][number];
interface Pair { a: Ev; b: Ev; days: number; label: string }

/** The tightest documented pairing: a raid followed by money, or money near a government contract. */
function tightestPair(events: Ev[]): Pair | null {
  let best: Pair | null = null;
  const consider = (p: Pair) => {
    if (!best || p.days < best.days) best = p;
  };
  const money = events.filter((t) => t.kind === 'donation');
  for (const h of events.filter((t) => HEAT_KINDS.includes(t.kind))) {
    const m = money.find((t) => t.date > h.date);
    const d = m ? daysBetween(h.date, m.date) : null;
    if (m && d != null && d >= 0) consider({ a: h, b: m, days: d, label: `after a ${h.kind}` });
  }
  for (const k of events.filter((t) => t.kind === 'contract')) {
    for (const m of money) {
      const d = daysBetween(m.date, k.date);
      if (d == null) continue;
      const [a, b] = d >= 0 ? [m, k] : [k, m];
      consider({ a, b, days: Math.abs(d), label: d >= 0 ? 'before a contract' : 'after a contract' });
    }
  }
  return best;
}

export function MoneyRail({ c }: { c: CaseFile }) {
  const events = c.timeline.filter((t) => toTime(t.date) != null);
  if (events.length < 2) return null;
  const times = events.map((t) => toTime(t.date)!);
  const min = Math.min(...times);
  const max = Math.max(...times);
  const span = Math.max(max - min, 86400000 * 30);
  const x = (t: number) => 2 + ((t - min) / span) * 96;
  const pair = tightestPair(events);
  const keyEvents = events.filter((t) => ['raid', 'probe', 'arrest', 'donation', 'contract', 'relief', 'verdict'].includes(t.kind)).slice(0, 6);
  return (
    <a className="rail" href={href.case(c.id)}>
      <div className="rail-head">
        <h3 className="h3">{c.headline}</h3>
        {c.money && (
          <span style={{ textAlign: 'right' }}>
            <span className="display" style={{ fontSize: 34, color: 'var(--red)', display: 'block' }}>{fmtCrore(c.money.crore)}</span>
            <span className="label" style={{ fontSize: 11 }}>{c.money.label}</span>
          </span>
        )}
      </div>
      <div className="rail-track" aria-hidden>
        <div className="rail-line" />
        {pair && (
          <div className="rail-gap" style={{ left: `${x(toTime(pair.a.date)!)}%`, width: `${Math.max(0.8, x(toTime(pair.b.date)!) - x(toTime(pair.a.date)!))}%` }} />
        )}
        {events.map((t, i) => (
          <span key={i} className="rail-dot" title={`${fmtShortDate(t.date)}: ${t.text}`} style={{ left: `${x(toTime(t.date)!)}%`, ...railStyle(t.kind) }} />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span className="mono muted">{fmtShortDate(events[0].date)}</span>
        {pair && (
          <span className="label" style={{ color: 'var(--ink)' }}>
            Money <mark>{gapLabel(pair.days)}</mark> {pair.label}
          </span>
        )}
        <span className="mono muted">{fmtShortDate(events[events.length - 1].date)}</span>
      </div>
      <ul className="rail-list">
        {keyEvents.map((t, i) => (
          <li key={i}>
            <span className="rail-key" style={{ ...railStyle(t.kind), transform: t.kind === 'contract' ? 'rotate(45deg) scale(.85)' : 'none' }} />
            <span className="mono">{fmtShortDate(t.date)}</span>
            <span>{t.text}</span>
          </li>
        ))}
      </ul>
    </a>
  );
}

export function RailLegend() {
  return (
    <div className="rail-legend">
      <span><b style={{ background: '#d7261e', borderRadius: '50%' }} />Raid / probe / arrest</span>
      <span><b style={{ background: '#14110f' }} />Money to a party</span>
      <span><b style={{ background: '#fbf8f1', border: '2px solid #14110f', transform: 'rotate(45deg) scale(.85)' }} />Govt contract / favour</span>
      <span><b style={{ background: '#1e5b45', borderRadius: '50%' }} />Relief</span>
      <span><b style={{ background: '#1f3a5f', borderRadius: '50%' }} />Court / report</span>
      <span><b style={{ background: '#f2c230' }} />Tightest gap</span>
    </div>
  );
}

/* ---------------- TV said / record shows ---------------- */

export function TvCard({ c }: { c: CaseFile }) {
  const s = c.mediaSpin!;
  return (
    <a className="tv" href={href.case(c.id)}>
      <div className="tv-who">
        <span>{s.who || 'On air'}</span>
        <span className="live">Aired</span>
      </div>
      <div className="tv-said">
        <span className="x">What they told you</span>
        {s.claim}
      </div>
      <div className="tv-rec">
        <span className="x">What the record shows</span>
        {s.reality}
      </div>
      <div className="tv-case">
        <EvidenceBadge ev={c.evidence} withLink={false} /> &nbsp;{c.headline}
      </div>
    </a>
  );
}

/* ---------------- In their own words ---------------- */

export function SaidDidCard({ x }: { x: SaidDid }) {
  const gap = daysBetween(x.said.date, x.did.date);
  return (
    <a className="sd" href={href.case(x.c.id)}>
      <div className="said">
        <span className="label" style={{ color: '#f2c230' }}>They said</span>
        <span className="when">{fmtShortDate(x.said.date)}</span>
        <q>{x.said.text}</q>
      </div>
      <div className="did">
        <span className="label" style={{ color: 'var(--red)' }}>Then</span>
        <span className="when">{fmtShortDate(x.did.date)}</span>
        <span>{x.did.text}</span>
      </div>
      <div className="gap">
        <span>{x.c.headline.length > 70 ? x.c.headline.slice(0, 68) + '…' : x.c.headline}</span>
        {gap != null && gap >= 0 && <span className="h">{gapLabel(gap)} later</span>}
      </div>
    </a>
  );
}
