import { useEffect, useMemo, useRef, useState } from 'react';
import { atlas, CASE_BY_ID, ENTITY_BY_ID } from '../data/atlas';
import { CHAPTER_BY_ID, KIND_META } from '../data/meta';
import { daysBetween, fmtDate, fmtShortDate, gapLabel, hostOf } from '../lib/format';
import { href } from '../lib/router';
import type { Thread, ThreadStep } from '../types/atlas';
import { Avatar, KindIcon, kindGroup } from './ui';

const hasDay = (d?: string) => !!d && /^\d{4}-\d{2}/.test(d);

/** One chain drawn as a line: stations in order, the time between each pair spelled out on the track. */
export function MetroLine({ t }: { t: Thread }) {
  const steps = t.steps;
  return (
    <div className="metro" role="list" aria-label={t.title}>
      {steps.map((s, i) => {
        const next = steps[i + 1];
        const gap = next && hasDay(s.date) && hasDay(next.date) ? daysBetween(s.date, next.date) : null;
        const g = s.kind ? kindGroup(s.kind) : 'quiet';
        return (
          <div key={i} className="station" role="listitem">
            <div className="track">
              <span className={`stop k-${g}`}>{s.kind ? <KindIcon kind={s.kind} /> : null}</span>
              {next && (
                <span className="rail">
                  {gap != null && gap >= 0 && <span className={`gap${gap <= 31 ? ' tight' : ''}`}>{gap === 0 ? 'same day' : `${gapLabel(gap)} later`}</span>}
                </span>
              )}
            </div>
            <StationCard s={s} />
          </div>
        );
      })}
    </div>
  );
}

function StationCard({ s }: { s: ThreadStep }) {
  const g = s.kind ? kindGroup(s.kind) : 'quiet';
  const c = s.caseId ? CASE_BY_ID[s.caseId] : null;
  const inner = (
    <>
      <span className="st-date mono">{fmtDate(s.date)}</span>
      {s.kind && <span className={`label t-${g}`}>{KIND_META[s.kind]?.label}</span>}
      <span className="st-text">{s.text}</span>
      {c && <span className="st-case">{CHAPTER_BY_ID[c.chapter]?.title}</span>}
    </>
  );
  const card = s.caseId ? (
    <a className="st-card" href={href.case(s.caseId)}>{inner}</a>
  ) : s.entityId ? (
    <a className="st-card" href={href.person(s.entityId)}>{inner}</a>
  ) : s.sourceUrl ? (
    <a className="st-card" href={s.sourceUrl} target="_blank" rel="noreferrer">{inner}</a>
  ) : (
    <div className="st-card">{inner}</div>
  );
  return (
    <div className="st-wrap">
      {card}
      {s.sourceUrl && (s.caseId || s.entityId) && (
        <a className="st-src" href={s.sourceUrl} target="_blank" rel="noreferrer">
          Source: {hostOf(s.sourceUrl)}
        </a>
      )}
    </div>
  );
}

/** A small dotted preview of a chain for the picker grid. */
function MiniLine({ t }: { t: Thread }) {
  return (
    <span className="mini-line" aria-hidden>
      {t.steps.map((s, i) => (
        <i key={i} className={`k-${s.kind ? kindGroup(s.kind) : 'quiet'}`} />
      ))}
    </span>
  );
}

function threadPeople(t: Thread) {
  const ids = new Map<string, number>();
  for (const s of t.steps) {
    if (s.entityId) ids.set(s.entityId, (ids.get(s.entityId) || 0) + 3);
    const c = s.caseId ? CASE_BY_ID[s.caseId] : null;
    if (c) for (const p of c.people) if (ENTITY_BY_ID[p]?.type === 'person') ids.set(p, (ids.get(p) || 0) + 1);
  }
  return [...ids.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => ENTITY_BY_ID[id]).filter(Boolean).slice(0, 4);
}

function span(t: Thread) {
  const ds = t.steps.map((s) => s.date).filter(hasDay) as string[];
  if (ds.length < 2) return '';
  const sorted = [...ds].sort();
  return `${fmtShortDate(sorted[0])} to ${fmtShortDate(sorted[sorted.length - 1])}`;
}

/** Shortest gap between a "heat" step and the next "money" or "switch" step: the striking number in a chain. */
function fastest(t: Thread): number | null {
  let best: number | null = null;
  for (let i = 0; i < t.steps.length - 1; i++) {
    const a = t.steps[i], b = t.steps[i + 1];
    if (!hasDay(a.date) || !hasDay(b.date)) continue;
    const d = daysBetween(a.date, b.date);
    if (d != null && d >= 0 && (best == null || d < best)) best = d;
  }
  return best;
}

export function ThreadPicker({ initial }: { initial?: string }) {
  const threads = atlas.threads;
  const [open, setOpen] = useState<string>(initial && threads.some((t) => t.id === initial) ? initial : threads[0]?.id);
  const [filter, setFilter] = useState<string>('');
  const groups = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of threads) for (const s of t.steps) {
      const c = s.caseId ? CASE_BY_ID[s.caseId] : null;
      if (c) m.set(c.chapter, (m.get(c.chapter) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id]) => id);
  }, [threads]);
  const shown = filter ? threads.filter((t) => t.steps.some((s) => s.caseId && CASE_BY_ID[s.caseId]?.chapter === filter)) : threads;
  const cur = threads.find((t) => t.id === open);
  const openRef = useRef<HTMLDivElement>(null);
  const userPicked = useRef(false);
  // Follow ?thread= links when the address changes without a remount.
  useEffect(() => {
    if (initial && threads.some((t) => t.id === initial)) {
      userPicked.current = true;
      setOpen(initial);
    }
  }, [initial, threads]);
  useEffect(() => {
    if (userPicked.current) openRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    userPicked.current = false;
  }, [open]);
  return (
    <div className="threads">
      <div className="chip-row" role="tablist" aria-label="Filter chains by chapter">
        <button className={`chip${!filter ? ' on' : ''}`} onClick={() => setFilter('')}>All {threads.length}</button>
        {groups.map((g) => (
          <button key={g} className={`chip${filter === g ? ' on' : ''}`} onClick={() => setFilter(g)}>
            {CHAPTER_BY_ID[g as keyof typeof CHAPTER_BY_ID]?.title}
          </button>
        ))}
      </div>
      {cur && (
        <div className="thread-open" id={`thread-${cur.id}`} ref={openRef}>
          <div className="thread-head">
            <div>
              <span className="label">{span(cur)}, {cur.steps.length} steps</span>
              <h3 className="h2">{cur.title}</h3>
              {cur.summary && <p className="dek">{cur.summary}</p>}
            </div>
            <div className="thread-faces">
              {threadPeople(cur).map((e) => (
                <a key={e.id} href={href.person(e.id)} title={e.name}>
                  <Avatar entity={e} size="lg" />
                </a>
              ))}
            </div>
          </div>
          <MetroLine t={cur} />
          <p className="metro-note">Dates sit side by side so you can judge the sequence. A short gap is a fact, not proof that one step caused the next.</p>
        </div>
      )}
      <div className="thread-grid">
        {shown.map((t) => {
          const f = fastest(t);
          return (
            <button key={t.id} className={`thread-card${t.id === open ? ' on' : ''}`} onClick={() => { userPicked.current = true; setOpen(t.id); }}>
              <MiniLine t={t} />
              <span className="tc-title">{t.title}</span>
              <span className="tc-meta mono">
                {span(t)}
                {f != null && f <= 60 ? `, closest steps ${f === 0 ? 'the same day' : gapLabel(f) + ' apart'}` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
