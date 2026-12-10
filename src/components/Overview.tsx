import { useMemo, useState } from 'react';
import { atlas, CASES, casesInChapter } from '../data/atlas';
import { CHAPTER_BY_ID, CHAPTERS, EVIDENCE_META } from '../data/meta';
import { ENDING, ENDING_META, sideOf, type Ending } from '../lib/graph';
import { href } from '../lib/router';
import type { ChapterId, Evidence } from '../types/atlas';
import { Avatar } from './ui';
import { EndingKey } from './Web';

const ORDER: Ending[] = ['away', 'open', 'cleared', 'held'];

function Readout({ text, idle }: { text: string | null; idle: string }) {
  return <p className="readout" aria-live="polite">{text || idle}</p>;
}

/** 100% bars, one per chapter: how its cases ended. Red / grey / blue reads like a diverging scale from "got away" to "held to account". */
export function EndingsByChapter({ limit }: { limit?: number }) {
  const [hov, setHov] = useState<string | null>(null);
  const rows = useMemo(
    () =>
      CHAPTERS.map((ch) => {
        const cs = casesInChapter(ch.id);
        const n = { away: 0, open: 0, cleared: 0, held: 0 } as Record<Ending, number>;
        for (const c of cs) n[ENDING[c.outcome]]++;
        return { ch, n, total: cs.length };
      })
        .filter((r) => r.total)
        .sort((a, b) => b.n.away / b.total - a.n.away / a.total),
    [],
  );
  const all = rows.reduce((s, r) => ({ away: s.away + r.n.away, open: s.open + r.n.open, cleared: s.cleared + r.n.cleared, held: s.held + r.n.held }), { away: 0, open: 0, cleared: 0, held: 0 });
  const total = all.away + all.open + all.cleared + all.held;
  return (
    <figure className="ov">
      <figcaption>
        <span className="label">How the {total} cases ended, by chapter</span>
        <strong className="ov-title">
          {all.away} of {total} cases ({Math.round((all.away / total) * 100)}%) ended with the accused getting away: buried, ignored, rewarded, or the messenger punished. {all.held} ended with someone held to account; in {all.cleared}, a court, regulator or inquiry cleared the accused.
        </strong>
      </figcaption>
      <EndingKey />
      <div className="eb-rows">
        {rows.slice(0, limit || rows.length).map(({ ch, n, total: t }) => (
          <a key={ch.id} className="eb-row" href={href.chapter(ch.id)}>
            <span className="eb-name">{ch.title}</span>
            <span className="ending-bar big">
              {ORDER.filter((k) => n[k]).map((k) => (
                <span
                  key={k}
                  className={`eb-${k}`}
                  style={{ flexGrow: n[k] / t }}
                  onMouseEnter={() => setHov(`${ch.title}: ${n[k]} of ${t} cases ${ENDING_META[k].label.toLowerCase()} (${Math.round((n[k] / t) * 100)}%).`)}
                  onMouseLeave={() => setHov(null)}
                >
                  {n[k] / t >= 0.1 ? n[k] : ''}
                </span>
              ))}
            </span>
            <span className="eb-total mono">{t}</span>
          </a>
        ))}
      </div>
      <Readout text={hov} idle="Point at a bar for the count. Sorted by the share that got away. What we documented, not every case in India." />
    </figure>
  );
}

/** What backs each case: the strongest record behind its core claim. */
export function EvidenceLadder() {
  const order: Evidence[] = ['court', 'audit', 'official-data', 'investigation', 'allegation'];
  const n = atlas.stats.byEvidence;
  const max = Math.max(...order.map((e) => n[e] || 0));
  const total = order.reduce((s, e) => s + (n[e] || 0), 0);
  const record = (n.court || 0) + (n.audit || 0) + (n['official-data'] || 0);
  return (
    <figure className="ov">
      <figcaption>
        <span className="label">What backs each case</span>
        <strong className="ov-title">
          {record} cases rest on a court record, an official audit or the government's own data. {n.allegation || 0} are labelled as allegations.
        </strong>
      </figcaption>
      <div className="hbars">
        {order.map((e) => (
          <a key={e} className="hbar" href={href.method()} title={EVIDENCE_META[e].explain}>
            <span className="hb-name">{EVIDENCE_META[e].label}</span>
            <span className="hb-track">
              <span className={`hb-fill ev-fill-${e}`} style={{ width: `${((n[e] || 0) / max) * 100}%` }} />
            </span>
            <span className="hb-val mono">{n[e] || 0}</span>
          </a>
        ))}
      </div>
      <p className="readout">Out of {total}. Strongest first. Each case carries one label: the strongest record behind its core claim.</p>
    </figure>
  );
}

/** Cases per year the events began. */
export function CasesByYear() {
  const [hov, setHov] = useState<number | null>(null);
  const rows = useMemo(() => {
    const m = new Map<number, number>();
    for (const c of CASES) if (c.year) m.set(c.year, (m.get(c.year) || 0) + 1);
    const out: { y: number | 'before'; n: number }[] = [];
    let before = 0;
    for (const [y, n] of m) if (y < 2014) before += n;
    if (before) out.push({ y: 'before', n: before });
    for (let y = 2014; y <= 2026; y++) out.push({ y, n: m.get(y) || 0 });
    return out;
  }, []);
  const max = Math.max(...rows.map((r) => r.n));
  const ELECTIONS = new Set([2019, 2024]);
  const peak = rows.reduce((a, b) => (b.n > a.n ? b : a));
  return (
    <figure className="ov">
      <figcaption>
        <span className="label">When the cases began</span>
        <strong className="ov-title">Cases in the file by the year the events started. The busiest year is {peak.y === 'before' ? 'before 2014' : peak.y}, with {peak.n}.</strong>
      </figcaption>
      <div className="cols" role="img" aria-label={rows.map((r) => `${r.y === 'before' ? 'Before 2014' : r.y}: ${r.n}`).join(', ')}>
        {rows.map((r, i) => (
          <a key={String(r.y)} className="col" href={r.y === 'before' ? href.timeline() : href.timeline(r.y)} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            <span className="col-val mono">{hov === i || r.n === max ? r.n : ''}</span>
            <span className="col-bar" style={{ height: `${(r.n / max) * 100}%` }} />
            <span className={`col-lbl mono${typeof r.y === 'number' && ELECTIONS.has(r.y) ? ' elec' : ''}`}>{r.y === 'before' ? '<14' : `’${String(r.y).slice(2)}`}</span>
          </a>
        ))}
      </div>
      <Readout text={hov != null ? `${rows[hov].y === 'before' ? 'Before 2014' : rows[hov].y}: ${rows[hov].n} cases began. Tap to see that year.` : null} idle="Underlined years had a Lok Sabha election. Tap a year to open it on the timeline." />
    </figure>
  );
}

/** The people and firms that turn up in the most cases. */
export function MostConnected({ n = 12 }: { n?: number }) {
  const top = useMemo(
    () => atlas.entities.filter((e) => ['person', 'company', 'media'].includes(e.type)).sort((a, b) => b.caseIds.length - a.caseIds.length).slice(0, n),
    [n],
  );
  const max = top[0]?.caseIds.length || 1;
  return (
    <figure className="ov">
      <figcaption>
        <span className="label">Who turns up most</span>
        <strong className="ov-title">The people and firms named in the most cases in this file. Tap a name to see their web.</strong>
      </figcaption>
      <div className="hbars people">
        {top.map((e) => (
          <a key={e.id} className="hbar" href={href.connections(e.id)}>
            <span className="hb-name">
              <Avatar entity={e} /> <span>{e.name}</span>
            </span>
            <span className="hb-track">
              <span className={`hb-fill side-${sideOf(e)}`} style={{ width: `${(e.caseIds.length / max) * 100}%` }} />
            </span>
            <span className="hb-val mono">{e.caseIds.length}</span>
          </a>
        ))}
      </div>
      <p className="readout">
        Bar colour: BJP in gold; joined the BJP or an ally in grey and gold; everyone else in ink. Being named in a case is not the same as being accused in it.
      </p>
    </figure>
  );
}

/** Where the cases happened, by state (a case in two states counts for both). */
export function WhereCases({ n = 12 }: { n?: number }) {
  const rows = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of CASES) {
      const places = (c.where || 'National').split(/,|\band\b|\//).map((s) => s.trim()).filter(Boolean);
      for (const p of new Set(places)) m.set(p, (m.get(p) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  }, [n]);
  const max = rows[0]?.[1] || 1;
  return (
    <figure className="ov">
      <figcaption>
        <span className="label">Where</span>
        <strong className="ov-title">"National" means central government. After that, the states with the most cases in this file.</strong>
      </figcaption>
      <div className="hbars">
        {rows.map(([p, v]) => (
          <div key={p} className="hbar">
            <span className="hb-name">{p}</span>
            <span className="hb-track">
              <span className="hb-fill" style={{ width: `${(v / max) * 100}%` }} />
            </span>
            <span className="hb-val mono">{v}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}

export function ChapterEndingMini({ id }: { id: ChapterId }) {
  const cs = casesInChapter(id);
  const n = { away: 0, open: 0, cleared: 0, held: 0 } as Record<Ending, number>;
  for (const c of cs) n[ENDING[c.outcome]]++;
  return (
    <span className="ending-bar" title={`${CHAPTER_BY_ID[id].title}: ${n.away} got away, ${n.open} still open, ${n.cleared} cleared, ${n.held} held to account`}>
      {ORDER.filter((k) => n[k]).map((k) => (
        <span key={k} className={`eb-${k}`} style={{ flexGrow: n[k] }}>
          {n[k]}
        </span>
      ))}
    </span>
  );
}
